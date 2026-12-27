// One cooked mesh per primitive, one draw per placement. The source GLB
// stays intact in the site product for games which use their own importer.
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Document} from './gltf.mjs'
import {asModel} from './read.mjs'
import {inspect} from './catalog.mjs'
import {loadEmbeds} from './embed-plan.mjs'

export async function publishEmbeds(source,dir,check,textures){
  if(!source.scene.embeds)return
  const {models,placements}=await loadEmbeds(source)
  const meshes=new Map(),draws=[],path=join(dir,'source')
  let meshCount=0,triangles=0
  for(const [id,model] of models){
    for(const [name,{file,data,width,height,linear}] of model.maps){
      if(textures[file])continue
      const key=check(file)
      assert.equal(key,name)
      writeFileSync(join(path,file),data)
      textures[file]={key,file,width,height,linear,mask:false}
    }
    const parts=[]
    for(const [i,{attributes,indices,slot}] of model.geometry.entries()){
      const file=id+'-'+i+'.glb',mesh=check(file)
      const doc=new Document({wind:false})
      const part={material:'blade',attributes,indices}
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
  for(const {asset,id,cooked} of placements)for(const part of meshes.get(asset)){
    draws.push({...part,matrix:cooked,owner:id})
    triangles+=part.triangles
  }
  return {meshCount,placements:placements.length,draws,triangles}
}
