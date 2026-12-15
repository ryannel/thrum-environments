import test from 'node:test'
import assert from 'node:assert/strict'
import {strata} from './strata.mjs'
import {cleavage} from './fracture.mjs'

const world={seed:438,grid:{origin:[-43,-28],step:1},edits:[{x:21,z:9,radius:7}],trail:{width:3.2}}
function slope(){
  const nx=87,nz=57
  const rows=Array.from({length:nz},(_,j)=>({stage:3-j*.04,path:-3}))
  const h=Float32Array.from({length:nx*nz},(_,k)=>(k%nx)*1.12-.07*Math.floor(k/nx)+2)
  return {h,nx,nz,rows}
}
test('weathered beds are repeatable in metres and respect water, paths, local edits and survey boundaries',()=>{
  const base=slope(),copy=base.h.slice()
  const profile={above:23,cycles:3,strike:16}
  const a=strata(world,base,profile),b=strata(world,base,profile)
  assert.deepEqual(a,b)
  assert.deepEqual(copy,base.h)
  const {h,geology}=a
  assert(geology.changed>1200&&geology.transported>0)
  assert(geology.deepest<-.79&&geology.peak>.5&&geology.parent!==geology.result)
  for(let k=0;k<h.length;k++){
    const i=k%base.nx,j=Math.floor(k/base.nx),x=i-43,z=j-28,row=base.rows[j]
    assert(Number.isFinite(h[k]))
    if(i===0||j===0||i===86||j===56||copy[k]<=row.stage+23||Math.abs(x-row.path)<3.5||Math.hypot(x-21,z-9)<=7){
      assert.equal(h[k],copy[k])
    }
    if(h[k]!==copy[k])assert(h[k]>row.stage+22.99)
  }
  assert.notEqual(strata(world,base,{...profile,strike:0}).geology.result,geology.result)
  assert.deepEqual(strata(world,base,{strength:0}).h,copy)
})
test('relaxation redistributes loose rock without a net source or sink',()=>{
  const raw=slope(),a=strata(world,raw,{cycles:0}),b=strata(world,raw,{cycles:8})
  const sum=d=>d.h.reduce((s,n)=>s+n,0)
  assert(Math.abs(sum(a)-sum(b))<.002)
  assert.notDeepEqual(a.h,b.h)
  for(const key of [{cycles:17},{dip:-86},{spacing:.29},{above:-3},{strength:NaN}]){
    assert.throws(()=>strata(world,raw,key))
  }
})

test('runoff and talus conserve the loose mass and respect every protected elevation',()=>{
  const base=slope(),copy=base.h.slice()
  const profile={above:23,cycles:3,strike:16}
  const old=strata(world,base,profile),request={...profile,talus:{passes:12,runoff:1.08,resistance:1.08}}
  const a=strata(world,base,request)
  assert.deepEqual(a,strata(world,base,request))
  assert.deepEqual(copy,base.h)
  assert.equal(old.geology.result,strata(world,base,{...profile,talus:{passes:0,runoff:0}}).geology.result)
  const {washed,slipped,loss,gain,rounding}=a.geology.talus
  assert(washed>0&&slipped>0&&loss>10&&gain>10)
  let sum=0
  for(let k=0;k<copy.length;k++){
    const i=k%base.nx,j=Math.floor(k/base.nx),x=i-43,z=j-28,row=base.rows[j]
    if(i===0||j===0||i===86||j===56||copy[k]<=row.stage+23||Math.abs(x-row.path)<3.5||Math.hypot(x-21,z-9)<=7){
      assert.equal(a.h[k],copy[k])
    }
    if(a.h[k]!==copy[k])assert(a.h[k]>=Math.fround(row.stage+23))
    sum+=a.h[k]-old.h[k]
  }
  assert(Math.abs(sum)<.001&&Math.abs(sum-rounding)<1e-8)
})

test('a loose peak sheds evenly in the eight compass directions without grid drift',()=>{
  const nx=21,k=10*nx+10
  const scene={seed:0,grid:{step:1,origin:[0,0]}}
  const h=new Float32Array(nx*nx).fill(54)
  h[k]+=8
  const base={h,nx,nz:nx,rows:Array.from({length:nx},()=>({stage:0}))}
  const relief=talus=>strata(scene,base,{strength:0,cycles:0,talus})
  const m=relief({passes:1,runoff:0,resistance:0}).h
  assert(m[k]>54&&m[k]<62)
  assert(m[k+1]>m[k+nx+1]&&m[k+nx+1]>54)
  for(const d of [1,-1,nx,-nx])assert.equal(m[k+d],m[k+1])
  for(const d of [nx+1,nx-1,1-nx,-nx-1])assert.equal(m[k+d],m[k+nx+1])
  const s=relief({passes:0,runoff:1}).h
  assert(s[k]<62)
  assert(s.every((q,i)=>q>=54&&q<=h[i]+.481))
  assert(Math.abs(s.reduce((a,b,k)=>a+b-h[k],0))<.00001)
  for(const bad of [false,null,[],{passes:1.8},{passes:97},{runoff:-1},{resistance:NaN},{runoff:Infinity}]){
    assert.throws(()=>relief(bad))
  }
})

test('high runoff in a closed catchment leaves no sediment spike at the protected margin',()=>{
  const nx=45,nz=45,rows=Array.from({length:nz},()=>({stage:0}))
  const scene={seed:0,grid:{step:1,origin:[-22,-22]},edits:[{x:0,z:0,radius:3}]}
  const h=Float32Array.from({length:nx*nz},(_,k)=>48+Math.hypot(k%nx-22,Math.floor(k/nx)-22)*1.5)
  const next=strata(scene,{nx,nz,rows,h},{strength:0,cycles:0,talus:{passes:0,runoff:2}})
  const {washed,loss,gain,rounding}=next.geology.talus
  assert(washed>0&&Math.abs(gain-loss-rounding)<1e-8)
  // Half a Float32 unit in the last place below 128 m.
  assert(Math.abs(rounding)<h.length*2**-18)
  for(let k=0;k<h.length;k++){
    if(Math.hypot(k%nx-22,Math.floor(k/nx)-22)<=3)assert.equal(h[k],next.h[k])
    assert(next.h[k]-h[k]<=.481)
  }
})

test('small fracture planes share a metre reference on both sides of a page and spare approved ground',()=>{
  const cfg={fracture:1.28,above:28,dip:27.5,strike:-14,spacing:9.1}
  const a=cleavage(world,cfg),b=cleavage({...world,grid:{...world.grid,origin:[7,14]}},cfg)
  assert.equal(cleavage(world,{}),undefined)
  assert.throws(()=>cleavage(world,{fracture:2.1}))
  for(const sample of [[21,9,83,1.8,2],[-16,22,47,.23,2],[9,0,29,1.81,1]])
    assert.equal(a(...sample),undefined)
  let valley=Infinity,lip=-Infinity,count=0
  for(let i=-144;i<=144;i++){
    const q=[0,i*.125,56+i*.13,2.1,1]
    const g=a(...q)
    assert.deepEqual(g,b(...q))
    assert(Math.abs(g.offset)<=cfg.fracture*.46&&g.crack>=0&&g.crack<=1)
    valley=Math.min(valley,g.offset);lip=Math.max(lip,g.offset)
    count+=Number(g.crack>.6)
  }
  assert(valley<-.16&&lip>.13&&count>10&&count<240)
})

