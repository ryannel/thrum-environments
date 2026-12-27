// A playtest can ask to start at a landmark and visit rough areas of
// interest. Find a low-cost walk in the finished landscape. A failure is
// reported to the caller, never solved by moving a tree or grading the bank.
import assert from 'node:assert/strict'
import {read} from './read.mjs'
import {scout} from './scout.mjs'
import {lineOfSight} from './sight.mjs'

const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const offsets=[[0,-1],[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1],[0,1]]
function queue(){
  const nodes=[]
  return {
    add(point){
      let j=nodes.length
      while(j>0){
        const i=(j-1)>>1
        if(nodes[i].priority<=point.priority)break
        nodes[j]=nodes[i];j=i
      }
      nodes[j]=point
    },
    take(){
      if(!nodes.length)return
      const result=nodes[0],swap=nodes.pop()
      if(nodes.length){
        let j=0
        while(j*2+1<nodes.length){
          let i=j*2+1
          if(i+1<nodes.length&&nodes[i+1].priority<nodes[i].priority)i++
          if(nodes[i].priority>=swap.priority)break
          nodes[j]=nodes[i];j=i
        }
        nodes[j]=swap
      }
      return result
    }
  }
}

// A path can follow a contour line on a rock face with zero measured
// rise. The controller still sees a wall. Check both gradients under
// the moving foot and leave clearance for its uphill shoulder.
export function footing(height,a,b,radius,maxGrade=1,grid,admits,onSlope){
  const reach=Math.min(.126,radius*.46)
  const limit=(2*reach*maxGrade)**2
  const dx=b[0]-a[0],dz=b[1]-a[1]
  function check(t){
    const x=a[0]+t*dx,z=a[1]+t*dz
    if(admits&&!admits(x,z))return false
    const u=height(x+reach,z)-height(x-reach,z)
    const v=height(x,z+reach)-height(x,z-reach)
    const squared=u*u+v*v
    if(squared<=limit)return true
    onSlope?.(x,z,Math.sqrt(squared)/(2*reach))
    return false
  }
  if(!check(0)||!check(1))return false
  if(!grid){
    const n=Math.max(1,Math.ceil(length(a,b)/reach))
    for(let i=1;i<n;i++)if(!check(i/n))return false
    return true
  }
  // Each of the four probes moves across a triangulated heightfield.
  // Between its grid or 00–11 diagonal crossings each gradient component
  // is affine, so the maximum gradient magnitude occurs at an endpoint.
  // A uniform sampling interval can miss the corner of a steep terrace.
  const {step,origin:[l,t]}=grid
  assert(step>0&&Number.isFinite(step))
  const x=a[0]-l,z=a[1]-t
  function cross(p,d){
    const u=p/step,v=(p+d)/step
    for(let i=Math.floor(Math.min(u,v))+1;i<Math.max(u,v);i++)
      if(!check((i*step-p)/d))return false
    return true
  }
  // Depth under the foot can peak on a diagonal between the grade probes.
  return cross(x,dx)&&cross(z,dz)&&(!admits||cross(x-z,dx-dz))
    &&cross(x-reach,dx)&&cross(x+reach,dx)
    &&cross(z-reach,dz)&&cross(z+reach,dz)
    &&cross(x-z-reach,dx-dz)&&cross(x-z+reach,dx-dz)
}

// Prevent an automated walker from choosing to walk face-first into a
// thicket when a nearby clear shoulder exists. This is a graded preference,
// never a collision. A destination inside the brush can still be visited.
export function brushCost(hidden,height,eye){
  const directions=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)])
  return (x,z)=>{
    const y=height(x,z)+eye
    let pressure=hidden(x,y,z,.22,true)?3.4:0
    for(const [u,v] of directions){
      if(hidden(x+u*.44,y-.06,z+v*.44,.205,true))pressure+=.38
      else if(hidden(x+u*.91,y-.1,z+v*.91,.165,true))pressure+=.087
    }
    return pressure
  }
}

export function through({clearance,free:clear,brush,grid},height,bounds,radius,start,stops,step=.5,maxGrade=1){
  assert(Number.isFinite(radius)&&radius>0&&Number.isFinite(step)&&step>0)
  const free=(a,b,m)=>clear(a,b,m)&&footing(height,a,b,radius,maxGrade,grid)
  const [l,t,r,b]=bounds,margin=radius+.11
  const allowed=([x,z])=>x>=l+margin&&x<=r-margin&&z>=t+margin&&z<=b-margin
  assert(allowed(start)&&clearance(...start)>margin,'Unsafe starting point')
  assert(Array.isArray(stops)&&stops.length>0&&stops.length<=128)
  const points=[start]
  for(const [x,z,tolerance=1.5] of stops){
    const target=[x,z],origin=points.at(-1)
    assert(allowed(target)&&Number.isFinite(tolerance)&&tolerance>=step*.72,'Stop must be reachable inside play bounds')
    const open=queue(),seen=new Map()
    const first={p:origin,i:0,j:0,cost:0,priority:0,h:height(...origin)}
    open.add(first);seen.set('0/0',first)
    let goal
    for(let n=0;n<200000;n++){
      const q=open.take()
      if(!q)break
      if(seen.get(q.i+'/'+q.j)!==q)continue
      if(length(q.p,target)<=tolerance){goal=q;break}
      for(const [u,v] of offsets){
        const i=q.i+u,j=q.j+v,key=i+'/'+j
        const p=[origin[0]+step*i,origin[1]+step*j]
        if(!allowed(p))continue
        const last=seen.get(key),dist=step*Math.hypot(u,v)
        if(last&&last.cost<=q.cost+dist)continue
        const gap=clearance(...p)
        if(gap<margin)continue
        const h=height(...p),slope=Math.abs(q.h-h)/dist
        const bend=q.back?Math.hypot(q.i-q.back.i-u,q.j-q.back.j-v):0
        const cost=q.cost+dist*(1+.19/(gap*gap+.07)+2*slope*slope+.13*bend+(brush?.(...p)??0))
        if(slope>maxGrade||last&&last.cost<=cost||!free(q.p,p,margin))continue
        const item={i,j,p,h,cost,priority:cost+length(p,target),back:q}
        seen.set(key,item);open.add(item)
      }
    }
    assert(goal,'No traversable route near '+target.join(', ')+' inside the play area')
    const path=[]
    for(;goal.back;goal=goal.back)path.push(goal.p)
    points.push(...path.reverse())
  }
  assert(points.length>1,'Choose a longer walk')
  // Smooth without shaving obstacle corners or teleporting through slopes.
  for(let n=0;n<13;n++){
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],p=points[i],b=points[i+1]
      const q=p.map((v,k)=>.41*v+.295*(a[k]+b[k]))
      if(length(q,a)<.12||length(q,b)<.12)continue
      if(brush&&brush(...q)>brush(...p)+.12)continue
      if(free(a,q,margin)&&free(q,b,margin))points[i]=q
    }
  }
  let metres=0,gap=Infinity
  for(let i=1;i<points.length;i++){
    assert(free(points[i-1],points[i],margin))
    metres+=length(points[i-1],points[i])
    gap=Math.min(gap,clearance(...points[i]))
  }
  return {points,metres,gap}
}

export function trek(products,id,bounds,opening,stops){
  return navigatorFor(products,id,bounds)(opening,stops)
}

export function navigatorFor(products,id,bounds){
  const s=read(products,id,[0,0,0,0],{rootFilter:()=>false})
  const {world,layout,game,stream}=s.scene
  const hidden=lineOfSight({dir:s.kit,registry:s.registry,models:s.models},s.area,stream.names,
    {layout,page:s.detail.page})
  const test=scout(world,layout,{height:s.ground,page:s.detail.page},world.seed,game.player,hidden)
  test.grid={origin:world.grid.origin,step:s.scene.ground.step}
  const brush=brushCost(hidden,s.ground,game.player.eyeHeight)
  const {free}=test,{river}=world,{wadingDepth,stepHeight}=game.player
  // Give dry ground a preference, while allowing a river to be crossed
  // anywhere the actual controller can wade. Leave a small sampling margin.
  const wade=Math.max(0,wadingDepth-.019)
  test.free=(a,b,m)=>free(a,b,m,true,wade,Math.min(.098,stepHeight))
  test.brush=(x,z)=>brush(x,z)+(river.enabled===false?0:Math.max(0,(river.datum??0)-z*river.fall-s.ground(x,z))*.87)
  return (opening,stops)=>{
    const [x,,z]=opening.eye
    return through(test,s.ground,bounds,game.player.radius,[x,z],stops,.5,.995*(game.player.maxGrade??1))
  }
}
