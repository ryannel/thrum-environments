import assert from 'node:assert/strict'
import {Matrix4} from 'three'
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
export function modules(keys,models){
  const series=Array.isArray(keys)?keys:[keys]
  const parts=new Map()
  for(const key of series)if(!parts.has(key)){
    const model=models.get(key)
    parts.set(key,{key,model,shape:measure(model)})
  }
  return i=>parts.get(series[i%series.length])
}
export function pose(id,asset,model,transform){
  const cooked=columns(transform)
  const [x,y,z]=model.pivot
  const matrix=columns(transform.multiply(new Matrix4().makeTranslation(-x,-y,-z)))
  return {id,asset,cooked,matrix,at:cooked[3].slice(0,3)}
}
