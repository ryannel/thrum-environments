import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import sharp from 'sharp'
import {apron} from './apron.mjs'
import {ridges} from '../../viewers/grove/ridges.js'
import {surfaceNormals} from './exhibit.mjs'
import {section} from './survey.mjs'
import {clamp,noise,ramp,mix} from './math.mjs'
import {fileHash} from './files.mjs'
import {blockBytes} from './plates.mjs'
import {controls,uplands,transition,uplandPaint} from './uplands.mjs'
import {mountainChart,paintFaces,padChart} from './mountain-chart.mjs'

const world={seed:639,grid:{origin:[-32,-32],step:1,width:64,length:64},
  trail:{side:1,width:1,offset:210,enabled:false},
  river:{enabled:false,datum:-3,depth:0,width:0,fall:0,course:[[-32,0],[32,0]]}}
const bounds=[-16,-16,16,16]
const whole=(array,a,b)=>array.every(n=>n>=a&&n<=b)
const maps={gneiss:[120,94,83],duff:[144,112,81],moss:[83,132,52],gravel:[110,110,110]}
const inputs=()=>Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,Buffer.alloc(512*512*3,Buffer.from(v))]))
const snow={line:52,fade:12,hold:.52}

test('the chart carries height and normals from the actual mesh without diagonal holes or duplicate samples',()=>{
  const positions=[0,5,0,1,7,0,0,9,1,1,11,1],indices=[0,2,3,0,3,1]
  const uv=[0,0,1,0,0,1,1,1],normals=surfaceNormals(positions,indices)
  const side=32,mask=new Uint8Array(side*side)
  const visit=(index,x,y,z,nx,up,nz)=>{
    assert(Math.abs(y-(5+2*x+4*z))<1e-6)
    assert(Math.abs(nx/up+2)<1e-6&&Math.abs(nz/up+4)<1e-6)
    assert.equal(index/3,Math.floor(z*side)*side+Math.floor(x*side))
  }
  assert.equal(paintFaces({positions,indices,uv,normals},side,mask,visit),1024)
  assert.equal(paintFaces({positions,indices,uv,normals},side,mask,visit),0)
  assert(mask.every(v=>v===1))
})

test('chart padding extends the nearest rock colour through a hole, the outer rows and the mip border',()=>{
  const n=7,mask=new Uint8Array(n*n),rgb=Buffer.alloc(3*n*n)
  for(const [x,z,r] of [[1,2,21],[5,2,64],[2,4,91],[3,4,77]]){
    mask[z*n+x]=1;rgb.set([r,32,144],3*(z*n+x))
  }
  padChart(rgb,mask,n)
  assert(rgb.every((v,i)=>i%3===0?v>0:v===(i%3===1?32:144)))
  assert.deepEqual([0,2,4,6].map(x=>rgb[3*x]),[21,21,64,64])
  assert.equal(rgb.at(-3),77)
})

test('the snowline follows elevation and upward slope and never paints a path at the centre of the detailed terrain',()=>{
  const settings=controls({turf:1,snow},world)
  const paint=uplandPaint(world,settings,inputs())
  const sample=(y,nx,up,nz)=>{
    const colour=Buffer.alloc(3),frost=paint(colour,0,2,y,4,nx,up,nz)
    return {frost,colour}
  }
  const low=sample(1,0,1,0),high=sample(83,0,1,0),wall=sample(83,1,0,0)
  assert.equal(high.frost,1)
  assert(high.colour.every(n=>n>=199))
  assert.equal(wall.frost,0)
  assert.equal(low.frost,0)
  assert.deepEqual(sample(83,1,0,0),wall)
  const blend=transition(bounds,paint,settings)
  const full=Buffer.alloc(3),near=Buffer.alloc(3)
  paint(full,0,16,8,2,0,1,0)
  blend(near,0,16,8,2,0,0,0,0)
  assert.deepEqual(full,near)
  blend(near,0,0,110,4,0,0,0,1)
  assert.deepEqual(full,near)
  blend(near,0,0,110,4,0,0,0,0)
  assert.notDeepEqual(full,near)
})

test('unbanded rock reaches the walkable side of a cliff without recolouring level ground or a worn trail',()=>{
  const seen=[]
  const blend=transition(bounds,(...p)=>seen.push(p.slice(2)),controls({},world))
  const rgb=Buffer.alloc(3)
  blend(rgb,0,0,3,-4,.17,0,.25,0)
  blend(rgb,0,0,2,-4,-1.36,0,2,1)
  assert.equal(seen.length,0)
  blend(rgb,0,0,2,-4,-1.36,0,2,0)
  blend(rgb,0,0,2,-4,-1.36,0,2,.75)
  assert.deepEqual(seen.map(p=>p.at(-1)),[1,.25])
  const [x,y,z,nx,up,nz]=seen[0]
  assert.deepEqual([x,y,z],[0,2,-4])
  assert(Math.abs(nx/up-2)<1e-6&&nz===0)
})

test('uplands use regional material and snow controls with bounded dimensions',()=>{
  for(const [key,options] of [['side',{side:4000}],['snow/hold',{snow:{...snow,hold:3}}],
    ['snow/line',{snow:{}}],['snow/fade',{snow:{...snow,fade:0}}],['turf',{turf:-1}],
    ['snow/scale',{snow:{line:44,scale:2}}],['bands',{bands:4}],['rock',{rock:'silt'}]]){
    assert.throws(()=>controls(options,world),e=>e.diagnostic?.path==='projection/uplands/'+key)
  }
  const options=controls({side:2048},{transects:{beds:{strength:.83}}})
  assert.equal(options.bands,.83)
  assert(blockBytes(options.side,options.side)<5.34*1024**2)
})

test('distant weld, colour bake, snow coverage and replay use the same chart independent of the camera',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'grove-uplands-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  for(const [name,[r,g,b]] of Object.entries(maps))
    await sharp({create:{width:8,height:8,channels:3,background:{r,g,b}}}).jpeg().toFile(join(dir,name+'.jpg'))
  const sample=(x,z)=>Math.abs(x)*.92+Math.abs(z)*.42
  const heights=Float32Array.from({length:65*65},(_,i)=>sample(i%65-32,Math.floor(i/65)-32))
  const outer=apron(world,bounds,sample,{edgeStep:.5})
  const range=ridges(world,heights,{section,noise,ramp,mix,clamp},{height:60})
  const chart=mountainChart(world.grid,outer,range,512)
  for(const coords of [chart.apron,chart.ridges])assert(whole(coords,.007,.993))
  const border=new Map()
  for(let i=0;i<range.pos.length;i+=3){
    const x=range.pos[i],z=range.pos[i+2]
    if(Math.max(Math.abs(x),Math.abs(z))===32)border.set(x+','+z,chart.ridges.slice(i/3*2,i/3*2+2))
  }
  let joins=0
  for(let i=0;i<outer.positions.length;i+=3){
    const x=outer.positions[i],z=outer.positions[i+2]
    if(Math.max(Math.abs(x),Math.abs(z))!==32)continue
    assert.deepEqual(chart.apron.slice(i/3*2,i/3*2+2),border.get(x+','+z));joins++
  }
  assert(joins>50)
  const args={world,dir,kit:dir,outer,range,bounds,normals:surfaceNormals,options:{side:512,snow:{line:23,hold:.4},bands:.6}}
  const {stats}=await uplands(args),file=join(dir,'uplands.jpg')
  assert(stats.apron>90000&&stats.ridges>100000&&stats.snow>5000)
  const original=fileHash(file)
  const next=await uplands({...args,world:{...world,views:[{name:'Opening',x:3,z:8}]}})
  assert.deepEqual(stats,next.stats)
  assert.equal(fileHash(file),original)
  await assert.rejects(uplands({...args,outer:null}),/apron/)
})
