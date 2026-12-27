// Rebuild the supported static scene from the checked placement frame.
// The game may keep an arbitrary hierarchy, unused images and editor
// metadata in its GLB. Only active geometry and paints enter the library.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {local} from './project.mjs'
import {Document} from './gltf.mjs'
import {asModel} from './read.mjs'
import {decodeProp} from './prop.mjs'
import {basis} from './basis.mjs'
import {finish} from './geometry-finish.mjs'

// Retain the exact positions of steps, joints and feet. Signed normalised
// directions halve the normal and tangent cost and keep 4-byte alignment.
class PropDocument extends Document{
  attribute(name,a){
    if(!['NORMAL','TANGENT'].includes(name))return super.attribute(name,a)
    const width=name==='NORMAL'?3:4,count=a.length/width
    const q=new Int16Array(count*4)
    for(let i=0;i<count;i++)for(let k=0;k<width;k++){
      const v=a[i*width+k]
      assert(Number.isFinite(v)&&Math.abs(v)<1.001,'Invalid '+name)
      q[i*4+k]=Math.round(v*32767)
    }
    const view=this.bytes(q,34962)
    this.g.bufferViews[view].byteStride=8
    return this.g.accessors.push({bufferView:view,componentType:5122,normalized:true,type:'VEC'+width,count})-1
  }
}

export async function releaseProp(game,pack,{id,levels}){
  const doc=new PropDocument({wind:false,processPart:p=>finish(basis(p))})
  const materials=new Map(),written=new Set(),lods=[]
  doc.g.extensionsRequired=['KHR_mesh_quantization']
  doc.g.extensionsUsed=['KHR_mesh_quantization']
  for(const [i,level] of levels.entries()){
    const model=await decodeProp(readFileSync(local(game,'world/props/'+level.id+'.glb')))
    assert.equal(model.hash,level.sha256,level.id+' changed after inspection')
    function texture(key){
      const {file,data}=model.maps.get(key)
      if(!written.has(file)){
        writeFileSync(join(pack,'textures',file),data,{flag:'wx'})
        written.add(file)
      }
      return doc.texture('textures/'+file)
    }
    const parts=model.geometry.map(({slot,indices,attributes:a})=>{
      const paint=model.paints.get(slot),sides=model.sided.has(slot)
      const mapped=model.textured.has(slot),key=JSON.stringify([paint,sides,mapped])
      if(!materials.has(key)){
        const name='finish-'+materials.size
        const pbr={baseColorFactor:paint.tint,metallicFactor:paint.metal,roughnessFactor:paint.rough}
        if(mapped)pbr.baseColorTexture=texture(paint.color)
        const material={name,pbrMetallicRoughness:pbr,doubleSided:sides}
        if(paint.normal)material.normalTexture={...texture(paint.normal),scale:paint.relief[1]}
        doc.materials.set(name,doc.g.materials.push(material)-1)
        materials.set(key,name)
      }
      const attributes={POSITION:a.POSITION,NORMAL:a.NORMAL}
      if(mapped)attributes.TEXCOORD_0=a.TEXCOORD_0
      if(paint.normal)attributes.TANGENT=new Float32Array(a.POSITION.length/3*4)
      return {material:materials.get(key),indices,attributes}
    })
    const name=id+'-lod'+i
    const stats=doc.add(asModel({name,parts}))
    assert.equal(stats.triangles,level.triangles)
    if(i)assert(stats.bytes<lods[i-1].bytes,name+' saves no bytes in the published file')
    doc.place(name)
    lods.push({scene:i,name,distance:level.distance,bytes:stats.bytes,triangles:stats.triangles,
      size:level.size,bearing:level.bearing})
  }
  assert.equal(doc.tangentFallbacks,0,'Invalid tangent frames in '+id)
  doc.g.scenes=doc.g.nodes.map(({name},i)=>({name,nodes:[i]}))
  doc.write(pack,id)
  return {biome:'props',lods,materials:materials.size}
}
