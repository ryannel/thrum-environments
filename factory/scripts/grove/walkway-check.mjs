import assert from 'node:assert/strict'
import {deckCorners,deckPoint} from '../world/deck.mjs'
import {clearance,extent} from './support.mjs'
import {traverse} from './path-profile.mjs'

// Inspect the whole board rather than the centreline. A hump under an
// outside corner is enough to break through the finished walking surface.
export function checkWalkway(f,world,ground,player={},resolution=1){
  const {grid,river}=world
  const {stepHeight=.23,maxGrade=1,radius=.24}=player
  const {runs,id,boards,width}=f
  const edge=f.guard?f.guard.inset+f.guard.radius:0
  const freeWidth=width-edge*(f.guard?.side==='both'?2:1)
  assert(width/2-edge>radius+.11,id+' needs room for the player on the deck')
  let minClearance=Infinity,depth=0,grade=0,maxStep=0,samples=0,length=0,flights=0
  for(const [index,r] of runs.entries()){
    const height=Math.abs(r.rise)
    if(height)flights++
    length+=r.length
    const pitch=height*r.count/(r.length-r.half*Math.abs(r.leave-r.enter))
    assert(height<=stepHeight+1e-6,id+' run '+index+' exceeds the player step height. Add treads or reduce the rise.')
    assert(pitch<=Math.min(maxGrade,f.maxGrade??Infinity)+1e-6,
      id+' run '+index+' is too steep on its short side. Lengthen the flight or open the bend.')
    maxStep=Math.max(height,maxStep)
    grade=Math.max(grade,pitch)
    for(let i=0;i<r.count;i++){
      const corners=deckCorners(r,i/r.count,(i+1)/r.count)
      const top=r.level+r.rise*i
      const soil=extent(grid,resolution,corners,(x,z)=>{
        const y=ground(x,z)
        if(river?.enabled!==false&&river){
          const water=(river.datum??0)-z*river.fall
          depth=Math.max(depth,water-y)
          assert(top>water,id+' run '+index+' is below the water level at tread '+i)
        }
        return y
      })
      const gap=top-soil.max
      assert(gap>=.009999,id+' run '+index+' tread '+i+' needs '+Math.ceil((.01-gap)*1000)+
        ' mm more clearance. Raise the deck or lower the landing.')
      samples+=soil.samples
      minClearance=Math.min(gap,minClearance)
    }
  }
  const entries=[runs[0],runs.at(-1)].map((r,end)=>{
    const top=r.level+(end?r.rise*(r.count-1):0)
    let step=0
    traverse(grid,deckPoint(r,end,-radius),deckPoint(r,end,radius),(x,z)=>{
      step=Math.max(step,Math.abs(top-ground(x,z)))
    },resolution)
    assert(step<=stepHeight+1e-6,id+' '+(end?'last':'first')+' landing exceeds the player step height. Grade the approach or adjust the level.')
    return step
  })
  const guards=f.guards?{guardPosts:f.guards.posts.length,rails:f.guards.bodies.length*f.guard.rail.heights.length}:{}
  return {id,boards,flights,length,grade,maxStep,entries,minClearance,depth,samples,freeWidth,...guards}
}

export function checkPiles(id,piles,grid,ground,resolution=1){
  let minSeat=Infinity,exposed=0
  for(const [i,p] of piles.entries()){
    const bed=clearance(grid,resolution,ground,p.foot)
    const depth=bed.min-p.base
    if(bed.min<p.top)exposed++
    assert(depth>=.009999,id+' support '+i+' needs at least '+(Math.ceil(100*(p.top-bed.min+.01))/100)+
      ' m of timber to reach the ground')
    minSeat=Math.min(depth,minSeat)
  }
  return {posts:piles.length,exposed,minSeat}
}
