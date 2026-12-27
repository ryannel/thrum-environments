import {join,resolve,relative,isAbsolute} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {json} from './files.mjs'

const engines=new Set(['thrum','godot','preview'])
const defaults={eyeHeight:1.65,radius:.24,walkMps:1.78,sprintMps:5,stepHeight:.23,wadingDepth:.36}

// Only inspect project metadata. Never run a project's build scripts for
// discovery. A game may be in development before its first native host.
export function detect(root){
  const found=[]
  if(existsSync(join(root,'project.godot')))found.push('godot')
  const cargo=join(root,'Cargo.toml')
  if(existsSync(cargo)){
    // Read declarations only. Both a packaged SDK game and an outside
    // consumer of the engine workspace may bring their own player.
    const deps=readFileSync(cargo,'utf8').replace(/#.*/g,'')
    if(/(?:^\s*["']?thrum-(?:engine|app)["']?\s*(?:\.(?:workspace|path|version)\s*)?=|\bpackage\s*=\s*["']thrum-(?:engine|app)["']|^\s*\[[^\]\n]*dependencies\.(?:thrum-engine|thrum-app)\])/m.test(deps))found.push('thrum')
  }
  return found
}
export function game(root,{verifyWorlds=true}={}){
  root=resolve(root)
  const input=json(join(root,'grove.json'))
  assert(input.schema===1&&input.game?.trim()&&Object.keys(input.worlds||{}).length,'Missing game or worlds in grove.json')
  const found=detect(root)
  const engine=input.engine??(found.length===1?found[0]:null)
  assert(engines.has(engine),'Choose the game engine in grove.json. Available here: '+[...engines].join(', '))
  if(found.length&&engine!=='preview'&&!found.includes(engine))throw Error('Engine does not match the project at '+root)
  const player={...defaults,...input.player}
  for(const name of Object.keys(defaults))assert(Number.isFinite(player[name])&&player[name]>=(name==='wadingDepth'?0:.001),'Invalid player '+name)
  if(player.maxGrade!==undefined)assert(Number.isFinite(player.maxGrade)&&player.maxGrade>.01&&player.maxGrade<=4,
    'Set player.maxGrade to a rise/run ratio in (0.01,4]')
  assert(player.sprintMps>=player.walkMps&&player.radius<2&&player.eyeHeight>player.stepHeight)
  const delivery=input.delivery
  assert(delivery&&Object.keys(delivery.devices||{}).length,'Specify target device budgets in grove.json')
  const factors=engine==='thrum'?[2,4]:[2,4,8]
  assert(factors.includes(delivery.terrainSamplesPerMetre),'Unsupported ground spacing for '+engine)
  for(const k of ['maxInstances','maxPlacementKiB','maxShapes','qualityCellMetres'])
    assert(Number.isInteger(delivery[k])&&delivery[k]>0,'Invalid limit '+k)
  for(const settings of Object.values(delivery.devices))for(const k of ['meshMiB','textureMiB','uploadMiBPerFrame'])
    assert(Number.isFinite(settings[k])&&settings[k]>0,'Invalid budget '+k)
  const worlds={}
  for(const [id,path] of Object.entries(input.worlds)){
    assert(/^[a-z][a-z0-9-]+$/.test(id)&&typeof path==='string')
    const file=resolve(root,path)
    assert(!isAbsolute(path)&&!relative(root,file).startsWith('..'),'World must be in the game')
    if(verifyWorlds)assert(json(file).id===id,'World ID disagrees with '+path)
    worlds[id]=file
  }
  return {root,worlds,profile:{name:input.game,engine,intent:input.intent,player,delivery,
    ...(input.handling?{handling:input.handling}:{})}}
}
export function gamePlan(root,id,flags={},options){
  const project=game(root,options)
  const keys=id&&id!=='all'?[id]:Object.keys(project.worlds)
  assert(!(flags.trial&&flags.wild),'The authored trial and the trail-free build are separate revisions')
  return keys.map(key=>{
    const file=project.worlds[key]
    assert(file,'No world '+key+' in this game')
    const name=flags.trial?key+'-trial':flags.wild?key+'-wild':key
    return {id:name,file,root:project.root,profile:project.profile,trial:!!flags.trial,wild:!!flags.wild}
  })
}

