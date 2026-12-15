import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {fileHash,save} from './files.mjs'
import {compare} from './compare.mjs'
import {webTiming} from './browser-timing.mjs'

const renderer='Thrum / Chrome WebGPU'
function series(t){
  const base=mkdtempSync(join(tmpdir(),'grove-route-'))
  t.after(()=>rmSync(base,{recursive:true,force:true}))
  return function create(name,content,ms,edit=()=>{}){
    const dir=join(base,name),file=join(dir,'measure.json')
    mkdirSync(dir)
    const rows=Array.from({length:121},(_,i)=>({clock:i*ms,ready:true,ticks:i,metres:i,presented:i+1,
      delta:ms,eye:[0,1,i],at:[0,1,i+1],fov:57,foot:[0,0,i],capacity:16384,blocked:0,grounded:true,
      quality:{scale:'Half',tier:2},cpuMs:5,triangles:30}))
    const final={ready:true,extent:[1280,720],adapter:'GPU',canvas:'RGBA',player:{foot:[0,0,120],knots:10,leg:9,travelM:120,blocked:0,grounded:true}}
    const run={world:'valley',renderer,pace:'walk',rows,final}
    const receipt={mode:'measure',renderer,package:content,version:'i',engine:'kit',budget:{profile:'RGBA8'},adapter:'GPU',issues:[]}
    edit(run,receipt)
    save(file,run)
    save(join(dir,'receipt.json'),{...receipt,timing:webTiming(run),hash:fileHash(file)})
    return dir
  }
}
test('WebGPU pairs compare submitted intervals over the same moving ground',t=>{
  const make=series(t)
  const a=make('a','old',20),b=make('b','new',16),c=make('c','new',15),d=make('d','old',19)
  const v=compare([a,b,c,d])
  assert.equal(v.singleQuality,true)
  assert.equal(v.matches.length,6)
  assert.deepEqual(v.paired.p50Ms.BminusA,[-4,-4])
  assert.equal(v.paired.p95Ms.clearsRepeatVariation,true)
  assert.equal(v.paired.movingHz.clearsRepeatVariation,true)
  assert.equal(v.runs[0].route.gaps.frames,98)
  assert.equal(compare([a,b,d,c]).paired,undefined)
  const z=make('z','old',14)
  assert.equal(compare([a,b,c,z]).paired.movingHz.clearsRepeatVariation,false)
})
test('Changed conditions, physical traces and damaged browser measurements cannot masquerade as repeats',t=>{
  const make=series(t),a=make('a','old',28)
  for(const [name,edit,match] of [
    ['engine',(_,r)=>r.engine='else',/engine/],
    ['recorded',(_,r)=>r.recording={mimeType:'video'},/recording/],
    ['foot',v=>v.rows[12].foot[1]=.004,/foot/],
    ['fov',v=>v.rows[85].fov=56,/fov/],
    ['pace',v=>v.pace='sprint',/pace/],
    ['extent',v=>v.final.extent=[640,360],/extent/],
    ['incomplete',v=>v.final.player.leg--,/Finish/],
    ['missing',v=>v.rows[36].grounded=false,/trace/],
    ['ticks',v=>v.rows.forEach(r=>r.ticks+=180),/shared ticks/],
    ['duplicate',()=>{},/Duplicate/]
  ])assert.throws(()=>compare([a,make(name,'new',name==='duplicate'?28:26,edit)]),match)
  const change=make('half','new',25,v=>v.rows[42].quality.tier=1)
  assert.equal(compare([a,change]).singleQuality,false)
  save(join(change,'measure.json'),{})
  assert.throws(()=>compare([a,change]),/changed/)
})

