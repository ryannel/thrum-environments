// Pre-built ready-to-use asset publishing and cache-first / procedural-fallback
// loading for thrum-assets.
//
// Architectural boundary:
//   - thrum-environments owns procedural generators AND local MIT raw source
//     ingredients (Git LFS), so it can always grow any species offline.
//   - thrum-assets holds ONLY finished, game-ready assets (quantized glTF 2.0 +
//     shared lossless PBR textures + manifest.json + preview.png). When present
//     and matching the species fingerprint, thrum-environments reuses it as a
//     fast pre-built cache; otherwise it falls back to procedural generation.
import assert from 'node:assert/strict'
import {copyFileSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join,relative,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import sharp from 'sharp'
import {SPECIES,ATLAS_GROUPS} from './species-registry.mjs'
import {compilePnwAtlases} from './botanical-atlas.mjs'
import {growSpecies} from './archetypes.mjs'
import {traceLeafAtlas} from './in-situ.mjs'
import {Model} from './mesh.mjs'
import {Document,describe} from './gltf.mjs'
import {library} from './read.mjs'
import {topology} from './topology.mjs'
import {bearing,growthEvidence} from './production.mjs'
import {inspectModelSheet} from './macro-inspect.mjs'
import {catalogFiles} from './components.mjs'
import {dependencyHash} from './deps.mjs'
import {fileHash,json,repo,save,sha,sourceIndex,tools} from './files.mjs'
import {families} from './recipe.mjs'

export function defaultAssetsRoot(){
  if(process.env.THRUM_ASSETS){
    const p=resolve(process.env.THRUM_ASSETS)
    return existsSync(p)?p:null
  }
  const sibling=resolve(repo,'../thrum-assets')
  return existsSync(join(sibling,'index.json'))?sibling:null
}

export function speciesFingerprint(id){
  const sp=SPECIES[id]
  assert(sp,'Unknown botanical species '+id)
  const files=catalogFiles([id])
  const entries=Object.fromEntries(files.map(f=>[f,fileHash(join(tools,f))]))
  const sources=sourceIndex(families[id].sources)
  return sha(JSON.stringify({id,variants:sp.variants,ranges:sp.ranges,module:sp.gameModule,sources,
    files:entries,dependencies:dependencyHash})).slice(0,24)
}

export async function optimizeLosslessPng(file){
  const orig=readFileSync(file)
  const origRaw=await sharp(orig).raw().toBuffer()
  const opt=await sharp(orig).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
  const optRaw=await sharp(opt).raw().toBuffer()
  assert(origRaw.equals(optRaw),'Lossless PNG verification failed on '+file)
  if(opt.length<orig.length)writeFileSync(file,opt)
}

// Reconstruct Model instances from a verified glTF kit in thrum-assets so
// catalog.mjs can consume pre-built assets identically to procedurally grown ones.
export function modelFromRead(entry){
  const model=new Model(entry.name)
  model.tags=entry.tags??{}
  for(const part of entry.parts){
    const surf=model.part(part.material)
    const {POSITION:p,NORMAL:n,TEXCOORD_0:uv,COLOR_0:c,_WIND:w}=part.attributes
    const count=p.length/3
    assert(!surf.count&&n.length===p.length&&uv.length===2*count,'Invalid surface in '+entry.name)
    // library() exposes the stored accessor bytes. glTF's normalized flag
    // applies at draw time. Multiplying an existing byte by 255 wraps it.
    function bytes(attr,initial){
      if(!attr)return new Array(count*4).fill(initial)
      assert.equal(attr.length,count*4)
      if(attr instanceof Uint8Array)return Array.from(attr)
      const factor=attr instanceof Uint16Array?255/65535:255
      return Array.from(attr,v=>Math.round(Math.max(0,Math.min(255,v*factor))))
    }
    surf.p=Array.from(p);surf.n=Array.from(n);surf.uv=Array.from(uv)
    surf.c=bytes(c,255);surf.wind=bytes(w,0)
    surf.i=Array.from(part.indices)
  }
  return model
}

// Cache-first lookup: returns verified pre-built Models and copies required PBR
// textures into targetDir when thrum-assets has a matching species kit.
// Returns null (triggering seamless procedural fallback) if absent or stale.
export function loadPrebuiltSpecies(id,variantIds,targetDir,{assetsRoot=defaultAssetsRoot(),allowStale=false}={}){
  if(!assetsRoot)return null
  const sp=SPECIES[id]
  if(!sp)return null
  const assetDir=join(assetsRoot,'assets',sp.biome,id)
  const manifestPath=join(assetDir,'manifest.json')
  if(!existsSync(manifestPath))return null
  let manifest
  try{manifest=json(manifestPath)}catch{return null}
  if(manifest?.schema!==1||manifest.id!==id||manifest.biome!==sp.biome||manifest.license!=='MIT'||
    !Array.isArray(manifest.variants)||!manifest.files)return null
  if(!allowStale&&manifest.fingerprint!==speciesFingerprint(id))return null
  for(const v of variantIds)if(!manifest.variants.includes(v))return null
  // Reject partial packs too. A missing manifest entry would otherwise
  // skip verification and leave a broken kit in the content-addressed cache.
  const byVariant=new Map()
  const textures=[]
  try{
    const files=manifest.files,required=[id+'.gltf',id+'.bin','preview.png']
    if(!required.every(k=>Object.hasOwn(files,k)))return null
    for(const [rel,expected] of Object.entries(files)){
      if(!required.includes(rel)){
        if(!/^textures\/[\w.-]+\.(?:png|jpe?g)$/.test(rel))return null
        textures.push(rel)
      }
      const full=join(assetDir,rel)
      if(!lstatSync(full).isFile()||fileHash(full)!==expected)return null
    }
    if(textures.length&&!lstatSync(join(assetDir,'textures')).isDirectory())return null
    const doc=json(join(assetDir,id+'.gltf'))
    if(doc.buffers?.length!==1||doc.buffers[0].uri!==id+'.bin'||
      !doc.images?.every(image=>textures.includes(image.uri))||
      textures.some(name=>!doc.images.some(image=>image.uri===name)))return null
    const lib=library(assetDir,id)
    for(const v of variantIds){
      const levels=[]
      for(const lod of [0,1,2]){
        const entry=lib[`${id}-${v}-${lod}`]
        if(!entry)return null
        levels.push(modelFromRead(entry))
      }
      byVariant.set(v,levels)
    }
  }catch{return null}
  // Copy referenced textures into targetDir if not already present
  if(targetDir){
    mkdirSync(targetDir,{recursive:true})
    for(const rel of textures){
      const dst=join(targetDir,rel.slice('textures/'.length))
      if(!existsSync(dst))copyFileSync(join(assetDir,rel),dst)
    }
  }
  return {byVariant,manifest,assetDir}
}

// Rebuild thrum-assets/index.json from every published asset manifest.json.
export function rebuildAssetsIndex(assetsRoot){
  const base=join(assetsRoot,'assets')
  const items=[]
  if(existsSync(base)){
    for(const biome of readdirSync(base).sort()){
      const bDir=join(base,biome)
      for(const id of readdirSync(bDir).sort()){
        const mp=join(bDir,id,'manifest.json')
        if(!existsSync(mp))continue
        const m=json(mp)
        items.push({
          id:m.id,label:m.label,scientific:m.scientific,biome:m.biome,
          archetype:m.archetype,layer:m.layer,variants:m.variants,
          ranges:m.ranges,license:m.license,fingerprint:m.fingerprint,
          path:`assets/${biome}/${id}`,
          gltf:`assets/${biome}/${id}/${m.id}.gltf`,
          preview:`assets/${biome}/${id}/preview.png`
        })
      }
    }
  }
  save(join(assetsRoot,'index.json'),{schema:1,license:'MIT',count:items.length,assets:items})
  return items
}

// Publish a verified, ready-to-use species asset kit into thrum-assets:
//   assets/<biome>/<id>/
//     <id>.gltf + <id>.bin       (quantized glTF 2.0, all variants x 3 LODs)
//     textures/<maps...>         (shared lossless PNG-9 / PBR textures)
//     preview.png                (lossless PNG-9 6-panel macro inspection sheet)
//     manifest.json              (metadata, LODs, wind, transmission, SHA-256)
export async function publishSpeciesAsset(id,assetsRoot,{panelSize=512,maxDetached=.05}={}){
  const sp=SPECIES[id]
  assert(sp,`Unknown botanical species "${id}"`)
  assert(!sp.gameModule,'Game species require a separate release review')
  const fingerprint=speciesFingerprint(id)
  const outRoot=resolve(assetsRoot)
  const assetDir=join(outRoot,'assets',sp.biome,id)
  const texDir=join(assetDir,'textures')
  const workDir=mkdtempSync(join(tmpdir(),`publish-${id}-`))

  try{
    await compilePnwAtlases(workDir,sp.atlas)
    let env=null
    const primaryAtlas=ATLAS_GROUPS[sp.atlas[0]]
    if(sp.compound==='trifoliate'||primaryAtlas?.traceGrid){
      env={leafForms:await traceLeafAtlas(join(workDir,primaryAtlas.file),primaryAtlas?.traceGrid??2)}
    }

    const doc=new Document()
    const usedTextures=new Set()
    const variantStats={}
    for(const v of sp.variants){
      let prevTri=Infinity,prevBytes=Infinity
      const levels=[]
      for(const lod of [0,1,2]){
        const model=growSpecies(id,v,lod,env)
        for(const p of model.parts()){
          const mat=describe(p.material)
          for(const k of ['base','normal','orm'])if(mat[k])usedTextures.add(mat[k])
        }
        const stats=doc.add(model)
        doc.place(model.name)
        assert(stats.triangles<prevTri,`${model.name} triangles did not decrease`)
        assert(stats.bytes<prevBytes,`${model.name} bytes did not decrease`)
        prevTri=stats.triangles;prevBytes=stats.bytes
        levels.push({lod,triangles:stats.triangles,bytes:stats.bytes})
      }
      variantStats[v]=levels
    }

    // Write & validate glTF in workDir first before touching assetsRoot
    doc.write(workDir,id)
    const {inspect}=await import('./catalog.mjs')
    const val=await inspect(join(workDir,`${id}.gltf`))
    assert.equal(val.errors,0,`${id} glTF validation failed: ${JSON.stringify(val)}`)
    assert.equal(val.warnings,0,`${id} glTF warnings: ${JSON.stringify(val)}`)

    const lib=library(workDir,id)
    for(const v of sp.variants){
      for(const lod of [0,1,2]){
        const m=lib[`${id}-${v}-${lod}`]
        const t=topology(m)
        assert.equal(t.degenerate+t.uvZero+t.shading.opposing+t.shading.inverted+t.inconsistentWind,0,
          `${m.name} failed topology: ${JSON.stringify(t)}`)
        bearing(`${id}-${v}`,m.parts)
        growthEvidence(m)
      }
    }

    // Render 6-panel macro preview and check silhouette continuity
    const v0=modelFromRead(lib[`${id}-${sp.variants[0]}-0`])
    const previewTmp=join(workDir,'preview.png')
    const sheet=await inspectModelSheet(v0,workDir,previewTmp,panelSize,{title:sp.label,
      subtitle:sp.scientific+'   /   Variant '+sp.variants[0]+'   /   LOD 0'})
    assert(sheet.worstDetached<=maxDetached,`${id} failed continuity: ${JSON.stringify(sheet)}`)
    await optimizeLosslessPng(previewTmp)

    // Stage cleanly into assetDir with relative textures/ URIs inside <id>.gltf
    rmSync(assetDir,{recursive:true,force:true})
    mkdirSync(texDir,{recursive:true})

    const gltfObj=json(join(workDir,`${id}.gltf`))
    for(const img of gltfObj.images??[]){
      if(img.uri&&!img.uri.startsWith('textures/'))img.uri='textures/'+img.uri
    }
    save(join(assetDir,`${id}.gltf`),gltfObj)
    copyFileSync(join(workDir,`${id}.bin`),join(assetDir,`${id}.bin`))
    copyFileSync(previewTmp,join(assetDir,'preview.png'))

    for(const tex of [...usedTextures].sort()){
      const src=join(workDir,tex),dst=join(texDir,tex)
      copyFileSync(src,dst)
      const original=sp.atlas.some(id=>ATLAS_GROUPS[id].file===tex&&ATLAS_GROUPS[id].source)
      if(tex.endsWith('.png')&&!original)await optimizeLosslessPng(dst)
    }

    // Validate the final published glTF with its textures/ URIs!
    const finalVal=await inspect(join(assetDir,`${id}.gltf`))
    assert.equal(finalVal.errors,0,`Published ${id}.gltf invalid: ${JSON.stringify(finalVal)}`)
    assert.equal(finalVal.warnings,0,`Published ${id}.gltf warnings: ${JSON.stringify(finalVal)}`)

    // Compute SHA-256 manifest covering every file in the published kit
    const files={}
    for(const rel of [`${id}.gltf`,`${id}.bin`,'preview.png',...[...usedTextures].sort().map(t=>'textures/'+t)]){
      files[rel]=fileHash(join(assetDir,rel))
    }
    const manifest={
      schema:1,
      license:'MIT',
      id,
      label:sp.label,
      scientific:sp.scientific,
      biome:sp.biome,
      archetype:sp.archetype,
      layer:sp.layer,
      variants:sp.variants,
      ranges:sp.ranges,
      pitch:sp.pitch,
      crownRadius:sp.crownRadius,
      stemRadius:sp.stemRadius,
      wind:sp.wind,
      transmission:sp.transmission,
      roughness:sp.roughness,
      fingerprint,
      stats:variantStats,
      continuity:{worstDetached:sheet.worstDetached,worstIslands:sheet.worstIslands},
      files
    }
    save(join(assetDir,'manifest.json'),manifest)
    rebuildAssetsIndex(outRoot)
    return {assetDir,manifest}
  }finally{
    rmSync(workDir,{recursive:true,force:true})
  }
}
