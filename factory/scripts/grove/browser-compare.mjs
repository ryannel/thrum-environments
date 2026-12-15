// Browser callbacks advance different numbers of simulation steps. Match the
// controller at shared ticks, then compare the same length of moving ground.
import assert from 'node:assert/strict'
import {join,basename} from 'node:path'
import {fileHash,json} from './files.mjs'
import {webTiming} from './browser-timing.mjs'
import {compareRoute} from './browser-lab.mjs'

const web='Thrum / Chrome WebGPU'
const round=n=>+n.toFixed(3)
const key=r=>r.standalone??r.package
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
function read(dir){
  const r=json(join(dir,'receipt.json')),file=join(dir,'measure.json')
  assert(r.renderer===web&&r.mode==='measure'&&!r.diagnostic,'Only playable Chrome measurements can be compared')
  const hash=fileHash(file)
  if(r.hash)assert.equal(hash,r.hash,'Browser measurement changed')
  const raw=json(file)
  const {world,renderer,rows,final,pace}=raw
  assert(world&&renderer===web&&r.package&&r.version&&r.adapter&&r.engine&&r.budget.profile,'Missing device or build identity')
  assert(!r.issues.length&&final.ready&&final.adapter===r.adapter,'Ineligible browser run')
  const p=final.player
  assert(p.grounded&&p.knots>1&&p.leg+1===p.knots&&p.travelM>0&&p.blocked===0,'Finish the route before comparing')
  const timing=JSON.parse(JSON.stringify(webTiming(raw)))
  assert.deepEqual(timing,r.timing,'Receipt and browser timings differ')
  const samples=new Map()
  for(const [i,t] of rows.entries()){
    const last=rows[i-1]
    assert(t.grounded&&t.blocked===0&&point(t.eye)&&point(t.at)&&point(t.foot)&&Number.isFinite(t.fov)&&
      Number.isFinite(t.metres)&&Number.isSafeInteger(t.ticks)&&Number.isFinite(t.clock)&&Number.isFinite(t.cpuMs)&&
      (!last||t.metres>=last.metres&&t.ticks>=last.ticks),'Discontinuous player trace')
    if(last&&t.presented>last.presented)samples.set(t.ticks,t)
  }
  assert.equal(rows.at(-1).metres,p.travelM,'Missing end of route')
  const device={world,pace,engine:r.engine,version:r.version,adapter:r.adapter,profile:r.budget.profile,
    recording:r.recording?.mimeType??null,canvas:final.canvas,extent:final.extent,knots:p.knots,metres:p.travelM,foot:p.foot}
  const route=compareRoute(raw,p.travelM*.97,p.travelM*.15)
  assert(route.complete&&route.hz>0&&route.gaps.frames>8,'Insufficient route data')
  const summary={name:basename(dir),hash,verifiedHash:!!r.hash,content:key(r),package:r.package,
    submittedHz:timing.submittedHz,intervals:timing.presentIntervals,quality:timing.quality,
    wasmBytes:timing.peakWasmCapacity,textureBytes:r.budget.texturePayloadWithCover??r.budget.cooker,route}
  return {device,samples,summary}
}
function verify(a,b){
  for(const k of Object.keys(a.device))assert.deepEqual(a.device[k],b.device[k],'Unmatched '+k)
  const distance=a.device.metres,quarters=[0,0,0,0]
  for(const [tick,x] of a.samples){
    const y=b.samples.get(tick)
    if(!y||x.metres>=distance&&y.metres>=distance)continue
    for(const k of ['eye','at','foot','metres','fov'])assert.deepEqual(x[k],y[k],'Unmatched '+k+' at tick '+tick)
    quarters[Math.min(3,Math.floor(x.metres/distance*4))]++
  }
  assert(quarters.every(n=>n>=2),'Not enough shared ticks in each quarter of the route')
  return quarters
}
function pair(runs,fn){
  const [a,b,c,d]=runs.map(fn)
  const changes=[b-a,c-d],repeats=[d-a,c-b]
  const spread=Math.max(...repeats.map(Math.abs))
  return {BminusA:changes.map(round),repeat:repeats.map(round),
    clearsRepeatVariation:changes[0]*changes[1]>0&&Math.min(...changes.map(Math.abs))>spread}
}
export function compareBrowser(dirs){
  assert(dirs.length&&new Set(dirs).size===dirs.length,'Give unique Chrome capture folders in run order')
  const inputs=dirs.map(read),runs=inputs.map(r=>r.summary)
  assert.equal(new Set(runs.map(r=>r.hash)).size,runs.length,'Duplicate browser measurement')
  const matches=[]
  for(let i=0;i<runs.length;i++)for(let j=i+1;j<runs.length;j++)
    matches.push({runs:[i,j],sharedTicksByQuarter:verify(inputs[i],inputs[j])})
  const states=new Set(runs.flatMap(r=>Object.keys(r.route.states)))
  const report={renderer:web,device:inputs[0].device,runs,matches,singleQuality:states.size===1,
    note:'Compare on the same hardware. Moving interval covers 15–97% of travel. Gaps are in ms between browser submissions. Quality can adapt and includes scheduling effects. This does not isolate GPU time.'}
  if(runs.length===4){
    const [a,b,c,d]=runs
    if(a.content===d.content&&b.content===c.content&&a.content!==b.content){
      report.paired={movingHz:pair(runs,r=>r.route.hz),p50Ms:pair(runs,r=>r.route.gaps.p50),p95Ms:pair(runs,r=>r.route.gaps.p95),
        note:'B minus A in both orders. Repeat differences are D minus A and C minus B. A consistent difference larger than both repeats is a lead to investigate.'}
    }
  }
  return report
}

