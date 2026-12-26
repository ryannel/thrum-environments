// Red huckleberry (Vaccinium parvifolium) — AAA botanical nurse-wood shrub.
// Photographic 512x512 POT 2x2 leaf cutout atlas derived strictly from full-res
// 1024x1024 MIT macro scans (flush, salal, patina, notch) reshaped into four
// distinct smooth-margined rounded-oval Vaccinium parvifolium life stages
// (broad mature oval, slender sunlit young flush, wide rounded woodland shade
// leaf with rust flecks, and asymmetric insect-notched oval).
//
// Botanical anatomy:
// - Grounded crooked woody multi-stem stool with finely curved basal knees and
//   root buttresses (zero straight poles, zero blunt central pedestal).
// - Slender, subtly 4-angled bright green-olive zig-zagging primary canes and
//   2-order collared lateral twigs (woody grey-brown only at older lower root
//   collar, vibrant green-olive above) with swollen color-matched collars,
//   continuous bark grain, and zero overhang stubs.
// - Delicate photographic oval leaves arranged in airy 2-ranked feathery sprays
//   via LeafSpace spacing and real 3D cylindrical green petioles.
// - Single smooth glossy translucent 3D ruby-red berries with a persistent
//   5-point distal calyx crown hanging individually from twig undersides on
//   graceful curved 3D Bezier pedicels.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import sharp from 'sharp'
import {sources as mitSources} from '../files.mjs'
import {bleed,rawImage} from '../materials.mjs'
import {Model} from '../mesh.mjs'
import {leaf as emitTracedLeaf} from '../broadleaf.mjs'
import {LeafSpace} from '../leaf-space.mjs'
import {junctionStats} from '../shoot-junction.mjs'
import {clamp,mix,ramp,blend,point,plus,scale,noise,random,UP,TAU,still} from '../math.mjs'

const byte=v=>clamp(Math.round(v),0,255)

// Textured 3D organ fabric UVs inside pnw-forbs.cutout.png slot 5
// (smooth ruby-coral to deep ruby-crimson skin in bottom-left, green calyx sepal in lower-right)
const RUBY_BERRY_UV=[.262,.890,.364,.992]
const SEPAL_UV=[.384,.884,.490,.990]

// Compile a dedicated 512x512 POT 2x2 photographic leaf atlas strictly from
// full-resolution 1024x1024 MIT macro scans (flush, salal, patina, notch).
// Preserves crisp photographic reticulate micro-venation, cuticle pores, and
// natural weathering with zero painted synthetic midrib stripes, reshaped into
// four distinct rounded-oval Vaccinium parvifolium leaf shapes.
async function compileHuckleberryAtlas(outFile){
  const W=512,cell=256
  const out=Buffer.alloc(W*W*4)

  const leafSpecs=[
    // 0: Classic broad rounded-oval mature huckleberry leaf (bright translucent spring-green)
    {src:'flush',grade:[1.02,1.22,.70],width:.385,basePow:.62,tipPow:.58,peakShift:.46,asym:.018,blush:0,notch:false,seed:107},
    // 1: Narrower oblong-elliptic sunlit young-flush shoot leaf (warm lime-chartreuse)
    {src:'salal',grade:[1.14,1.30,.64],width:.332,basePow:.68,tipPow:.64,peakShift:.48,asym:-.022,blush:.14,notch:false,seed:223},
    // 2: Wide rounded ovate-suborbicular lower shade leaf (rich woodland green + real flecks)
    {src:'patina',grade:[.90,1.12,.68],width:.405,basePow:.56,tipPow:.52,peakShift:.43,asym:.016,blush:.06,notch:false,seed:331},
    // 3: Asymmetric mid-season oval leaf with delicate caterpillar margin bite
    {src:'notch',grade:[.96,1.16,.70],width:.368,basePow:.64,tipPow:.60,peakShift:.47,asym:-.020,blush:.08,notch:true,seed:449}
  ]

  for(let idx=0;idx<4;idx++){
    const cfg=leafSpecs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    // Read FULL resolution MIT scan (1024x1024) for razor-sharp photographic micro-venation!
    const {data,info:{width:sw,height:sh}}=await sharp(join(mitSources,cfg.src+'.png'))
      .ensureAlpha().raw().toBuffer({resolveWithObject:true})

    const rowBounds=[]
    let maxRowW=0
    for(let y=0;y<sh;y++){
      let l=sw,r=-1
      for(let x=0;x<sw;x++){
        if(data[(y*sw+x)*4+3]>127){if(x<l)l=x;r=x}
      }
      const w=r>=l?r-l+1:0
      rowBounds.push({l,r,w})
      if(w>maxRowW)maxRowW=w
    }
    let bladeTop=0,bladeBot=sh-1
    for(let y=0;y<sh;y++){if(rowBounds[y].w>maxRowW*.14){bladeTop=y;break}}
    for(let y=sh-1;y>=0;y--){if(rowBounds[y].w>maxRowW*.28){bladeBot=y;break}}

    // Keep blade filling ~84% of cell height with a tiny photographic neck stub
    // (just 10px at the bottom so traceLeafAtlas() locks onto the exact blade base
    // without leaving a long 2D petiole strip on the blade!)
    const petBot=cell-14
    const bladeBaseY=cell-24
    const bladeTopY=18
    const bladeSpan=bladeBaseY-bladeTopY
    const cellBuf=Buffer.alloc(cell*cell*4)

    // Bilinear + micro-detail photographic sampler directly from the 1024x1024 scan
    const samplePhoto=(fx,fy)=>{
      const cx=clamp(fx,1,sw-2),cy=clamp(fy,1,sh-2)
      const x0=Math.floor(cx),y0=Math.floor(cy),xf=cx-x0,yf=cy-y0
      const o00=(y0*sw+x0)*4,o10=(y0*sw+x0+1)*4
      const o01=((y0+1)*sw+x0)*4,o11=((y0+1)*sw+x0+1)*4
      const r=mix(mix(data[o00],data[o10],xf),mix(data[o01],data[o11],xf),yf)
      const g=mix(mix(data[o00+1],data[o10+1],xf),mix(data[o01+1],data[o11+1],xf),yf)
      const b=mix(mix(data[o00+2],data[o10+2],xf),mix(data[o01+2],data[o11+2],xf),yf)
      // Gentle local unsharp contrast from 4px neighborhood preserves crisp reticulate veinlets at 256px!
      const step=4
      const xL=Math.max(1,x0-step),xR=Math.min(sw-2,x0+step)
      const yU=Math.max(1,y0-step),yD=Math.min(sh-2,y0+step)
      const avgG=.25*(data[(y0*sw+xL)*4+1]+data[(y0*sw+xR)*4+1]+data[(yU*sw+x0)*4+1]+data[(yD*sw+x0)*4+1])
      const crisp=(g-avgG)*.55
      return [r+crisp*.85,g+crisp,b+crisp*.65]
    }

    for(let y=0;y<cell;y++){
      // Minimal 10px real-textured neck stub at bottom for traceLeafAtlas() base detection
      if(y>=bladeBaseY-2&&y<=petBot){
        const pt=clamp((y-bladeBaseY)/(petBot-bladeBaseY),0,1)
        const pHalf=.011*(1+.12*pt)
        const srcY=mix(bladeBot,Math.min(sh-2,bladeBot+Math.round(sh*.05)),pt)
        const sb=rowBounds[Math.round(srcY)]
        const sCx=sb.w>0?(sb.l+sb.r)*.5:sw*.5
        for(let x=0;x<cell;x++){
          const dx=(x+.5)/cell-.5
          const edge=(pHalf-Math.abs(dx))*cell
          if(edge<-1.0)continue
          const a=byte(clamp((edge+1.0)/2.0)*255)
          const [pr,pg,pb]=samplePhoto(sCx+(dx/pHalf)*3,srcY)
          const shd=.86+.20*(1-Math.abs(dx)/pHalf)
          const o=(y*cell+x)*4
          cellBuf[o]=byte(mix(pr*cfg.grade[0],112,.35)*shd)
          cellBuf[o+1]=byte(mix(pg*cfg.grade[1],158,.35)*shd)
          cellBuf[o+2]=byte(mix(pb*cfg.grade[2],62,.35)*shd)
          cellBuf[o+3]=a
        }
      }

      if(y<bladeTopY-2||y>bladeBaseY+2)continue
      const t=clamp((bladeBaseY-y)/bladeSpan,0,1) // 0=rounded base, 1=softly rounded/obtuse apex

      // Authentic rounded-oval Vaccinium parvifolium outline (NOT pointed salal!):
      // smooth rounded elliptical dome at both base and obtuse/softly-rounded apex!
      const uT=t<cfg.peakShift
        ?Math.pow(clamp(t/cfg.peakShift,0,1),cfg.basePow)
        :Math.pow(clamp((1-t)/(1-cfg.peakShift),0,1),cfg.tipPow)
      const oval=cfg.width*Math.sin(uT*Math.PI*.5)
      const halfW=oval
      if(halfW<.0015)continue

      // Smooth entire margin with natural botanical asymmetry (zero serrations)
      const waveL=1+cfg.asym*Math.sin(t*4.1+cfg.seed)+.012*(noise(t*7.5,cfg.seed,503)-.5)
      const waveR=1-cfg.asym*Math.sin(t*3.9+cfg.seed+1.7)+.012*(noise(t*7.5,cfg.seed+11,509)-.5)
      const midShift=.009*Math.sin(t*Math.PI*1.15+cfg.seed)

      // Map into the rich central photographic venation zone of the 1024x1024 MIT scan
      // (avoiding salal's sharp narrow tip so venation loops naturally around the rounded oval apex!)
      const srcY=mix(bladeBot-sh*.04,bladeTop+sh*.10,Math.pow(t,.92))
      const sb=rowBounds[clamp(Math.round(srcY),bladeTop,bladeBot)]
      const cleanHalf=cfg.notch
        ?Math.max(16,Math.min(sb.r-sw*.5,sw*.5-sb.l)*.82)
        :Math.max(16,(sb.w*.5)*.82)
      const srcCenter=cfg.notch?sw*.5:(sb.l+sb.r)*.5

      for(let x=0;x<cell;x++){
        const dx=(x+.5)/cell-.5-midShift
        let sideW=halfW*(dx<0?waveL:waveR)
        // Authentic organic caterpillar margin nibble on cell 3
        if(cfg.notch&&dx<0){
          const nt=(t-.55)/.070
          if(Math.abs(nt)<1)sideW-=halfW*.18*Math.pow(1-nt*nt,1.4)
        }
        const edgePx=(sideW-Math.abs(dx))*cell
        if(edgePx<-1.2)continue
        const alpha=byte(clamp((edgePx+1.2)/2.2)*255)
        if(alpha<4)continue

        const nx=clamp(dx/Math.max(1e-4,sideW),-1,1)
        const anx=Math.abs(nx)
        const sampleNx=cfg.notch&&nx<0&&t>.38&&t<.68?-nx:nx
        const fx=clamp(srcCenter+sampleNx*cleanHalf,sb.l+6,Math.max(sb.l+6,sb.r-6))
        let [r,g,b]=samplePhoto(fx,srcY)

        // Authentic translucent bright spring-green huckleberry grading preserving real
        // photographed venation, cuticle grain, and natural freckles (zero painted lines!)
        r*=cfg.grade[0];g*=cfg.grade[1];b*=cfg.grade[2]

        if(cfg.blush>0){
          const rim=ramp(.76,.99,anx)*ramp(.32,.92,t)*cfg.blush
          r=mix(r,174,rim*.40);g=mix(g,124,rim*.30);b=mix(b,64,rim*.34)
        }

        const shade=clamp(.92+.12*t+.03*anx-.05*anx*anx,.78,1.15)
        const d0=(y*cell+x)*4
        if(alpha>=cellBuf[d0+3]){
          cellBuf[d0]=byte(r*shade)
          cellBuf[d0+1]=byte(g*shade)
          cellBuf[d0+2]=byte(b*shade)
          cellBuf[d0+3]=alpha
        }
      }
    }

    const bled=bleed(cellBuf,cell,12)
    for(let y=0;y<cell;y++){
      bled.copy(out,((oy+y)*W+ox)*4,y*cell*4,(y+1)*cell*4)
    }
  }

  await rawImage(out,W,4).png().toFile(outFile)
  return {file:outFile,width:W,height:W}
}

export const atlasGroups={
  'huckleberry-leaves':{
    file:'huckleberry.cutout.png',width:512,height:512,
    rgba8Mips:1398101,blockMips:349525,cutout:true,
    traceGrid:2,
    sources:['salal','flush','patina','notch'],
    compile:dir=>compileHuckleberryAtlas(join(dir,'huckleberry.cutout.png'))
  }
}

export const spec={
  id:'huckleberry',label:'Red huckleberry',scientific:'Vaccinium parvifolium',biome:'temperate',
  archetype:'shrub',layer:'shrub',variants:[0,1,2],
  atlas:['huckleberry-leaves','pnw-forbs','pnw-bark'],foliageMat:'huckleberry',accentMat:'pnwforbs',woodMat:'pnwbark',
  barkStrip:3,leafSlot:0,accentSlot:5,
  ranges:[3.5,10,38],pitch:1.45,crownRadius:.48,stemRadius:.035,soilDepth:.16,
  niche:{dy:[.45,35],slope:[0,1.02],moisture:[.35,1],sun:[.08,.75],shade:[.22,1],trail:.62,affinity:'nurse-wood'},
  wind:{stem:.54,branch:.80,flutter:.88,gust:.82,touchRadius:.45},
  transmission:[.48,.82,.96,.36],roughness:{foliage:.72,wood:.78,accent:.22},
  forms:[
    {height:.90,reach:.68,canes:7,arch:.36,blossom:0,berry:.80,woodTint:[.54,.84,.28],airy:true},
    {height:1.30,reach:.92,canes:8,arch:.42,blossom:0,berry:.84,woodTint:[.52,.82,.27],airy:true},
    {height:1.68,reach:1.08,canes:9,arch:.46,blossom:0,berry:.74,woodTint:[.50,.78,.26],airy:true}
  ],
  estMeshKiB:620
}

// ---------------------------------------------------------------------------
// Huckleberry-specific 3D botanical organ helpers (kept inside species/huckleberry.mjs)
// ---------------------------------------------------------------------------

function axisFrame(axis){
  const a=axis.clone().normalize()
  const u=point().crossVectors(a,Math.abs(a.y)>.92?point(1,0,0):UP).normalize()
  const v=point().crossVectors(a,u).normalize()
  return {a,u,v}
}

function emitOvoid(surf,center,axis,rSide,rLong,segs,rings,uvRect,color,wind){
  const {a,u,v}=axisFrame(axis)
  const [u0,v0,u1,v1]=uvRect
  const topPt=plus(center,a,rLong),botPt=plus(center,a,-rLong)
  const topIdx=surf.vertex(topPt,a,mix(u0,u1,.5),v0,scale(color,1.08),wind)
  let prevStart=-1
  for(let j=1;j<rings;j++){
    const phi=(j/rings)*Math.PI
    const sp=Math.sin(phi),cp=Math.cos(phi)
    const ringStart=surf.count
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU,ct=Math.cos(th),st=Math.sin(th)
      const radial=u.clone().multiplyScalar(ct).addScaledVector(v,st)
      const q=center.clone().addScaledVector(radial,rSide*sp).addScaledVector(a,rLong*cp)
      const n=radial.clone().multiplyScalar(sp/Math.max(1e-4,rSide)).addScaledVector(a,cp/Math.max(1e-4,rLong)).normalize()
      const sh=.76+.30*(.5+.5*cp)
      surf.vertex(q,n,mix(u0,u1,i/segs),mix(v0,v1,j/rings),scale(color,sh),wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b-1,b)
        else{const p=prevStart+i;surf.quad(p-1,b-1,b,p)}
      }
    }
    prevStart=ringStart
  }
  const botIdx=surf.vertex(botPt,a.clone().negate(),mix(u0,u1,.5),v1,scale(color,.68),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,botIdx,p)
  }
}

// Sculpt a single butter-smooth, plump, glossy translucent 3D ruby-red
// Vaccinium parvifolium berry:
//   - Small proximal receptacle collar gripping the curved 3D pedicel tip
//   - High-smoothness (18x10 at LOD 0) slightly-oblate 3D translucent ruby globe
//     with deep wine-ruby shaded rim, luminous backlit translucent lower belly,
//     and crisp glossy sunward specular sheen (zero faceting, zero matte tomato look!)
//   - Recessed dark floral navel + persistent 5-point 3D calyx crown at the DISTAL
//     (blossom/bottom) end opposite the pedicel!
function sculptHuckleberry(surf,pedicelTip,hangDir,cfg={}){
  const {
    radius=.0088,wind=[0,0,0,0],lod=0,phase=0
  }=cfg
  const {a:down,u:right,v:fwd}=axisFrame(hangDir)
  const rSide=radius
  const rLong=radius*.95
  const center=plus(pedicelTip,down,rLong*.92)

  // 1. Small proximal pedicel collar / bractlet gripping the top of the berry
  if(lod===0){
    emitOvoid(surf,plus(pedicelTip,down,rLong*.04),down,rSide*.22,rLong*.10,6,2,SEPAL_UV,[.84,.98,.66],wind)
  }

  // 2. Butter-smooth glossy translucent ruby-red 3D globe
  const segs=lod===0?14:7
  const rings=lod===0?8:4
  const [bu0,bv0,bu1,bv1]=RUBY_BERRY_UV
  const sunHint=point(.62,.72,.48).normalize()
  // Approximate glossy specular half-vector for jewel-like highlight on upper-sunward shoulder
  const specDir=point(.52,.78,.36).normalize()

  const topPole=plus(center,down,-rLong*.96)
  const topIdx=surf.vertex(topPole,down.clone().negate(),mix(bu0,bu1,.5),bv1,[.54,.26,.34],wind)
  let prevStart=-1
  for(let j=1;j<rings;j++){
    const uRing=j/rings
    const phi=uRing*Math.PI
    const sp=Math.sin(phi),cp=Math.cos(phi)
    const dimple=uRing>.84?1-.11*ramp(.84,1,uRing):1
    const ringStart=surf.count
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU+phase
      const ct=Math.cos(th),st=Math.sin(th)
      const lobe5=1+.014*Math.cos(th*5)*sp
      const radial=right.clone().multiplyScalar(ct).addScaledVector(fwd,st)
      const q=center.clone()
        .addScaledVector(radial,rSide*sp*lobe5)
        .addScaledVector(down,-rLong*cp*dimple)
      const n=radial.clone().multiplyScalar(sp/Math.max(1e-4,rSide))
        .addScaledVector(down,-cp/Math.max(1e-4,rLong)).normalize()

      // Full [0..1] glossy translucent ruby shading:
      //   - Deep wine-ruby shadow around upper/side rim
      //   - Glowing translucent ruby-scarlet subsurface transmission in lower belly
      //   - Smooth glossy specular highlight on sunward upper shoulder (no UV seam jump!)
      const nds=clamp(n.dot(sunHint))
      const ndh=clamp(n.dot(specDir))
      const spec=Math.pow(ndh,10)*.72+Math.pow(ndh,4)*.16
      const sss=ramp(.34,.84,uRing)*(.34+.28*(1-nds))
      const baseR=clamp(.58+.26*nds+sss*.36+spec*.45,.42,1)
      const baseG=clamp(.28+.18*nds+sss*.30+spec*.72,.20,1)
      const baseB=clamp(.36+.20*nds+sss*.22+spec*.64,.24,1)

      const texV=mix(bv1,bv0,clamp(sp*.58+sss*.55+spec*.65))
      surf.vertex(q,n,mix(bu0,bu1,i/segs),texV,[baseR,baseG,baseB],wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b,b-1)
        else{const p=prevStart+i;surf.quad(p-1,p,b,b-1)}
      }
    }
    prevStart=ringStart
  }
  const botPole=plus(center,down,rLong*.82)
  const botIdx=surf.vertex(botPole,down,mix(bu0,bu1,.5),bv1,[.40,.18,.22],wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,p,botIdx)
  }

  // 3. Persistent 5-point 3D calyx crown at the DISTAL (blossom/bottom) end!
  const crownCenter=plus(center,down,rLong*.86)
  emitOvoid(surf,crownCenter,down,rSide*.24,rLong*.065,lod===0?6:5,2,SEPAL_UV,[.52,.42,.34],wind)

  if(lod===0){
    const [su0,sv0,su1,sv1]=SEPAL_UV
    for(let k=0;k<5;k++){
      const az=phase+k*(TAU/5)
      const radDir=right.clone().multiplyScalar(Math.cos(az)).addScaledVector(fwd,Math.sin(az)).normalize()
      const side=point().crossVectors(down,radDir).normalize()
      const tLen=rSide*.31
      const tWid=rSide*.22
      const basePt=plus(crownCenter,radDir,rSide*.19).addScaledVector(down,-rLong*.03)
      const toothPt=(t,sx)=>{
        const hw=tWid*.5*Math.max(.08,1-t*.90)
        const outD=tLen*(.20*t-.14*t*t)
        const dropD=tLen*(.84*t+.10*t*t)
        return plus(basePt,radDir,outD).addScaledVector(down,dropD).addScaledVector(side,sx*hw)
      }
      for(let j=0;j<=2;j++){
        const t=j/2
        for(let i=0;i<=1;i++){
          const sx=(i-.5)*2
          const q=toothPt(t,sx)
          const n=radDir.clone().multiplyScalar(.76).addScaledVector(down,.65).normalize()
          const col=blend([.82,.98,.52],[.72,.44,.38],t)
          surf.vertex(q,n,mix(su0,su1,i),mix(sv1,sv0,t),col,wind)
          if(i&&j){
            const b=surf.count-1
            surf.quad(b-3,b-2,b,b-1)
          }
        }
      }
    }
  }
}

// Smooth botanical color transition: older weathered grey-brown woody root collar
// transitioning cleanly into vibrant fresh green-olive angular canes & twigs.
function caneBarkColor(u,ageShift=1){
  const woody=[.64*ageShift,.48*ageShift,.34*ageShift]
  const olive=[.52*ageShift,.82*ageShift,.28*ageShift]
  const fresh=[.64*ageShift,.95*ageShift,.33*ageShift]
  if(u<.30)return blend(woody,olive,ramp(.12,.30,u))
  return blend(olive,fresh,ramp(.30,.95,u))
}

// Color-matched lateral twig bark: starts IDENTICALLY to parent cane at u=0
// so every collared fork transitions seamlessly with zero color seam!
function twigBarkColorFrom(parentCol,u,ageShift=1){
  const tip=[.68*ageShift,.98*ageShift,.35*ageShift]
  return blend(parentCol,tip,ramp(0,.85,u))
}

// Sample a point, tangent, and interpolated radius along a piecewise path at normalized arc u in [0,1]
function samplePath(path,radii,u){
  const segs=path.length-1
  const fi=clamp(u)*segs
  const si=Math.min(segs-1,Math.floor(fi))
  const ff=fi-si
  return {
    p:path[si].clone().lerp(path[si+1],ff),
    rad:mix(radii[si],radii[si+1],ff),
    tang:path[si+1].clone().sub(path[si]).normalize()
  }
}

// Custom AAA Red Huckleberry (Vaccinium parvifolium) procedural generator.
export function grow(species,variant,lod=0,env=null,helpers){
  const form=species.forms[variant]
  assert(form,`Missing ${species.id} form ${variant}`)
  const r=random('huckleberry-aaa',variant)
  const model=new Model(`${species.id}-${variant}-${lod}`)
  const wood=model.part(species.woodMat)
  const leaves=model.part(species.foliageMat)
  const accent=species.accentMat&&lod<2?model.part(species.accentMat):null
  const leafForms=env?.leafForms?.length>=4?env.leafForms:helpers.defaultFourPanelForms()
  const activeForms=lod===0
    ?leafForms
    :lod===1
      ?leafForms.map(f=>f.length>=7?[f[0],f[2],f[4],f[6]]:f)
      :leafForms.map(f=>f.length>=7?[f[0],f[3],f[6]]:f)
  const subForms=lod===0
    ?leafForms.map(f=>f.length>=7?[f[0],f[2],f[4],f[6]]:f)
    :activeForms
  const caneLeafForms=lod===0
    ?leafForms.map(f=>f.length>=7?[f[0],f[1],f[3],f[5],f[6]]:f)
    :activeForms

  const {height:H,reach,canes,arch,berry=.80}=form
  const wProf=species.wind
  const strip=species.barkStrip??3
  const joints=junctionStats()
  const space=new LeafSpace()

  const primaryCount=lod===0?canes:lod===1?Math.max(4,Math.round(canes*.56)):Math.max(3,Math.round(canes*.40))
  const lowCaneCount=lod===0?(variant===0?4:5):lod===1?2:1
  // Non-uniform parameter steps give 5 finely curved woody segments inside the
  // bottom 24cm so the stool base shows genuine crooked organic splay (zero straight poles!)
  const caneU=lod===0
    ?[0,.035,.08,.135,.20,.29,.40,.52,.64,.76,.88,1]
    :lod===1
      ?[0,.08,.18,.34,.52,.70,.86,1]
      :[0,.16,.40,.66,.84,1]
  const lowU=lod===0
    ?[0,.06,.14,.25,.40,.58,.78,1]
    :lod===1
      ?[0,.14,.38,.68,1]
      :[0,.32,.68,1]
  const caneSides=lod===0?8:lod===1?6:4
  const twigSides=lod===0?6:lod===1?4:3
  const heightLeafBoost=mix(.98,1.14,clamp((H-.88)/.80))

  // Track low cane azimuths so stool-base camera looks through the clearest woody window
  const lowAzimuths=[]

  let sampleFork=null
  let sampleBerryLeaf=null
  let sampleLeafPetiole=null
  let sampleBerryCalyx=null
  let berryCount=0
  const maxBerries=lod===0?(variant===0?28:variant===1?36:40):(variant===0?10:12)

  const pickLeafSlot=(u,isFresh)=>{
    const s=r()
    if(isFresh&&s<.52)return 1
    if(u>.74&&s<.44)return 1
    return s<.14?3:s<.34?2:s<.54?1:0
  }

  // Emit delicate alternating 2-ranked photographic oval leaves on visible real 3D
  // cylindrical green petioles + selective underside-hanging 3D ruby berries.
  function populateShoot(path,radii,phase,hBase,nodes,cfg={}){
    const {
      isLateral=false,isSubTwig=false,isLow=false,
      allowBerries=true,leafScale=1,recordHero=false,uStartOverride=null
    }=cfg
    const baseLeafLen=(isSubTwig?.064:isLateral?.076:.080)*leafScale*heightLeafBoost
      *(lod===2?1.46:lod===1?1.22:1)
    const formsForShoot=isSubTwig?subForms:isLateral?activeForms:caneLeafForms
    const uStart=uStartOverride??(isLateral||isSubTwig?.16:isLow?.24:.56)

    for(let n=0;n<nodes;n++){
      const isTerminal=n===nodes-1
      const u=nodes===1?.68:(isTerminal?1:mix(uStart,.91,n/Math.max(1,nodes-2)))
      const {p,rad:stemR,tang}=samplePath(path,radii,u)
      const side=point(-tang.z,0,tang.x)
      if(side.lengthSq()<1e-5)side.set(1,0,0)
      side.normalize()
      const hNorm=clamp(hBase+u*(1-hBase))
      const baseW=p.y<=.01?still:helpers.windTuple(wProf,hNorm,clamp(u*.72),0,phase)

      // Feathery alternating 2-ranked leaf spray
      const sides=isTerminal
        ?[0]
        :(lod===0&&(isLateral||isLow||u>.62)?[-1,1]:[(n%2)?1:-1])

      let lastLeafInfo=null
      for(const sgn of sides){
        const leafDir=sgn===0
          ?tang.clone().multiplyScalar(.92).addScaledVector(UP,.12).normalize()
          :tang.clone().multiplyScalar(.44)
            .addScaledVector(side,sgn*.88)
            .addScaledVector(UP,isLow?.22:mix(.16,.02,u)+r(-.09,.11)).normalize()
        const {along,across,normal}=helpers.sprayFrame(leafDir,UP)
        const rawSize=baseLeafLen*mix(1.14,.78,u)*r(.86,1.16)
        const placed=lod===0
          ?space.sprout(p,{dir:along,across,face:normal,size:rawSize,curl:-.11,width:.38})
          :{dir:along,across,face:normal,size:rawSize,reach:.16}

        // Visible, cleanly proportioned 3D cylindrical green petiole connecting twig -> blade base!
        const petLen=Math.max(stemR*1.8,placed.size*(lod===0?clamp(placed.reach,.14,.24):.16))
        const stalkRoot=isTerminal?plus(p,tang,-Math.min(.0035,stemR*1.1)):p
        const leafBase=plus(p,placed.dir,petLen)
        if(lod<2){
          helpers.emitStalk(wood,stalkRoot,leafBase,Math.max(.0013,stemR*.54),.00095,strip,[.60,.89,.32],baseW,baseW)
        }

        const slot=pickLeafSlot(u,isTerminal||isSubTwig)
        const distOut=Math.hypot(p.x,p.z)/Math.max(.35,reach)
        const ao=mix(.80,1.08,clamp(hNorm*.58+distOut*.44))
        const tint=[ao*r(.94,1.06),ao*r(.98,1.08),ao*r(.86,.98)]
        emitTracedLeaf(
          leaves,formsForShoot[slot],lod<2?leafBase:p,
          placed.dir.clone().multiplyScalar(placed.size),
          placed.across.clone(),placed.face.clone(),
          tint,baseW,r(-.20,-.02),r(.06,.18),r(-.18,.18)
        )
        lastLeafInfo={
          node:p.clone(),leafBase:leafBase.clone(),dir:placed.dir.clone(),
          across:placed.across.clone(),face:placed.face.clone(),
          size:placed.size,twigTang:tang.clone()
        }
      }

      // Single smooth glossy translucent 3D ruby berry hanging individually from twig UNDERSIDE!
      const canBear=accent&&allowBerries&&!isTerminal&&n>=1&&n<=nodes-2&&p.y>.18&&berryCount<maxBerries
      const forceHero=recordHero&&!sampleBerryLeaf&&n===2
      const berryChance=berry*(isLateral?(lod===0?.28:.20):(lod===0?.15:.12))
      if(canBear&&(forceHero||r()<berryChance)){
        berryCount++
        const radialOut=point(p.x,0,p.z)
        if(radialOut.lengthSq()<1e-4)radialOut.copy(side)
        else radialOut.normalize()
        const outDir=radialOut.clone().multiplyScalar(.76).addScaledVector(side,((n%2)?1:-1)*.38).normalize()
        const pedLen=.024*r(.90,1.15)
        const pCtrl=plus(p,outDir,pedLen*.56).addScaledVector(UP,-pedLen*.14)
        const bTop=plus(p,outDir,pedLen*.76).addScaledVector(UP,-pedLen*.92)
        const hangDir=point(outDir.x*.10,-.99,outDir.z*.10).normalize()
        helpers.emitCurvedPedicel(wood,p,pCtrl,bTop,.0011,.00085,strip,[.56,.80,.28],baseW)
        const bRad=.0088*r(.92,1.10)
        sculptHuckleberry(accent,bTop,hangDir,{radius:bRad,wind:baseW,lod,phase:r(0,TAU)})

        // Record crisp unobstructed macro cameras on outer-facing hero fruiting twigs!
        const distFromAxis=Math.hypot(p.x,p.z)
        if(lod===0&&isLateral&&!sampleBerryLeaf&&n>=2&&distFromAxis>reach*.42&&lastLeafInfo){
          const bCenter=plus(bTop,hangDir,bRad*.92)
          const focus=bCenter.clone().lerp(lastLeafInfo.node,.32)
          const viewDir=radialOut.clone().multiplyScalar(.92).addScaledVector(UP,-.18).addScaledVector(side,.20).normalize()
          sampleBerryLeaf={
            name:'berry-and-leaf',
            point:focus.toArray(),
            eye:plus(focus,viewDir,.112).toArray(),
            width:.11,fov:34
          }
        }else if(lod===0&&isLateral&&!sampleBerryCalyx&&sampleBerryLeaf&&n>=2&&u>.58&&distFromAxis>reach*.55){
          const bCenter=plus(bTop,hangDir,bRad*.96)
          // Unobstructed outer low-3/4 macro showcasing glossy ruby globe, curved 3D pedicel & distal 5-pt calyx!
          const viewDir=radialOut.clone().multiplyScalar(.90).addScaledVector(UP,-.36).addScaledVector(side,.16).normalize()
          sampleBerryCalyx={
            name:'berry-calyx',
            point:bCenter.toArray(),
            eye:plus(bCenter,viewDir,.072).toArray(),
            width:.068,fov:32
          }
        }
      }

      // Frame leaf-and-petiole on an outer-edge lateral shoot leaf so the green zig-zag twig,
      // 3D cylindrical petiole, and full photographic oval leaf blade sit clearly against open sky!
      if(lod===0&&isLateral&&!sampleLeafPetiole&&n===nodes-2&&Math.hypot(p.x,p.z)>reach*.62&&lastLeafInfo){
        const radialOut=point(p.x,0,p.z).normalize()
        const focus=lastLeafInfo.node.clone().lerp(plus(lastLeafInfo.leafBase,lastLeafInfo.dir,lastLeafInfo.size*.42),.55)
        const viewDir=lastLeafInfo.face.clone().multiplyScalar(.72)
          .addScaledVector(radialOut,.58)
          .addScaledVector(UP,.16).normalize()
        sampleLeafPetiole={
          name:'leaf-and-petiole',
          point:focus.toArray(),
          eye:plus(focus,viewDir,lastLeafInfo.size*1.85).toArray(),
          width:lastLeafInfo.size*1.65,fov:34
        }
      }
    }
  }

  // 2. Grow slender, angular green-olive zig-zagging primary canes + low skirt canes
  //    with finely subdivided crooked woody basal knees and organic root-collar flares!
  const totalCanes=primaryCount+lowCaneCount
  for(let c=0;c<totalCanes;c++){
    const isLow=c>=primaryCount
    const isInner=!isLow&&c<2
    const az=isLow
      ?(c-primaryCount)*(TAU/Math.max(1,lowCaneCount))+r(-.34,.34)+.42
      :isInner
        ?c*Math.PI+r(-.50,.50)+.35
        :(c-2)*(TAU/Math.max(1,primaryCount-2))+r(-.28,.28)
    if(isLow)lowAzimuths.push(az)
    const cH=isLow?H*r(.26,.48):isInner?H*r(.76,.98):H*r(.68,1.08)
    const cR=isLow?reach*r(.56,.86):isInner?reach*r(.28,.50):reach*r(.74,1.12)
    const dx=Math.cos(az),dz=Math.sin(az)
    const sideX=-dz,sideZ=dx
    const cPhase=r(.05,.95)
    const uTable=isLow?lowU:caneU

    // Organic crooked multi-stem rootstock emergence:
    // stems emerge splayed across a natural woody rootstock footprint with smooth
    // crooked S-curve knees near soil level (zero straight parallel chopsticks!)
    const rootOff=isInner?r(.018,.044):isLow?r(.045,.095):r(.034,.082)
    const bx=dx*rootOff,bz=dz*rootOff
    const crookSign=(c%2?1:-1)*r(.042,.082)
    const sBendSign=(c%3===0?-1:1)*r(.022,.048)
    const outSweep=isLow?r(.075,.125):r(.040,.085)
    const caneR0=isLow?(.0054+.0016*H):(.0076+.0032*cH)
    const cPath=[],cRad=[]
    let drift=r(-.035,.035)
    for(let s=0;s<uTable.length;s++){
      const u=uTable[s]
      // Sweeping organic crook in the woody lower 25% transitioning into arching zig-zag cane above
      const basalS=Math.sin(clamp(u/.32)*Math.PI)
      const basalKnee=outSweep*Math.pow(clamp(u/.26),0.75)*(1-ramp(.26,.72,u)*.35)
      const out=cR*Math.pow(u,isLow?.74:.94)+basalKnee
      const archArc=Math.sin(u*Math.PI*(.48+arch*.32))/Math.max(.32,Math.sin(Math.PI*(.48+arch*.32)))
      // Smooth curved rise from deep buried root (-0.075m) through low gnarled knee up into crown
      const rise=s===0?-.075:s===1?-.012:Math.max(.022,cH*archArc)
      const crookLat=crookSign*basalS+sBendSign*Math.sin(clamp(u/.50)*TAU)
      drift+=r(-.020,.020)*(1-u*.35)
      const zigzag=u<.20||lod===2?0:((s%2?1:-1)*(.018+.024*u)*cR+drift*cR*Math.sin(u*Math.PI))
      const yKink=u<.22||lod===2?0:r(-.014,.014)*cH*Math.sin(u*Math.PI)
      cPath.push(point(
        bx+dx*out+sideX*(crookLat+zigzag),
        rise+yKink,
        bz+dz*out+sideZ*(crookLat+zigzag)
      ))
      const flare=u<=.05?1.58:u<=.10?1.30:u<=.16?1.12:1
      const nodeSwell=lod<2&&u>.20&&u<.95?1.04:1
      cRad.push(Math.max(.0015,caneR0*Math.pow(1-u*.80,.82)*flare*nodeSwell))
    }
    for(let s=1;s<cPath.length;s++)space.path([cPath[s-1],cPath[s]],cRad[s-1]*1.4)

    const ageShift=r(.92,1.08)
    const caneSocket=helpers.growWoodStem(wood,cPath,cRad,isLow?twigSides:caneSides,strip,{
      cap:true,aspect:1.7,
      // Subtle 4-angled stem fluting on green upper cane, gnarled woody buttress flare at base
      flute:(t,dir,a)=>{
        const baseGnarl=.16*(1-ramp(0,.22,t))*Math.cos(a*4+c*1.4)
        const greenAngles=.09*ramp(.26,.48,t)*Math.cos(a*4+c*1.7)
        return 1+baseGnarl+greenAngles
      },
      color:u=>caneBarkColor(u,ageShift),
      wind:(u,p)=>u<=.18||p.y<=.035?still:helpers.windTuple(wProf,u,u*.72,0,cPhase)
    },{support:lod<2,report:joints})

    // Add an organic gnarled surface root knuckle branching off outer primary canes into soil (LOD 0)
    if(lod===0&&!isLow&&!isInner&&c%2===0&&caneSocket){
      const {p:rOrig,rad:rPR}=samplePath(cPath,cRad,.14)
      const rAz=az+r(-.55,.55)
      const rLen=.085+H*.025
      const rdx=Math.cos(rAz),rdz=Math.sin(rAz)
      const rPath=[
        rOrig,
        point(rOrig.x+rdx*rLen*.35,Math.max(.008,rOrig.y*.62),rOrig.z+rdz*rLen*.35),
        point(rOrig.x+rdx*rLen*.72,-.012,rOrig.z+rdz*rLen*.72),
        point(rOrig.x+rdx*rLen,-.062,rOrig.z+rdz*rLen)
      ]
      const rr0=Math.max(.0024,rPR*.44)
      helpers.growWoodStem(wood,rPath,[rr0,rr0*1.12,rr0*.76,rr0*.48],5,strip,{
        cap:true,aspect:1.5,
        color:u=>scale(caneBarkColor(.08,ageShift),mix(1,.72,u)),
        wind:()=>still
      },{parent:caneSocket,detail:true,report:joints})
    }

    // 3. Collared airy zig-zagging lateral twigs (Order 1 + fine Order-2 twiglets)
    //    Each lateral starts with a smooth swollen compression collar matched to parent
    //    cane color & grain so bareWood forks read seamlessly with zero stub overhang!
    const forks=isLow?(lod===0?4:lod===1?2:1):(lod===0?5:lod===1?3:2)
    for(let fk=0;fk<forks;fk++){
      const fu=mix(isLow?.34:.26,.86,fk/Math.max(1,forks-1))
      const {p:origin,rad:parentR,tang:parentTang}=samplePath(cPath,cRad,fu)
      const parentCol=caneBarkColor(fu,ageShift)
      const sideSign=(fk+c)%2?1:-1
      const fAz=az+sideSign*r(.48,1.14)
      const fLen=cR*(isLow?r(.36,.54):r(.40,.66))*(1-.22*fu)
      const fRise=cH*(isLow?r(.05,.14):r(.08,.22))*(1-.34*fu)
      const fdx=Math.cos(fAz),fdz=Math.sin(fAz),fsx=-fdz,fsz=fdx

      // Keep fR0 strictly <= 44% of parentR at origin (0 oldOverhangs across all LODs!),
      // then seat a smooth flared trumpet collar right at the parent cane exit surface
      // tapering gracefully into the slender zig-zag lateral twig!
      const fR0=Math.max(.0015,parentR*(lod===0?.44:.38))
      const uExit=clamp((parentR*1.15)/Math.max(.04,fLen),.018,.045)
      const uNeck=Math.min(.14,uExit*2.8)
      const fU=lod===0?[0,uExit,uNeck,.32,.54,.76,1]:lod===1?[0,.30,.65,1]:[0,.50,1]
      const fPath=[],fRad=[]
      for(let s=0;s<fU.length;s++){
        const u=fU[s]
        if(s===0){
          fPath.push(origin.clone())
          fRad.push(fR0)
          continue
        }
        // Keep the collar emergence (u <= uNeck) smooth out of the fork,
        // then start crisp green Vaccinium zig-zagging nodes along the shoot!
        const zig=u<.20||lod===2?0:((s%2?1:-1)*.048*fLen*Math.sin(u*Math.PI*.85+.25))
        const rise=fRise*(u*.92-.34*u*u)
        fPath.push(point(
          origin.x+fdx*fLen*u+fsx*zig,
          Math.max(.06,origin.y+rise),
          origin.z+fdz*fLen*u+fsz*zig
        ))
        // True flared collar shoulder right at the cane exit wall tapering smoothly down!
        const collarSwell=lod===0?(s===1?1.32:s===2?1.08:1):1
        fRad.push(Math.max(.00095,fR0*Math.pow(1-u*.72,.80)*collarSwell))
      }
      for(let s=1;s<fPath.length;s++)space.path([fPath[s-1],fPath[s]],fRad[s-1]*1.4)

      const latSocket=helpers.growWoodStem(wood,fPath,fRad,twigSides,strip,{
        cap:true,aspect:1.7,
        flute:(t,dir,a)=>1+.08*ramp(.15,.35,t)*Math.cos(a*4+fk),
        color:u=>twigBarkColorFrom(parentCol,u,ageShift),
        wind:(u,p)=>p.y<=.03?still:helpers.windTuple(wProf,clamp(fu+u*(1-fu)),clamp(fu*.72+u*.24),0,cPhase)
      },{parent:lod<2?caneSocket:null,detail:lod===0,support:lod===0&&!isLow&&fLen>.22,report:lod<2?joints:null})

      // Side-profile bareWood camera strictly perpendicular to BOTH parent cane and lateral twig!
      if(!sampleFork&&!isLow&&c===2&&fk===2){
        const latDir=fPath[2].clone().sub(fPath[0]).normalize()
        let camDir=point().crossVectors(parentTang,latDir)
        if(camDir.lengthSq()<1e-4)camDir=point(-fdz,0,fdx)
        camDir.normalize()
        if(camDir.x*origin.x+camDir.z*origin.z<0)camDir.negate()
        const focusPt=plus(origin,latDir,parentR*1.3)
        sampleFork={
          name:'cane-fork',
          point:focusPt.toArray(),
          eye:plus(focusPt,camDir,.135).addScaledVector(UP,.014).toArray(),
          width:.13,fov:34,bareWood:true
        }
      }

      // Fine collared Order-2 zig-zag twiglets off longer primary laterals (LOD 0)
      if(lod===0&&latSocket&&fLen>.24){
        const subCount=fk<=2?2:1
        for(let st=0;st<subCount;st++){
          const su=subCount===1?.54:mix(.34,.68,st)
          const {p:sOrig,rad:sParentR}=samplePath(fPath,fRad,su)
          const subParentCol=twigBarkColorFrom(parentCol,su,ageShift)
          const sAz=fAz+(st%2?1:-1)*r(.52,.94)
          const sLen=fLen*r(.38,.56)
          const sdx=Math.cos(sAz),sdz=Math.sin(sAz),ssx=-sdz,ssz=sdx
          const sPath=[
            sOrig,
            point(sOrig.x+sdx*sLen*.12,sOrig.y+sLen*.035,sOrig.z+sdz*sLen*.12),
            point(sOrig.x+sdx*sLen*.42+ssx*.012,sOrig.y+sLen*.11,sOrig.z+sdz*sLen*.42+ssz*.012),
            point(sOrig.x+sdx*sLen*.74-ssx*.012,sOrig.y+sLen*.14,sOrig.z+sdz*sLen*.74-ssz*.012),
            point(sOrig.x+sdx*sLen,sOrig.y+sLen*.11,sOrig.z+sdz*sLen)
          ]
          const sR0=Math.max(.0010,sParentR*.42)
          const sRad=[sR0,sR0*1.16,sR0*.82,sR0*.62,Math.max(.0008,sR0*.44)]
          for(let s=1;s<sPath.length;s++)space.path([sPath[s-1],sPath[s]],sRad[s-1]*1.3)
          helpers.growWoodStem(wood,sPath,sRad,4,strip,{
            cap:true,aspect:1.7,
            color:u=>twigBarkColorFrom(subParentCol,u,ageShift),
            wind:u=>helpers.windTuple(wProf,clamp(fu+su*(1-fu)),clamp(fu*.72+su*.22+u*.06),0,cPhase)
          },{parent:latSocket,detail:true,report:joints})
          populateShoot(sPath,sRad,cPhase,clamp(fu+su*.3),5,{
            isSubTwig:true,isLow,allowBerries:true,leafScale:.90
          })
        }
      }

      populateShoot(fPath,fRad,cPhase,fu,lod===0?7:lod===1?4:2,{
        isLateral:true,isLow,allowBerries:true,
        leafScale:isLow?.96:1.0,recordHero:!isLow&&c===2&&fk===2
      })
    }

    // Clothe upper slender third of tall primary canes (keeping lower/mid thick woody canes
    // clean of tiny thorn-like petioles!) and clothe full low arching skirt canes!
    populateShoot(cPath,cRad,cPhase,0,lod===0?(isLow?7:5):lod===1?4:3,{
      isLateral:false,isLow,allowBerries:!isLow,
      leafScale:isLow?1.04:.96,uStartOverride:isLow?.26:.68
    })
  }

  // Pick the cleanest azimuthal view for stool-base (avoiding any low green foreground shoot!)
  // and frame right above soil level (y = 0.0..0.24m) so buried underground root tips stay below frame!
  let stoolAz=.78
  if(lowAzimuths.length){
    const sorted=[...lowAzimuths].map(a=>((a%TAU)+TAU)%TAU).sort((a,b)=>a-b)
    let bestGap=-1
    for(let i=0;i<sorted.length;i++){
      const a0=sorted[i],a1=i+1<sorted.length?sorted[i+1]:sorted[0]+TAU
      if(a1-a0>bestGap){bestGap=a1-a0;stoolAz=(a0+a1)*.5}
    }
  }
  const stoolCam={
    name:'stool-base',
    point:[0,.095,0],
    eye:[Math.cos(stoolAz)*.46,.14,Math.sin(stoolAz)*.46],
    width:.36,fov:34,bareWood:true
  }
  const inspect=variant===0
    ?[
      ...(sampleFork?[sampleFork]:[]),
      ...(sampleBerryLeaf?[sampleBerryLeaf]:[]),
      stoolCam
    ]
    :[
      ...(sampleFork?[sampleFork]:[]),
      ...(sampleLeafPetiole?[sampleLeafPetiole]:[]),
      ...(sampleBerryCalyx?[sampleBerryCalyx]:sampleBerryLeaf?[sampleBerryLeaf]:[stoolCam])
    ]

  model.tags={
    species:species.id,archetype:'shrub',variant,lod,
    ...(lod<2&&joints.shoots?{junctions:joints}:{}),
    inspect,
    animation:{wind:wProf,touchRadius:wProf.touchRadius,height:H,reach}
  }
  return model
}
