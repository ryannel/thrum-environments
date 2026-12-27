// A retaining wall has horizontal courses, including across a turn. Begin
// at the highest point behind each span and step down in whole courses.
// Piers join consecutive coping levels and hide the edges of the panels.
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {clearance,pose} from './support.mjs'

function crest({step,height,datum=0},highest){
  return datum+step*Math.ceil((highest+height-datum)/step-1e-8)
}
function pier(post,half,width){
  const [x,z]=post.center,angle=post.yaw*Math.PI/180
  return {x,z,u:Math.cos(angle),v:Math.sin(angle),half,width}
}
function panel(a,b,width){
  const [x,z]=a.center,[s,t]=b.center,run=Math.hypot(s-x,t-z)
  return {x:(x+s)/2,z:(z+t)/2,u:(s-x)/run,v:(t-z)/run,half:run/2,width}
}
function support(id,bed,footprint,height,top){
  const bottom=top-height,seat=bed.min-bottom
  assert(seat>=.01-1e-6,id+' has an exposed base. Use a taller module (at least '+
    (Math.ceil((top-bed.min+.01)*100)/100)+' m), reduce the height or shorten the spacing.')
  return {footprint,height,top,seat,burial:bed.max-bottom,exposure:top-bed.max,samples:bed.samples,maxError:0}
}

export function seatWall(f,poles,face,ground,grid,resolution){
  const {posts,spans,wall,scale}=f
  const scan=foot=>clearance(grid,resolution,ground,foot)
  const piers=posts.map((p,i)=>{
    const {half,width}=poles[i]
    const footprint=pier(p,half,width)
    return {footprint,bed:scan(footprint),top:-Infinity}
  })
  const panels=spans.map(([a,b],i)=>{
    const id=f.id+'--panel-'+i
    const {key,model,shape:profile}=face(i)
    const [length,h,d]=profile.size,k=wall.scale??1,side=d*k/2
    assert(length>0&&h>0&&side>0&&[a,b].every(j=>side<=Math.min(poles[j].half,poles[j].width)+.0001),
      id+' needs a wall panel along X with depth within the width of each pier')
    const footprint=panel(posts[a],posts[b],side)
    const bed=scan(footprint)
    const top=crest(wall,Math.max(bed.max,piers[a].bed.max,piers[b].bed.max))
    for(const j of [a,b])piers[j].top=Math.max(piers[j].top,top)
    const state=support(id,bed,footprint,h*k,top)
    const {x,z,u,v}=footprint,[cx,cy,cz]=profile.centre
    const transform=new Matrix4().makeRotationY(-Math.atan2(v,u))
      .scale(new Vector3(2*footprint.half/length,k,k)).setPosition(x,top-h*k/2,z)
      .multiply(new Matrix4().makeTranslation(-cx,-cy,-cz))
    return {...pose(id,key,model,transform),line:f.id,kind:'panel',body:f.bodies[i].id,
      ends:[posts[a].id,posts[b].id],sockets:[[cx-length/2,cy+h/2,cz],[cx+length/2,cy+h/2,cz]],support:state}
  })
  const uprights=posts.map((p,i)=>{
    const {height,key,model}=poles[i]
    const {footprint,bed,top:rise}=piers[i],top=rise+(wall.cap??.08)
    const state=support(p.id,bed,footprint,height,top)
    const {x,z}=footprint
    const transform=new Matrix4().makeRotationY(-p.yaw*Math.PI/180).scale(new Vector3(scale,scale,scale))
      .setPosition(x,top-height,z)
    return {...pose(p.id,key,model,transform),line:f.id,kind:'post',station:p.station,
      level:ground(x,z),support:state}
  })
  return [...uprights,...panels]
}

// Recover each crest from the final ground and the transformed ends.
// A positive seat at every corner alone would miss a hollow inside a
// long section. Include the interior vertices and all diagonal crossings.
export function verifyWall(f,placed,ground,grid,resolution){
  const rows=new Map(placed.map(p=>[p.id,p]))
  const report={id:f.id,posts:f.posts.length,spans:f.spans.length,panels:f.spans.length,rails:0,
    maxError:0,maxBurial:0,minSeat:Infinity,minExposure:Infinity,samples:0}
  function read(id,kind){
    const p=rows.get(id)
    assert(p?.kind===kind&&p.line===f.id,'Missing wall '+kind+' '+id)
    const [a,b,c]=p.cooked
    assert(Math.abs(a[1])+Math.abs(b[0])+Math.abs(b[2])+Math.abs(c[1])<1e-6&&b[1]>0,'Wall must stay upright '+id)
    return p
  }
  function check(p,bed,top,delta){
    const bottom=p.cooked[3][1],seat=bed.min-bottom
    const error=Math.max(delta,Math.abs(top-bottom-p.support.height),Math.abs(top-p.support.top))
    assert(error<=.001,'Misplaced wall module '+p.id)
    assert(seat>=.009999,'Exposed wall base '+p.id)
    report.maxError=Math.max(error,report.maxError)
    report.minSeat=Math.min(seat,report.minSeat)
    report.maxBurial=Math.max(bed.max-bottom,report.maxBurial)
    report.minExposure=Math.min(top-bed.max,report.minExposure)
    report.samples+=bed.samples
  }
  const beds=f.posts.map(post=>{
    const p=read(post.id,'post'),{half,width}=p.support.footprint
    return clearance(grid,resolution,ground,pier(post,half,width))
  })
  const levels=f.posts.map(()=>-Infinity)
  for(const [i,[a,b]] of f.spans.entries()){
    const p=read(f.id+'--panel-'+i,'panel')
    assert.equal(p.body,f.bodies[i].id)
    const foot=panel(f.posts[a],f.posts[b],p.support.footprint.width)
    const bed=clearance(grid,resolution,ground,foot)
    const top=crest(f.wall,Math.max(bed.max,beds[a].max,beds[b].max))
    const matrix=new Matrix4().fromArray(p.cooked.flat())
    let delta=0
    for(const [j,end] of [a,b].entries()){
      const {center:[x,z]}=f.posts[end]
      const v=new Vector3(...p.sockets[j]).applyMatrix4(matrix)
      delta=Math.max(delta,Math.hypot(v.x-x,v.y-top,v.z-z))
      levels[end]=Math.max(levels[end],top)
    }
    check(p,bed,top,delta)
  }
  for(const [i,{id,center:[x,z]}] of f.posts.entries()){
    const p=rows.get(id),at=p.cooked[3]
    check(p,beds[i],levels[i]+(f.wall.cap??.08),Math.hypot(at[0]-x,at[2]-z))
  }
  assert.equal(placed.length,report.posts+report.panels,'Unexpected wall placements '+f.id)
  return report
}
