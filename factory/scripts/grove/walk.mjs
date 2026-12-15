// Share the actual fitted triangles and game-owned collision volumes between
// the Thrum window, the offscreen traversal and the agent's clearance tests.
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {save,fileHash,json} from './files.mjs'
import assert from 'node:assert/strict'
import {read} from './read.mjs'
import {sample} from './survey.mjs'
import {mix,ramp} from './math.mjs'
export function support(source,bounds){
  const [L,T,R,B]=bounds
  return (x,z)=>{
    const fade=ramp(0,3,Math.min(x-L,z-T,R-x,B-z))
    if(fade>=1)return source.ground(x,z)
    const coarse=sample(source.data,source.scene.world,x,z)
    return fade>0?mix(coarse,source.ground(x,z),fade):coarse
  }
}
export function nav(source,dir,bounds,limits){
  const {scene}=source
  const {game:{player},world:{river},roam}=scene
  const [x0,z0,x1,z1]=bounds,step=scene.ground.step
  const size=[(x1-x0)/step+1,(z1-z0)/step+1]
  assert(size.every(Number.isInteger)&&size[0]*size[1]<=2e6,'Play surface is too large for a fixed preview')
  const h=support(source,bounds),rows=Buffer.alloc(4*size[0]*size[1])
  for(let j=0;j<size[1];j++)for(let i=0;i<size[0];i++){
    rows.writeFloatLE(h(x0+step*i,z0+step*j),4*(j*size[0]+i))
  }
  writeFileSync(join(dir,'floor.f32'),rows)
  const solids=new Map()
  for(const s of scene.solids)solids.set(s.id,[s.x,s.z,s.endX??s.x,s.endZ??s.z,s.radius])
  const [l,t,r,b]=limits??[x0+4,z0+4,x1-4,z1-4]
  assert(l>=x0&&r<=x1&&t>=z0&&b<=z1&&l<r&&t<b,'Player area extends outside the collision mesh')
  const points=(roam?.points??[]).map(([x,z])=>[x,z])
  const canReplay=points.every(([x,z])=>x>l&&z>t&&x<r&&z<b)
  const data={player,origin:[x0,z0],step,size,bounds:[l,t,r,b],sha256:fileHash(join(dir,'floor.f32')),
    water:river.enabled===false?null:[river.datum??0,river.fall],
    solids:[...solids.values()],path:canReplay?points:[]}
  save(join(dir,'walk.json'),data)
  return data
}
export function attachWalk(base,projection,id){
  const {settings:{bounds}}=json(join(projection,'projection.json'))
  const source=read(join(base,'products'),id,bounds,{rootFilter:()=>false})
  return nav(source,projection,bounds)
}
