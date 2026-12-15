import {Euler,Quaternion} from 'three'
import {fall} from './wood.mjs'
import {rounded} from './math.mjs'

// Shared broken boles. Local +X follows the axis. The first-end centreline is
// the height datum and the midpoint is directly above the placement root.
export const boles=[{length:4.34,radius:.238},{length:2.33,radius:.148},{length:3.72,radius:.291},{length:5.1,radius:.188},
  {length:4.63,radius:.181,washed:true,fan:true},{length:2.68,radius:.113,washed:true,fan:false}]
export function windthrow(variant,level){
  const {length,radius}=boles[variant]
  const id='windthrow-'+variant
  const mesh=fall({id,start:[-length/2,0],end:[length/2,0],...boles[variant]},()=>0,level)
  const base=mesh.tags.start[1]
  mesh.name=id+'-'+level
  for(const s of mesh.parts())for(let i=1;i<s.p.length;i+=3)s.p[i]-=base
  for(const p of [mesh.tags.start,mesh.tags.end,...mesh.tags.inspect.flatMap(v=>[v.point,v.eye])])p[1]-=base
  return mesh
}

// A rigid log balances on the upper envelope of ground contacts. Find the
// pitch whose supporting samples straddle the centre, then solve the vertical
// offset. A conservative collision capsule covers the longest projection.
export function settle(p,bole,ground){
  const length=p.scale[0]*bole.length,R=bole.radius*p.scale[1]
  const a=-p.yaw,dx=Math.cos(a),dz=Math.sin(a)
  const samples=[]
  for(let i=0;i<=24;i++){
    const t=i/24,u=length*(t-.5),v=R*.34*Math.sin(4*t)
    const radius=R*(1.12-.38*t+.048*Math.sin(t*24))
    samples.push([u,v,-.1*R*t,radius])
  }
  // Preserve the actual length in all engines. Endpoints move inward
  // under pitch. Resolve the support plane at those projected positions.
  let lo=-.55,hi=.55,y,pitch
  for(let i=0;i<17;i++){
    pitch=(lo+hi)*.5
    let at=0
    const c=Math.cos(pitch),s=Math.sin(pitch)
    y=-Infinity
    for(const [u,v,w,radius] of samples){
      const offset=u*c-w*s
      const x=p.x+offset*dx-v*dz,z=p.z+offset*dz+v*dx
      const support=ground(x,z)+.74*radius-u*s-w*c
      if(support>y){y=support;at=u}
    }
    if(at>0)lo=pitch;else hi=pitch
  }
  const orient=new Quaternion().setFromEuler(new Euler(0,-a,pitch,'YZX'))
  const e=new Euler().setFromQuaternion(orient,'ZXY')
  p.tilt=[e.x,e.z];p.yaw=e.y
  p.y=rounded(y,5)
  return p
}
