// Local art direction taps existing ranked candidates. Nothing references
// the observer, a scripted camera or the position of a player.
import assert from 'node:assert/strict'
import {join,dirname} from 'node:path'
import {existsSync,readdirSync} from 'node:fs'
import {clamp,mix} from './math.mjs'
import {json} from './files.mjs'
import {families} from './recipe.mjs'
import {local} from './project.mjs'

const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
// Surveys validate family names while the selected species modules are
// still unloaded. Only count files that could be loaded by game-species.
export function zoneSpecies(root){
  if(!root)return
  const dir=local(root,'world/species')
  if(!existsSync(dir))return
  return new Set(readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()&&/^[a-z][a-z0-9]{1,62}\.mjs$/.test(e.name))
    .map(e=>e.name.slice(0,-4)))
}
export function validateZone(z,localSpecies){
  assert(/^[a-z][a-z0-9-]{1,63}$/.test(z.id),'Give the zone a stable ID')
  assert(Number.isFinite(z.radius)&&z.radius>0&&(point(z.center)!==(Array.isArray(z.path)&&z.path.length>1&&z.path.every(point))),'Expected a circle or a stroke in metres')
  assert(z.feather==null||Number.isFinite(z.feather)&&z.feather>=0&&z.feather<=z.radius,'Feather must fit the radius')
  assert(z.maturity==null||Number.isFinite(z.maturity)&&z.maturity>=0&&z.maturity<=1,'Maturity is 0–1')
  for(const [kind,v] of Object.entries(z.density??{})){
    assert(kind==='all'||Object.hasOwn(families,kind)||localSpecies?.has(kind),'Unknown family in zone '+kind)
    assert(Number.isFinite(v)&&v>=0&&v<=12,'Density multiplier is 0–12')
  }
  assert(z.maturity!=null||Object.keys(z.density??{}).length,'No age or density control')
  return z
}
export function zonesFor(config,spec,root){
  const dir=join(dirname(config),spec.id+'.zones')
  const rows=[...(spec.zones??[])]
  if(existsSync(dir))for(const name of readdirSync(dir).sort()){
    if(!name.endsWith('.json'))continue
    const row=json(join(dir,name))
    assert(row.id+'.json'===name,'Zone ID must match its filename')
    rows.push(row)
  }
  assert(new Set(rows.map(z=>z.id)).size===rows.length,'Two art zones share an ID')
  const localSpecies=rows.length?zoneSpecies(root):undefined
  return rows.map(z=>validateZone(z,localSpecies))
}
function segments(points,r){
  const result=[]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i],dx=a-x,dz=b-z
    result.push({x,z,dx,dz,den:1/(dx*dx+dz*dz||1),minX:Math.min(x,a)-r,maxX:Math.max(x,a)+r,minZ:Math.min(z,b)-r,maxZ:Math.max(z,b)+r})
  }
  return result
}
function weight(zone,x,z){
  const {radius,edge,spans}=zone
  let d=radius*radius
  for(const s of spans){
    if(x<s.minX||x>s.maxX||z<s.minZ||z>s.maxZ)continue
    const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.den)
    d=Math.min(d,(a-s.dx*t)**2+(b-s.dz*t)**2)
  }
  if(d>=radius*radius)return 0
  if(d<=edge*edge)return 1
  const t=(radius-Math.sqrt(d))/(radius-edge)
  return t*t*(3-2*t)
}
export function artDirection(zones=[]){
  const layers=zones.map(z=>validateZone(z)).map(z=>({...z,edge:z.radius-(z.feather??z.radius*.4),
    spans:segments(z.path??[z.center,z.center],z.radius)}))
  return {
    density(kind,x,z){
      let gain=1
      for(const row of layers){
        const scale=row.density?.[kind]??row.density?.all
        if(scale!=null)gain*=mix(1,scale,weight(row,x,z))
      }
      return gain
    },
    maturity(v,x,z){
      for(const row of layers)if(row.maturity!=null)v=mix(v,row.maturity,weight(row,x,z))
      return v
    }
  }
}
