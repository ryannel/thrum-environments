// The terrain remains the game's walking surface. Sink upright posts to
// the lowest point of their bearing box and pitch each rail between them.
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {traverse} from './path-profile.mjs'

// Extrema of a plane over triangular ground occur at a rectangle corner,
// a grid vertex in the rectangle or an edge crossing (including diagonals).
// The orientation is given by the unit vector u,v. The reference elevation
// may vary linearly along the rectangle's long axis.
export function clearance(grid,resolution,ground,{x,z,u,v,half,width,level=0,grade=0}){
  const [ox,oz]=grid.origin
  const dx=Math.abs(u)*half+Math.abs(v)*width,dz=Math.abs(v)*half+Math.abs(u)*width
  const corners=[[-half,-width],[half,-width],[half,width],[-half,width]]
    .map(([a,b])=>[x+a*u-b*v,z+a*v+b*u])
  const state={min:Infinity,max:-Infinity,samples:0}
  function visit(a,b){
    const along=(a-x)*u+(b-z)*v
    const d=ground(a,b)-(level+along*grade)
    if(d<state.min)state.min=d
    if(d>state.max)state.max=d
    state.samples++
  }
  for(let i=0;i<4;i++)traverse(grid,corners[i],corners[(i+1)%4],visit,resolution)
  for(let j=Math.ceil((z-dz-oz)*resolution);j<=(z+dz-oz)*resolution;j++){
    const b=oz+j/resolution
    for(let i=Math.ceil((x-dx-ox)*resolution);i<=(x+dx-ox)*resolution;i++){
      const a=ox+i/resolution
      if(Math.abs((a-x)*u+(b-z)*v)<=half&&Math.abs((b-z)*u-(a-x)*v)<=width)visit(a,b)
    }
  }
  assert(Number.isFinite(state.max)&&Number.isFinite(state.min),'Invalid support surface')
  return state
}

function columns(matrix){
  return [0,4,8,12].map(i=>matrix.elements.slice(i,i+4))
}

// The importer has centred each model on its lowest vertices. Rails use
// the centre of the complete section instead, even with asymmetric bevels.
function measure(model){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  let baseX=0,baseZ=0,radius=0
  for(const {attributes:{POSITION:p},indices} of model.geometry)for(const i of new Set(indices)){
    const x=p[3*i],y=p[3*i+1],z=p[3*i+2]
    radius=Math.max(radius,Math.hypot(x,z))
    if(y<=.0001){
      baseX=Math.max(baseX,Math.abs(x))
      baseZ=Math.max(baseZ,Math.abs(z))
    }
    for(let j=0;j<3;j++){
      lo[j]=Math.min(lo[j],p[3*i+j])
      hi[j]=Math.max(hi[j],p[3*i+j])
    }
  }
  return {radius,baseX,baseZ,size:hi.map((n,i)=>n-lo[i]),centre:hi.map((n,i)=>(n+lo[i])/2)}
}
function pose(id,asset,model,transform){
  const cooked=columns(transform)
  const [x,y,z]=model.pivot
  const matrix=columns(transform.multiply(new Matrix4().makeTranslation(-x,-y,-z)))
  return {id,asset,cooked,matrix,at:cooked[3].slice(0,3)}
}

export function seatLine(f,assets,models,ground,grid,resolution=1){
  const {id,scale,radius,rail,posts,spans}=f
  const pole=models.get(assets.post),shape=measure(pole)
  const half=shape.baseX*scale,width=shape.baseZ*scale,height=shape.size[1]*scale
  assert(half>0&&width>0&&height>0,id+' needs a post with a flat base')
  assert(Math.max(shape.radius*scale,Math.hypot(half,width))<=radius+.0001,
    id+' post extends outside its radius. Increase radius or reduce scale.')
  const placements=[],levels=[]
  for(const p of posts){
    const [x,z]=p.center,angle=p.yaw*Math.PI/180
    const footprint={x,z,u:Math.cos(angle),v:Math.sin(angle),half,width}
    const bed=clearance(grid,resolution,ground,footprint)
    const level=ground(x,z),bottom=bed.min-.01,burial=bed.max-bottom
    assert(burial<height,p.id+' disappears into the slope. Move the line or use taller posts.')
    const transform=new Matrix4().makeRotationY(-angle).scale(new Vector3(scale,scale,scale)).setPosition(x,bottom,z)
    levels.push({level,top:bottom+height})
    placements.push({...pose(p.id,assets.post,pole,transform),line:id,kind:'post',station:p.station,level,
      support:{footprint,burial,samples:bed.samples,maxError:Math.max(0,bottom-bed.min)}})
  }
  if(!rail)return placements
  const beam=models.get(assets.rail),profile=measure(beam)
  const [length,h,d]=profile.size,k=rail.scale??1,thickness=h*k/2,side=d*k/2
  assert(length>0&&thickness>0&&side>0&&side<=radius,id+' rail needs length, height and a depth within the post diameter')
  for(const [index,[a,b]] of spans.entries()){
    const [ax,az]=posts[a].center,[bx,bz]=posts[b].center
    const dx=bx-ax,dz=bz-az,dy=levels[b].level-levels[a].level
    const run=Math.hypot(dx,dz),span=Math.hypot(run,dy),angle=Math.atan2(dz,dx),pitch=Math.atan2(dy,run)
    const x=(ax+bx)/2,z=(az+bz)/2,depth=thickness*span/run
    const level=(levels[a].level+levels[b].level)/2
    const footprint={x,z,u:dx/run,v:dz/run,half:run/2+thickness*Math.abs(dy)/span,width:side,level,grade:dy/run}
    assert(Math.hypot(footprint.half-run/2,side)<=radius+.0001,id+' rail ends extend outside the post radius')
    const bed=clearance(grid,resolution,ground,footprint)
    for(const [tier,raise] of rail.heights.entries()){
      const name=id+'--rail-'+index+'-'+tier
      const gap=raise-depth-bed.max
      assert(gap>=0,name+' cuts the ground. Raise the rail or shorten the spacing.')
      assert([a,b].every(i=>levels[i].level+raise+depth<=levels[i].top),
        name+' rises above its support. Lower the rail or use taller posts.')
      assert(!tier||raise-rail.heights[tier-1]>=2*depth,name+' overlaps the rail below it')
      const [cx,cy,cz]=profile.centre
      const transform=new Matrix4().makeRotationY(-angle).multiply(new Matrix4().makeRotationZ(pitch))
        .scale(new Vector3(span/length,k,k)).setPosition(x,level+raise,z)
        .multiply(new Matrix4().makeTranslation(-cx,-cy,-cz))
      placements.push({...pose(name,assets.rail,beam,transform),line:id,kind:'rail',ends:[posts[a].id,posts[b].id],
        sockets:[[cx-length/2,cy,cz],[cx+length/2,cy,cz]],
        support:{footprint,gap,base:raise-depth,samples:bed.samples}})
    }
  }
  return placements
}

// Independently check the transforms read back from the site against the
// final terrain pages. A drawn span must meet the specified pair of posts.
export function verifyLine(f,placed,ground,grid,resolution){
  const rows=new Map(placed.map(p=>[p.id,p]))
  const report={id:f.id,posts:f.posts.length,spans:f.spans.length,rails:0,maxError:0,maxBurial:0,samples:0}
  const tolerance=.001
  for(const post of f.posts){
    const p=rows.get(post.id)
    assert(p?.kind==='post'&&p.line===f.id,'Missing post '+post.id)
    rows.delete(post.id)
    const [x,z]=post.center,[a,b,c,t]=p.cooked
    assert(Math.abs(a[1])+Math.abs(b[0])+Math.abs(b[2])+Math.abs(c[1])<1e-6&&b[1]>0,'Post must stay upright '+post.id)
    const bed=clearance(grid,resolution,ground,p.support.footprint)
    const delta=Math.max(Math.hypot(x-t[0],z-t[2]),Math.abs(bed.min-.01-t[1]))
    assert(delta<=tolerance,'Misplaced or floating post '+post.id)
    report.maxError=Math.max(report.maxError,delta)
    report.maxBurial=Math.max(report.maxBurial,bed.max-t[1])
    report.samples+=bed.samples
  }
  for(const [index,ends] of f.spans.entries())for(const [tier,h] of f.rail.heights.entries()){
    const id=f.id+'--rail-'+index+'-'+tier,p=rows.get(id)
    assert(p?.kind==='rail'&&p.line===f.id,'Missing rail '+id)
    rows.delete(id)
    const matrix=new Matrix4().fromArray(p.cooked.flat())
    for(let i=0;i<2;i++){
      const {center:[x,z]}=f.posts[ends[i]]
      const v=new Vector3(...p.sockets[i]).applyMatrix4(matrix)
      const delta=Math.hypot(v.x-x,v.y-ground(x,z)-h,v.z-z)
      assert(delta<=tolerance,'Unseated rail '+id)
      report.maxError=Math.max(report.maxError,delta)
    }
    const bed=clearance(grid,resolution,ground,p.support.footprint)
    const gap=p.support.base-bed.max
    assert(gap>=0,'Rail meets terrain '+id)
    report.minClearance=Math.min(gap,report.minClearance??Infinity)
    report.samples+=bed.samples
    report.rails++
  }
  assert.equal(placed.length,report.posts+report.rails,'Unexpected line placements '+f.id)
  return report
}
