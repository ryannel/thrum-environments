// Count the frames the shell submitted, including callbacks that didn't
// get a slot. The monitor's actual scan-out time is unknown to the host.
import assert from 'node:assert/strict'
export function distribution(samples){
  const values=samples.slice().sort((a,b)=>a-b)
  const p=q=>values[Math.ceil(q*values.length)-1]??null
  return {frames:values.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),
    over60Hz:values.filter(n=>n>16.8).length,over30Hz:values.filter(n=>n>33.5).length,
    over100ms:values.filter(n=>n>100).length}
}
export function webTiming(run){
  const {rows,final}=run
  assert(rows.length>1,'Need at least two animation callbacks')
  const visible=[],gaps=[],quality={}
  let waiting=0,steps=0,uploads=0
  for(const [i,r] of rows.entries()){
    if(r.ready)waiting=0
    else waiting++
    gaps.push(waiting)
    if(i===0)continue
    const prev=rows[i-1]
    assert(Number.isFinite(r.clock)&&r.clock>=prev.clock)
    assert(r.presented>=prev.presented&&r.presented<=prev.presented+1,'Discontinuous presentation counter')
    if(r.presented>prev.presented){
      if(r.metres>prev.metres)steps++
      if(r.upload>0)uploads+=r.upload
      if(r.quality){
        const {scale,tier}=r.quality,key=scale+' / tier '+tier
        quality[key]=(quality[key]??0)+1
      }
      visible.push(r)
    }
  }
  const elapsedMs=rows.at(-1).clock-rows[0].clock,submitted=visible.length
  const capacity=rows.map(r=>r.capacity).filter(Number.isFinite)
  const intervals=visible.slice(1).map((r,i)=>r.clock-visible[i].clock)
  const movingIntervals=intervals.filter((_,i)=>visible[i+1].metres>visible[i].metres)
  const flow=visible.filter(q=>q.flow===true)
  const worst=intervals.map((gap,i)=>{
    const r=visible[i+1]
    return {gap,atMs:r.clock-rows[0].clock,travelM:r.metres,presented:r.presented,
      quality:r.quality,triangles:r.triangles,upload:r.upload}
  }).sort((a,b)=>b.gap-a.gap).slice(0,8)
  return {elapsedMs,submitted,pace:run.pace,submittedHz:elapsedMs?1000*submitted/elapsedMs:null,moving:steps,
    missedInARow:Math.max(...gaps),peakWasmCapacity:capacity.length?Math.max(...capacity):null,
    callbacks:distribution(rows.map(r=>r.delta)),skipped:rows.filter(r=>!r.ready).length,
    presentIntervals:distribution(intervals),movingIntervals:distribution(movingIntervals),worst,
    flowEvaluations:flow.length,flowIntervals:distribution(flow.slice(1).map((r,i)=>r.clock-flow[i].clock)),
    unsupportedSteps:visible.filter(r=>r.grounded===false).length,
    submittedCopyBytes:uploads,quality,
    cpu:distribution(rows.filter(r=>r.ready).map(r=>r.cpuMs)),final}
}

