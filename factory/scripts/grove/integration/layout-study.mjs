// Reproduce a game-owned layout on both starters. The CLI must accept it
// from a new directory without changing the shipped recipes or held trees.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {join,resolve,basename} from 'node:path'
import {tools,json,save,fileHash} from '../files.mjs'
import {init} from '../project.mjs'

const [folder,...flags]=process.argv.slice(2)
assert(folder&&flags.every(f=>['--check','--cold','--metal'].includes(f)),
  'node integration/layout-study.mjs <new directory> [--check] [--cold] [--metal]')
const root=resolve(folder),game=join(root,'game'),base=join(game,'build/grove')
assert(!existsSync(root),'Choose a fresh layout study directory')
mkdirSync(game,{recursive:true})
init(game,'thrum','both')
const choices=join(game,'world/grove/river-bend.choices.json'),prior=fileHash(choices)
const report={},proof=join(root,'proof')
mkdirSync(proof)
function retain(from,name){
  copyFileSync(from,join(proof,name))
  return name
}
function cli(...args){
  const rows=execFileSync(process.execPath,[join(tools,'cli.mjs'),'--game',game,...args],
    {encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:16<<20})
  return rows.trim().split('\n').map(s=>JSON.parse(s))
}

for(const id of ['river-bend','cinder']){
  const c=id==='cinder',x=c?14:25,pool=c?-22:-24,rim=c?24.7:36.8,stones=c?10.35:20.85
  const terrain=join(game,'world/grove',c?'cinder-terrain.json':'world.json')
  const world=json(terrain)
  const points=c?[[14,-24],[19,-22],[20,-27],[21,-36],[23,-45],[26,-43],[27,-31]]:
    [[25,-24],[30,-22],[33,-26],[35,-35],[39,-41],[42,-38],[40,-24]]
  world.paths=[
    {id:'lookout',width:2.4,points},
    {id:'spur',kind:'road',width:3.4,points:[[x+5,-22],[x+6,-13],[x+4,-5]]}
  ]
  const pond={kind:'pond',id:'oxbow',center:[pool,-4],size:[8.6,13.8],yaw:-19,depth:1.16,feather:4}
  world.features=[
    {id:'shelf',kind:'pad',center:points.at(-1),size:[6,5],yaw:18,feather:5},
    {id:'glade',kind:'meadow',center:[x+6,-11],radius:5},
    {id:'vista',kind:'sightline',points:[points.at(-1),[x-3,-33]],width:3},
    {kind:'boulders',id:'narrows',center:[stones,-14],radius:c?5.5:7.6,scale:1.75,count:7,yaw:78},
    {kind:'ledge',id:'rim',points:[[rim+.8,-18],[rim,-12],[rim+1.3,-4]],width:3.8,face:'right',rise:c?1.8:2.6,feather:5},
    pond,
    {kind:'stream',id:'braid',points:[[-2,-34],[-10,-31],[-17,-28],[-20,-21],[-16,-16],[-6,-12]],width:4.7,depth:.74,feather:3.5}
  ]
  if(flags.includes('--cold')){
    pond.center[1]-=1.5
    save(terrain,world)
    cli('build',id)
    pond.center[1]+=1.5
  }
  save(terrain,world)
  const settings=join(game,'world',id+'.thrum.json'),s=json(settings)
  s.projection.rect=c?[-38,-67,40,22]:[-38,-55,48,33]
  s.projection.views=[
    {name:'Rise',x:x+5,z:-22,yaw:c?12:37,pitch:-8,height:1.65},
    {name:'Spur',x:x+5,z:-20,yaw:174,pitch:-10,height:1.65},
    {name:'Lookout',x:points.at(-1)[0],z:points.at(-1)[1],yaw:-90,pitch:-18,height:1.65},
    {name:'Stones',x:stones+4,z:-8,yaw:-35,pitch:-8,height:1.31},
    {name:'Cliff',x:rim-6,z:-22,yaw:147,pitch:6,height:1.62},
    {name:'Pond',x:pool+2.7,z:3.3,yaw:-20,pitch:-13,height:1.15},
    {name:'Split',x:-13,z:-27.5,yaw:-141,pitch:-6,height:1.56},
    {name:'Bar',x:-21.6,z:-14.8,yaw:32,pitch:-13,height:1.47}
  ]
  s.opening={name:'Rise',pitch:c?2:-3,yaw:c?12:30,fov:64}
  s.visit=points.slice(2).map(([a,b])=>[a,b,1.35])
  delete s.looks
  save(settings,s)
  const start=performance.now()
  const [preview]=cli('blueprint',id,'--bounds=-36,-48,48,8')
  const study=report[id]={previewMs:Math.round(performance.now()-start),map:retain(preview.map,id+'.png'),
    summary:retain(preview.summary,id+'.json'),terrain:retain(terrain,id+'-terrain.json')}
  retain(settings,id+'.thrum.json')
  if(c)retain(preview.schema,'blueprint.schema.json')
  const chart=json(preview.summary)
  assert.deepEqual(chart.conflicts,[])
  assert.equal(chart.paths.length,3)
  assert(chart.paths.every(p=>!p.issues.length)&&chart.water.profiles.every(p=>p.wet))
  assert(chart.earthwork.cutM3>0&&chart.earthwork.fillM3>0)
  if(!flags.length)continue
  const metal=flags.includes('--metal')
  const [built,checked]=cli(metal?'deliver':'check',id)
  const result=json(checked.report)
  assert(result.ok&&result.budget.ok&&result.verifiedAllKeys)
  assert.equal(result.heights,chart.heights)
  assert.deepEqual(result.earthwork,chart.earthwork)
  assert(result.waterProfiles.length===2&&result.waterProfiles.every(p=>p.wet))
  assert(result.boulders[0].placed===7&&result.boulders[0].talus>0)
  assert(result.paths.length===2&&result.paths.every(p=>!p.issues.length))
  if(!c)assert.deepEqual(result.choices.kept.map(p=>p.id),['fir/-6/-8'])
  Object.assign(study,{check:retain(checked.report,id+'-check.json'),heights:result.heights,paths:result.paths,water:result.waterProfiles,
    earthwork:result.earthwork,boulders:result.boulders,pages:result.pages})
  if(flags.includes('--cold')){
    const {reusedPages,newPages}=built.cache
    assert(reusedPages>0&&newPages>0&&reusedPages+newPages===result.pages)
    const cold=join(root,'cold')
    const [reverse]=cli('build',id,'--reverse','--out',cold)
    for(const kind of ['kit','area','site']){
      const name=basename(built[kind])
      assert.equal(name,basename(reverse[kind]))
      const a=join(base,'products',name),b=join(cold,'products',name)
      assert.deepEqual(readdirSync(a).sort(),readdirSync(b).sort())
      for(const f of readdirSync(a))assert.equal(fileHash(join(a,f)),fileHash(join(b,f)),name+'/'+f)
    }
    study.rebuild={reusedPages,newPages,coldParity:true}
  }
  if(metal){
    const [capture]=cli('native',id,'stills',...(c?[]:['--light','golden']))
    assert(capture.summary.images.every(q=>!q.clipped))
    study.stills=capture.summary.images.map(q=>({name:q.name,flow:q.flow,file:retain(join(capture.out,q.file),id+'-'+q.file)}))
    retain(join(capture.out,'receipt.json'),id+'-receipt.json')
  }
}
assert.equal(fileHash(choices),prior)
save(join(proof,'layout.json'),report)
console.log(JSON.stringify({ok:true,report:join(proof,'layout.json'),worlds:Object.keys(report)}))
