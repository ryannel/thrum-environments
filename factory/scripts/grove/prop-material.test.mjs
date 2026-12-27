import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {BoxGeometry} from 'three'
import {Document} from './gltf.mjs'
import {asModel} from './read.mjs'
import {inspect} from './catalog.mjs'
import {decodeProp} from './prop.mjs'
import {embedTile} from './portable.mjs'
import {releaseProp} from './release-prop.mjs'
import {godotEmbeds} from './godot-props.mjs'
import {publishEmbeds} from './thrum-props.mjs'
import {keyOf} from './thrum.mjs'
import {boundProducts,textureUse,identify} from './browser-fit.mjs'
import {includePropMeshes,reduce} from './surface-audit.mjs'
import {json,save,sha} from './files.mjs'
import {basis} from './basis.mjs'

const glow='KHR_materials_emissive_strength'
const png=(background,width=8,height=8)=>sharp({create:{width,height,channels:3,background}}).png().toBuffer()
async function model({ao=true,mr=true,packed=false,strength=.5,modify,soup=false}={}){
  const doc=new Document({wind:false,processPart:basis})
  doc.g.extensionsRequired=[glow]
  doc.g.extensionsUsed=[glow]
  const entries={
    base:await png('#9f6b3f'),grain:await png('#8080ff'),orm:await png('#0769e0',8,4),
    shadow:await png('#406040',4,8),light:await png('#d26025')}
  const pbr={baseColorTexture:doc.texture('base.png'),roughnessFactor:.66,metallicFactor:.72}
  if(mr)pbr.metallicRoughnessTexture=doc.texture('orm.png')
  const material={name:'case',doubleSided:true,pbrMetallicRoughness:pbr,
    normalTexture:{...doc.texture('grain.png'),scale:.41},emissiveFactor:[.8,.33,.13],
    emissiveTexture:doc.texture('light.png'),extensions:{[glow]:{emissiveStrength:3}}}
  if(ao)material.occlusionTexture={...doc.texture(packed?'orm.png':'shadow.png'),strength}
  if(modify)doc.g.extensionsUsed.push('KHR_texture_transform')
  modify?.(material)
  doc.materials.set('case',doc.g.materials.push(material)-1)
  const box=new BoxGeometry(1,1,1)
  const {attributes:{position,normal,uv},index}=soup?box.toNonIndexed():box
  const part={material:'case',indices:index?.array??Uint16Array.from({length:position.count},(_,i)=>i),attributes:{
    POSITION:position.array,NORMAL:normal.array,TEXCOORD_0:uv.array,TANGENT:new Float32Array(position.count*4)}}
  doc.add(asModel({name:'fixture',parts:[part]}))
  doc.place('fixture')
  return doc.binary(key=>entries[key.slice(0,-4)])
}

const decoded=data=>sharp(data).removeAlpha().raw().toBuffer()
async function finish(options,expected,size){
  const prop=await decodeProp(await model(options))
  const paint=prop.paints.get(0)
  assert.equal(paint.metal,.72)
  assert.equal(paint.rough,.66)
  assert.deepEqual(paint.relief,[1,.41])
  assert.deepEqual(paint.emission,[.8,.33,.13])
  assert.equal(paint.energy,3)
  assert.deepEqual([...prop.maps.values()].map(m=>m.linear).sort(),[false,false,true,true])
  const surface=prop.maps.get(paint.orm)
  assert.deepEqual([surface.width,surface.height],size)
  assert(surface.linear&&surface.file.endsWith('-orm.linear.png'))
  const a=await decoded(surface.data)
  assert.equal(a.length,3*size[0]*size[1])
  assert(a.every((v,i)=>v===expected[i%3]))
}
test('surface channels stay linear and independently retain the missing map defaults',async()=>{
  await finish({},[160,105,224],[8,8])
  await finish({ao:false},[255,105,224],[8,4])
  await finish({mr:false},[160,255,255],[4,8])
  await finish({packed:true,strength:1},[7,105,224],[8,4])
  await finish({strength:0},[255,105,224],[8,8])
})
test('unbaked transforms on secondary maps are rejected even when the image was already read',async()=>{
  for(const key of ['occlusionTexture','emissiveTexture']){
    const bytes=await model({modify:m=>{
      const index=m.pbrMetallicRoughness.baseColorTexture.index
      m[key]={index,extensions:{KHR_texture_transform:{offset:[.1,.2]}}}
    }})
    await assert.rejects(decodeProp(bytes),/Bake texture transforms/)
  }
})

test('zero strength skips dead device maps and HDR emission fits the host',async()=>{
  for(const off of [m=>{delete m.emissiveFactor},m=>{m.extensions[glow].emissiveStrength=0}]){
    const bytes=await model({modify:m=>{off(m);m.normalTexture.scale=0}})
    const p=await decodeProp(bytes)
    assert.equal(p.maps.size,2)
    assert.equal(p.paints.get(0).normal,undefined)
    assert.equal(p.paints.get(0).emissive,undefined)
  }
  const tooBright=await model({modify:m=>{m.extensions[glow].emissiveStrength=65505}})
  await assert.rejects(decodeProp(tooBright),/65504/)
})

function setup(t,bytes){
  const root=mkdtempSync(join(tmpdir(),'glb finish '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const hash=sha(bytes),key='prop-'+hash.slice(0,20),file=key+'.glb'
  for(const sub of ['source','world/props','pack/textures','audit'])mkdirSync(join(root,sub),{recursive:true})
  writeFileSync(join(root,file),bytes)
  writeFileSync(join(root,'world/props/beacon.glb'),bytes)
  const placements=[0,1].map(x=>({asset:key,id:'beacon-'+x,at:[x,0,0],scale:1,yaw:0,
    cooked:[[1,0,0,0],[0,1,0,0],[0,0,1,0],[x,0,0,1]]}))
  save(join(root,'embeds.json'),{assets:{[key]:{file,sha256:hash}},placements})
  const scene={patch:[-5,-5,5,5],embeds:'site'}
  return {root,key,hash,source:{site:root,scene,siteReport:{files:{[file]:hash}}}}
}

function materialProof(doc){
  assert(doc.extensionsUsed.includes(glow))
  const [m]=doc.materials
  assert(m.doubleSided)
  assert.equal(m.emissiveTexture.texCoord??0,0)
  assert.equal(m.extensions[glow].emissiveStrength,3)
  assert.deepEqual(m.emissiveFactor,[.8,.33,.13])
  assert.equal(m.occlusionTexture.index,m.pbrMetallicRoughness.metallicRoughnessTexture.index)
  assert.equal(m.normalTexture.scale,.41)
  assert.equal(m.pbrMetallicRoughness.metallicFactor,.72)
  assert.equal(m.pbrMetallicRoughness.roughnessFactor,.66)
  const [shape]=doc.meshes[0].primitives
  assert(shape.attributes.TANGENT!==undefined)
}

test('library, tile and Godot keep one surface map and the authored lamp emission',async t=>{
  const {root,hash,source}=setup(t,await model())
  const pack=join(root,'pack'),name='beacon'
  const output=await releaseProp(root,pack,{id:name,levels:[{id:name,distance:0,sha256:hash,triangles:12}]})
  assert.equal(output.materials,1)
  assert.equal(readdirSync(join(pack,'textures')).length,4)
  materialProof(json(join(pack,name+'.gltf')))
  assert.equal((await inspect(join(pack,name+'.gltf'))).errors,0)
  const doc=new Document(),report={nodes:0,triangles:0}
  await embedTile(source,doc,root,report)
  materialProof(doc.g)
  assert.equal(doc.g.nodes.length,2)
  const tile=join(root,'tile.glb')
  doc.glb(tile,root)
  const back=await decodeProp(readFileSync(tile))
  const reference=await decodeProp(readFileSync(join(root,'world/props/beacon.glb')))
  assert.deepEqual(back.paints,reference.paints)
  const host=await godotEmbeds(source,root),[p]=Object.values(host.materials)
  assert.equal(host.instances.length,2)
  assert.equal(host.maps.length,4)
  assert(p.orm.endsWith('.orm.png')&&p.normal.endsWith('.normal.png'))
  assert(host.maps.includes(p.emissive))
  assert.deepEqual(p.emission,[.8,.33,.13].map(x=>x*3))
  assert.equal(host.rgba8,4*(8*8+4*4+2*2+1)*4)
})

test('Thrum draws load their own model materials and a browser reduction keeps the URI and channel roles',async t=>{
  const {root,source}=setup(t,await model({soup:true}))
  const textures={}
  const {draws,meshCount}=await publishEmbeds(source,root,keyOf,textures)
  assert.equal(meshCount,1)
  assert.equal(draws.length,2)
  assert(draws.every(d=>d.ownMaterial&&d.emissive&&d.normal&&d.orm))
  const directory=join(root,'source'),out=join(root,'audit')
  const files=readdirSync(directory).sort()
  assert.equal(files.length,5)
  assert.deepEqual(boundProducts([...files,'unused.png'],draws),files)
  const images=Object.entries(textures).map(([name,v])=>({name,...v}))
  assert.equal(images.length,4)
  const table=textureUse(draws,images,null)
  assert.deepEqual(table,{crown:0,motion:0,material:4*(64+16+4+1)*4})
  for(const {name,key} of images){
    assert.equal(identify(name),key)
    assert(name.endsWith('.map.png'))
    await reduce(join(directory,name),join(out,name),1)
  }
  assert.equal(includePropMeshes(directory,out),1)
  const file=join(out,draws[0].mesh+'.glb'),bytes=readFileSync(file)
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  materialProof(doc)
  // Keep the 24 hard-edge corners with their tangent frames. Neither
  // the 36 independent vertices nor a smooth 8-vertex cube is correct.
  const [shape]=doc.meshes[0].primitives
  assert.equal(doc.accessors[shape.indices].count,36)
  for(const index of Object.values(shape.attributes))assert.equal(doc.accessors[index].count,24)
  assert.equal((await inspect(file)).errors,0)
  const packed=await decoded(join(out,images.find(i=>i.key===draws[0].orm).name))
  assert(packed.every((v,i)=>v===[160,105,224][i%3]))
})
