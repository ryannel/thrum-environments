// A game owns the wall line and the approach to a door. Keep both in the
// same local XZ frame from the first survey through player collision.
import assert from 'node:assert/strict'

const finite=Number.isFinite
const sides={'+x':[1,0],'-x':[-1,0],'+z':[0,1],'-z':[0,-1]}
export const bearingMargin=Math.SQRT2
const wallRadius=.075
export function localXZ(f,x,z){
  const u=x-f.center[0],v=z-f.center[1]
  return [u*f.cos+v*f.sin,v*f.cos-u*f.sin]
}
export function worldXZ(f,u,v){
  return [f.center[0]+u*f.cos-v*f.sin,f.center[1]+u*f.sin+v*f.cos]
}
function corners([u,v],[w,d]){
  return [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]
}
function rectDistance(u,v,[w,d]){
  const x=Math.abs(u)-w/2,z=Math.abs(v)-d/2
  return Math.hypot(Math.max(0,x),Math.max(0,z))+Math.min(0,Math.max(x,z))
}
export function foundationDistance(f,x,z){
  const [u,v]=localXZ(f,x,z)
  const a=f.apron,body=rectDistance(u,v,f.size)
  return a?Math.min(body,rectDistance(u-a.center[0],v-a.center[1],a.size)):body
}
export function foundation(f,inside){
  const {id,asset,entry,size,scale=1,yaw=0,feather=3}=f
  assert(typeof asset==='string'&&/\.glb$/i.test(asset),id+' needs a game-local GLB asset')
  assert(inside(f.center)&&Array.isArray(size)&&size.length===2&&size.every(v=>finite(v)&&v>=.3&&v<=48),
    id+' needs a centre and a wall footprint of 0.3–48 m per side')
  assert(finite(scale)&&scale>0&&finite(yaw)&&feather>=1&&
    (f.elevation===undefined||finite(f.elevation)),id+' needs a positive scale, finite angle and level, and feather ≥ 1 m')
  const radians=yaw*Math.PI/180
  const site={...f,cos:Math.cos(radians),sin:Math.sin(radians),scale,feather}
  const [w,d]=size
  if(entry!==undefined){
    assert(entry&&Object.hasOwn(sides,entry.side)&&Object.keys(entry).every(k=>['side','width','depth','offset'].includes(k)),
      id+' entry takes side (+x, -x, +z or -z), width, depth and optional offset')
    const [dx,dz]=sides[entry.side],{width,depth,offset=0}=entry
    assert(finite(width)&&finite(depth)&&finite(offset)&&width>0&&depth>=.5&&depth<=16&&
      Math.abs(offset)+width/2<=(dx?d:w)/2-2*wallRadius,id+' entry must fit between the corners and be 0.5–16 m deep')
    const center=dx?[dx*(w+depth)/2,offset]:[offset,dz*(d+depth)/2]
    site.apron={center,size:dx?[depth,width]:[width,depth],dx,dz,offset}
  }
  const apron=site.apron
  site.rectangles=[corners([0,0],size),...(apron?[corners(apron.center,apron.size)]:[])]
    .map(points=>points.map(([u,v])=>worldXZ(site,u,v)))
  assert(site.rectangles.flat().every(inside),id+' foundation or entry is outside the survey')
  site.reach=Math.max(...site.rectangles.flat().map(([x,z])=>Math.hypot(x-f.center[0],z-f.center[1])))+bearingMargin
  return site
}

// Walls are the same swept cylinders as fallen timber. Split the entry
// wall at the jambs and offset each end cap away from the opening.
export function wallBodies(f){
  const [w,d]=f.size,bodies=[]
  for(const [side,[dx,dz]] of Object.entries(sides)){
    const point=k=>dx?worldXZ(f,dx*w/2,k):worldXZ(f,k,dz*d/2)
    const half=(dx?d:w)/2
    function wall(a,b){
      // The collision reader loads one neighbouring page. Keep each span
      // within a minimum 24 m page, including its clearance search.
      const count=Math.ceil((b-a)/20)
      for(let i=0;i<count;i++){
        const [x,z]=point(a+(b-a)*i/count),[endX,endZ]=point(a+(b-a)*(i+1)/count)
        bodies.push({x,z,endX,endZ,id:'wall/'+f.id+'/'+bodies.length,owner:f.id,asset:'wall',radius:wallRadius})
      }
    }
    if(side===f.entry?.side){
      const {offset=0,width}=f.entry
      wall(-half,offset-width/2-wallRadius)
      wall(offset+width/2+wallRadius,half)
    }else wall(-half,half)
  }
  return bodies
}

// A structure sits on the level survey. Independently sample the actual
// triangles delivered to the game under each corner, jamb and threshold.
export function bearing(f,ground,level){
  const points=f.rectangles.flat()
  const checks=points.map(([x,z])=>({x,z,delta:ground(x,z)-level}))
  const maxError=Math.max(...checks.map(p=>Math.abs(p.delta)))
  assert(maxError<=.001,f.id+' foundation differs from the delivered ground by '+maxError+' m')
  return {checks,maxError}
}
