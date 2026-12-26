// Red huckleberry (Vaccinium parvifolium) — AAA botanical nurse-wood shrub.
// Photographic 512x512 POT 2x2 leaf cutout atlas derived strictly from full-res
// 1024x1024 MIT macro scans (flush, salal, patina, notch) reshaped into four
// distinct smooth-margined rounded-oval Vaccinium parvifolium life stages
// (broad mature oval, slender sunlit young flush, wide rounded woodland shade
// leaf with rust flecks, and asymmetric insect-notched oval).
//
// Botanical anatomy:
// - Grounded crooked multi-stem woody stool with organically curving flared
//   basal stems and zero air-hanging spurs or straight pole bundles.
// - Gracefully arching, layered woodland shrub silhouette with slender angular
//   bright green-olive zig-zagging canes (woody brown only at lower root collar)
//   and 2-order collared lateral twigs with smooth normal-blended collars.
// - Delicate photographic oval leaves arranged in airy 2-ranked feathery sprays
//   via LeafSpace spacing and real 3D cylindrical green petioles.
// - Single smooth glossy translucent 3D ruby-red berries with a delicate tucked
//   5-point distal calyx crown hanging individually from twig undersides on
//   gracefully curved 3D Bezier pedicels clear of all leaves.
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

// Textured 3D organ fabric UVs inside pnw-forbs.cutout.png:
//   - Slot 1 opaque white-petal center (250,246,240) multiplied by physically-based
//     ruby subsurface + wet specular vertex shading produces true glassy translucent
//     ruby with crisp white-rose specular highlights (and averages to rich ruby for TE-01!)
//   - Slot 5 lower-right green calyx sepal fabric for the tucked distal 5-point crown
const BERRY_WHITE_UV=[.335,.185,.415,.335]
const SEPAL_UV=[.384,.884,.490,.990]

// Compile a dedicated 512x512 POT 2x2 photographic leaf atlas strictly from
// full-resolution 1024x1024 MIT macro scans (flush, salal, patina, notch).
// Preserves crisp photographic reticulate micro-venation, cuticle pores, and
// natural weathering with zero synthetic midrib stripes or mirroring seams.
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
    // 3: Asymmetric mid-season oval leaf with delicate caterpillar nibble (samples intact interior
    //    rows of notch.png without mirroring across the midrib!)
    {src:'notch',grade:[.96,1.16,.70],width:.368,basePow:.64,tipPow:.60,peakShift:.47,asym:-.020,blush:.08,notch:true,seed:449}
  ]

  for(let idx=0;idx<4;idx++){
    const cfg=leafSpecs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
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

    // Keep blade filling ~84% of cell height with a minimal 10px real-textured neck stub
    // so traceLeafAtlas() locks onto the exact blade base without any 2D petiole strip.
    const petBot=cell-14
    const bladeBaseY=cell-24
    const bladeTopY=18
    const bladeSpan=bladeBaseY-bladeTopY
    const cellBuf=Buffer.alloc(cell*cell*4)

    const samplePhoto=(fx,fy)=>{
      const cx=clamp(fx,1,sw-2),cy=clamp(fy,1,sh-2)
      const x0=Math.floor(cx),y0=Math.floor(cy),xf=cx-x0,yf=cy-y0
      const o00=(y0*sw+x0)*4,o10=(y0*sw+x0+1)*4
      const o01=((y0+1)*sw+x0)*4,o11=((y0+1)*sw+x0+1)*4
      const r=mix(mix(data[o00],data[o10],xf),mix(data[o01],data[o11],xf),yf)
      const g=mix(mix(data[o00+1],data[o10+1],xf),mix(data[o01+1],data[o11+1],xf),yf)
      const b=mix(mix(data[o00+2],data[o10+2],xf),mix(data[o01+2],data[o11+2],xf),yf)
      const step=4
      const xL=Math.max(1,x0-step),xR=Math.min(sw-2,x0+step)
      const yU=Math.max(1,y0-step),yD=Math.min(sh-2,y0+step)
      const avgG=.25*(data[(y0*sw+xL)*4+1]+data[(y0*sw+xR)*4+1]+data[(yU*sw+x0)*4+1]+data[(yD*sw+x0)*4+1])
      const crisp=(g-avgG)*.55
      return [r+crisp*.85,g+crisp,b+crisp*.65]
    }

    for(let y=0;y<cell;y++){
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
      const t=clamp((bladeBaseY-y)/bladeSpan,0,1)

      const uT=t<cfg.peakShift
        ?Math.pow(clamp(t/cfg.peakShift,0,1),cfg.basePow)
        :Math.pow(clamp((1-t)/(1-cfg.peakShift),0,1),cfg.tipPow)
      const halfW=cfg.width*Math.sin(uT*Math.PI*.5)
      if(halfW<.0015)continue

      const waveL=1+cfg.asym*Math.sin(t*4.1+cfg.seed)+.012*(noise(t*7.5,cfg.seed,503)-.5)
      const waveR=1-cfg.asym*Math.sin(t*3.9+cfg.seed+1.7)+.012*(noise(t*7.5,cfg.seed+11,509)-.5)
      const midShift=.009*Math.sin(t*Math.PI*1.15+cfg.seed)

      const srcY=mix(bladeBot-sh*.04,bladeTop+sh*.10,Math.pow(t,.92))
      const sb=rowBounds[clamp(Math.round(srcY),bladeTop,bladeBot)]
      // Smooth interior sampling span (for notch.png, keep span smooth across the outer
      // margin bite rows so the interior cuticle has zero sudden horizontal jump!)
      let leftSafe=sb.l+Math.round(sb.w*.10)
      let rightSafe=sb.r-Math.round(sb.w*.10)
      if(cfg.notch){
        const symHalf=Math.max(16,Math.min(rightSafe-sw*.5,sw*.5-leftSafe))
        // Use smooth right-side envelope mirrored symmetrically in extent (not pixels!)
        const rightHalf=Math.max(16,(sb.r-sw*.5)*.84)
        leftSafe=Math.max(sb.l+8,Math.round(sw*.5-Math.min(symHalf,rightHalf*.92)))
        rightSafe=Math.min(sb.r-8,Math.round(sw*.5+rightHalf*.92))
      }
      const srcCenter=(leftSafe+rightSafe)*.5
      const cleanHalf=Math.max(16,(rightSafe-leftSafe)*.5)

      for(let x=0;x<cell;x++){
        const dx=(x+.5)/cell-.5-midShift
        let sideW=halfW*(dx<0?waveL:waveR)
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
        const fx=clamp(srcCenter+nx*cleanHalf,leftSafe,Math.max(leftSafe,rightSafe))
        let [r,g,b]=samplePhoto(fx,srcY)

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
  ranges:[3.5,10,38],pitch:1.45,crownRadius:.52,stemRadius:.035,soilDepth:.16,
  niche:{dy:[.45,35],slope:[0,1.02],moisture:[.35,1],sun:[.08,.75],shade:[.22,1],trail:.62,affinity:'nurse-wood'},
  wind:{stem:.54,branch:.80,flutter:.88,gust:.82,touchRadius:.45},
  transmission:[.48,.82,.96,.36],roughness:{foliage:.72,wood:.78,accent:.20},
  forms:[
    {height:.90,reach:.78,canes:7,arch:.56,blossom:0,berry:.84,woodTint:[.54,.84,.28],airy:true},
    {height:1.28,reach:1.06,canes:8,arch:.62,blossom:0,berry:.88,woodTint:[.52,.82,.27],airy:true},
    {height:1.66,reach:1.22,canes:9,arch:.66,blossom:0,berry:.78,woodTint:[.50,.78,.26],airy:true}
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

// Sculpt a single butter-smooth, plump, bright glossy translucent 3D ruby-red
// Vaccinium parvifolium berry:
//   - Small proximal receptacle collar gripping the curved 3D pedicel tip
//   - Smooth (16x9 at LOD 0) slightly-oblate 3D translucent ruby globe with
//     rich deep ruby rim, luminous backlit translucent lower belly glow, and
//     bright crisp glossy specular sheen on the sunward shoulder
//   - Subtle tucked persistent 5-point 3D calyx crown nested neatly into the
//     distal (blossom/bottom) dimple!
function sculptHuckleberry(surf,pedicelTip,hangDir,cfg={}){
  const {
    radius=.0096,wind=[0,0,0,0],lod=0,phase=0
  }=cfg
  const {a:down,u:right,v:fwd}=axisFrame(hangDir)
  const rSide=radius
  const rLong=radius*.95
  const center=plus(pedicelTip,down,rLong*.92)

  // 1. Small proximal pedicel collar / bractlet gripping the top of the berry
  if(lod===0){
    emitOvoid(surf,plus(pedicelTip,down,rLong*.04),down,rSide*.20,rLong*.09,6,2,SEPAL_UV,[.82,.96,.62],wind)
  }

  // 2. Optically smooth (20x12 at LOD 0) glossy translucent jewel-ruby 3D globe!
  //    Sampled from opaque silky white (pnw-forbs slot 1 center) so wet specular highlights
  //    can genuinely reach bright rose-white (255,236,242) against deep translucent ruby!
  const segs=lod===0?20:7
  const rings=lod===0?12:4
  const [bu0,bv0,bu1,bv1]=BERRY_WHITE_UV
  const sunHint=point(.62,.72,.48).normalize()
  // Tight wet glossy specular half-vector on upper sunward shoulder + secondary fill glint
  const specDir=point(.46,.76,.46).normalize()
  const rimSpecDir=point(-.52,.64,.56).normalize()
  // Subsurface internal light refracting brightly through the translucent lower belly!
  const transDir=point(-.22,-.76,.61).normalize()

  const topPole=plus(center,down,-rLong*.96)
  const topIdx=surf.vertex(topPole,down.clone().negate(),mix(bu0,bu1,.5),bv0,[.46,.04,.07],wind)
  let prevStart=-1
  for(let j=1;j<rings;j++){
    const uRing=j/rings
    const phi=uRing*Math.PI
    const sp=Math.sin(phi),cp=Math.cos(phi)
    const dimple=uRing>.85?1-.12*ramp(.85,1,uRing):1
    const ringStart=surf.count
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU+phase
      const ct=Math.cos(th),st=Math.sin(th)
      const lobe5=1+.010*Math.cos(th*5)*sp
      const radial=right.clone().multiplyScalar(ct).addScaledVector(fwd,st)
      const q=center.clone()
        .addScaledVector(radial,rSide*sp*lobe5)
        .addScaledVector(down,-rLong*cp*dimple)
      const n=radial.clone().multiplyScalar(sp/Math.max(1e-4,rSide))
        .addScaledVector(down,-cp/Math.max(1e-4,rLong)).normalize()

      // Physically-inspired translucent ruby jewel shading:
      //   - Deep translucent garnet/wine-ruby in shaded core & upper rim
      //   - Luminous glowing backlit ruby-coral transmission in the lower belly
      //   - Crisp wet glossy white-pink specular highlight on upper sunward shoulder
      //   - Subtle cool Fresnel rim sheen around the translucent edge
      const nds=clamp(n.dot(sunHint))
      const ndh=clamp(n.dot(specDir))
      const ndh2=clamp(n.dot(rimSpecDir))
      const wetSpec=Math.pow(ndh,26)*.95+Math.pow(ndh,7)*.22+Math.pow(ndh2,18)*.28
      const sss=ramp(.28,.86,uRing)*(.55+.45*clamp(n.dot(transDir)+.35))
      const fresnel=Math.pow(clamp(1-Math.abs(n.y)),2.4)*.16

      // Base translucent ruby -> glowing sunlit coral-ruby belly -> crisp white-pink wet specular!
      const baseR=clamp(.44+.32*nds+.38*sss+fresnel*.30,.36,1)
      const baseG=clamp(.035+.055*nds+.22*sss+fresnel*.10,.025,.65)
      const baseB=clamp(.065+.060*nds+.16*sss+fresnel*.14,.045,.62)

      const colR=clamp(mix(baseR,1.0,clamp(wetSpec)),0,1)
      const colG=clamp(mix(baseG,.94,clamp(wetSpec)),0,1)
      const colB=clamp(mix(baseB,.96,clamp(wetSpec)),0,1)

      const texV=mix(bv0,bv1,uRing*.94)
      surf.vertex(q,n,mix(bu0,bu1,i/segs),texV,[colR,colG,colB],wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b,b-1)
        else{const p=prevStart+i;surf.quad(p-1,p,b,b-1)}
      }
    }
    prevStart=ringStart
  }
  const botPole=plus(center,down,rLong*.80)
  const botIdx=surf.vertex(botPole,down,mix(bu0,bu1,.5),bv1,[.34,.03,.05],wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,p,botIdx)
  }

  // 3. Delicate tucked persistent 5-point 3D calyx crown nested neatly in the distal dimple!
  const crownCenter=plus(center,down,rLong*.86)
  emitOvoid(surf,crownCenter,down,rSide*.19,rLong*.05,lod===0?6:5,2,SEPAL_UV,[.52,.42,.34],wind)

  if(lod===0){
    const [su0,sv0,su1,sv1]=SEPAL_UV
    for(let k=0;k<5;k++){
      const az=phase+k*(TAU/5)
      const radDir=right.clone().multiplyScalar(Math.cos(az)).addScaledVector(fwd,Math.sin(az)).normalize()
      const side=point().crossVectors(down,radDir).normalize()
      const tLen=rSide*.21
      const tWid=rSide*.16
      const basePt=plus(crownCenter,radDir,rSide*.15).addScaledVector(down,-rLong*.02)
      const toothPt=(t,sx)=>{
        const hw=tWid*.5*Math.max(.08,1-t*.90)
        // Gently curved inward around the tiny recessed blossom scar (neatly tucked, never spiky claws!)
        const outD=tLen*(.14*t-.20*t*t)
        const dropD=tLen*(.78*t+.10*t*t)
        return plus(basePt,radDir,outD).addScaledVector(down,dropD).addScaledVector(side,sx*hw)
      }
      for(let j=0;j<=2;j++){
        const t=j/2
        for(let i=0;i<=1;i++){
          const sx=(i-.5)*2
          const q=toothPt(t,sx)
          const n=radDir.clone().multiplyScalar(.72).addScaledVector(down,.69).normalize()
          const col=blend([.78,.94,.50],[.68,.42,.36],t)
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

// Graceful S/J-curved 3D pedicel arching outward and downward from twig underside
// into the top of a hanging berry (6 smooth segments so curvature reads clearly close up!).
function emitArchedBerryPedicel(barkTubeFn,wood,p0,outDir,pedLen,strip,wind){
  const pts=[],rads=[]
  const segs=5
  const r0=.0011,r1=.00080
  for(let i=0;i<=segs;i++){
    const t=i/segs
    // Smooth horizontal-outward shoulder curving gently downward into vertical hang!
    const outDist=pedLen*.66*Math.sin(t*Math.PI*.56)
    const dropDist=pedLen*(.12*t+.96*t*t)
    pts.push(plus(p0,outDir,outDist).addScaledVector(UP,-dropDist))
    rads.push(mix(r0,r1,t))
  }
  barkTubeFn(wood,pts,rads,4,strip,{
    tile:.12,
    color:t=>blend([.56,.86,.28],[.66,.54,.30],t*.55),
    wind:()=>wind
  })
  return pts.at(-1)
}

// Smooth botanical color transition: older weathered grey-brown woody root collar
// transitioning cleanly into vibrant fresh green-olive angular canes & twigs.
function caneBarkColor(u,ageShift=1){
  const woody=[.64*ageShift,.48*ageShift,.34*ageShift]
  const olive=[.52*ageShift,.82*ageShift,.28*ageShift]
  const fresh=[.64*ageShift,.95*ageShift,.33*ageShift]
  if(u<.28)return blend(woody,olive,ramp(.10,.28,u))
  return blend(olive,fresh,ramp(.28,.95,u))
}

function twigBarkColorFrom(parentCol,u,ageShift=1){
  const tip=[.68*ageShift,.98*ageShift,.35*ageShift]
  return blend(parentCol,tip,ramp(0,.85,u))
}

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

  const {height:H,reach,canes,arch,berry=.84}=form
  const wProf=species.wind
  const strip=species.barkStrip??3
  const joints=junctionStats()
  const space=new LeafSpace()

  const primaryCount=lod===0?canes:lod===1?Math.max(4,Math.round(canes*.56)):Math.max(3,Math.round(canes*.40))
  const lowCaneCount=lod===0?(variant===0?5:6):lod===1?3:1
  // Finely curved lower & mid cane steps (smooth arching curves, zero sharp polygonal elbows!)
  const caneU=lod===0
    ?[0,.03,.07,.12,.18,.26,.35,.45,.56,.67,.78,.89,1]
    :lod===1
      ?[0,.08,.18,.34,.52,.70,.86,1]
      :[0,.16,.40,.66,.84,1]
  const lowU=lod===0
    ?[0,.06,.14,.25,.38,.54,.72,.88,1]
    :lod===1
      ?[0,.14,.38,.68,1]
      :[0,.32,.68,1]
  const caneSides=lod===0?7:lod===1?6:4
  const twigSides=lod===0?5:lod===1?4:3
  const heightLeafBoost=mix(.98,1.16,clamp((H-.88)/.80))

  const lowAzimuths=[]
  let sampleFork=null
  let sampleBerryLeaf=null
  let sampleLeafPetiole=null
  let sampleBerryCalyx=null
  let berryCount=0
  const maxBerries=lod===0?(variant===0?32:variant===1?44:48):(variant===0?12:14)

  const pickLeafSlot=(u,isFresh)=>{
    const s=r()
    if(isFresh&&s<.52)return 1
    if(u>.74&&s<.44)return 1
    return s<.14?3:s<.34?2:s<.54?1:0
  }

  // Emit delicate alternating 2-ranked photographic oval leaves on real 3D green
  // petioles + underside-hanging 3D ruby berries on gracefully curved pedicels
  // positioned at clear internodes so pedicels NEVER pierce leaves!
  function populateShoot(path,radii,phase,hBase,nodes,cfg={}){
    const {
      isLateral=false,isSubTwig=false,isLow=false,
      allowBerries=true,leafScale=1,recordHero=false,uStartOverride=null
    }=cfg
    const baseLeafLen=(isSubTwig?.064:isLateral?.078:.082)*leafScale*heightLeafBoost
      *(lod===2?1.46:lod===1?1.22:1)
    const formsForShoot=isSubTwig?subForms:isLateral?activeForms:caneLeafForms
    // Leave basal fork collar zone (u < 0.24) clean of blunt petiole stubs on laterals!
    const uStart=uStartOverride??(isLateral?.24:isSubTwig?.22:isLow?.24:.66)

    for(let n=0;n<nodes;n++){
      const isTerminal=n===nodes-1
      const u=nodes===1?.68:(isTerminal?1:mix(uStart,.91,n/Math.max(1,nodes-2)))
      const {p,rad:stemR,tang}=samplePath(path,radii,u)
      const side=point(-tang.z,0,tang.x)
      if(side.lengthSq()<1e-5)side.set(1,0,0)
      side.normalize()
      const hNorm=clamp(hBase+u*(1-hBase))
      const baseW=p.y<=.01?still:helpers.windTuple(wProf,hNorm,clamp(u*.72),0,phase)

      const sides=isTerminal
        ?[0]
        :(lod===0&&(isLateral||isLow||u>.66)?[-1,1]:[(n%2)?1:-1])

      // Decide berry placement at the clear midpoint internode AFTER this leaf node
      // so leaves lift gently above the twig while berries hang cleanly underneath!
      const nextU=n<nodes-2?mix(uStart,.91,(n+1)/Math.max(1,nodes-2)):.94
      const berryU=(u+nextU)*.5
      const canBear=accent&&allowBerries&&!isTerminal&&n>=1&&n<=nodes-2&&p.y>.18&&berryCount<maxBerries
      const forceHero=recordHero&&!sampleBerryLeaf&&n===2
      const berryChance=berry*(isLateral?(lod===0?.34:.22):(lod===0?.18:.12))
      const willBear=canBear&&(forceHero||r()<berryChance)

      let lastLeafInfo=null
      for(const sgn of sides){
        // Lift leaves gently upward on fruiting nodes so underside-hanging berries & curved
        // pedicels stay 100% clear of leaf blades (zero pedicel-through-leaf clipping!)
        const upLift=willBear?.32:(isLow?.24:mix(.18,.04,u)+r(-.08,.10))
        const leafDir=sgn===0
          ?tang.clone().multiplyScalar(.92).addScaledVector(UP,.12).normalize()
          :tang.clone().multiplyScalar(.52)
            .addScaledVector(side,sgn*.82)
            .addScaledVector(UP,upLift).normalize()
        const {along,across,normal}=helpers.sprayFrame(leafDir,UP)
        const rawSize=baseLeafLen*mix(1.14,.78,u)*r(.86,1.16)
        const placed=lod===0
          ?space.sprout(p,{dir:along,across,face:normal,size:rawSize,curl:-.10,width:.38})
          :{dir:along,across,face:normal,size:rawSize,reach:.16}

        const petLen=Math.max(stemR*1.8,placed.size*(lod===0?clamp(placed.reach,.15,.23):.16))
        const stalkRoot=isTerminal?plus(p,tang,-Math.min(.0035,stemR*1.1)):p
        const leafBase=plus(p,placed.dir,petLen)
        if(lod<2){
          // Match terminal petiole base diameter cleanly to twig tip so zero abrupt diameter step occurs!
          const petR0=isTerminal?Math.max(.0010,stemR*.90):Math.max(.0011,stemR*.48)
          helpers.emitStalk(wood,stalkRoot,leafBase,petR0,.00072,strip,[.60,.89,.32],baseW,baseW)
        }

        const slot=pickLeafSlot(u,isTerminal||isSubTwig)
        const distOut=Math.hypot(p.x,p.z)/Math.max(.35,reach)
        const ao=mix(.82,1.08,clamp(hNorm*.56+distOut*.44))
        const tint=[ao*r(.94,1.06),ao*r(.98,1.08),ao*r(.86,.98)]
        emitTracedLeaf(
          leaves,formsForShoot[slot],lod<2?leafBase:p,
          placed.dir.clone().multiplyScalar(placed.size),
          placed.across.clone(),placed.face.clone(),
          tint,baseW,r(-.18,-.02),r(.06,.18),r(-.18,.18)
        )
        lastLeafInfo={
          node:p.clone(),leafBase:leafBase.clone(),dir:placed.dir.clone(),
          across:placed.across.clone(),face:placed.face.clone(),
          size:placed.size,twigTang:tang.clone()
        }
      }

      if(willBear){
        berryCount++
        const {p:bp,tang:btang}=samplePath(path,radii,berryU)
        const bSide=point(-btang.z,0,btang.x)
        if(bSide.lengthSq()<1e-5)bSide.set(1,0,0)
        bSide.normalize()
        const radialOut=point(bp.x,0,bp.z)
        if(radialOut.lengthSq()<1e-4)radialOut.copy(bSide)
        else radialOut.normalize()
        const outDir=radialOut.clone().multiplyScalar(.72).addScaledVector(bSide,((n%2)?1:-1)*.42).normalize()
        const pedLen=.026*r(.92,1.14)
        const bTop=emitArchedBerryPedicel(helpers.barkTube,wood,bp,outDir,pedLen,strip,baseW)
        const hangDir=point(outDir.x*.08,-.996,outDir.z*.08).normalize()
        const bRad=.0096*r(.92,1.10)
        sculptHuckleberry(accent,bTop,hangDir,{radius:bRad,wind:baseW,lod,phase:r(0,TAU)})

        // Record crisp unobstructed macro cameras on outer-facing hero fruiting twigs!
        const distFromAxis=Math.hypot(bp.x,bp.z)
        if(lod===0&&isLateral&&!sampleBerryLeaf&&n>=2&&distFromAxis>reach*.42&&lastLeafInfo){
          const bCenter=plus(bTop,hangDir,bRad*.88)
          const focus=bCenter.clone().lerp(bp,.35)
          // View slightly perpendicular to outDir so the curved J-arch of the 3D pedicel reads cleanly!
          const pedSide=point().crossVectors(UP,outDir).normalize()
          const viewDir=radialOut.clone().multiplyScalar(.74).addScaledVector(pedSide,.58).addScaledVector(UP,-.20).normalize()
          sampleBerryLeaf={
            name:'berry-and-leaf',
            point:focus.toArray(),
            eye:plus(focus,viewDir,.112).toArray(),
            width:.11,fov:34
          }
        }else if(lod===0&&isLateral&&!sampleBerryCalyx&&sampleBerryLeaf&&n>=2&&u>.54&&distFromAxis>reach*.55){
          const bCenter=plus(bTop,hangDir,bRad*.92)
          const pedSide=point().crossVectors(UP,outDir).normalize()
          const viewDir=radialOut.clone().multiplyScalar(.78).addScaledVector(pedSide,.46).addScaledVector(UP,-.36).normalize()
          sampleBerryCalyx={
            name:'berry-calyx',
            point:bCenter.toArray(),
            eye:plus(bCenter,viewDir,.074).toArray(),
            width:.070,fov:32
          }
        }
      }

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

  // 2. Grow gracefully arching, layered green-olive zig-zagging primary canes + low skirt canes!
  //    Wide organic crooked stool footprint (zero pinched bundle, zero hanging spurs, zero V-broom!).
  const totalCanes=primaryCount+lowCaneCount
  for(let c=0;c<totalCanes;c++){
    const isLow=c>=primaryCount
    const isInner=!isLow&&c<2
    const az=isLow
      ?(c-primaryCount)*(TAU/Math.max(1,lowCaneCount))+r(-.32,.32)+.40
      :isInner
        ?c*Math.PI+r(-.48,.48)+.35
        :(c-2)*(TAU/Math.max(1,primaryCount-2))+r(-.26,.26)
    if(isLow)lowAzimuths.push(az)
    const cH=isLow?H*r(.26,.52):isInner?H*r(.76,.98):H*r(.64,1.02)
    const cR=isLow?reach*r(.62,.94):isInner?reach*r(.36,.58):reach*r(.78,1.16)
    const dx=Math.cos(az),dz=Math.sin(az)
    const sideX=-dz,sideZ=dx
    const cPhase=r(.05,.95)
    const uTable=isLow?lowU:caneU

    // Cohesive gnarled woody root crown at soil level (zero floating separated tube bottoms!)
    // splaying crookedly outward through organic basal knees right above ground (y = 0..0.20m)
    // before arching gracefully into airy layered woodland fountain tiers!
    const rootOff=isInner?r(.010,.026):isLow?r(.022,.046):r(.016,.038)
    const bx=dx*rootOff,bz=dz*rootOff
    const crookSign=(c%2?1:-1)*r(.075,.125)
    const sBendSign=(c%3===0?-1:1)*r(.038,.072)
    const basalOutKick=isLow?r(.095,.155):r(.055,.105)
    const rootDepth=r(-.078,-.055)
    const caneR0=isLow?(.0058+.0018*H):(.0082+.0034*cH)
    const archFactor=isLow?.76:isInner?.60:(.54+arch*.24)
    const archPeak=Math.max(.45,Math.sin(Math.min(Math.PI*.5,Math.PI*archFactor)))
    const cPath=[],cRad=[]
    let drift=r(-.03,.03)
    for(let s=0;s<uTable.length;s++){
      const u=uTable[s]
      // Strong crooked woody splay in the lower 28% transitioning into graceful fountain arcs!
      const out=cR*Math.pow(u,isLow?.72:.80)+basalOutKick*Math.sin(clamp(u/.34)*Math.PI)
      const archArc=Math.sin(u*Math.PI*archFactor)/archPeak
      const rise=s===0?rootDepth:s===1&&lod===0?mix(rootDepth,.018,.72):Math.max(.025,cH*archArc)
      const basalCrook=crookSign*Math.sin(clamp(u/.35)*Math.PI)+sBendSign*Math.sin(clamp(u/.56)*TAU)
      drift+=r(-.016,.016)*(1-u*.35)
      const gentleWave=u<.25||lod===2?0:(.022*cR*Math.sin(u*TAU*1.8+c*2.1)+drift*cR*Math.sin(u*Math.PI))
      const yWave=u<.25||lod===2?0:.014*cH*Math.sin(u*TAU*1.6+c)
      cPath.push(point(
        bx+dx*out+sideX*(basalCrook+gentleWave),
        rise+yWave,
        bz+dz*out+sideZ*(basalCrook+gentleWave)
      ))
      // Smoothly flared root collar near ground (u=0.04..0.10) tapering organically below soil (u=0)
      const flare=u<=.01?1.18:u<=.06?1.44:u<=.12?1.24:u<=.18?1.08:1
      cRad.push(Math.max(.0016,caneR0*Math.pow(1-u*.78,.82)*flare))
    }
    for(let s=1;s<cPath.length;s++)space.path([cPath[s-1],cPath[s]],cRad[s-1]*1.4)

    const ageShift=r(.92,1.08)
    const caneSocket=helpers.growWoodStem(wood,cPath,cRad,isLow?twigSides:caneSides,strip,{
      cap:true,aspect:1.7,
      flute:(t,dir,a)=>{
        const baseGnarl=.14*(1-ramp(0,.22,t))*Math.cos(a*4+c*1.4)
        const greenAngles=.08*ramp(.26,.48,t)*Math.cos(a*4+c*1.7)
        return 1+baseGnarl+greenAngles
      },
      color:u=>caneBarkColor(u,ageShift),
      wind:(u,p)=>u<=.18||p.y<=.035?still:helpers.windTuple(wProf,u,u*.72,0,cPhase)
    },{support:lod<2,report:joints})

    // 3. Collared airy zig-zagging lateral twigs (Order 1 + Order 2)
    //    Emerge at natural ascending Y-angles (~35-55 deg from parent cane tangent!) with a
    //    long first segment so growWoodStem()'s socket() + combCollar() seamlessly blends parent
    //    normals and bark grain right into the swollen collar (matching gold-salmonberry.png!).
    const forks=isLow?(lod===0?4:lod===1?2:1):(lod===0?6:lod===1?3:2)
    for(let fk=0;fk<forks;fk++){
      const fu=mix(isLow?.24:.18,.86,fk/Math.max(1,forks-1))
      const {p:origin,rad:parentR,tang:parentTang}=samplePath(cPath,cRad,fu)
      const parentCol=caneBarkColor(fu,ageShift)
      const sideSign=(fk+c)%2?1:-1
      const fAz=az+sideSign*(isLow?r(.32,.72):r(.46,1.05))
      const fLen=cR*(isLow?r(.36,.54):r(.42,.68))*(1-.20*fu)
      const fdx=Math.cos(fAz),fdz=Math.sin(fAz),fsx=-fdz,fsz=fdx

      // Natural ascending Y-crotch collar emergence (~35-42 deg off parent cane tangent!)
      // arching smoothly outward into a graceful horizontal layered woodland shelf (never drooping straight down!).
      const upParent=point(parentTang.x,Math.max(.32,parentTang.y),parentTang.z).normalize()
      const horizDir=point(fdx,.14,fdz).normalize()
      const emergeDir=upParent.clone().multiplyScalar(.74).addScaledVector(horizDir,.67).normalize()
      const fR0=Math.max(.0020,parentR*(lod===0?.46:.35))
      const fSegs=lod===0?5:lod===1?3:2
      const fPath=[],fRad=[]
      for(let s=0;s<=fSegs;s++){
        const u=s/fSegs
        if(s===0){
          fPath.push(origin.clone())
          fRad.push(fR0)
          continue
        }
        // Smooth blend from ascending Y-collar (s=1) into airy horizontal zig-zag spray (s>=2)!
        const zig=s<=1||lod===2?0:((s%2?1:-1)*.042*fLen*Math.sin(u*Math.PI*.85+.25))
        const shelfBlend=Math.pow(u,1.28)
        const shelfDir=point(fdx,Math.max(-.02,.10-.14*u),fdz).normalize()
        const stepVec=emergeDir.clone().lerp(shelfDir,shelfBlend).normalize()
        const q=plus(origin,stepVec,fLen*u).addScaledVector(point(fsx,0,fsz),zig)
        q.y=Math.max(.07,q.y)
        fPath.push(q)
        // Taper smoothly down to petiole scale (~0.00115m) at tip so zero blunt cylindrical stubs occur!
        fRad.push(Math.max(.00115,fR0*Math.pow(1-u*.74,.82)))
      }
      for(let s=1;s<fPath.length;s++)space.path([fPath[s-1],fPath[s]],fRad[s-1]*1.4)

      const latSocket=helpers.growWoodStem(wood,fPath,fRad,twigSides,strip,{
        cap:true,aspect:1.7,
        flute:(t,dir,a)=>1+.08*ramp(.15,.35,t)*Math.cos(a*4+fk),
        color:u=>twigBarkColorFrom(parentCol,u,ageShift),
        wind:(u,p)=>p.y<=.03?still:helpers.windTuple(wProf,clamp(fu+u*(1-fu)),clamp(fu*.72+u*.24),0,cPhase)
      },{parent:lod<2?caneSocket:null,detail:lod===0,support:lod===0&&!isLow&&fLen>.24,report:lod<2?joints:null})

      // Side-profile bareWood camera matched to gold-salmonberry.png framing (0.22m span),
      // showing the smooth ascending collared Y-fork and surrounding zig-zag twigs cleanly!
      if(!sampleFork&&!isLow&&c===2&&fk===2){
        const latDir=fPath[1].clone().sub(fPath[0]).normalize()
        let camDir=point().crossVectors(parentTang,latDir)
        if(camDir.lengthSq()<1e-4)camDir=point(-fdz,0,fdx)
        camDir.normalize()
        if(camDir.x*origin.x+camDir.z*origin.z<0)camDir.negate()
        const focusPt=plus(origin,latDir,parentR*2.2)
        sampleFork={
          name:'cane-fork',
          point:focusPt.toArray(),
          eye:plus(focusPt,camDir,.22).addScaledVector(UP,.025).toArray(),
          width:.21,fov:34,bareWood:true
        }
      }

      // Fine collared Order-2 zig-zag twiglets off longer primary laterals (LOD 0)
      // Kept >= 0.0014m thick so zero sub-pixel floating slivers appear in bareWood close-ups!
      if(lod===0&&latSocket&&fLen>.26&&fk<=3){
        const subCount=1
        for(let st=0;st<subCount;st++){
          const su=fk%2?.44:.62
          const {p:sOrig,rad:sParentR,tang:sPTang}=samplePath(fPath,fRad,su)
          const subParentCol=twigBarkColorFrom(parentCol,su,ageShift)
          const sAz=fAz+((fk+st)%2?1:-1)*r(.52,.90)
          const sLen=fLen*r(.40,.56)
          const sdx=Math.cos(sAz),sdz=Math.sin(sAz),ssx=-sdz,ssz=sdx
          const sEmerge=sPTang.clone().multiplyScalar(.45).addScaledVector(point(sdx,.16,sdz).normalize(),.85).normalize()
          const sPath=[
            sOrig,
            plus(sOrig,sEmerge,sLen*.36).addScaledVector(point(ssx,0,ssz),.010),
            point(sOrig.x+sdx*sLen*.72-ssx*.012,Math.max(.08,sOrig.y+sLen*.12),sOrig.z+sdz*sLen*.72-ssz*.012),
            point(sOrig.x+sdx*sLen,Math.max(.08,sOrig.y+sLen*.08),sOrig.z+sdz*sLen)
          ]
          const sR0=Math.min(sParentR*.46,Math.max(.0015,sParentR*.44))
          const sRad=[sR0,Math.max(.0014,sR0*.84),Math.max(.0014,sR0*.68),Math.max(.0013,sR0*.56)]
          for(let s=1;s<sPath.length;s++)space.path([sPath[s-1],sPath[s]],sRad[s-1]*1.3)
          helpers.growWoodStem(wood,sPath,sRad,5,strip,{
            cap:true,aspect:1.7,
            color:u=>twigBarkColorFrom(subParentCol,u,ageShift),
            wind:(u,p)=>p.y<=.03?still:helpers.windTuple(wProf,clamp(fu+su*(1-fu)),clamp(fu*.72+su*.22+u*.06),0,cPhase)
          },{parent:latSocket,detail:true,report:joints})
          populateShoot(sPath,sRad,cPhase,clamp(fu+su*.3),5,{
            isSubTwig:true,isLow,allowBerries:true,leafScale:.90
          })
        }
      }

      populateShoot(fPath,fRad,cPhase,fu,lod===0?7:lod===1?4:2,{
        isLateral:true,isLow,allowBerries:true,
        leafScale:isLow?.98:1.02,recordHero:!isLow&&c===2&&fk===2
      })
    }

    // Clothe upper slender third of tall primary canes & full low arching skirt canes!
    populateShoot(cPath,cRad,cPhase,0,lod===0?(isLow?7:5):lod===1?4:3,{
      isLateral:false,isLow,allowBerries:!isLow,
      leafScale:isLow?1.06:.98,uStartOverride:isLow?.24:.68
    })
  }

  // Pick clearest azimuthal window for stool-base, framing y = 0.0..0.28m above soil
  // so underground tips stay below frame and crooked multi-stem splay reads clearly!
  let stoolAz=.78
  if(lowAzimuths.length){
    const sorted=[...lowAzimuths].map(a=>((a%TAU)+TAU)%TAU).sort((a,b)=>a-b)
    let bestGap=-1
    for(let i=0;i<sorted.length;i++){
      const a0=sorted[i],a1=i+1<sorted.length?sorted[i+1]:sorted[0]+TAU
      if(a1-a0>bestGap){bestGap=a1-a0;stoolAz=(a0+a1)*.5}
    }
  }
  // Match gold-salal.png bottom-left: natural foliage-framed low view of the crooked
  // woody multi-stem stool base splaying cleanly out of the rootstock crown!
  const stoolCam={
    name:'stool-base',
    point:[0,.085,0],
    eye:[Math.cos(stoolAz)*.42,.105,Math.sin(stoolAz)*.42],
    width:.38,fov:38,bareWood:false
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
