// One cooked mesh per primitive, one draw per placement. The source GLB
// stays intact in the site product for games which use their own importer.
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Document} from './gltf.mjs'
import {asModel} from './read.mjs'
import {inspect} from './catalog.mjs'
import {loadEmbeds} from './embed-plan.mjs'
import {fitAttributes,rigidProp} from './prop-fit.mjs'

export async function publishEmbeds(source,dir,check,textures){
  if(!source.scene.embeds)return
  const {models,placements}=await loadEmbeds(source)
  const meshes=new Map(),draws=[],path=join(dir,'source')
  let meshCount=0,triangles=0
  for(const model of models.values()){
    for(const [name,{file,data,width,height,linear}] of model.maps){
      if(textures[file])continue
      const key=check(file)
      assert.equal(key,name)
      writeFileSync(join(path,file),data)
      textures[file]={key,file,width,height,linear,mask:false}
    }
  }
  async function cook(model,id,ratio){
    const parts=[]
    for(const [i,{attributes,indices,slot}] of model.geometry.entries()){
      const file=id+'-'+i+'.glb',mesh=check(file)
      const doc=new Document({wind:false})
      const part={material:'blade',attributes:fitAttributes(attributes,ratio),indices}
      const meta=doc.add(asModel({name:mesh,parts:[part]}))
      doc.place(mesh)
      doc.glb(join(path,file))
      await inspect(join(path,file))
      parts.push({mesh,...model.paints.get(slot),triangles:meta.triangles})
      meshCount++
    }
    assert.equal(parts.reduce((sum,p)=>sum+p.triangles,0),model.triangles)
    meshes.set(id,parts)
  }
  for(const p of placements){
    const {ratio,key,matrix}=rigidProp(p)
    const scales=matrix.slice(0,3).map(axis=>Math.hypot(...axis))
    assert(Math.min(...scales)>0&&Math.max(...scales)/Math.min(...scales)<1.00001,
      'Thrum requires a uniform scale on '+p.id)
    if(!meshes.has(key))await cook(models.get(p.asset),key,ratio)
    for(const part of meshes.get(key)){
      draws.push({...part,matrix,owner:p.id})
      triangles+=part.triangles
    }
  }
  return {meshCount,placements:placements.length,draws,triangles}
}
