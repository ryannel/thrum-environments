// Reproduce a game-owned layout on both starters. The CLI must accept it
// from a new directory without changing the shipped recipes or held trees.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync} from 'node:fs'
import {join,resolve,basename} from 'node:path'
import {tools,json,save,fileHash} from '../files.mjs'
import {init} from '../project.mjs'

const [folder,...flags]=process.argv.slice(2)
assert(folder&&flags.every(f=>['--check','--cold','--metal','--embed'].includes(f)),
  'node integration/layout-study.mjs <new directory> [--check] [--cold] [--metal] [--embed]')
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

// A game supplies one mesh to both maps. Keep it outside the stock palette
// and charge its resources to each receiving device.
const embed=flags.includes('--embed')
if(embed){
  const {gamePlan}=await import('../game.mjs')
  const {landscape}=await import('../build.mjs')
  const {catalog}=await import('../catalog.mjs')
  const {makeShelter}=await import('./refuge.mjs')
  const [plan]=gamePlan(game,'river-bend')
  const {spec}=landscape(plan.file,plan)
  const kit=await catalog(join(base,'products'),spec,game)
  const props=join(game,'world/props')
  await makeShelter(props,kit.dir)
  retain(join(props,'shelter.glb'),'shelter.glb')
}
async function checkShelter(dir,scene,site){
  const {foundationDistance}=await import('../foundation.mjs')
  const {stats:{scatter,embeds},textures}=json(join(dir,'projection.json'))
  assert.equal(embeds.placements,1)
  const root=join(base,'scatter',scatter.version)
  let scanned=0
  for(const page of json(join(root,'product.json')).layer.pages){
    const raw=readFileSync(join(root,page.hash+'.bin'))
    for(let i=0;i<raw.length;i+=28){
      const x=raw.readFloatLE(i),z=raw.readFloatLE(i+8),r=raw.readFloatLE(i+12)
      assert(foundationDistance(site,x,z)>r-.0001,'Fine cover inside the shelter or apron')
      scanned++
    }
  }
  assert(scanned>0&&scanned===scatter.total)
  const {navigatorFor}=await import('../ramble.mjs')
  const {bounds}=json(join(dir,'walk.json'))
  const first=json(join(dir,'probe.json')).shots.find(s=>s.name==='Rise')
  const navigate=navigatorFor(join(base,'products'),scene.id,bounds)
  const {points,metres,gap}=navigate(first,scene.visit)
  const [x,z]=points.at(-1)
  assert(Math.hypot(x-site.center[0],z-site.center[1])<.6)
  return {scanned,metres,gap,astc:textures.payload}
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
  if(embed)world.features[0]={id:'refuge',kind:'embed',asset:'../props/shelter.glb',
    center:c?[27.28,-27.5]:[39.48,-20.4],size:[5.4,4],yaw:c?-5:8,feather:4,
    entry:{side:'-z',width:1.6,depth:2.85}}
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
  let site
  if(embed){
    const {layoutFor}=await import('../layout.mjs')
    const {worldXZ}=await import('../foundation.mjs')
    site=layoutFor(world).embeds[0]
    const [seated]=cli('embed',id)
    const {assets,placements}=json(seated.manifest)
    assert.equal(assets[placements[0].asset].warnings,0)
    assert(placements[0].contact.opening&&placements[0].support.maxError<=.001)
    const {level}=placements[0]
    function view(name,u,v,height,a,b,pitch){
      const [x,z]=worldXZ(site,u,v)
      const angle=Math.atan2(a-u,v-b)*180/Math.PI+site.yaw
      return {name,x,z,eyeY:level+height,height,yaw:((angle+540)%360)-180,pitch}
    }
    s.projection.views.push(view('Trail head',0,-9,1.65,0,0,0),view('Entrance',-5.3,-7.8,1.83,0,0,0),
      view('Door',0,-4.78,1.59,0,0,0),view('Footing',-1.6,-3.15,.49,-2.36,-1.85,-5),
      view('Sill',-3.78,-1.8,.82,-2.56,.86,-9),view('Inside',.06,1.34,1.63,0,-2,-4),
      view('North wall',-5,5.6,2.6,0,0,-8),view('Context',-7,-11,6.6,0,0,-21))
    s.visit.at(-1)[2]=.44
    s.visit.push([...site.center,.42])
  }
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
  if(embed){
    const [f]=result.embeds
    assert(f.id==='refuge'&&f.feet>0&&f.opening&&f.maxError<=.001)
    assert(f.collar.tuft>0&&f.collar.rock>0)
    assert(f.skirt.blocks>0&&f.skirt.fragments>0)
    study.embed=f
    retain(join(built.site,'embeds.json'),id+'-embeds.json')
  }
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
    if(embed){
      const dir=join(base,'exhibit',basename(resolve(capture.out,'..')))
      study.approach=await checkShelter(dir,{id,visit:s.visit},site)
    }
  }
}
assert.equal(fileHash(choices),prior)
save(join(proof,'layout.json'),report)
console.log(JSON.stringify({ok:true,report:join(proof,'layout.json'),worlds:Object.keys(report)}))
