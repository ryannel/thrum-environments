// Deterministic multi-angle, bare-wood collar, and part-of-interest macro
// inspection renderer for procedural assets. Reads model.tags.inspect cameras
// (plus automatic multi-elevation whole views and foliage-stripped wood views)
// so reviewers inspect every seam, grain transition, petiole, and organ close up.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {describe} from './gltf.mjs'
import {clamp,point} from './math.mjs'
import {project,fragmentation} from './outline.mjs'

async function loadTextures(dir,models){
  const cache={}
  for(const model of models){
    for(const surf of model.parts()){
      const {base,mask}=describe(surf.material)
      if(!base||cache[base])continue
      const raw=await sharp(join(dir,base)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
      cache[base]={data:raw.data,w:raw.info.width,h:raw.info.height,mask:!!mask}
    }
  }
  return cache
}

export function modelBounds(model){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  for(const s of model.parts()){
    for(let i=0;i<s.p.length;i+=3){
      for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],s.p[i+k]);hi[k]=Math.max(hi[k],s.p[i+k])}
    }
  }
  const center=[(lo[0]+hi[0])*.5,(lo[1]+hi[1])*.5,(lo[2]+hi[2])*.5]
  const span=Math.max(.12,hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])
  return {lo,hi,center,span}
}

// Perspective software rasterizer with Lambert + rim lighting, z-buffer and cutout alpha.
export function renderView(model,textures,camPos,target,fovDeg,W=512,H=512,{bg=[214,224,234],onlyMaterials=null,excludeCutouts=false}={}){
  const buf=Buffer.alloc(W*H*3)
  for(let y=0;y<H;y++){
    const g=y/H
    const r=Math.round(bg[0]*(1-.14*g)),gr=Math.round(bg[1]*(1-.12*g)),b=Math.round(bg[2]*(1-.08*g))
    for(let x=0;x<W;x++){const i=(y*W+x)*3;buf[i]=r;buf[i+1]=gr;buf[i+2]=b}
  }
  const zbuf=new Float32Array(W*H).fill(Infinity)
  const eye=point(...camPos),at=point(...target)
  const fwd=at.clone().sub(eye).normalize()
  let right=point().crossVectors(fwd,point(0,1,0))
  if(right.lengthSq()<1e-5)right=point().crossVectors(fwd,point(1,0,0))
  right.normalize()
  const up=point().crossVectors(right,fwd).normalize()
  const f=(H*.5)/Math.tan((fovDeg*Math.PI)/360)
  const sun=point(.62,.72,.48).normalize()

  for(const s of model.parts()){
    const desc=describe(s.material)
    if(excludeCutouts&&desc.mask)continue
    if(onlyMaterials&&!onlyMaterials.includes(s.material))continue
    const tex=desc.base?textures[desc.base]:null
    const nV=s.count
    const px=new Float32Array(nV),py=new Float32Array(nV),pz=new Float32Array(nV)
    for(let i=0;i<nV;i++){
      const dx=s.p[3*i]-eye.x,dy=s.p[3*i+1]-eye.y,dz=s.p[3*i+2]-eye.z
      const cz=dx*fwd.x+dy*fwd.y+dz*fwd.z
      pz[i]=cz
      if(cz>.005){
        px[i]=W*.5+((dx*right.x+dy*right.y+dz*right.z)/cz)*f
        py[i]=H*.5-((dx*up.x+dy*up.y+dz*up.z)/cz)*f
      }
    }
    for(let t=0;t<s.i.length;t+=3){
      const ia=s.i[t],ib=s.i[t+1],ic=s.i[t+2]
      const za=pz[ia],zb=pz[ib],zc=pz[ic]
      if(za<=.008||zb<=.008||zc<=.008)continue
      const ax=px[ia],ay=py[ia],bx=px[ib],by=py[ib],cx=px[ic],cy=py[ic]
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)))
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)))
      const den=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
      if(Math.abs(den)<1e-4)continue
      const iz0=1/za,iz1=1/zb,iz2=1/zc
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const w1=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/den
        const w2=((y+.5-ay)*(bx-ax)-(x+.5-ax)*(by-ay))/den
        const w0=1-w1-w2
        if(w0<0||w1<0||w2<0)continue
        const depth=1/(w0*iz0+w1*iz1+w2*iz2)
        const idx=y*W+x
        if(depth>=zbuf[idx])continue
        const b0=w0*iz0*depth,b1=w1*iz1*depth,b2=w2*iz2*depth
        let tr=255,tg=255,tb=255
        if(tex){
          const u=b0*s.uv[2*ia]+b1*s.uv[2*ib]+b2*s.uv[2*ic]
          const v=b0*s.uv[2*ia+1]+b1*s.uv[2*ib+1]+b2*s.uv[2*ic+1]
          const tx=((Math.floor(u*tex.w)%tex.w)+tex.w)%tex.w
          const ty=((Math.floor(v*tex.h)%tex.h)+tex.h)%tex.h
          const o=(ty*tex.w+tx)*4
          if(tex.mask&&tex.data[o+3]<128)continue
          tr=tex.data[o];tg=tex.data[o+1];tb=tex.data[o+2]
        }
        zbuf[idx]=depth
        const nx=b0*s.n[3*ia]+b1*s.n[3*ib]+b2*s.n[3*ic]
        const ny=b0*s.n[3*ia+1]+b1*s.n[3*ib+1]+b2*s.n[3*ic+1]
        const nz=b0*s.n[3*ia+2]+b1*s.n[3*ib+2]+b2*s.n[3*ic+2]
        const nl=Math.hypot(nx,ny,nz)||1
        let ndotl=(nx*sun.x+ny*sun.y+nz*sun.z)/nl
        if(tex?.mask&&ndotl<0)ndotl=-ndotl*.72
        const light=.34+.66*Math.max(0,ndotl)+.12*Math.max(0,ny/nl)
        const cr=(b0*s.c[4*ia]+b1*s.c[4*ib]+b2*s.c[4*ic])/255
        const cg=(b0*s.c[4*ia+1]+b1*s.c[4*ib+1]+b2*s.c[4*ic+1])/255
        const cb=(b0*s.c[4*ia+2]+b1*s.c[4*ib+2]+b2*s.c[4*ic+2])/255
        const p3=idx*3
        buf[p3]=clamp(Math.round(tr*cr*light),0,255)
        buf[p3+1]=clamp(Math.round(tg*cg*light),0,255)
        buf[p3+2]=clamp(Math.round(tb*cb*light),0,255)
      }
    }
  }
  return buf
}

// Compute silhouette-island fragmentation across multi-elevation views to catch
// floating blossoms, disconnected petals, or unattached sprigs automatically.
export async function checkContinuity(model,textureDir){
  const parts=model.parts().map(p=>p.buffers())
  const images=new Map()
  for(const p of parts){
    const {base,mask}=describe(p.material)
    if(!mask||!base||images.has(p.material))continue
    images.set(p.material,await sharp(join(textureDir,base)).extractChannel(3).raw().toBuffer({resolveWithObject:true}))
  }
  const {center,span}=modelBounds(model)
  const frame={center,span:span*1.12}
  const views=[[0,0],[90,0],[45,28],[135,-24]]
  let worstDetached=0,worstIslands=0
  for(const angle of views){
    const cover=project(parts,images,frame,angle,96,4)
    const f=fragmentation(cover,4)
    worstDetached=Math.max(worstDetached,f.detached??0)
    worstIslands=Math.max(worstIslands,f.islands)
  }
  return {worstDetached,worstIslands}
}

export async function composeSheet(panels,cols,pw,ph,file){
  const rows=Math.ceil(panels.length/cols),W=cols*pw,H=rows*ph
  const out=Buffer.alloc(W*H*3,220)
  for(let idx=0;idx<panels.length;idx++){
    const col=idx%cols,row=Math.floor(idx/cols),p=panels[idx]
    for(let y=0;y<ph;y++)p.copy(out,((row*ph+y)*W+col*pw)*3,y*pw*3,(y+1)*pw*3)
  }
  await sharp(out,{raw:{width:W,height:H,channels:3}}).png().toFile(file)
}

// Render a 6-panel inspection sheet for one model:
//   [0] side full, [1] elevated 3/4 full, [2] underside/low angle,
//   [3..5] the model's named tags.inspect close-up parts (with bare-wood toggle if tagged).
export async function inspectModelSheet(model,textureDir,outFile,panelSize=512){
  mkdirSync(join(outFile,'..'),{recursive:true})
  const textures=await loadTextures(textureDir,[model])
  const {center,span}=modelBounds(model)
  const dist=span*1.48
  const panels=[
    renderView(model,textures,[center[0],center[1],center[2]+dist],center,44,panelSize,panelSize),
    renderView(model,textures,[center[0]+dist*.72,center[1]+dist*.52,center[2]+dist*.72],center,44,panelSize,panelSize),
    renderView(model,textures,[center[0]-dist*.55,Math.max(.04,center[1]-dist*.35),center[2]+dist*.72],center,44,panelSize,panelSize)
  ]
  const inspect=model.tags?.inspect??[]
  for(const cam of inspect.slice(0,3)){
    const eye=cam.eye??[cam.point[0]+cam.width*1.3,cam.point[1]+cam.width*.25,cam.point[2]+cam.width*1.3]
    const fov=cam.fov??36
    panels.push(renderView(model,textures,eye,cam.point,fov,panelSize,panelSize,{
      excludeCutouts:!!cam.bareWood,bg:cam.bareWood?[232,236,240]:[214,224,234]
    }))
  }
  await composeSheet(panels,3,panelSize,panelSize,outFile)
  const continuity=await checkContinuity(model,textureDir)
  return {file:outFile,panels:panels.length,inspectNames:inspect.slice(0,3).map(c=>c.name),...continuity}
}
