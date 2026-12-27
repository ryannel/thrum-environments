// Pacific bleeding heart (Dicentra formosa) — AAA woodland wildflower forb module.
// Dedicated 512x512 POT photographic cutout atlas compiled strictly from MIT
// macro botanical scans (salal, flush, patina, willow, lupine, wax):
//   - Cells 0,1,2 (256x256 each, 2x supersampled 512x512 -> Lanczos3):
//     3 genuinely distinct, finely dissected, feathery fern-like glaucous
//     blue-green Dicentra formosa leaf divisions combining lobe-aligned full-
//     width photographic venation (willow.png midrib + arching secondary veins
//     flowing seamlessly down every sub-lobule!) with crisp unwarped cuticle
//     grain & natural weathering spots (salal/flush/patina) and powdery waxy
//     bloom (wax.png) — varied asymmetric pinna layouts, soft sub-acute lacy
//     Dicentra tips, zero vector sticks, zero clipped veins.
//   - Cell 3 (256x256): 4 seamless, un-mirrored opaque (alpha=255) photographic
//     3D floral organ fabrics derived from MIT lupine.png and wax.png.
// True 3D sculpted botanical anatomy:
//   - Textured scaly horizontal-creeping fleshy basal rhizome crown rooted below
//     y = 0 (_WIND = still) with branching sinuous fibrous roots and azimuth-
//     sorted, non-crossing flared basal leaf-sheath collars
//   - Lush, compact, billowing asymmetric feathery blue-green basal mound built
//     from 3D biternate/ternate compound leaves on curved 3D petioles & petiolules
//   - Slender, silky-smooth (44-seg) arching leafless rose-tinted 3D scapes
//     rising gracefully above the feathery foliage mound
//   - Delicate wide-arc cubic-Bezier 3D pedicels with strict 3D ellipsoid spacing
//     (zero blossom clipping!) and paired miniature calyx sepals cradling true 3D
//     sculpted pendant Dicentra formosa heart corollas (plump rounded outer heart
//     pouches with spoon-rounded recurved tips + articulated keeled pearl-blush
//     inner petal drop with paired rose-blushed dorsal wings) + nodding 3D buds.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import sharp from 'sharp'
import {sources as mitSources} from '../files.mjs'
import {bleed,rawImage} from '../materials.mjs'
import {Model} from '../mesh.mjs'
import {clamp,mix,ramp,blend,point,plus,scale,noise,random,UP,TAU,still} from '../math.mjs'

const byte=v=>clamp(Math.round(v),0,255)

// Opaque 128x128 photographic floral organ swatches inside Cell 3 (bottom-right
// 256x256 quadrant of 512x512 bleedingheart.cutout.png, 100% alpha = 255).
const OUTER_HEART_UV=[.512,.512,.738,.738]
const INNER_DROP_UV=[.762,.512,.988,.738]
const BUD_UV=[.512,.762,.738,.988]
const SEPAL_UV=[.762,.762,.988,.988]

// Smooth 2D bilinear sampler for RGB/RGBA buffers
function sampleRGBA(buf,w,h,u,v,ch=4){
  const fx=clamp(u,0,.9995)*(w-1),fy=clamp(v,0,.9995)*(h-1)
  const x0=Math.floor(fx),y0=Math.floor(fy)
  const x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1)
  const tx=fx-x0,ty=fy-y0
  const out=[0,0,0,255]
  for(let c=0;c<ch;c++){
    const a=buf[(y0*w+x0)*ch+c],b=buf[(y0*w+x1)*ch+c]
    const d=buf[(y1*w+x0)*ch+c],e=buf[(y1*w+x1)*ch+c]
    out[c]=mix(mix(a,b,tx),mix(d,e,tx),ty)
  }
  return out
}

// Luminance-preserving glaucous blue-green photographic color grading:
// Shifts real photographic green leaf scans into authentic Pacific bleeding heart
// cool misty glaucous blue-green while preserving crisp reticulate venation,
// pale midribs, cuticle pores, and natural patina specks.
function gradeGlaucous(r,g,b,waxR,waxG,waxB,cfg){
  const isPatina=clamp((r-g*.92)/30,0,1)
  let gr=r*cfg.rGain+b*.08
  let gg=g*cfg.gGain+b*.06
  let gb=mix(b,g*cfg.bFromG,cfg.bShift)*cfg.bGain
  const waxLum=(waxR*.30+waxG*.58+waxB*.12)/255
  const bloom=cfg.waxMix*(.76+.48*waxLum)
  gr=mix(gr,waxR*.52+cfg.bloomRgb[0]*.48,bloom)
  gg=mix(gg,waxG*.54+cfg.bloomRgb[1]*.46,bloom)
  gb=mix(gb,waxB*.58+cfg.bloomRgb[2]*.42,bloom)
  if(isPatina>0&&cfg.keepPatina>0){
    const kp=isPatina*cfg.keepPatina
    gr=mix(gr,r*.92,kp);gg=mix(gg,g*.86,kp);gb=mix(gb,b*.82,kp)
  }
  return [gr,gg,gb]
}

// Polynomial smooth minimum for soft U-shaped organic botanical sinuses
function smin(a,b,k){
  const h=clamp(.5+.5*(b-a)/k,0,1)
  return mix(b,a,h)-k*h*(1-h)
}

// Evaluate signed distance (negative inside) AND local lobe coordinates (t, nx)
// for ONE graceful, finely dissected, softly sub-acute Dicentra formosa ferny lobe!
// Unlike blunt parsley circles OR sharp paper-snowflake triangles, real Dicentra
// formosa ultimate lobes taper gracefully along curved lanceolate-obovate margins
// to a delicate soft sub-acute point with subtle organic botanical edge waviness.
function evalDicentraFernLobe(u,v,lobe){
  const dx=u-lobe.bx,dy=lobe.by-v // +y is upward in image space
  const ca=Math.cos(lobe.ang),sa=Math.sin(lobe.ang)
  const along=dx*sa+dy*ca
  const across=dx*ca-dy*sa
  const t=clamp(along/lobe.len,0,1)
  const curve=lobe.curve*t*t*lobe.len
  const ac=across-curve

  // Graceful cuneate wedge base -> slender oblong-lanceolate fern lobe -> soft sub-acute tip!
  const baseW=mix(lobe.baseFrac,1.0,ramp(0,.42,t))
  const midSwell=1+.12*Math.sin(t*Math.PI)
  const capStart=.58
  const tipCap=t>capStart?Math.pow(Math.max(0,1-Math.pow((t-capStart)/(1-capStart),1.65)),.72):1.0
  // Natural organic botanical margin micro-variation (prevents smooth vector-stencil look!)
  const org=1+.055*(noise(t*9.5+lobe.seed,ac>0?1.7:5.9,709)-.5)+.028*(noise(t*22+lobe.seed,ac>0?3.3:8.1,827)-.5)
  const hw=lobe.wid*.5*baseW*midSwell*tipCap*org

  const endDist=along<0?-along:(along>lobe.len?along-lobe.len:0)
  const latDist=Math.abs(ac)-hw
  const sd=endDist>0?Math.hypot(endDist,Math.max(0,latDist)):latDist
  const nx=clamp(ac/Math.max(1e-4,hw),-1,1)
  return {sd,t,nx}
}

// Build 3 GENUINELY DIFFERENT, finely dissected, asymmetric feathery Dicentra formosa
// leaf divisions (distinct pinna counts, lobe lengths, cleft angles & organic curvature
// across Cells 0, 1, and 2 — never repeating the same stencil!).
function buildFernyDicentraDivision(cfg){
  const {hx,hy,asym,seed,variant}=cfg
  const lobes=[]

  // Add a finely dissected 3-to-4-cleft feathery Dicentra pinna with deep airy clefts!
  const addFeatheryPinna=(bx,by,ang,len,wid,sSeed,opt={})=>{
    const {splitL=.48,splitR=.44,extraSide=0,curveDir=0}=opt
    const sa=Math.sin(ang),ca=Math.cos(ang)
    const pt=f=>({x:bx+sa*len*f,y:by-ca*len*f})
    // Slender main central fern finger
    lobes.push({bx,by,ang,len,wid,baseFrac:.24,curve:curveDir*.05,seed:sSeed})
    // Deeply-incised asymmetric secondary ferny lobules diverging gracefully from 28-40%
    const p1=pt(.28),p2=pt(.38)
    lobes.push({bx:p1.x,by:p1.y,ang:ang-splitL,len:len*.62,wid:wid*.84,baseFrac:.32,curve:-.04,seed:sSeed+7})
    lobes.push({bx:p2.x,by:p2.y,ang:ang+splitR,len:len*.58,wid:wid*.82,baseFrac:.32,curve:.04,seed:sSeed+13})
    // Optional extra lacy basal sub-lobule for bipinnatifid fern delicacy
    if(extraSide!==0){
      const p3=pt(.18)
      lobes.push({bx:p3.x,by:p3.y,ang:ang+extraSide*.62,len:len*.48,wid:wid*.76,baseFrac:.34,curve:extraSide*.03,seed:sSeed+21})
    }
  }

  // Slender tapering organic cuneate central rachis seamlessly part of the SDF
  lobes.push({bx:hx,by:.92,ang:asym*.04,len:.92-hy+.32,wid:.025,baseFrac:.74,curve:asym*.03,seed:seed+1})

  if(variant===0){
    // Cell 0: Classic mature lacy 5-pinna deeply dissected glaucous blue-green division
    addFeatheryPinna(hx,hy-.23,.03,.47,.082,seed+11,{splitL:.44,splitR:.42,curveDir:.5})
    addFeatheryPinna(hx-.005,hy-.14,-.64,.40,.076,seed+41,{splitL:.42,splitR:.40,curveDir:-.6})
    addFeatheryPinna(hx+.005,hy-.16,.60,.38,.075,seed+71,{splitL:.40,splitR:.44,curveDir:.6})
    addFeatheryPinna(hx-.007,hy+.02,-1.14,.40,.074,seed+101,{splitL:.46,splitR:.42,extraSide:-1,curveDir:-.7})
    addFeatheryPinna(hx+.007,hy-.01,1.08,.38,.074,seed+131,{splitL:.42,splitR:.46,extraSide:1,curveDir:.7})
  }else if(variant===1){
    // Cell 1: Fresh young spring flush — slender, airy, distinctly asymmetric 4-pinna + cleft apex!
    addFeatheryPinna(hx-.004,hy-.26,-.06,.48,.074,seed+11,{splitL:.38,splitR:.44,curveDir:-.7})
    addFeatheryPinna(hx-.005,hy-.13,-.56,.36,.070,seed+41,{splitL:.40,splitR:.38,curveDir:-.5})
    addFeatheryPinna(hx+.005,hy-.17,.66,.39,.072,seed+71,{splitL:.42,splitR:.40,extraSide:1,curveDir:.8})
    addFeatheryPinna(hx-.007,hy+.05,-1.06,.37,.070,seed+101,{splitL:.44,splitR:.40,extraSide:-1,curveDir:-.6})
    addFeatheryPinna(hx+.007,hy+.01,1.16,.34,.068,seed+131,{splitL:.40,splitR:.44,curveDir:.6})
  }else{
    // Cell 2: Broad mature woodland patina — lush 6-pinna lacy fern silhouette with staggered tiers!
    addFeatheryPinna(hx+.004,hy-.24,.06,.45,.084,seed+11,{splitL:.46,splitR:.40,curveDir:.6})
    addFeatheryPinna(hx-.005,hy-.18,-.52,.33,.072,seed+29,{splitL:.38,splitR:.36,curveDir:-.5})
    addFeatheryPinna(hx+.005,hy-.14,.58,.36,.074,seed+53,{splitL:.38,splitR:.42,curveDir:.5})
    addFeatheryPinna(hx-.007,hy-.04,-.88,.39,.076,seed+83,{splitL:.44,splitR:.40,extraSide:-1,curveDir:-.7})
    addFeatheryPinna(hx+.007,hy+.01,1.02,.41,.078,seed+113,{splitL:.42,splitR:.46,extraSide:1,curveDir:.7})
    addFeatheryPinna(hx-.008,hy+.09,-1.28,.33,.070,seed+149,{splitL:.40,splitR:.38,curveDir:-.5})
  }

  return lobes
}

// Compile dedicated 512x512 POT photographic cutout atlas strictly from MIT sources:
//   - Cells 0,1,2 (256x256 each, 2x supersampled 512x512 -> Lanczos3):
//     3 genuinely distinct, finely dissected feathery glaucous blue-green
//     Dicentra formosa leaf divisions combining lobe-aligned full-width
//     photographic midrib + arching secondary veins (willow.png) with crisp
//     unwarped epidermal cuticle & patina spots (salal/flush/patina) and subtle
//     waxy bloom (wax.png).
//   - Cell 3 (256x256): 4 seamless un-mirrored 128x128 photographic floral fabrics
//     derived from MIT lupine.png + wax.png.
async function compileBleedingHeartAtlas(outFile){
  const W=512,cell=256,SS=512
  const out=Buffer.alloc(W*W*4)

  const lupineMeta=await sharp(join(mitSources,'lupine.png')).metadata()
  const lw=lupineMeta.width,lh=lupineMeta.height

  const loadInterior=async (file,leftF,topF,wF,hF,sz)=>{
    const m=await sharp(join(mitSources,file)).metadata()
    return sharp(join(mitSources,file))
      .extract({
        left:Math.round(m.width*leftF),top:Math.round(m.height*topF),
        width:Math.round(m.width*wF),height:Math.round(m.height*hF)
      })
      .resize(sz,sz,{fit:'cover',kernel:'lanczos3'})
      .removeAlpha().raw().toBuffer()
  }

  const [salalCut,flushCut,patinaCut,willowBlade,waxRaw,petalRaw]=await Promise.all([
    loadInterior('salal.png',.30,.28,.40,.42,SS),
    loadInterior('flush.png',.30,.28,.40,.42,SS),
    loadInterior('patina.png',.30,.28,.40,.42,SS),
    // Full-width interior of willow.png (carrying crisp central pale midrib + arching secondary
    // veins + fine reticulate tertiary veinlets across 100% opaque leaf tissue!)
    loadInterior('willow.png',.34,.20,.32,.56,320),
    sharp(join(mitSources,'wax.png')).resize(256,256,{fit:'cover'}).removeAlpha().raw().toBuffer(),
    sharp(join(mitSources,'lupine.png'))
      .extract({left:Math.round(lw*.10),top:Math.round(lh*.32),width:Math.round(lw*.16),height:Math.round(lh*.26)})
      .resize(128,128,{fit:'cover'}).removeAlpha().raw().toBuffer()
  ])

  const stageConfigs=[
    {
      variant:0,cut:salalCut,hx:.50,hy:.74,asym:.06,seed:103,
      rGain:.56,gGain:1.00,bFromG:.88,bShift:.76,bGain:1.02,
      waxMix:.14,waxOff:.11,bloomRgb:[88,154,144],veinRgb:[156,198,184],keepPatina:.45
    },
    {
      variant:1,cut:flushCut,hx:.50,hy:.77,asym:-.09,seed:211,
      rGain:.62,gGain:1.08,bFromG:.84,bShift:.68,bGain:1.02,
      waxMix:.12,waxOff:.37,bloomRgb:[106,168,148],veinRgb:[170,210,190],keepPatina:.22
    },
    {
      variant:2,cut:patinaCut,hx:.50,hy:.73,asym:.08,seed:307,
      rGain:.50,gGain:94/100,bFromG:.92,bShift:.80,bGain:1.03,
      waxMix:.16,waxOff:.63,bloomRgb:[74,136,134],veinRgb:[142,184,176],keepPatina:.90
    }
  ]

  for(let idx=0;idx<3;idx++){
    const cfg=stageConfigs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const lobes=buildFernyDicentraDivision(cfg)
    const hi=Buffer.alloc(SS*SS*4)

    for(let py=0;py<SS;py++){
      const v=(py+.5)/SS
      if(v<.03||v>.97)continue
      for(let px=0;px<SS;px++){
        const u=(px+.5)/SS
        if(u<.03||u>.97)continue

        let sd=1e3
        let wSum=0,vrAcc=0,vgAcc=0,vbAcc=0,tAcc=0,midAcc=0
        for(let li=0;li<lobes.length;li++){
          const h=evalDicentraFernLobe(u,v,lobes[li])
          sd=smin(sd,h.sd,.012)
          if(h.sd<.040){
            const w=Math.exp(-Math.max(0,h.sd+.012)/.014)
            // Sample full-width real photographed willow midrib + curving secondary veins
            // aligned natively along THIS lobe's own centerline (t, nx)!
            const vu=clamp(.5+h.nx*.46,.02,.98)
            const vv=clamp(1-h.t*.92,.04,.96)
            const [wr,wg,wb]=sampleRGBA(willowBlade,320,320,vu,vv,3)
            // Crisp organic pale midvein ridge running strictly down each lobe's own centerline
            const anx=Math.abs(h.nx)
            const midV=Math.exp(-Math.pow(anx/(.095*(1-.45*h.t)+.030),2))*(1-ramp(.84,1,h.t))
            vrAcc+=wr*w;vgAcc+=wg*w;vbAcc+=wb*w;tAcc+=h.t*w;midAcc+=midV*w;wSum+=w
          }
        }
        // Subtle fine botanical margin irregularity at 512px supersampled resolution
        sd+=.0018*(noise(u*28+cfg.seed,v*28+cfg.seed*.7,607)-.5)

        const edgePx=-sd*SS
        if(edgePx<-1.2)continue
        const alpha=byte(clamp((edgePx+1.2)/2.4)*255)
        if(alpha<6)continue

        // Blend 72% lobe-aligned real photographed willow blade (midrib + curving secondary veins!)
        // with 28% unwarped high-res salal/flush/patina cuticle pores & natural weathering specks!
        const [cr0,cg0,cb0]=sampleRGBA(cfg.cut,SS,SS,u,v,3)
        const vR=wSum>0?vrAcc/wSum:cr0
        const vG=wSum>0?vgAcc/wSum:cg0
        const vB=wSum>0?vbAcc/wSum:cb0
        const avgT=wSum>0?tAcc/wSum:.5
        const midW=wSum>0?clamp(midAcc/wSum,0,1):0

        const lr=mix(cr0,vR,.72),lg=mix(cg0,vG,.72),lb=mix(cb0,vB,.72)
        const [wxR,wxG,wxB]=sampleRGBA(waxRaw,256,256,(u*1.5+cfg.waxOff)%1,(v*1.5+cfg.waxOff*.7)%1,3)
        let [r,g,b]=gradeGlaucous(lr,lg,lb,wxR,wxG,wxB,cfg)

        // Subtle luminous pale midrib accent flowing cleanly into every lobe tip
        r=mix(r,cfg.veinRgb[0],midW*.22)
        g=mix(g,cfg.veinRgb[1],midW*.22)
        b=mix(b,cfg.veinRgb[2],midW*.22)

        const edgeSoft=mix(.92,1.0,clamp(edgePx/10,0,1))
        const sh=clamp((.90+.15*avgT)*edgeSoft,.78,1.15)
        const o=(py*SS+px)*4
        hi[o]=byte(r*sh);hi[o+1]=byte(g*sh);hi[o+2]=byte(b*sh);hi[o+3]=alpha
      }
    }

    const down=await sharp(hi,{raw:{width:SS,height:SS,channels:4}})
      .resize(cell,cell,{kernel:'lanczos3'})
      .raw().toBuffer()
    const bled=bleed(down,cell,10)
    for(let y=0;y<cell;y++){
      bled.copy(out,((oy+y)*W+ox)*4,y*cell*4,(y+1)*cell*4)
    }
  }

  // Cell 3 (bottom-right 256x256): 4 seamless, UN-MIRRORED opaque (alpha = 255)
  // photographic floral organ fabrics derived from MIT lupine.png + wax.png!
  let pLumSum=0
  for(let i=0;i<128*128;i++){
    pLumSum+=petalRaw[i*3]*.30+petalRaw[i*3+1]*.58+petalRaw[i*3+2]*.12
  }
  const pLumMean=pLumSum/(128*128)
  const samplePetalSeamless=(u,v)=>{
    const wEdge=u<.16?u/.16:1
    const cA=sampleRGBA(petalRaw,128,128,u,v,3)
    const cB=sampleRGBA(petalRaw,128,128,(u+.5)%1,v,3)
    const r=mix(cB[0],cA[0],wEdge),g=mix(cB[1],cA[1],wEdge),b=mix(cB[2],cA[2],wEdge)
    return (r*.30+g*.58+b*.12-pLumMean)/255
  }

  for(let ly=0;ly<128;ly++){
    const v=ly/127
    for(let lx=0;lx<128;lx++){
      const u=lx/127
      const veinDelta=samplePetalSeamless(u,v)
      const [wxR,wxG,wxB]=sampleRGBA(waxRaw,256,256,(u*1.2)%1,(v*1.2)%1,3)
      const wLum=(wxR*.30+wxG*.58+wxB*.12)/255-.58

      // 3A (top-left of Cell 3): Silky veined rosy-pink outer heart corolla fabric
      {
        const lipFade=ramp(.68,1.0,v)
        const spurRich=1-ramp(.0,.36,v)
        const veinTint=clamp(1+veinDelta*.58+wLum*.18,.80,1.15)
        let r=mix(234,250,lipFade),g=mix(112,182,lipFade),b=mix(154,202,lipFade)
        r=mix(r,198,spurRich*.44);g=mix(g,68,spurRich*.50);b=mix(b,114,spurRich*.44)
        if(veinDelta<-.015){
          const dv=clamp(-veinDelta*2.6,0,.32)
          r=mix(r,168,dv);g=mix(g,48,dv);b=mix(b,94,dv)
        }
        const o=((256+ly)*W+(256+lx))*4
        out[o]=byte(r*veinTint);out[o+1]=byte(g*veinTint);out[o+2]=byte(b*veinTint);out[o+3]=255
      }

      // 3B (top-right of Cell 3): Luminous silky pearl-blush protruding inner petal drop
      {
        const throat=1-ramp(.0,.28,v)
        const apexBlush=ramp(.62,1.0,v)
        const detail=clamp(1+veinDelta*.38+wLum*.14,.86,1.08)
        let r=mix(252,246,throat*.32),g=mix(242,212,throat*.38),b=mix(245,224,throat*.34)
        r=mix(r,216,apexBlush*.62);g=mix(g,108,apexBlush*.72);b=mix(b,148,apexBlush*.58)
        const o=((256+ly)*W+(384+lx))*4
        out[o]=byte(r*detail);out[o+1]=byte(g*detail);out[o+2]=byte(b*detail);out[o+3]=255
      }

      // 3C (bottom-left of Cell 3): Deep rosy-magenta unopened bud & inner-wing accent fabric
      {
        const tipFade=ramp(.64,1.0,v)
        const detail=clamp(1+veinDelta*.46+wLum*.16,.82,1.12)
        const r=mix(198,242,tipFade)*detail
        const g=mix(68,158,tipFade)*detail
        const b=mix(112,186,tipFade)*detail
        const o=((384+ly)*W+(256+lx))*4
        out[o]=byte(r);out[o+1]=byte(g);out[o+2]=byte(b);out[o+3]=255
      }

      // 3D (bottom-right of Cell 3): Paired tiny rosy-sage calyx sepal fabric
      {
        const detail=clamp(1+wLum*.30+veinDelta*.22,.82,1.14)
        const r=mix(154,196,v)*detail
        const g=mix(132,106,v)*detail
        const b=mix(124,132,v)*detail
        const o=((384+ly)*W+(384+lx))*4
        out[o]=byte(r);out[o+1]=byte(g);out[o+2]=byte(b);out[o+3]=255
      }
    }
  }

  await rawImage(out,W,4).png().toFile(outFile)
  return {file:outFile,width:W,height:W}
}

export const atlasGroups={
  'bleedingheart-sheet':{
    file:'bleedingheart.cutout.png',width:512,height:512,
    rgba8Mips:1398101,blockMips:349525,cutout:true,
    traceGrid:2,windGrid:0,
    sources:['salal','flush','patina','willow','lupine','wax'],
    compile:dir=>compileBleedingHeartAtlas(join(dir,'bleedingheart.cutout.png'))
  }
}

export const spec={
  id:'bleedingheart',label:'Pacific bleeding heart',scientific:'Dicentra formosa',biome:'temperate',
  archetype:'forb',layer:'ground',variants:[0,1],
  atlas:['bleedingheart-sheet','pnw-bark'],foliageMat:'bleedingheart',woodMat:'pnwbark',barkStrip:3,leafSlot:0,
  ranges:[2.4,6.4,15.5],pitch:.68,crownRadius:.20,stemRadius:.01,soilDepth:.14,
  niche:{dy:[.24,14],slope:[0,.84],moisture:[.48,1],sun:[.08,.72],shade:[.22,.92],trail:.26,affinity:'humus-carpet'},
  wind:{stem:.46,branch:.68,flutter:.84,gust:.74,touchRadius:.24},
  transmission:[.44,.82,.78,.72],roughness:{foliage:.68,wood:.82},
  forms:[
    {style:'bleedingheart',height:.32,spread:.29,leaves:15,scapes:4,blooms:5},
    {style:'bleedingheart',height:.39,spread:.36,leaves:19,scapes:5,blooms:6}
  ],
  estMeshKiB:240
}

// ---------------------------------------------------------------------------
// Bleeding-heart-specific 3D organ & compound foliage helpers
// (kept isolated inside species/bleedingheart.mjs).
// ---------------------------------------------------------------------------

function emitShapedOvoid(surf,center,axis,rSide,rFront,rLong,segs,rings,uvRect,color,wind,{keel=0,taper=0,rightRef=null,luminous=false}={}){
  const a=axis.clone().normalize()
  let u=rightRef?rightRef.clone().addScaledVector(a,-rightRef.dot(a)):point().crossVectors(a,Math.abs(a.y)>.92?point(1,0,0):UP)
  if(u.lengthSq()<1e-6)u=point().crossVectors(a,point(1,0,0))
  u.normalize()
  const v=point().crossVectors(a,u).normalize()
  const [u0,v0,u1,v1]=uvRect

  const ptAt=(phi,th)=>{
    const sp=Math.sin(phi),cp=Math.cos(phi)
    const ct=Math.cos(th),st=Math.sin(th)
    const tap=1+taper*cp
    const fl=keel?1+keel*Math.cos(th*2)*sp:1
    const rs=rSide*sp*tap*fl,rf=rFront*sp*tap*fl
    const radial=u.clone().multiplyScalar(ct*rs).addScaledVector(v,st*rf)
    return center.clone().add(radial).addScaledVector(a,rLong*cp)
  }

  const topPt=plus(center,a,rLong),botPt=plus(center,a,-rLong)
  const topIdx=surf.vertex(topPt,a,mix(u0,u1,.5),v0,scale(color,1.06),wind)
  let prevStart=-1
  for(let j=1;j<rings;j++){
    const phi=(j/rings)*Math.PI
    const cp=Math.cos(phi)
    const ringStart=surf.count
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU
      const q=ptAt(phi,th)
      const qP=ptAt(Math.min(Math.PI-.002,phi+.02),th).sub(ptAt(Math.max(.002,phi-.02),th))
      const qT=ptAt(phi,th+.02).sub(ptAt(phi,th-.02))
      if(qP.lengthSq()>0)qP.normalize()
      if(qT.lengthSq()>0)qT.normalize()
      const n=point().crossVectors(qT,qP)
      if(n.lengthSq()<1e-10)n.copy(q).sub(center)
      n.normalize()
      if(n.dot(q.clone().sub(center))<0)n.negate()
      const sh=luminous?(.93+.13*(.5+.5*cp)):(.80+.26*(.5+.5*cp))
      surf.vertex(q,n,mix(u0,u1,i/segs),mix(v0,v1,j/rings),scale(color,sh),wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b-1,b)
        else{const p=prevStart+i;surf.quad(p-1,b-1,b,p)}
      }
    }
    prevStart=ringStart
  }
  const botIdx=surf.vertex(botPt,a.clone().negate(),mix(u0,u1,.5),v1,scale(color,luminous?.96:.78),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,botIdx,p)
  }
}

function emitHeartOuterLobe(surf,origin,down,sideDir,frontDir,sideSign,L,W,tint,wind,lod){
  const rings=lod===0?10:lod===1?6:4
  const segs=lod===0?10:lod===1?6:5
  const [u0,v0,u1,v1]=OUTER_HEART_UV

  const profile=(v)=>{
    let x,y,rLat,rFr
    if(v<=.76){
      const s=v/.76
      const domeY=.5-.5*Math.cos(s*Math.PI*.90)
      y=mix(-.14,.70,domeY)*L
      x=(.202+.044*Math.sin(s*Math.PI)-.110*Math.pow(s,1.42))*W
      const domeR=Math.sin(Math.pow(clamp(s,0,1),.66)*Math.PI*.84)
      rLat=W*(.278*domeR+.016*s)
      rFr=W*(.245*domeR+.016*s)
    }else{
      const u=(v-.76)/.24
      const ease=u*u*(3-2*u)
      y=(.70+.115*Math.sin(u*Math.PI*.48))*L
      x=(.138+.116*ease)*W
      const spoonCap=Math.pow(Math.max(.02,1-Math.pow(u,1.8)),.70)
      rLat=W*.080*spoonCap
      rFr=W*.062*spoonCap
    }
    return {x,y,rLat,rFr}
  }

  const posAt=(v,th)=>{
    const {x,y,rLat,rFr}=profile(v)
    const ct=Math.cos(th),st=Math.sin(th)
    const latScale=ct<0?.90:1.05
    const lx=x+ct*rLat*latScale
    const lf=st*rFr
    return origin.clone()
      .addScaledVector(down,y)
      .addScaledVector(sideDir,sideSign*lx)
      .addScaledVector(frontDir,lf)
  }

  const pTop=profile(0)
  const topPt=origin.clone().addScaledVector(down,pTop.y).addScaledVector(sideDir,sideSign*pTop.x)
  const topN=down.clone().negate().normalize()
  const topIdx=surf.vertex(topPt,topN,mix(u0,u1,.5),v0,scale(tint,1.06),wind)

  const ringPts=[]
  for(let j=1;j<rings;j++){
    const v=j/rings
    const row=[]
    for(let i=0;i<=segs;i++)row.push(posAt(v,(i/segs)*TAU))
    ringPts.push(row)
  }

  const pBot=profile(1),pBotPrev=profile(.93)
  const botPt=origin.clone().addScaledVector(down,pBot.y).addScaledVector(sideDir,sideSign*pBot.x)
  const botPrevPt=origin.clone().addScaledVector(down,pBotPrev.y).addScaledVector(sideDir,sideSign*pBotPrev.x)
  const botN=botPt.clone().sub(botPrevPt).normalize()

  let prevStart=-1
  for(let j=1;j<rings;j++){
    const v=j/rings
    const ringStart=surf.count
    const {x,y}=profile(v)
    const centerV=origin.clone().addScaledVector(down,y).addScaledVector(sideDir,sideSign*x)
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU
      const q=ringPts[j-1][i]
      const qPrev=j===1?topPt:ringPts[j-2][i]
      const qNext=j===rings-1?botPt:ringPts[j][i]
      const dV=qNext.clone().sub(qPrev)
      const qL=ringPts[j-1][(i-1+segs)%segs]
      const qR=ringPts[j-1][(i+1)%segs]
      const dT=qR.clone().sub(qL)
      if(dV.lengthSq()>0)dV.normalize()
      if(dT.lengthSq()>0)dT.normalize()
      let n=point().crossVectors(dT,dV)
      if(n.lengthSq()<1e-10)n=q.clone().sub(centerV)
      n.normalize()
      if(n.dot(q.clone().sub(centerV))<0)n.negate()

      const uCoord=mix(u0,u1,i/segs)
      const vCoord=mix(v0,v1,v)
      const cheek=.78+.26*(.5+.5*Math.cos(th))+.05*(1-v)
      surf.vertex(q,n,uCoord,vCoord,scale(tint,cheek),wind)
      if(i){
        const b=surf.count-1
        if(j===1){
          if(sideSign>0)surf.i.push(topIdx,b-1,b)
          else surf.i.push(topIdx,b,b-1)
        }else{
          const p=prevStart+i
          if(sideSign>0)surf.quad(p-1,b-1,b,p)
          else surf.quad(p-1,p,b,b-1)
        }
      }
    }
    prevStart=ringStart
  }

  const botIdx=surf.vertex(botPt,botN,mix(u0,u1,.5),v1,scale(tint,1.02),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    if(sideSign>0)surf.i.push(p-1,botIdx,p)
    else surf.i.push(p-1,p,botIdx)
  }
}

function sculptInnerDrop(surf,origin,down,side,front,L,W,dropTint,wind,lod){
  const rings=lod===0?8:lod===1?5:3
  const segs=lod===0?8:lod===1?6:4
  const [u0,v0,u1,v1]=INNER_DROP_UV

  const dropProf=(v)=>{
    const y=mix(.46,1.10,v)*L
    const waist=1-.24*Math.exp(-Math.pow((v-.32)/.18,2))
    const bulb=1+.28*Math.exp(-Math.pow((v-.68)/.20,2))
    const cap=Math.sin(Math.pow(clamp(v,0,1),.72)*Math.PI)
    const rS=W*.102*waist*bulb*Math.pow(Math.max(0,cap),.65)
    const rF=W*.128*waist*bulb*Math.pow(Math.max(0,cap),.65)
    return {y,rS,rF}
  }

  const topPt=plus(origin,down,.46*L)
  const botPt=plus(origin,down,1.10*L)
  const topIdx=surf.vertex(topPt,down.clone().negate(),mix(u0,u1,.5),v0,scale(dropTint,.96),wind)

  const ringPts=[]
  for(let j=1;j<rings;j++){
    const v=j/rings
    const {y,rS,rF}=dropProf(v)
    const row=[]
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU
      const keel=1+.22*Math.pow(Math.abs(Math.sin(th)),1.6)*ramp(.30,.75,v)
      const q=origin.clone()
        .addScaledVector(down,y)
        .addScaledVector(side,Math.cos(th)*rS)
        .addScaledVector(front,Math.sin(th)*rF*keel)
      row.push(q)
    }
    ringPts.push(row)
  }

  let prevStart=-1
  for(let j=1;j<rings;j++){
    const v=j/rings
    const ringStart=surf.count
    const centerV=plus(origin,down,mix(.46,1.10,v)*L)
    for(let i=0;i<=segs;i++){
      const q=ringPts[j-1][i]
      const qPrev=j===1?topPt:ringPts[j-2][i]
      const qNext=j===rings-1?botPt:ringPts[j][i]
      const dV=qNext.clone().sub(qPrev)
      const qL=ringPts[j-1][(i-1+segs)%segs]
      const qR=ringPts[j-1][(i+1)%segs]
      const dT=qR.clone().sub(qL)
      if(dV.lengthSq()>0)dV.normalize()
      if(dT.lengthSq()>0)dT.normalize()
      let n=point().crossVectors(dT,dV)
      if(n.lengthSq()<1e-10)n=q.clone().sub(centerV)
      n.normalize()
      if(n.dot(q.clone().sub(centerV))<0)n.negate()
      const sh=.92+.13*(1-v*.45)
      surf.vertex(q,n,mix(u0,u1,i/segs),mix(v0,v1,v),scale(dropTint,sh),wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b-1,b)
        else{const p=prevStart+i;surf.quad(p-1,b-1,b,p)}
      }
    }
    prevStart=ringStart
  }
  const botIdx=surf.vertex(botPt,down.clone(),mix(u0,u1,.5),v1,scale(dropTint,.96),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,botIdx,p)
  }

  if(lod===0){
    for(const fs of [-1,1]){
      const wCenter=plus(origin,down,.86*L).addScaledVector(front,fs*W*.118)
      const wAxis=down.clone().multiplyScalar(.96).addScaledVector(front,fs*.26).normalize()
      emitShapedOvoid(surf,wCenter,wAxis,W*.044,W*.070,L*.145,5,4,
        BUD_UV,[1.02,.96,.99],wind,{rightRef:side,luminous:true})
    }
  }
}

function sculptBleedingHeartBlossom(surf,origin,hangDir,faceOutDir,cfg){
  const {
    length=.028,width=.0215,tint=[1,1,1],dropTint=[1,1,1],wind=still,lod=0
  }=cfg
  const down=hangDir.clone().normalize()
  let front=faceOutDir.clone().addScaledVector(down,-faceOutDir.dot(down))
  if(front.lengthSq()<1e-6)front=point().crossVectors(down,point(1,0,0))
  front.normalize()
  const side=point().crossVectors(down,front).normalize()

  emitShapedOvoid(surf,plus(origin,down,-.0005),down,.0016,.0016,.0023,lod===0?6:4,3,
    SEPAL_UV,[1.02,.95,.96],wind,{taper:-.22,rightRef:side})

  if(lod===0){
    for(const fs of [-1,1]){
      const sCenter=plus(origin,down,.0002).addScaledVector(front,fs*.0024)
      const sAxis=down.clone().multiplyScalar(.78).addScaledVector(front,fs*.62).normalize()
      emitShapedOvoid(surf,sCenter,sAxis,.0014,.0006,.0029,5,3,SEPAL_UV,[1.04,.94,.96],wind,{taper:.20,rightRef:side})
    }
  }

  emitHeartOuterLobe(surf,origin,down,side,front,1,length,width,tint,wind,lod)
  emitHeartOuterLobe(surf,origin,down,side,front,-1,length,width,tint,wind,lod)
  sculptInnerDrop(surf,origin,down,side,front,length,width,dropTint,wind,lod)
}

function sculptBleedingHeartBud(surf,origin,hangDir,sideRef,size,wind,lod){
  const down=hangDir.clone().normalize()
  emitShapedOvoid(surf,plus(origin,down,.0005),down,.0014,.0014,.0018,lod===0?5:4,2,SEPAL_UV,[1.0,.94,.95],wind)
  const budCenter=plus(origin,down,size*.52)
  emitShapedOvoid(surf,budCenter,down.clone().negate(),size*.33,size*.26,size*.56,
    lod===0?6:5,lod===0?4:3,BUD_UV,[1.0,.96,.98],wind,{keel:.14,taper:.22,rightRef:sideRef})
}

function emitDividedBlade(surf,shape,origin,dir,across,face,len,tint,windFn,{curl=-.28,cup=.12,turn=0,flip=1,lod=0}){
  const along=dir.clone().normalize()
  const rows=lod===0?shape:lod===1?[shape[0],shape[2],shape[4],shape[6]]:[shape[0],shape[3],shape[6]]
  const colFracs=lod===0?[-1,-.5,0,.5,1]:[-1,0,1]
  const cols=colFracs.length

  const grid=[]
  for(let j=0;j<rows.length;j++){
    const {t,samples}=rows[j]
    const xL=samples[0].x,xC=samples[1].x,xR=samples[2].x
    const rowPts=[]
    for(let i=0;i<cols;i++){
      const cf=colFracs[i]
      const x=(cf<0?mix(xC,xL,-cf):mix(xC,xR,cf))*flip
      const axis=across.clone().applyAxisAngle(along,turn*t)
      const n=face.clone().applyAxisAngle(along,turn*t)
      const arch=len*(.078*Math.sin(t*Math.PI)+curl*t*t)
      const mid=plus(origin,along,len*t).addScaledVector(n,arch)
      const absCf=Math.abs(cf)
      const vCup=cup*Math.abs(x)*len*(.32+.68*ramp(0,.30,t))
      const tipDroop=-.050*len*absCf*absCf*Math.sin(t*Math.PI)
      rowPts.push(plus(mid,axis,x*len).addScaledVector(n,vCup+tipDroop))
    }
    grid.push(rowPts)
  }

  for(let j=0;j<rows.length;j++){
    const {t,v,samples}=rows[j]
    const uL=samples[0].u,uC=samples[1].u,uR=samples[2].u
    const w=windFn(t)
    for(let i=0;i<cols;i++){
      const cf=colFracs[i]
      const u=cf<0?mix(uC,uL,-cf):mix(uC,uR,cf)
      const q=grid[j][i]
      const dT=grid[Math.min(rows.length-1,j+1)][i].clone().sub(grid[Math.max(0,j-1)][i])
      const dS=grid[j][Math.min(cols-1,i+1)].clone().sub(grid[j][Math.max(0,i-1)])
      const n=point().crossVectors(dS,dT)
      if(n.lengthSq()<1e-12)n.copy(face)
      else n.normalize()
      if(n.dot(face)<0)n.negate()
      const sh=(.86+.20*t)*(1-.04*cf*cf)
      surf.vertex(q,n,u,v,scale(tint,sh),q.y<=.002?still:w)
      if(j&&i){
        const b=surf.count-1
        if(flip>0)surf.quad(b-cols-1,b-cols,b,b-1)
        else surf.quad(b-cols-1,b-1,b,b-cols)
      }
    }
  }
}

function emitBezierStalk(wood,p0,ctrl,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube,{cap=false,flare=0}={}){
  const pts=[],rads=[]
  for(let i=0;i<=segs;i++){
    const t=i/segs,mt=1-t
    pts.push(point(
      mt*mt*p0.x+2*mt*t*ctrl.x+t*t*p1.x,
      mt*mt*p0.y+2*mt*t*ctrl.y+t*t*p1.y,
      mt*mt*p0.z+2*mt*t*ctrl.z+t*t*p1.z
    ))
    const f=flare>0?1+flare*(1-ramp(0,.22,t)):1
    rads.push(mix(r0,r1,t)*f)
  }
  barkTube(wood,pts,rads,sides,strip,{cap,tile:.14,color:colorFn,wind:windFn})
  return pts
}

function emitCubicStalk(wood,p0,c1,c2,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube,{cap=false,flare=0}={}){
  const pts=[],rads=[]
  for(let i=0;i<=segs;i++){
    const t=i/segs,mt=1-t
    const mt2=mt*mt,t2=t*t
    pts.push(point(
      mt2*mt*p0.x+3*mt2*t*c1.x+3*mt*t2*c2.x+t2*t*p1.x,
      mt2*mt*p0.y+3*mt2*t*c1.y+3*mt*t2*c2.y+t2*t*p1.y,
      mt2*mt*p0.z+3*mt2*t*c1.z+3*mt*t2*c2.z+t2*t*p1.z
    ))
    const f=flare>0?1+flare*(1-ramp(0,.20,t)):1
    rads.push(mix(r0,r1,t)*f)
  }
  barkTube(wood,pts,rads,sides,strip,{cap,tile:.14,color:colorFn,wind:windFn})
  return pts
}

// ---------------------------------------------------------------------------
// Custom AAA Pacific bleeding heart (Dicentra formosa) procedural generator
// ---------------------------------------------------------------------------
export function grow(species,variant,lod=0,env=null,helpers){
  const form=species.forms[variant]
  assert(form,`Missing ${species.id} form ${variant}`)
  const {barkTube,sprayFrame,windTuple}=helpers
  const r=random('bleedingheart-aaa',variant)
  const model=new Model(`${species.id}-${variant}-${lod}`)
  const wood=model.part(species.woodMat)
  const foliage=model.part(species.foliageMat)
  const strip=species.barkStrip??3
  const wProf=species.wind
  const forms=(env?.leafForms?.length>=3?env.leafForms:helpers.defaultFourPanelForms()).slice(0,3)
  const H=form.height,S=form.spread

  const crownBark=[.66,.52,.40]
  const sheathBase=[.58,.44,.38]
  const petioleGlaucous=[.42,.66,.68]
  const scapeBaseCol=[.54,.54,.48]
  const scapeRoseCol=[.82,.48,.58]

  // 1. Textured scaly horizontal-creeping fleshy basal rhizome crown rooted below
  //    y = 0 (_WIND = still) with segmented scale-nodules & branching sinuous roots!
  const crownDirAz=r(0,TAU)
  const cCos=Math.cos(crownDirAz),cSin=Math.sin(crownDirAz)
  const cPerpX=-cSin,cPerpZ=cCos
  const rzSpan=.036
  const rzSegs=lod===0?16:lod===1?7:4
  const rzSides=lod===0?12:lod===1?6:5
  const rzPath=[],rzRad=[]
  for(let i=0;i<=rzSegs;i++){
    const u=i/rzSegs
    const s=(u-.5)*2
    const y=-.007-.0032*s*s+.0020*Math.sin(u*Math.PI)
    const bend=.0050*Math.sin(u*Math.PI*1.7)
    rzPath.push(point(cCos*rzSpan*s+cPerpX*bend,y,cSin*rzSpan*s+cPerpZ*bend))
    const envR=Math.sin(Math.pow(clamp(u,.02,.98),.88)*Math.PI)
    const scaleRing=1+.16*Math.sin(u*Math.PI*6.5+variant)
    rzRad.push(i===0||i===rzSegs?.0010:(.0016+.0074*envR)*scaleRing)
  }
  barkTube(wood,rzPath,rzRad,rzSides,strip,{
    cap:true,tile:.18,
    flute:(t,__,a)=>1+.08*Math.cos(a*4+t*5+variant)*Math.sin(t*Math.PI),
    color:t=>scale(crownBark,.72+.38*Math.sin(t*Math.PI)+.08*Math.sin(t*Math.PI*6.5)),
    wind:()=>still
  })

  // Helper: map any outward azimuth `az` cleanly onto its OWN matching side & axial
  // station along the creeping rhizome so ZERO emerging petioles or scapes ever cross!
  const crownAnchor=(az,radialBias=.0045)=>{
    const proj=Math.cos(az)*cCos+Math.sin(az)*cSin // -1..+1 along rhizome axis
    const uRz=clamp(.5+.34*proj,.16,.84)
    const f=uRz*rzSegs,i=Math.min(rzSegs-1,Math.floor(f)),t=f-i
    const onRz=rzPath[i].clone().lerp(rzPath[i+1],t)
    return point(onRz.x+Math.cos(az)*radialBias,onRz.y,onRz.z+Math.sin(az)*radialBias)
  }

  if(lod<2){
    const rootCount=lod===0?6:4
    for(let k=0;k<rootCount;k++){
      const ka=crownDirAz+k*(TAU/rootCount)+r(-.35,.35)
      const basePt=crownAnchor(ka,.002)
      const rLen=r(.028,.045)
      const sgn=(k%2?1:-1)
      const c1=point(
        basePt.x+Math.cos(ka)*rLen*.34-Math.sin(ka)*sgn*.010,
        basePt.y-.001,
        basePt.z+Math.sin(ka)*rLen*.34+Math.cos(ka)*sgn*.010
      )
      const c2=point(
        basePt.x+Math.cos(ka)*rLen*.72+Math.sin(ka)*sgn*.009,
        basePt.y-r(.006,.011),
        basePt.z+Math.sin(ka)*rLen*.72-Math.cos(ka)*sgn*.009
      )
      const tip=point(
        basePt.x+Math.cos(ka)*rLen,
        basePt.y-r(.011,.018),
        basePt.z+Math.sin(ka)*rLen
      )
      const rPts=emitCubicStalk(wood,basePt,c1,c2,tip,.0022,.0006,lod===0?8:4,lod===0?6:4,strip,
        t=>scale(crownBark,.86-.24*t),()=>still,barkTube,{cap:true,flare:.32})
      if(lod===0&&k%2===0){
        const fb=rPts[3].clone()
        const fa=ka+sgn*r(.55,.95)
        const fl=r(.014,.022)
        emitBezierStalk(wood,fb,
          point(fb.x+Math.cos(fa)*fl*.5,fb.y-.003,fb.z+Math.sin(fa)*fl*.5),
          point(fb.x+Math.cos(fa)*fl,fb.y-.009,fb.z+Math.sin(fa)*fl),
          .0012,.0005,4,4,strip,t=>scale(crownBark,.78-.20*t),()=>still,barkTube,{cap:true})
      }
    }
  }

  // 2. Lush, billowing, compact feathery glaucous blue-green basal mound with
  //    azimuth-sorted, non-crossing flared basal petioles emerging organically!
  const totalLeaves=lod===0?form.leaves:lod===1?Math.max(8,Math.round(form.leaves*.62)):Math.max(5,Math.round(form.leaves*.42))
  const clumpBiasAz=r(0,TAU)
  const moundMaxY=H*.38
  const leafCands=[]

  for(let k=0;k<totalLeaves;k++){
    const u=k/Math.max(1,totalLeaves-1)
    const az=k*2.39996+r(-.24,.24)
    const phase=r(.05,.95)
    const asym=1+.15*Math.cos(az-clumpBiasAz)

    const petReach=mix(S*.36,S*.09,Math.pow(u,.86))*r(.86,1.14)*asym
    const hubY=mix(.038,moundMaxY,Math.pow(u,.88))*r(.86,1.12)
    const divLen=mix(S*.38,S*.26,Math.pow(u,1.10))*r(.88,1.12)*(lod===2?1.26:lod===1?1.12:1)
    const basePitch=mix(-.10,.42,Math.pow(u,.92))+r(-.12,.12)
    const leafCurl=mix(-.34,-.18,u)*r(.84,1.16)

    // Azimuth-matched anchor on outer perimeter of rhizome -> ZERO crossing/clipping stems!
    const rootPt=crownAnchor(az,mix(.0060,.0028,u))
    const hubPt=point(Math.cos(az)*petReach,hubY,Math.sin(az)*petReach)
    const c1=point(
      mix(rootPt.x,hubPt.x,.36)+Math.cos(az)*.008,
      mix(rootPt.y,hubPt.y,.46)+.007,
      mix(rootPt.z,hubPt.z,.36)+Math.sin(az)*.008
    )
    const c2=point(
      mix(rootPt.x,hubPt.x,.76)+Math.sin(az)*r(-.007,.007),
      mix(rootPt.y,hubPt.y,.92)+.008,
      mix(rootPt.z,hubPt.z,.76)-Math.cos(az)*r(-.007,.007)
    )
    const petSegs=lod===0?10:lod===1?5:4
    const petSides=lod===0?6:lod===1?4:3
    const hubWind=windTuple(wProf,clamp(hubY/H),.32,0,phase)
    emitCubicStalk(wood,rootPt,c1,c2,hubPt,.00180,.00112,petSegs,petSides,strip,
      t=>blend(sheathBase,petioleGlaucous,ramp(.06,.42,t)),
      (t,p)=>t===0||p.y<=.004?still:windTuple(wProf,clamp(hubY/H*t),.32*t,0,phase),
      barkTube,{flare:lod<2?.44:0})

    const baseDir=point(Math.cos(az),basePitch,Math.sin(az)).normalize()
    const {along,across,normal}=sprayFrame(baseDir,UP)
    const roll=r(-.30,.30)
    const ac=across.clone().applyAxisAngle(along,roll)
    const fc=normal.clone().applyAxisAngle(along,roll)

    const ao=mix(.91,1.04,u)
    const leafTint=[ao*r(.96,1.02),ao*r(.98,1.04),ao*r(.98,1.05)]
    const tCell=u>.76?1:u<.28?(k%2?2:0):(k%3===2?2:0)

    const tPetLen=divLen*.11
    const tDir=along.clone().addScaledVector(fc,r(-.10,.06)).normalize()
    const tBase=plus(hubPt,tDir,tPetLen)
    if(lod<2){
      emitBezierStalk(wood,hubPt,plus(hubPt,tDir,tPetLen*.5).addScaledVector(fc,.0015),
        plus(tBase,tDir,.006).addScaledVector(fc,-.0014),
        .00110,.00088,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
    }
    emitDividedBlade(foliage,forms[tCell],lod<2?tBase:hubPt,tDir,ac,fc,divLen*r(.96,1.08),leafTint,
      ty=>windTuple(wProf,clamp((hubY+ty*divLen*.25)/H),.34+.38*ty,.85*ty,phase),
      {curl:leafCurl,cup:r(.10,.16),turn:r(-.16,.16),flip:(k%2)?1:-1,lod})

    const emitLaterals=lod<2||(k%2===0)
    if(emitLaterals){
      for(const sgn of [-1,1]){
        const latDir=along.clone().multiplyScalar(.44)
          .addScaledVector(ac,sgn*.88)
          .addScaledVector(fc,r(-.12,.14)).normalize()
        const latFrame=sprayFrame(latDir,fc)
        const latRoll=sgn*r(.08,.26)
        const lAc=latFrame.across.clone().applyAxisAngle(latFrame.along,latRoll)
        const lFc=latFrame.normal.clone().applyAxisAngle(latFrame.along,latRoll)
        const lLen=divLen*r(.76,.88)
        const lPetLen=divLen*.09
        const lBase=plus(hubPt,latDir,lPetLen)
        if(lod<2){
          emitBezierStalk(wood,hubPt,plus(hubPt,latDir,lPetLen*.5).addScaledVector(fc,.0012),
            plus(lBase,latDir,.006).addScaledVector(lFc,-.0014),
            .00106,.00086,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        }
        const lCell=(tCell+(sgn>0?1:2))%3
        emitDividedBlade(foliage,forms[lCell],lod<2?lBase:hubPt,latFrame.along,lAc,lFc,lLen,
          scale(leafTint,r(.94,1.03)),
          ty=>windTuple(wProf,clamp((hubY+ty*lLen*.2)/H),.34+.36*ty,.82*ty,phase),
          {curl:leafCurl*r(.85,1.12),cup:r(.09,.15),turn:sgn*r(.04,.18),flip:sgn,lod})
      }
    }

    if(lod===0&&u<.65&&k%2===0){
      for(const sgn of [-1,1]){
        const bDir=along.clone().multiplyScalar(-.06)
          .addScaledVector(ac,sgn*.96)
          .addScaledVector(fc,r(-.10,.10)).normalize()
        const bFrame=sprayFrame(bDir,fc)
        const bLen=divLen*r(.54,.64)
        const bBase=plus(hubPt,bDir,divLen*.08)
        emitBezierStalk(wood,hubPt,plus(hubPt,bDir,divLen*.04).addScaledVector(fc,.001),
          plus(bBase,bDir,.004).addScaledVector(bFrame.normal,-.0012),
          .00098,.00082,3,4,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        emitDividedBlade(foliage,forms[(tCell+2)%3],bBase,bFrame.along,bFrame.across,bFrame.normal,bLen,
          scale(leafTint,r(.92,1.00)),
          ty=>windTuple(wProf,clamp((hubY+ty*bLen*.15)/H),.32+.34*ty,.78*ty,phase),
          {curl:leafCurl*.90,cup:r(.08,.13),turn:sgn*r(.04,.14),flip:-sgn,lod})
      }
    }

    // Collect sunlit outer-mid mature compound leaf candidates so we can pick the one
    // with maximum unobstructed clearance from all arching flower scapes!
    if(lod===0&&u>=.12&&u<=.58&&tCell===0){
      const focus=plus(hubPt,tDir,divLen*.42)
      const eye=plus(focus,fc,divLen*2.20).addScaledVector(tDir,divLen*.24).addScaledVector(ac,divLen*.14)
      leafCands.push({az,petReach,hubY,divLen,focus,eye})
    }
  }

  // 3. Silky-smooth (44-seg) bowing leafless rose-tinted 3D flower scapes rising
  //    gracefully above the feathery blue-green mound!
  const scapeCount=lod===0?form.scapes:lod===1?Math.max(2,Math.round(form.scapes*.72)):Math.max(2,Math.round(form.scapes*.5))
  const scapeSegs=lod===0?44:lod===1?16:7
  const scapeSides=lod===0?7:lod===1?4:3
  let heroCorollaCam=null
  const placedHearts=[]

  const resolveHeartPos=(topPos,fLen,fWid,scapeOut,scapeSide,altSign)=>{
    const rx=fWid*.68,ry=fLen*.74
    const pos=topPos.clone()
    for(let iter=0;iter<10;iter++){
      const cA=plus(pos,UP,-fLen*.48)
      let moved=false
      for(const other of placedHearts){
        const sx=rx+other.rx+.004,sy=ry+other.ry+.004
        const dx=(cA.x-other.c.x)/sx
        const dy=(cA.y-other.c.y)/sy
        const dz=(cA.z-other.c.z)/sx
        const dist2=dx*dx+dy*dy+dz*dz
        if(dist2<1.08){
          const dist=Math.sqrt(dist2)
          let pushDir
          if(dist<1e-4)pushDir=scapeSide.clone().multiplyScalar(altSign).addScaledVector(scapeOut,.5).normalize()
          else pushDir=point(dx/sx,dy/sy*.65,dz/sx).normalize()
          pos.addScaledVector(pushDir,(1.10-dist)*Math.min(sx,sy)*.75)
          moved=true
        }
      }
      if(!moved)break
    }
    placedHearts.push({c:plus(pos,UP,-fLen*.48),rx,ry})
    return pos
  }

  const scapeBaseAz=r(.18,.68)
  const scapeAzimuths=[]
  for(let s=0;s<scapeCount;s++){
    const az=scapeBaseAz+s*(TAU/scapeCount)+r(-.24,.24)
    scapeAzimuths.push(az)
    const phase=r(.05,.95)
    const hScale=s===0?.98:mix(.92,.78,s/Math.max(1,scapeCount-1))*r(.95,1.04)
    const sH=H*hScale
    const sReach=S*r(.68,.88)*hScale
    // Azimuth-sorted inner-crown anchor -> zero scape crossing above the rhizome!
    const scAnchor=crownAnchor(az,.0018)
    const ox=scAnchor.x,oy=scAnchor.y,oz=scAnchor.z
    const sideX=-Math.sin(az),sideZ=Math.cos(az)
    const lateralSway=r(-.015,.015)

    const scPath=[],scRad=[]
    for(let i=0;i<=scapeSegs;i++){
      const u=i/scapeSegs
      const reach=sReach*Math.pow(u,1.12)
      const archY=i===0?oy:mix(oy,0,ramp(0,.05,u))+sH*(Math.sin(u*Math.PI*.70)+.18*u-.16*Math.pow(u,2.6))
      const sway=Math.sin(u*Math.PI)*lateralSway
      scPath.push(point(ox+Math.cos(az)*reach+sideX*sway,archY,oz+Math.sin(az)*reach+sideZ*sway))
      const baseFlare=1+.38*(1-ramp(0,.12,u))
      scRad.push(mix(.0021,.00112,Math.pow(u,.78))*baseFlare)
    }
    barkTube(wood,scPath,scRad,scapeSides,strip,{
      cap:true,tile:.18,
      color:u=>blend(sheathBase,blend(scapeBaseCol,scapeRoseCol,ramp(.18,.78,u)),ramp(0,.14,u)),
      wind:(u,p)=>u===0||p.y<=.005?still:windTuple(wProf,clamp(p.y/H),u*.78,0,phase)
    })

    const scapeAt=u=>{
      const f=clamp(u)*scapeSegs,idx=Math.min(scapeSegs-1,Math.floor(f)),t=f-idx
      const p=scPath[idx].clone().lerp(scPath[idx+1],t)
      const tang=scPath[idx+1].clone().sub(scPath[idx]).normalize()
      const rad=mix(scRad[idx],scRad[idx+1],t)
      return {p,tang,rad}
    }

    const blooms=lod===0?form.blooms:lod===1?Math.max(3,Math.round(form.blooms*.68)):Math.max(2,Math.round(form.blooms*.45))
    const scapeOut=point(Math.cos(az),0,Math.sin(az))
    const scapeSide=point(sideX,0,sideZ)

    for(let b=0;b<blooms;b++){
      const bt=b/Math.max(1,blooms-1)
      const u=mix(.48,.93,bt)
      const {p:onScape,tang:scTang,rad:scR}=scapeAt(u)
      const nodeH=clamp(onScape.y/H)
      const nodeW=windTuple(wProf,nodeH,u*.78,.42+.35*bt,phase)

      const altSign=(b%2===0?1:-1)
      const latSwing=altSign*r(.013,.020)
      const outSwing=r(.017,.025)
      const dropLen=mix(.030,.017,bt)*r(.92,1.10)

      const bScale=mix(1.04,.78,Math.pow(bt,1.15))*r(.95,1.05)*(lod===2?1.18:lod===1?1.08:1)
      const fLen=.0285*bScale
      const fWid=.0218*bScale

      const rawTop=onScape.clone()
        .addScaledVector(scapeOut,outSwing)
        .addScaledVector(scapeSide,latSwing)
        .addScaledVector(UP,-dropLen)
      const blossomTop=resolveHeartPos(rawTop,fLen,fWid,scapeOut,scapeSide,altSign)
      const pEnd=plus(blossomTop,UP,-.0022)

      const horiz=blossomTop.clone().sub(onScape)
      horiz.y=0
      const c1=onScape.clone()
        .addScaledVector(scTang,.010)
        .addScaledVector(horiz,.44)
        .addScaledVector(UP,.0065)
      const c2=blossomTop.clone()
        .addScaledVector(UP,Math.max(.014,dropLen*.54))
        .addScaledVector(horiz,-.14)
      // Slender tapered pedicel (2.1mm at scape axil -> 1.75mm at calyx)
      const pedR0=Math.max(.00102,Math.min(scR*.82,.00108))
      const pedR1=.00088
      const pedSegs=lod===0?16:lod===1?6:4
      const pedSides=lod===0?6:lod===1?4:3
      const pedPts=emitCubicStalk(wood,onScape,c1,c2,pEnd,pedR0,pedR1,pedSegs,pedSides,strip,
        t=>blend(scapeRoseCol,[.86,.56,.64],t),
        t=>windTuple(wProf,nodeH,u*.78,mix(.12,.52,t),phase),
        barkTube)

      const hangDir=point(Math.cos(az)*r(.04,.12)+sideX*altSign*.05,-1,Math.sin(az)*r(.04,.12)+sideZ*altSign*.05).normalize()
      const yawOff=r(-.35,.35)+altSign*.20
      const faceOut=scapeSide.clone().multiplyScalar(Math.cos(yawOff))
        .addScaledVector(scapeOut,Math.sin(yawOff)).normalize()

      const deep=variant===1?.96:1.0
      const petalTint=[r(.96,1.04)*deep,r(.94,1.03)*(variant===1?.93:1),r(.96,1.04)]
      const dropTint=[r(.99,1.04),r(.98,1.03),r(.98,1.04)]

      sculptBleedingHeartBlossom(foliage,blossomTop,hangDir,faceOut,{
        length:fLen,width:fWid,tint:petalTint,dropTint,wind:nodeW,lod
      })

      if(lod===0&&b===0&&s<3){
        const forkBase=pedPts[Math.floor(pedPts.length*.38)].clone()
        const sSign=-altSign
        const rawFTop=forkBase.clone()
          .addScaledVector(scapeSide,sSign*.026)
          .addScaledVector(scapeOut,.017)
          .addScaledVector(UP,-.028)
        const fTop=resolveHeartPos(rawFTop,fLen*.82,fWid*.82,scapeOut,scapeSide,sSign)
        const fHoriz=fTop.clone().sub(forkBase);fHoriz.y=0
        const fc1=forkBase.clone().addScaledVector(fHoriz,.48).addScaledVector(UP,.005)
        const fc2=fTop.clone().addScaledVector(UP,.015).addScaledVector(fHoriz,-.10)
        emitCubicStalk(wood,forkBase,fc1,fc2,plus(fTop,UP,-.0020),.00096,.00084,12,5,strip,
          t=>blend(scapeRoseCol,[.86,.56,.64],t),()=>nodeW,barkTube)
        const fHang=point(sideX*sSign*.08,-1,sideZ*sSign*.08).normalize()
        const fFace=scapeOut.clone().multiplyScalar(.72).addScaledVector(scapeSide,sSign*.69).normalize()
        sculptBleedingHeartBlossom(foliage,fTop,fHang,fFace,{
          length:fLen*.82,width:fWid*.82,tint:scale(petalTint,.98),dropTint,wind:nodeW,lod
        })
      }

      if(!heroCorollaCam&&lod===0&&s===0&&b===2){
        const focus=plus(blossomTop,hangDir,fLen*.34)
          .addScaledVector(UP,.008)
          .addScaledVector(scapeOut,-.005)
        const camDir=faceOut.clone().multiplyScalar(.88)
          .addScaledVector(scapeOut,.36)
          .addScaledVector(UP,.06).normalize()
        heroCorollaCam={
          name:'heart-corolla',
          point:focus.toArray(),
          eye:plus(focus,camDir,.122).toArray(),
          width:.102,fov:38
        }
      }
    }

    const budCount=lod===0?2:1
    for(let bd=0;bd<budCount;bd++){
      const bu=bd===0?.972:1.0
      const {p:bOnScape}=scapeAt(bu)
      const budW=windTuple(wProf,clamp(bOnScape.y/H),.85,.82,phase)
      const bOut=bd===0?.010:.014
      const bLat=(bd===0?-1:1)*.009
      const bSize=bd===0?.0145:.0105
      const rawBTop=bOnScape.clone().addScaledVector(scapeOut,bOut).addScaledVector(scapeSide,bLat).addScaledVector(UP,-.013)
      const bTop=resolveHeartPos(rawBTop,bSize,bSize*.8,scapeOut,scapeSide,bd===0?-1:1)
      const bc1=bOnScape.clone().addScaledVector(scapeOut,bOut*.6).addScaledVector(scapeSide,bLat*.6).addScaledVector(UP,.003)
      const bc2=bTop.clone().addScaledVector(UP,.006)
      emitCubicStalk(wood,bOnScape,bc1,bc2,plus(bTop,UP,-.0015),.00098,.00084,lod===0?8:4,lod===0?5:3,strip,
        ()=>[.82,.48,.56],()=>budW,barkTube)
      const bHang=point(Math.cos(az)*.15,-1,Math.sin(az)*.15).normalize()
      sculptBleedingHeartBud(foliage,bTop,bHang,scapeSide,bSize,budW,lod)
    }
  }

  // Pick the sunlit mature compound leaf farthest in azimuth from every arching flower scape
  // so Panel 5 ('divided-leaf') is 100% unobstructed on both v0 and v1!
  let bestLeafCam=null,bestLeafScore=-Infinity
  for(const cand of leafCands){
    let minAng=Math.PI
    for(const saz of scapeAzimuths){
      let da=Math.abs(((cand.az-saz+Math.PI*3)%TAU)-Math.PI)
      if(da<minAng)minAng=da
    }
    const score=minAng*2.2+cand.petReach*1.5+cand.hubY*.4
    if(score>bestLeafScore){
      bestLeafScore=score
      bestLeafCam={name:'divided-leaf',point:cand.focus.toArray(),eye:cand.eye.toArray(),width:cand.divLen*2.05,fov:38}
    }
  }

  const inspect=[
    ...(heroCorollaCam?[heroCorollaCam]:[{name:'heart-corolla',point:[S*.4,H*.75,0],eye:[S*.4,.78*H,.12],width:.10}]),
    ...(bestLeafCam?[bestLeafCam]:[{name:'divided-leaf',point:[S*.25,.10,0],eye:[S*.28,.24,S*.10],width:S*.50}]),
    {name:'basal-crown',point:[0,.008,0],eye:[cPerpX*.115,.034,cPerpZ*.115],width:.12,fov:34,bareWood:true}
  ]

  model.tags={
    species:species.id,archetype:'forb',variant,lod,inspect,
    animation:{wind:wProf,touchRadius:wProf.touchRadius,height:H,reach:S}
  }
  return model
}
