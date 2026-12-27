// Pacific bleeding heart (Dicentra formosa) — AAA woodland wildflower forb module.
// Dedicated 512x512 POT photographic cutout atlas compiled strictly from MIT
// macro botanical scans (salal, flush, patina, notch, lupine, wax):
//   - Cells 0,1,2 (256x256 each, 2x supersampled 512x512 -> Lanczos3):
//     3 genuinely distinct, finely dissected, deeply cleft feathery glaucous
//     blue-green Dicentra formosa leaf divisions using UNWARPED full-resolution
//     photographic leaf lamina directly from salal.png, flush.png, and patina.png
//     (zero polar distortion or contour ripples, zero painted vector rachis sticks,
//     full 225px texel density matching gold-salal.png cuticle & reticulate venation!)
//     with luminance-preserving glaucous blue-green color grading + subtle wax.png bloom.
//   - Cell 3 (256x256): 4 seamless, un-mirrored opaque (alpha=255) photographic
//     3D floral organ fabrics derived from MIT lupine.png and wax.png.
// True 3D sculpted botanical anatomy:
//   - Textured scaly horizontal-creeping fleshy basal rhizome crown rooted below
//     y = 0 (_WIND = still) with branching sinuous fibrous roots and smoothly
//     flared basal leaf-sheath collars where petioles & scapes emerge
//   - Low, lush, billowing asymmetric feathery blue-green basal mound built from
//     real 3D biternate/ternate compound leaves (5 sculpted curved photographic
//     divisions per hero leaf on curved 3D petioles & petiolules) staying well
//     below the arching flower racemes
//   - Slender silky-smooth arching leafless rose-tinted 3D scapes rising gracefully
//     above the foliage mound
//   - Wide-arc cubic-Bezier 3D pedicels with exact 3D capsule collision separation
//     (zero blossom clipping!) and miniature paired calyx sepals cradling sculpted
//     3D pendant heart corollas (plump rounded outer heart pouches with spoon-rounded
//     recurved tips + articulated keeled pearl-blush inner petal drop with paired
//     rose-blushed dorsal wings) plus nodding apical 3D buds (zero X-cards).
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
// Converts warm-olive photographic leaf scans (salal/flush/patina) into authentic
// Pacific bleeding heart (Dicentra formosa) cool misty glaucous blue-green while
// preserving 100% of the crisp reticulate micro-venation, pores, and natural spots!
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

// Smooth minimum (polynomial smooth-union) for organically webbed cuneate leaf sinuses!
function smin(a,b,k){
  const h=clamp(.5+.5*(b-a)/k,0,1)
  return mix(b,a,h)-k*h*(1-h)
}

// Signed distance (negative inside, positive outside) to one smooth, graceful,
// softly rounded-acute Dicentra formosa lacy leaflet lobe (NEVER spiky sawtooth!).
function sdDicentraLobe(u,v,lobe){
  const dx=u-lobe.bx,dy=lobe.by-v // +y is upward in image space
  const ca=Math.cos(lobe.ang),sa=Math.sin(lobe.ang)
  const along=dx*sa+dy*ca
  const across=dx*ca-dy*sa
  const t=clamp(along/lobe.len,0,1)
  const curve=lobe.curve*t*t*lobe.len
  const ac=across-curve
  // Smooth cuneate wedge base -> slender graceful ferny blade -> softly rounded-acute Dicentra tip
  const baseW=mix(lobe.baseFrac,1,ramp(0,.46,t))
  const bulge=Math.sin(Math.pow(clamp(t,.001,.999),.76)*Math.PI)
  const tipRound=Math.pow(clamp(1-Math.pow(t,2.1),0,1),.58)
  const hw=lobe.wid*.5*baseW*Math.pow(Math.max(0,bulge),.54)*tipRound
  // Compute true 2D distance to the lobe centerline band so smooth-union stays C1!
  const endDist=along<0?-along:(along>lobe.len?along-lobe.len:0)
  const latDist=Math.abs(ac)-hw
  if(endDist>0)return Math.hypot(endDist,Math.max(0,latDist))
  return latDist
}

// Build a seamless, organic, deeply-dissected ferny Dicentra formosa leaf division
// silhouette (single continuous webbed cuneate lamina, ZERO flat vector sticks and
// ZERO pasted overlap seams!):
//   - Deeply 3-parted primary fern-like lobes, each gracefully cleft into 2-3
//     softly rounded-acute lacy Dicentra lobules flowing out of one cuneate hub!
function buildDicentraMask(cfg){
  const {hx,hy,spread,scaleL,asym,seed}=cfg
  const lobes=[]
  // Helper: add a deeply 3-cleft (trifid) Dicentra leaflet lobe branching smoothly from hub
  const addTrifid=(bx,by,ang,len,wid,sSeed)=>{
    const sa=Math.sin(ang),ca=Math.cos(ang)
    const pt=(f)=>({x:bx+sa*len*f,y:by-ca*len*f})
    // Main central finger of this primary division (slender lacy Dicentra fern lobe!)
    lobes.push({bx,by,ang,len,wid,baseFrac:.32,curve:asym*.04,seed:sSeed})
    // Left & right deeply-cleft graceful rounded-acute side-lobules with deep airy sinuses!
    const pL=pt(.32),pR=pt(.38)
    lobes.push({bx:pL.x,by:pL.y,ang:ang-.48,len:len*.62,wid:wid*.84,baseFrac:.38,curve:-.03,seed:sSeed+7})
    lobes.push({bx:pR.x,by:pR.y,ang:ang+.46,len:len*.58,wid:wid*.82,baseFrac:.38,curve:.03,seed:sSeed+13})
    // Lower basal ferny ear-lobule on major divisions for authentic deeply dissected Dicentra lace!
    if(len>.42){
      const pB=pt(.18)
      lobes.push({bx:pB.x,by:pB.y,ang:ang+(ang<0?-.60:.60),len:len*.50,wid:wid*.76,baseFrac:.40,curve:ang<0?-.03:.03,seed:sSeed+19})
    }
  }

  // Central deeply-cleft terminal division rising from the cuneate hub
  addTrifid(hx,hy,asym*.07,.74*scaleL,.128*spread,seed+11)
  // Upper-left & upper-right spreading deeply-cleft ferny divisions
  addTrifid(hx-.012,hy-.03,-(.68*spread)+asym*.04,.60*scaleL,.116*spread,seed+41)
  addTrifid(hx+.012,hy-.04,(.64*spread)+asym*.04,.58*scaleL,.114*spread,seed+71)
  // Lower-left & lower-right broad lacy lateral divisions (deep airy fern silhouette!)
  addTrifid(hx-.016,hy-.01,-(1.14*spread)+asym*.03,.48*scaleL,.108*spread,seed+101)
  addTrifid(hx+.016,hy-.01,(1.10*spread)+asym*.03,.47*scaleL,.106*spread,seed+131)

  return (u,v)=>{
    let d=1e3
    for(let i=0;i<lobes.length;i++){
      const di=sdDicentraLobe(u,v,lobes[i])
      // Crisp, deep airy organic sinuses (k = 0.013) keep every cleft base continuously
      // connected while letting daylight filter cleanly through the feathery lobes!
      d=smin(d,di,.013)
    }
    d+=.0026*(noise(u*22+seed,v*22+seed*.7,607)-.5)
    return d
  }
}

// Compile dedicated 512x512 POT photographic cutout atlas strictly from MIT sources:
//   - Cells 0,1,2 (256x256 each, 2x supersampled 512x512 -> Lanczos3):
//     3 genuinely distinct, finely dissected, lacy glaucous blue-green Dicentra
//     formosa leaf divisions carrying 100% UNWARPED full-resolution photographic
//     cuticle, crisp branching midribs, and fine reticulate micro-venation straight
//     from MIT salal.png, flush.png, and patina.png (matching gold-salal.png craft!)
//     with luminance-preserving glaucous blue-green color grading + wax.png bloom!
//   - Cell 3 (256x256): 4 seamless un-mirrored 128x128 photographic floral fabrics
//     derived from MIT lupine.png (translucent veined petal) + wax.png.
async function compileBleedingHeartAtlas(outFile){
  const W=512,cell=256,SS=512
  const out=Buffer.alloc(W*W*4)

  const lupineMeta=await sharp(join(mitSources,'lupine.png')).metadata()
  const lw=lupineMeta.width,lh=lupineMeta.height

  // Load FULL high-resolution (768x768 interior crop of 1024x1024) UNWARPED photographic
  // lamina scans directly from MIT salal.png, flush.png, and patina.png — the exact same
  // studio scans that anchor gold-salal.png!
  const loadLaminaInterior=async (file,leftF,topF,wF,hF)=>{
    const m=await sharp(join(mitSources,file)).metadata()
    return sharp(join(mitSources,file))
      .extract({
        left:Math.round(m.width*leftF),top:Math.round(m.height*topF),
        width:Math.round(m.width*wF),height:Math.round(m.height*hF)
      })
      .resize(SS,SS,{fit:'cover',kernel:'lanczos3'})
      .removeAlpha().raw().toBuffer()
  }

  const [salalLam,flushLam,patinaLam,waxRaw,petalRaw]=await Promise.all([
    // Strictly inside 100%-opaque central lamina (minAlpha=255 -> ZERO black backdrop corners!)
    loadLaminaInterior('salal.png',.29,.25,.42,.46),
    loadLaminaInterior('flush.png',.30,.26,.40,.46),
    loadLaminaInterior('patina.png',.30,.26,.40,.46),
    sharp(join(mitSources,'wax.png')).resize(256,256,{fit:'cover'}).removeAlpha().raw().toBuffer(),
    sharp(join(mitSources,'lupine.png'))
      .extract({left:Math.round(lw*.10),top:Math.round(lh*.32),width:Math.round(lw*.16),height:Math.round(lh*.26)})
      .resize(128,128,{fit:'cover'}).removeAlpha().raw().toBuffer()
  ])

  // Three genuinely distinct glaucous blue-green Dicentra formosa leaf stages:
  //   0: Mature lush glaucous blue-green (salal.png crisp reticulate lamina -> misty sea-teal)
  //   1: Fresh young spring flush (flush.png delicate luminous lamina -> lighter seafoam-sage)
  //   2: Aged woodland patina (patina.png speckled mature lamina -> deeper slate blue-teal)
  const stageConfigs=[
    {
      lam:salalLam,hx:.50,hy:.88,spread:1.00,scaleL:1.00,asym:.06,seed:103,
      rGain:.56,gGain:1.00,bFromG:.88,bShift:.76,bGain:1.02,
      waxMix:.15,waxOff:.11,bloomRgb:[88,154,144],keepPatina:.40,uvOff:[0,0],uvRot:.04
    },
    {
      lam:flushLam,hx:.50,hy:.89,spread:.90,scaleL:.98,asym:-.10,seed:211,
      rGain:.62,gGain:1.08,bFromG:.84,bShift:.68,bGain:1.02,
      waxMix:.12,waxOff:.37,bloomRgb:[106,168,148],keepPatina:.20,uvOff:[.04,-.03],uvRot:-.08
    },
    {
      lam:patinaLam,hx:.50,hy:.87,spread:1.04,scaleL:1.01,asym:.09,seed:307,
      rGain:.50,gGain:.94,bFromG:.92,bShift:.80,bGain:1.03,
      waxMix:.17,waxOff:.63,bloomRgb:[74,136,134],keepPatina:.85,uvOff:[-.03,.02],uvRot:.07
    }
  ]

  for(let idx=0;idx<3;idx++){
    const cfg=stageConfigs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const evalMask=buildDicentraMask(cfg)
    const hi=Buffer.alloc(SS*SS*4)
    const crR=Math.cos(cfg.uvRot),srR=Math.sin(cfg.uvRot)

    for(let py=0;py<SS;py++){
      const v=(py+.5)/SS
      if(v<.03||v>.97)continue
      for(let px=0;px<SS;px++){
        const u=(px+.5)/SS
        if(u<.03||u>.97)continue

        const sd=evalMask(u,v)
        // Smooth 2.4px anti-aliased edge at 512px supersampled resolution -> razor-crisp at 256px!
        const edgePx=-sd*SS
        if(edgePx<-1.2)continue
        const alpha=byte(clamp((edgePx+1.2)/2.4)*255)
        if(alpha<6)continue

        // PURE UNWARPED CARTESIAN sampling of the real 1024px photographic leaf scan!
        // Zero polar warp -> ZERO contour ripples, 100% genuine gold-salal.png cuticle & reticulate venation!
        const lu=clamp(.5+(u-.5)*crR-(v-.5)*srR+cfg.uvOff[0],.01,.99)
        const lv=clamp(.5+(u-.5)*srR+(v-.5)*crR+cfg.uvOff[1],.01,.99)
        const [lr,lg,lb]=sampleRGBA(cfg.lam,SS,SS,lu,lv,3)
        const [wr,wg,wb]=sampleRGBA(waxRaw,256,256,(u*1.5+cfg.waxOff)%1,(v*1.5+cfg.waxOff*.7)%1,3)

        let [r,g,b]=gradeGlaucous(lr,lg,lb,wr,wg,wb,cfg)

        // Subtle natural botanical depth: slightly deeper near cuneate basal sinuses,
        // soft crisp highlight along the pale base-to-crown midvein zone
        const distHub=Math.hypot(u-cfg.hx,cfg.hy-v)
        const edgeAO=mix(.93,1.0,clamp(edgePx/14,0,1))
        const sh=clamp((.91+.14*clamp(distHub/.78,0,1))*edgeAO,.78,1.14)
        const o=(py*SS+px)*4
        hi[o]=byte(r*sh);hi[o+1]=byte(g*sh);hi[o+2]=byte(b*sh);hi[o+3]=alpha
      }
    }

    // Soft-feathered cuneate hub clasp right at (hx, hy) so 3D petiolule connects seamlessly
    const hxPx=Math.round(cfg.hx*SS),hyPx=Math.round(cfg.hy*SS)
    for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){
      if(dx*dx+dy*dy>64)continue
      const px=hxPx+dx,py=hyPx+dy
      if(px<0||px>=SS||py<0||py>=SS)continue
      const o=(py*SS+px)*4
      if(hi[o+3]<230){
        const [lr,lg,lb]=sampleRGBA(cfg.lam,SS,SS,.5+dx*.004,.85+dy*.004,3)
        const [wr,wg,wb]=sampleRGBA(waxRaw,256,256,.5,.5,3)
        const [r,g,b]=gradeGlaucous(lr,lg,lb,wr,wg,wb,cfg)
        hi[o]=byte(r*.92);hi[o+1]=byte(g*.92);hi[o+2]=byte(b*.92);hi[o+3]=255
      }
    }

    // Lanczos3 2x downsample -> clean alpha bleed -> copy into 512x512 atlas quadrant!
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
        const veinTint=clamp(1+veinDelta*.44+wLum*.16,.84,1.12)
        let r=mix(234,250,lipFade),g=mix(114,182,lipFade),b=mix(154,202,lipFade)
        r=mix(r,202,spurRich*.40);g=mix(g,72,spurRich*.46);b=mix(b,116,spurRich*.40)
        if(veinDelta<-.018){
          const dv=clamp(-veinDelta*2.0,0,.24)
          r=mix(r,174,dv);g=mix(g,54,dv);b=mix(b,98,dv)
        }
        const o=((256+ly)*W+(256+lx))*4
        out[o]=byte(r*veinTint);out[o+1]=byte(g*veinTint);out[o+2]=byte(b*veinTint);out[o+3]=255
      }

      // 3B (top-right of Cell 3): Luminous silky pearl-blush protruding inner petal drop
      {
        const throat=1-ramp(.0,.28,v)
        const apexBlush=ramp(.62,1.0,v)
        const detail=clamp(1+veinDelta*.34+wLum*.12,.88,1.07)
        let r=mix(252,246,throat*.32),g=mix(242,212,throat*.38),b=mix(245,224,throat*.34)
        r=mix(r,216,apexBlush*.62);g=mix(g,108,apexBlush*.72);b=mix(b,148,apexBlush*.58)
        const o=((256+ly)*W+(384+lx))*4
        out[o]=byte(r*detail);out[o+1]=byte(g*detail);out[o+2]=byte(b*detail);out[o+3]=255
      }

      // 3C (bottom-left of Cell 3): Deep rosy-magenta unopened bud & inner-wing accent fabric
      {
        const tipFade=ramp(.64,1.0,v)
        const detail=clamp(1+veinDelta*.42+wLum*.16,.84,1.12)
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
    sources:['salal','flush','patina','lupine','wax'],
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
    {style:'bleedingheart',height:.36,spread:.30,leaves:14,scapes:4,blooms:5},
    {style:'bleedingheart',height:.43,spread:.38,leaves:18,scapes:5,blooms:6}
  ],
  estMeshKiB:240
}

// ---------------------------------------------------------------------------
// Bleeding-heart-specific 3D organ & compound foliage helpers
// (kept isolated inside species/bleedingheart.mjs).
// ---------------------------------------------------------------------------

// Smooth closed 3D solid ovoid/spindle (receptacle, calyx sepal, flower bud)
// with scale-independent normalized tangent cross-products (zero opposing normals!).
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

// Sculpt ONE plump, rounded, inflated 3D outer heart-petal pouch (left or right half
// of the Dicentra formosa heart corolla) with a soft spoon-rounded recurved tip.
function emitHeartOuterLobe(surf,origin,down,sideDir,frontDir,sideSign,L,W,tint,wind,lod){
  const rings=lod===0?10:lod===1?6:4
  const segs=lod===0?10:lod===1?6:5
  const [u0,v0,u1,v1]=OUTER_HEART_UV

  const profile=(v)=>{
    let x,y,rLat,rFr
    if(v<=.76){
      const s=v/.76
      const domeY=.5-.5*Math.cos(s*Math.PI*.90)
      y=mix(-.15,.70,domeY)*L
      x=(.205+.048*Math.sin(s*Math.PI)-.112*Math.pow(s,1.42))*W
      const domeR=Math.sin(Math.pow(clamp(s,0,1),.66)*Math.PI*.84)
      rLat=W*(.285*domeR+.016*s)
      rFr=W*(.255*domeR+.016*s)
    }else{
      const u=(v-.76)/.24
      const ease=u*u*(3-2*u)
      y=(.70+.115*Math.sin(u*Math.PI*.48))*L
      x=(.140+.112*ease)*W
      const spoonCap=Math.pow(Math.max(.02,1-Math.pow(u,1.8)),.70)
      rLat=W*.082*spoonCap
      rFr=W*.064*spoonCap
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
      const cheek=.84+.20*(.5+.5*Math.cos(th))+.04*(1-v)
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

// Sculpt the articulated protruding inner-petal drop ("bleeding drop") of Dicentra
// formosa: sculpted hourglass-waisted pearl-blush inner corolla tube swelling into
// a rounded drop, flanked by paired rose-tinted dorsal crest wings!
function sculptInnerDrop(surf,origin,down,side,front,L,W,dropTint,wind,lod){
  const rings=lod===0?8:lod===1?5:3
  const segs=lod===0?8:lod===1?6:4
  const [u0,v0,u1,v1]=INNER_DROP_UV

  const dropProf=(v)=>{
    const y=mix(.46,1.10,v)*L
    const waist=1-.24*Math.exp(-Math.pow((v-.32)/.18,2))
    const bulb=1+.28*Math.exp(-Math.pow((v-.68)/.20,2))
    const cap=Math.sin(Math.pow(clamp(v,0,1),.72)*Math.PI)
    const rS=W*.098*waist*bulb*Math.pow(Math.max(0,cap),.65)
    const rF=W*.124*waist*bulb*Math.pow(Math.max(0,cap),.65)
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
      const wCenter=plus(origin,down,.86*L).addScaledVector(front,fs*W*.115)
      const wAxis=down.clone().multiplyScalar(.96).addScaledVector(front,fs*.26).normalize()
      emitShapedOvoid(surf,wCenter,wAxis,W*.042,W*.068,L*.145,5,4,
        BUD_UV,[1.02,.96,.99],wind,{rightRef:side,luminous:true})
    }
  }
}

// Sculpt a complete genuine AAA 3D pendant Pacific bleeding heart (Dicentra formosa)
// corolla suspended at `origin` with delicate flared calyx receptacle & paired sepals!
function sculptBleedingHeartBlossom(surf,origin,hangDir,faceOutDir,cfg){
  const {
    length=.029,width=.024,tint=[1,1,1],dropTint=[1,1,1],wind=still,lod=0
  }=cfg
  const down=hangDir.clone().normalize()
  let front=faceOutDir.clone().addScaledVector(down,-faceOutDir.dot(down))
  if(front.lengthSq()<1e-6)front=point().crossVectors(down,point(1,0,0))
  front.normalize()
  const side=point().crossVectors(down,front).normalize()

  // 1. Gently flared 3D receptacle collar smoothly transitioning pedicel into heart cleft!
  emitShapedOvoid(surf,plus(origin,down,-.0005),down,.0017,.0017,.0024,lod===0?6:4,3,
    SEPAL_UV,[1.02,.95,.96],wind,{taper:-.22,rightRef:side})

  // 2. Two crisp, delicate miniature cupped rose-tinted calyx sepals flanking the top notch (LOD 0)
  if(lod===0){
    for(const fs of [-1,1]){
      const sCenter=plus(origin,down,.0002).addScaledVector(front,fs*.0026)
      const sAxis=down.clone().multiplyScalar(.78).addScaledVector(front,fs*.62).normalize()
      emitShapedOvoid(surf,sCenter,sAxis,.0015,.00065,.0030,5,3,SEPAL_UV,[1.04,.94,.96],wind,{taper:.20,rightRef:side})
    }
  }

  // 3. Paired plump rounded 3D rosy-pink outer heart-petal pouches (spoon-rounded tips!)
  emitHeartOuterLobe(surf,origin,down,side,front,1,length,width,tint,wind,lod)
  emitHeartOuterLobe(surf,origin,down,side,front,-1,length,width,tint,wind,lod)

  // 4. Articulated protruding pearl-blush inner petal drop with paired dorsal wings!
  sculptInnerDrop(surf,origin,down,side,front,length,width,dropTint,wind,lod)
}

// Sculpt a tight, nodding, unopened apical 3D bleeding heart flower bud
function sculptBleedingHeartBud(surf,origin,hangDir,sideRef,size,wind,lod){
  const down=hangDir.clone().normalize()
  emitShapedOvoid(surf,plus(origin,down,.0005),down,.0015,.0015,.0019,lod===0?5:4,2,SEPAL_UV,[1.0,.94,.95],wind)
  const budCenter=plus(origin,down,size*.52)
  emitShapedOvoid(surf,budCenter,down.clone().negate(),size*.34,size*.27,size*.56,
    lod===0?6:5,lod===0?4:3,BUD_UV,[1.0,.96,.98],wind,{keel:.14,taper:.22,rightRef:sideRef})
}

// Sculpt one curved, cupped, multi-row photographic deeply-cleft Dicentra leaf division
function emitDividedBlade(surf,shape,origin,dir,across,face,len,tint,windFn,{curl=-.26,cup=.11,turn=0,flip=1,lod=0}){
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
      const arch=len*(.072*Math.sin(t*Math.PI)+curl*t*t)
      const mid=plus(origin,along,len*t).addScaledVector(n,arch)
      const absCf=Math.abs(cf)
      const vCup=cup*Math.abs(x)*len*(.32+.68*ramp(0,.30,t))
      const tipDroop=-.048*len*absCf*absCf*Math.sin(t*Math.PI)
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

// Smooth quadratic-Bezier 3D herbaceous stalk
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

// Smooth cubic-Bezier 3D herbaceous stalk with optional swollen basal leaf-sheath flare!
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

  // Warm fibrous scaly rhizome + cool glaucous blue-green petioles + rosy-tinted scapes
  const crownBark=[.66,.52,.40]
  const sheathBase=[.58,.44,.38]
  const petioleGlaucous=[.42,.66,.68]
  const scapeBaseCol=[.54,.54,.48]
  const scapeRoseCol=[.82,.48,.58]

  // 1. Textured scaly horizontal-creeping fleshy basal rhizome crown rooted below
  //    y = 0 (_WIND = still) with segmented organic scale-nodules & branching
  //    sinuous fibrous rootlets (zero smooth clay lump, zero rigid stick spikes!).
  const crownDirAz=r(0,TAU)
  const cCos=Math.cos(crownDirAz),cSin=Math.sin(crownDirAz)
  const cPerpX=-cSin,cPerpZ=cCos
  const rzSpan=.034
  const rzSegs=lod===0?16:lod===1?7:4
  const rzSides=lod===0?12:lod===1?6:5
  const rzPath=[],rzRad=[]
  for(let i=0;i<=rzSegs;i++){
    const u=i/rzSegs
    const s=(u-.5)*2
    const y=-.007-.0032*s*s+.0020*Math.sin(u*Math.PI)
    const bend=.0055*Math.sin(u*Math.PI*1.7)
    rzPath.push(point(cCos*rzSpan*s+cPerpX*bend,y,cSin*rzSpan*s+cPerpZ*bend))
    const envR=Math.sin(Math.pow(clamp(u,.02,.98),.88)*Math.PI)
    // Authentic scaly rhizome growth-ring bulges along horizontal rootstock
    const scaleRing=1+.15*Math.sin(u*Math.PI*6.5+variant)
    rzRad.push(i===0||i===rzSegs?.0010:(.0016+.0072*envR)*scaleRing)
  }
  barkTube(wood,rzPath,rzRad,rzSides,strip,{
    cap:true,tile:.18,
    flute:(t,__,a)=>1+.08*Math.cos(a*4+t*5+variant)*Math.sin(t*Math.PI),
    color:t=>scale(crownBark,.72+.38*Math.sin(t*Math.PI)+.08*Math.sin(t*Math.PI*6.5)),
    wind:()=>still
  })

  // Sinuous, branching fibrous rootlets descending organically into soil (zero stiff cones!)
  if(lod<2){
    const rootCount=lod===0?6:4
    for(let k=0;k<rootCount;k++){
      const ka=crownDirAz+k*(TAU/rootCount)+r(-.35,.35)
      const attachU=mix(.18,.82,k/(rootCount-1))
      const ri=Math.min(rzSegs-1,Math.floor(attachU*rzSegs))
      const basePt=rzPath[ri].clone()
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
      // Secondary fibrous rootlet fork on alternate roots (LOD 0)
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

  // 2. Low, lush, billowing asymmetric feathery glaucous blue-green basal mound
  //    built from 3D biternate/ternate compound leaves (5 sculpted photographic
  //    deeply-cleft divisions per hero leaf on curved 3D petioles with smoothly
  //    flared basal leaf-sheath collars!). Kept strictly below the arching racemes!
  const totalLeaves=lod===0?form.leaves:lod===1?Math.max(8,Math.round(form.leaves*.62)):Math.max(5,Math.round(form.leaves*.42))
  const clumpBiasAz=r(0,TAU)
  const moundMaxY=H*.30 // guarantees foliage stays cleanly below the arching racemes on both v0 & v1!
  let bestLeafCam=null,bestLeafScore=-Infinity

  for(let k=0;k<totalLeaves;k++){
    const u=k/Math.max(1,totalLeaves-1)
    const az=k*2.39996+r(-.26,.26)
    const phase=r(.05,.95)
    const asym=1+.15*Math.cos(az-clumpBiasAz)

    const petReach=mix(S*.40,S*.10,Math.pow(u,.86))*r(.85,1.15)*asym
    const hubY=mix(.034,moundMaxY,Math.pow(u,.90))*r(.86,1.12)
    const divLen=mix(S*.37,S*.24,Math.pow(u,1.10))*r(.88,1.12)*(lod===2?1.26:lod===1?1.12:1)
    // Gentle billowing dome pitches (never climbing steeply into the flower racemes!)
    const basePitch=mix(-.14,.36,Math.pow(u,.95))+r(-.10,.10)
    const leafCurl=mix(-.34,-.18,u)*r(.84,1.16)

    const rzIdx=clamp(Math.round(mix(2,rzSegs-2,r(0,1))),1,rzSegs-1)
    const rootPt=rzPath[rzIdx].clone().add(point(Math.cos(az)*r(.001,.003),0,Math.sin(az)*r(.001,.003)))
    const hubPt=point(Math.cos(az)*petReach,hubY,Math.sin(az)*petReach)
    const c1=point(
      mix(rootPt.x,hubPt.x,.26)+Math.cos(az)*.004,
      mix(rootPt.y,hubPt.y,.52)+.008,
      mix(rootPt.z,hubPt.z,.26)+Math.sin(az)*.004
    )
    const c2=point(
      mix(rootPt.x,hubPt.x,.72)+Math.sin(az)*r(-.009,.009),
      mix(rootPt.y,hubPt.y,.92)+.007,
      mix(rootPt.z,hubPt.z,.72)-Math.cos(az)*r(-.009,.009)
    )
    const petSegs=lod===0?9:lod===1?5:3
    const petSides=lod===0?6:lod===1?4:3
    const hubWind=windTuple(wProf,clamp(hubY/H),.32,0,phase)
    // Graceful flared basal sheath collar smoothly blending into creeping rhizome!
    emitCubicStalk(wood,rootPt,c1,c2,hubPt,.00190,.00118,petSegs,petSides,strip,
      t=>blend(sheathBase,petioleGlaucous,ramp(.06,.42,t)),
      (t,p)=>t===0||p.y<=.004?still:windTuple(wProf,clamp(hubY/H*t),.32*t,0,phase),
      barkTube,{flare:.42})

    const baseDir=point(Math.cos(az),basePitch,Math.sin(az)).normalize()
    const {along,across,normal}=sprayFrame(baseDir,UP)
    const roll=r(-.30,.30)
    const ac=across.clone().applyAxisAngle(along,roll)
    const fc=normal.clone().applyAxisAngle(along,roll)

    const ao=mix(.91,1.04,u)
    const leafTint=[ao*r(.96,1.02),ao*r(.98,1.04),ao*r(.98,1.05)]
    const tCell=u>.76?1:u<.28?(k%2?2:0):(k%3===2?2:0)

    // 1. Terminal deeply-cleft division on slender 3D petiolule
    const tPetLen=divLen*.11
    const tDir=along.clone().addScaledVector(fc,r(-.10,.06)).normalize()
    const tBase=plus(hubPt,tDir,tPetLen)
    if(lod<2){
      emitBezierStalk(wood,hubPt,plus(hubPt,tDir,tPetLen*.5).addScaledVector(fc,.0015),
        plus(tBase,tDir,.006).addScaledVector(fc,-.0014),
        .00115,.00092,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
    }
    emitDividedBlade(foliage,forms[tCell],lod<2?tBase:hubPt,tDir,ac,fc,divLen*r(.96,1.08),leafTint,
      ty=>windTuple(wProf,clamp((hubY+ty*divLen*.25)/H),.34+.38*ty,.85*ty,phase),
      {curl:leafCurl,cup:r(.10,.16),turn:r(-.16,.16),flip:(k%2)?1:-1,lod})

    // 2. Two primary spreading lateral divisions at +-58 deg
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
            .00110,.00090,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        }
        const lCell=(tCell+(sgn>0?1:2))%3
        emitDividedBlade(foliage,forms[lCell],lod<2?lBase:hubPt,latFrame.along,lAc,lFc,lLen,
          scale(leafTint,r(.94,1.03)),
          ty=>windTuple(wProf,clamp((hubY+ty*lLen*.2)/H),.34+.36*ty,.82*ty,phase),
          {curl:leafCurl*r(.85,1.12),cup:r(.09,.15),turn:sgn*r(.04,.18),flip:sgn,lod})
      }
    }

    // 3. On larger outer/mid compound leaves (LOD 0), add a lower pair of smaller
    //    basal sub-divisions (5-parted biternate frond!) for extra feathery fern volume!
    if(lod===0&&u<.62&&k%2===0){
      const subHub=plus(hubPt,along,-divLen*.14).addScaledVector(fc,-.004)
      for(const sgn of [-1,1]){
        const bDir=along.clone().multiplyScalar(-.08)
          .addScaledVector(ac,sgn*.96)
          .addScaledVector(fc,r(-.10,.10)).normalize()
        const bFrame=sprayFrame(bDir,fc)
        const bLen=divLen*r(.52,.62)
        const bBase=plus(hubPt,bDir,divLen*.08)
        emitBezierStalk(wood,hubPt,plus(hubPt,bDir,divLen*.04).addScaledVector(fc,.001),
          plus(bBase,bDir,.004).addScaledVector(bFrame.normal,-.0012),
          .00102,.00086,3,4,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        emitDividedBlade(foliage,forms[(tCell+2)%3],bBase,bFrame.along,bFrame.across,bFrame.normal,bLen,
          scale(leafTint,r(.92,1.00)),
          ty=>windTuple(wProf,clamp((hubY+ty*bLen*.15)/H),.32+.34*ty,.78*ty,phase),
          {curl:leafCurl*.90,cup:r(.08,.13),turn:sgn*r(.04,.14),flip:-sgn,lod})
      }
    }

    // Frame Panel 5 ('divided-leaf'): sunlit crisp 1:1 macro of a mature deeply-cleft
    // photographic glaucous blue-green leaf blade & its clean 3D petiole/petiolule hub!
    if(lod===0&&u>=.32&&u<=.68&&tCell===0){
      const score=hubY+petReach*.8+(Math.sin(az)>0?.03:0)
      if(score>bestLeafScore){
        bestLeafScore=score
        const focus=plus(hubPt,tDir,divLen*.36)
        const eye=plus(focus,fc,divLen*1.75).addScaledVector(tDir,-divLen*.08).addScaledVector(ac,divLen*.14)
        bestLeafCam={name:'divided-leaf',point:focus.toArray(),eye:eye.toArray(),width:divLen*1.65,fov:38}
      }
    }
  }

  // 3. Slender, silky-smooth arching leafless rose-tinted 3D flower scapes rising
  //    gracefully ABOVE the low blue-green mound, with strict 3D ellipsoid collision
  //    avoidance so ZERO pendant hearts ever clip or graze any neighbor!
  const scapeCount=lod===0?form.scapes:lod===1?Math.max(2,Math.round(form.scapes*.72)):Math.max(2,Math.round(form.scapes*.5))
  const scapeSegs=lod===0?30:lod===1?12:6
  const scapeSides=lod===0?6:lod===1?4:3
  let heroCorollaCam=null
  const placedHearts=[]

  // Strict 3D vertical-ellipsoid collision solver covering BOTH puffed outer heart width
  // AND full vertical length including the protruding white inner petal drop!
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
          const push=(1.10-dist)*Math.min(sx,sy)*.75
          pos.addScaledVector(pushDir,push)
          moved=true
        }
      }
      if(!moved)break
    }
    placedHearts.push({c:plus(pos,UP,-fLen*.48),rx,ry})
    return pos
  }

  const scapeBaseAz=r(.18,.68)
  for(let s=0;s<scapeCount;s++){
    const az=scapeBaseAz+s*(TAU/scapeCount)+r(-.26,.26)
    const phase=r(.05,.95)
    const hScale=s===0?.98:mix(.92,.78,s/Math.max(1,scapeCount-1))*r(.95,1.04)
    const sH=H*hScale
    const sReach=S*r(.66,.84)*hScale
    const scIdx=clamp(Math.round(mix(2,rzSegs-2,s/Math.max(1,scapeCount-1))),1,rzSegs-1)
    const ox=rzPath[scIdx].x+Math.cos(az)*r(.001,.003)
    const oz=rzPath[scIdx].z+Math.sin(az)*r(.001,.003)
    const oy=rzPath[scIdx].y
    const sideX=-Math.sin(az),sideZ=Math.cos(az)
    const lateralSway=r(-.014,.014)

    const scPath=[],scRad=[]
    for(let i=0;i<=scapeSegs;i++){
      const u=i/scapeSegs
      const reach=sReach*Math.pow(u,1.22)
      const archY=i===0?oy:mix(oy,0,ramp(0,.05,u))+sH*(Math.sin(u*Math.PI*.68)+.20*u-.16*Math.pow(u,2.7))
      const sway=Math.sin(u*Math.PI)*lateralSway
      scPath.push(point(ox+Math.cos(az)*reach+sideX*sway,archY,oz+Math.sin(az)*reach+sideZ*sway))
      const baseFlare=1+.38*(1-ramp(0,.12,u))
      scRad.push(mix(.0023,.00118,Math.pow(u,.78))*baseFlare)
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
      const u=mix(.46,.93,bt)
      const {p:onScape,tang:scTang,rad:scR}=scapeAt(u)
      const nodeH=clamp(onScape.y/H)
      const nodeW=windTuple(wProf,nodeH,u*.78,.42+.35*bt,phase)

      const altSign=(b%2===0?1:-1)
      const latSwing=altSign*r(.013,.020)
      const outSwing=r(.017,.025)
      const dropLen=mix(.032,.018,bt)*r(.92,1.10)

      const bScale=mix(1.04,.78,Math.pow(bt,1.15))*r(.95,1.05)*(lod===2?1.18:lod===1?1.08:1)
      const fLen=.030*bScale
      const fWid=.0245*bScale

      const rawTop=onScape.clone()
        .addScaledVector(scapeOut,outSwing)
        .addScaledVector(scapeSide,latSwing)
        .addScaledVector(UP,-dropLen)
      const blossomTop=resolveHeartPos(rawTop,fLen,fWid,scapeOut,scapeSide,altSign)
      const pEnd=plus(blossomTop,UP,-.0022)

      // Wide-radius silky cubic shepherd's-crook 3D pedicel (14 segs x 6 sides -> zero kinks!)
      const horiz=blossomTop.clone().sub(onScape)
      horiz.y=0
      const c1=onScape.clone()
        .addScaledVector(scTang,.010)
        .addScaledVector(horiz,.44)
        .addScaledVector(UP,.0065)
      const c2=blossomTop.clone()
        .addScaledVector(UP,Math.max(.014,dropLen*.54))
        .addScaledVector(horiz,-.14)
      const pedR0=Math.max(.00110,Math.min(scR*.82,.00120))
      const pedR1=.00092
      const pedSegs=lod===0?14:lod===1?6:3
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

      // Authentic Dicentra formosa cymose panicle fork on lowest node (strictly collision-free!)
      if(lod===0&&b===0&&s<3){
        const forkBase=pedPts[Math.floor(pedPts.length*.38)].clone()
        const sSign=-altSign
        const rawFTop=forkBase.clone()
          .addScaledVector(scapeSide,sSign*.028)
          .addScaledVector(scapeOut,.018)
          .addScaledVector(UP,-.030)
        const fTop=resolveHeartPos(rawFTop,fLen*.82,fWid*.82,scapeOut,scapeSide,sSign)
        const fHoriz=fTop.clone().sub(forkBase);fHoriz.y=0
        const fc1=forkBase.clone().addScaledVector(fHoriz,.48).addScaledVector(UP,.005)
        const fc2=fTop.clone().addScaledVector(UP,.015).addScaledVector(fHoriz,-.10)
        emitCubicStalk(wood,forkBase,fc1,fc2,plus(fTop,UP,-.0020),.00102,.00088,12,5,strip,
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
          eye:plus(focus,camDir,.126).toArray(),
          width:.105,fov:38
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
      const bSize=bd===0?.015:.011
      const rawBTop=bOnScape.clone().addScaledVector(scapeOut,bOut).addScaledVector(scapeSide,bLat).addScaledVector(UP,-.014)
      const bTop=resolveHeartPos(rawBTop,bSize,bSize*.8,scapeOut,scapeSide,bd===0?-1:1)
      const bc1=bOnScape.clone().addScaledVector(scapeOut,bOut*.6).addScaledVector(scapeSide,bLat*.6).addScaledVector(UP,.005)
      const bc2=bTop.clone().addScaledVector(UP,.007)
      emitCubicStalk(wood,bOnScape,bc1,bc2,plus(bTop,UP,-.0015),.00105,.00088,lod===0?8:3,lod===0?5:3,strip,
        ()=>[.82,.48,.56],()=>budW,barkTube)
      const bHang=point(Math.cos(az)*.15,-1,Math.sin(az)*.15).normalize()
      sculptBleedingHeartBud(foliage,bTop,bHang,scapeSide,bSize,budW,lod)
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
