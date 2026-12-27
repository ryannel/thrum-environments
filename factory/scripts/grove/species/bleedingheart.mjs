// Pacific bleeding heart (Dicentra formosa) — AAA woodland wildflower forb module.
// Dedicated 512x512 POT photographic cutout atlas compiled strictly from MIT
// macro botanical scans (maple, salal, flush, patina, notch, lupine, wax):
//   - Cells 0,1,2 (256x256 each): 3 genuinely distinct deeply-cleft fern-like
//     glaucous blue-green Dicentra formosa leaf divisions carved directly from
//     high-resolution (512px) MIT maple.png real photographed multi-lobed margins
//     and reticulate venation, blended with crisp interior cuticle grain from
//     salal/flush/patina/notch and a light powdery glaucous bloom from wax.png
//     (zero synthetic vector outlines, zero painted flat rachis bars).
//   - Cell 3 (256x256): 4 seamless, un-mirrored opaque (alpha=255) photographic
//     3D floral organ fabrics derived from MIT lupine.png and wax.png (silky
//     veined rosy-pink outer heart petals, luminous pearl-blush inner petal drop
//     with dusty rose-crimson wings/tip, deep rosy-magenta buds, and rose-sage sepals).
// True 3D sculpted botanical anatomy:
//   - Organic multi-ring horizontal-creeping fleshy basal rhizome crown rooted
//     below y = 0 (_WIND = still) with smoothly curved tapering rootlets
//   - Billowing, asymmetric 3D ferny basal mound of ternate compound leaves with
//     varied pitch/roll/curl on smoothly arched 3D petioles and petiolules
//   - Silky-smooth arching leafless rose-tinted 3D scapes rising above the mound
//   - Smoothly curved shepherd's-crook 3D pedicels with non-overlapping 3D blossom
//     placement carrying sculpted 3D pendant heart corollas (plump rounded outer
//     heart pouches with soft spoon-rounded recurved petal tips, tiny cupped calyx
//     sepals, and articulated keeled pearl-blush inner petal drop with paired
//     rose-blushed inner lateral wings) plus nodding apical 3D buds (zero X-cards).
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

// Sample strictly inside the opaque central lamina of salal/flush/patina/notch
// so crisp photographic reticulate micro-venation & cuticle pores come through
// cleanly at full resolution with zero border seam.
function sampleCuticleInterior(buf,w,u,v){
  const su=.28+clamp(u,0,1)*.44
  const sv=.24+clamp(v,0,1)*.50
  return sampleRGBA(buf,w,w,su,sv,4)
}

// Compile dedicated 512x512 POT photographic cutout atlas strictly from MIT sources:
//   - Cells 0,1,2 (256x256 each): 3 distinct deeply-incised fern-like glaucous
//     blue-green Dicentra formosa compound-leaf divisions polar-remapped directly
//     from high-res (512x512) MIT maple.png real photographed multi-lobed lamina,
//     reticulate venation, and natural crisp margins, blended with real interior
//     cuticle from salal/flush/patina/notch and subtle powdery glaucous bloom
//     from wax.png (ZERO painted vector leaves or flat rachis bars!).
//   - Cell 3 (256x256): 4 seamless un-mirrored 128x128 photographic floral fabrics
//     from MIT lupine.png (translucent finely-veined petal) + wax.png.
async function compileBleedingHeartAtlas(outFile){
  const W=512,cell=256,mW=512,sW=384
  const out=Buffer.alloc(W*W*4)

  const [mapleRaw,salalRaw,flushRaw,patinaRaw,notchRaw,waxRaw,lupineRaw]=await Promise.all([
    sharp(join(mitSources,'maple.png')).resize(mW,mW,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'salal.png')).resize(sW,sW,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'flush.png')).resize(sW,sW,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'patina.png')).resize(sW,sW,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'notch.png')).resize(sW,sW,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'wax.png')).resize(cell,cell,{fit:'cover'}).removeAlpha().raw().toBuffer(),
    sharp(join(mitSources,'lupine.png')).metadata().then(async m=>({
      // Continuous evenly-veined interior petal patch (zero pale eye blotch, zero backdrop edge!)
      petal:await sharp(join(mitSources,'lupine.png'))
        .extract({left:Math.round(m.width*.10),top:Math.round(m.height*.32),width:Math.round(m.width*.16),height:Math.round(m.height*.26)})
        .resize(128,128,{fit:'cover'}).removeAlpha().raw().toBuffer()
    }))
  ])

  const cuticleBufs=[salalRaw,flushRaw,patinaRaw,notchRaw]

  // Maple palmate hub sits at (0.50, 0.658) in maple.png.
  // Its real photographed blade has 9 radiating deeply-lobed serrated palmate segments
  // with crisp reticulate venation, pale radiating veins, and authentic organic edges!
  // By polar-remapping Dicentra formosa's deeply cleft ternately-pinnatifid wedge
  // directly onto maple.png's real upper 5-7 photographed lobes (with full tip clearance
  // inside every 256x256 cell and a graceful cuneate wedge base tapering into the 3D
  // petiolule), every pixel retains genuine razor-sharp photographic cuticle & venation!
  const srcHubX=.50,srcHubY=.658

  // Three genuinely distinct glaucous blue-green leaf division archetypes:
  //   0: Mature classic 5-cleft broad lacy glaucous blue-green division (salal + maple + wax)
  //   1: Young spring flush narrower deeply 5-cleft seafoam-sage division (flush + maple + wax)
  //   2: Aged weathered 7-cleft deep blue-teal division with subtle patina specks (patina + notch + maple + wax)
  const stages=[
    {
      cutIdx:0,altIdx:3,cutMix:.26,waxMix:.26,
      grade:[.54,.98,1.26],glaucousRgb:[76,142,138],veinBoost:.26,
      dstHubX:.50,dstHubY:.84,scaleX:.88,scaleY:.88,skew:.015,thetaScale:.72,rScale:.92,
      clefts:[
        {ang:.48,w:.11,depth:.54},
        {ang:.98,w:.10,depth:.48},
        {ang:.22,w:.075,depth:.24},
        {ang:.73,w:.075,depth:.26}
      ],
      lobeGain:[{ang:0,w:.20,gain:.06},{ang:.72,w:.22,gain:.05},{ang:1.18,w:.20,gain:.02}],
      baseAngle:1.22,seed:103,patina:0
    },
    {
      cutIdx:1,altIdx:0,cutMix:.24,waxMix:.22,
      grade:[.62,1.08,1.18],glaucousRgb:[92,158,144],veinBoost:.28,
      dstHubX:.50,dstHubY:.85,scaleX:.82,scaleY:.90,skew:-.025,thetaScale:.66,rScale:.94,
      clefts:[
        {ang:.44,w:.10,depth:.58},
        {ang:.92,w:.10,depth:.50},
        {ang:.19,w:.07,depth:.26},
        {ang:.68,w:.07,depth:.28}
      ],
      lobeGain:[{ang:0,w:.18,gain:.08},{ang:.66,w:.20,gain:.04},{ang:1.12,w:.20,gain:.01}],
      baseAngle:1.14,seed:211,patina:0
    },
    {
      cutIdx:2,altIdx:3,cutMix:.30,waxMix:.28,
      grade:[.50,.92,1.30],glaucousRgb:[68,130,134],veinBoost:.24,
      dstHubX:.50,dstHubY:.83,scaleX:.90,scaleY:.86,skew:.025,thetaScale:.78,rScale:.90,
      clefts:[
        {ang:.38,w:.095,depth:.50},
        {ang:.78,w:.095,depth:.54},
        {ang:1.14,w:.095,depth:.44},
        {ang:.18,w:.065,depth:.22},
        {ang:.58,w:.065,depth:.24}
      ],
      lobeGain:[{ang:0,w:.17,gain:.05},{ang:.58,w:.18,gain:.06},{ang:.96,w:.18,gain:.05}],
      baseAngle:1.28,seed:307,patina:.22
    }
  ]

  for(let idx=0;idx<3;idx++){
    const st=stages[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const cellBuf=Buffer.alloc(cell*cell*4)
    const cBuf=cuticleBufs[st.cutIdx]

    for(let py=0;py<cell;py++){
      const v=(py+.5)/cell
      if(v<.03||v>.97)continue
      for(let px=0;px<cell;px++){
        const u=(px+.5)/cell
        if(u<.03||u>.97)continue

        // Polar coordinates around cuneate decurrent base hub (theta=0 straight up)
        const dx=(u-st.dstHubX)/st.scaleX+st.skew*(st.dstHubY-v)
        const dy=(st.dstHubY-v)/st.scaleY
        const rad=Math.hypot(dx,dy)
        const theta=Math.atan2(dx,dy)
        const absTh=Math.abs(theta)
        if(rad>.86)continue

        // Smooth diagonal cuneate wedge base tapering gracefully into the 3D petiolule
        // at (dstHubX, dstHubY) with ZERO flat horizontal cutoff or boxy stub!
        const sideAsym=theta>0?.03:-.025
        const bAng=st.baseAngle+sideAsym
        let baseMask=1
        if(absTh>bAng){
          const wedgeT=clamp((absTh-bAng)/(Math.PI*.56-bAng),0,1)
          const wMax=mix(.54,.012,Math.pow(wedgeT,.62))+.007*(noise(u*28+st.seed,v*28,401)-.5)
          const edgePx=(wMax-rad)*cell
          if(edgePx<-1.2)continue
          baseMask=clamp((edgePx+1.2)/2.2)
        }
        if(v>st.dstHubY+.012)continue

        // Deeply-incised lacy Dicentra sinus carving applied directly in polar space
        // on maple.png's real photographed palmate lobes (all pointed tips fit cleanly
        // inside cell margins with ZERO flat cropping!)
        let pinch=1
        for(const cf of st.clefts){
          const cAng=cf.ang+(theta>0?.025:-.020)
          const cDepth=cf.depth*(theta>0?1.02:.97)
          const d=(absTh-cAng)/cf.w
          pinch*=1-cDepth*Math.exp(-d*d)
        }
        let boost=1
        for(const lg of st.lobeGain){
          const d=(absTh-lg.ang)/lg.w
          boost+=lg.gain*Math.exp(-d*d)
        }
        const thWarp=theta+(.030*Math.sin(theta*3.1+st.seed)+.018*(noise(theta*4,rad*5,st.seed)-.5))
        const thetaSrc=clamp(thWarp*st.thetaScale,-2.10,2.10)
        const rSrc=rad*st.rScale/(Math.max(.36,pinch)*boost)

        const su=srcHubX+Math.sin(thetaSrc)*rSrc
        const sv=srcHubY-Math.cos(thetaSrc)*rSrc
        if(su<.01||su>.99||sv<.01||sv>.99)continue

        const [mr,mg,mb,ma]=sampleRGBA(mapleRaw,mW,mW,su,sv,4)
        let alpha=ma*baseMask
        if(alpha<24)continue

        // Crisp high-res interior cuticle & reticulate micro-venation from salal/flush/patina
        const [sr,sg,sb]=sampleCuticleInterior(cBuf,sW,u,v)
        const [wr,wg,wb]=sampleRGBA(waxRaw,cell,cell,(u*1.4+idx*.29)%1,(v*1.4+idx*.17)%1,3)
        const waxLum=(wr*.30+wg*.58+wb*.12)/255

        // Preserve crisp high-frequency reticulate venation contrast from maple + salal!
        const mLum=(mr*.30+mg*.58+mb*.12)/255
        const sLum=(sr*.30+sg*.58+sb*.12)/255
        const veinDetail=(mLum-.46)*st.veinBoost+(sLum-.42)*.18

        let cr=mix(mr,sr,st.cutMix)*st.grade[0]
        let cg=mix(mg,sg,st.cutMix)*st.grade[1]
        let cb=mix(mb,sb,st.cutMix)*st.grade[2]

        // Subtle powdery glaucous blue-green cuticle bloom (15-20% so crisp veins stay razor sharp!)
        const bloom=st.waxMix*(.76+.48*waxLum)
        cr=mix(cr,wr*.48+st.glaucousRgb[0]*.52,bloom)
        cg=mix(cg,wg*.50+st.glaucousRgb[1]*.50,bloom)
        cb=mix(cb,wb*.54+st.glaucousRgb[2]*.46,bloom)

        // Subtle luminous contrast on natural pale veins & slight darker cleft sinuses
        const cleftAO=mix(.84,1.0,clamp(pinch/.72,0,1))
        const sh=clamp((.94+.14*(rad/.75)+veinDetail)*cleftAO,.72,1.22)
        cr*=sh;cg*=sh;cb*=sh

        // Natural woodland patina flecks on Cell 2
        if(st.patina>0){
          const sp=noise(u*26,v*26,733)*.6+noise(u*58,v*58,821)*.4
          if(sp>.75){
            const f=ramp(.75,.90,sp)*st.patina
            cr=mix(cr,124,f);cg=mix(cg,98,f);cb=mix(cb,68,f)
          }
        }

        const d0=(py*cell+px)*4
        cellBuf[d0]=byte(cr);cellBuf[d0+1]=byte(cg);cellBuf[d0+2]=byte(cb);cellBuf[d0+3]=byte(clamp(alpha,0,255))
      }
    }

    // Soft-feathered 3px hub reinforcement right at (dstHubX, dstHubY) so petiole join has zero pinhole
    const hx=Math.round(st.dstHubX*cell),hy=Math.round(st.dstHubY*cell)
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const d=Math.hypot(dx,dy)
      if(d>3.2)continue
      const o=((hy+dy)*cell+(hx+dx))*4
      if(cellBuf[o+3]<230){
        const [sr,sg,sb]=sampleCuticleInterior(cBuf,sW,.5+dx*.02,.5+dy*.02)
        cellBuf[o]=byte(sr*st.grade[0]*.95)
        cellBuf[o+1]=byte(sg*st.grade[1]*.95)
        cellBuf[o+2]=byte(sb*st.grade[2]*.95)
        cellBuf[o+3]=255
      }
    }

    const bled=bleed(cellBuf,cell,10)
    for(let y=0;y<cell;y++){
      bled.copy(out,((oy+y)*W+ox)*4,y*cell*4,(y+1)*cell*4)
    }
  }

  // Cell 3 (bottom-right 256x256): 4 seamless, UN-MIRRORED opaque (alpha = 255)
  // photographic floral organ fabrics derived from MIT lupine.png + wax.png!
  const pSrc=lupineRaw.petal
  let pLumSum=0
  for(let i=0;i<128*128;i++){
    pLumSum+=pSrc[i*3]*.30+pSrc[i*3+1]*.58+pSrc[i*3+2]*.12
  }
  const pLumMean=pLumSum/(128*128)
  // Horizontally seamless cross-faded sample of lupine.png petal (ZERO vertical mirror seam!)
  const samplePetalSeamless=(u,v)=>{
    const wEdge=u<.16?u/.16:1
    const cA=sampleRGBA(pSrc,128,128,u,v,3)
    const cB=sampleRGBA(pSrc,128,128,(u+.5)%1,v,3)
    const r=mix(cB[0],cA[0],wEdge),g=mix(cB[1],cA[1],wEdge),b=mix(cB[2],cA[2],wEdge)
    return (r*.30+g*.58+b*.12-pLumMean)/255
  }

  for(let ly=0;ly<128;ly++){
    const v=ly/127 // 0 = upper spur/base of heart, 1 = lower petal tip
    for(let lx=0;lx<128;lx++){
      const u=lx/127
      const veinDelta=samplePetalSeamless(u,v)
      const [wxR,wxG,wxB]=sampleRGBA(waxRaw,cell,cell,(u*1.2)%1,(v*1.2)%1,3)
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
      // Delicate blush throat -> creamy veined pearl body -> soft rose-crimson lower tip!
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
        const r=mix(144,182,v)*detail
        const g=mix(124,104,v)*detail
        const b=mix(116,124,v)*detail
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
    sources:['maple','salal','flush','patina','notch','lupine','wax'],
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
    {style:'bleedingheart',height:.36,spread:.30,leaves:15,scapes:4,blooms:5},
    {style:'bleedingheart',height:.43,spread:.38,leaves:19,scapes:5,blooms:6}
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
// of the Dicentra formosa heart corolla) with a soft, spoon-rounded recurved lower
// petal tip (ZERO sharp triangular pinch!).
function emitHeartOuterLobe(surf,origin,down,sideDir,frontDir,sideSign,L,W,tint,wind,lod){
  const rings=lod===0?11:lod===1?6:4
  const segs=lod===0?10:lod===1?6:5
  const [u0,v0,u1,v1]=OUTER_HEART_UV

  const profile=(v)=>{
    let x,y,rLat,rFr
    if(v<=.76){
      const s=v/.76
      // Smooth hemispherical upper heart ear (dy/ds = 0 at s = 0)
      const domeY=.5-.5*Math.cos(s*Math.PI*.90)
      y=mix(-.15,.70,domeY)*L
      x=(.205+.048*Math.sin(s*Math.PI)-.112*Math.pow(s,1.42))*W
      const domeR=Math.sin(Math.pow(clamp(s,0,1),.66)*Math.PI*.84)
      rLat=W*(.285*domeR+.016*s)
      rFr=W*(.255*domeR+.016*s)
    }else{
      // Soft, rounded, recurved spoon-tipped lower outer petal lip!
      // Flares gently outward like a rolled petal collar and rounds off smoothly
      // with a true cosine cap (sqrt(1-u^2)) so ZERO sharp triangular thorn appears!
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
// formosa: NOT a plain white cone! Built as a sculpted hourglass-waisted pearl-blush
// inner corolla tube swelling into a rounded spoon-tipped drop, flanked by paired
// delicate rose-tinted dorsal crest wings & a subtle rose-plum tip!
function sculptInnerDrop(surf,origin,down,side,front,L,W,dropTint,wind,lod){
  const rings=lod===0?8:lod===1?5:3
  const segs=lod===0?8:lod===1?6:4
  const [u0,v0,u1,v1]=INNER_DROP_UV

  // Articulated profile from heart throat (v=0, y=0.46*L) -> narrow waist (v=0.35)
  // -> plump sculpted lower pearl drop (v=0.68) -> softly rounded blush apex (v=1, y=1.10*L)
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
      // Authentic Dicentra bilobed/keeled cross-section (delicate dorsal crest along +-front!)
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

  // Paired delicate sculpted dorsal inner-petal crest wings hugging front/back of lower drop (LOD 0)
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
// corolla suspended at `origin` (where the curved 3D pedicel sockets directly in!):
function sculptBleedingHeartBlossom(surf,origin,hangDir,faceOutDir,cfg){
  const {
    length=.029,width=.024,tint=[1,1,1],dropTint=[1,1,1],wind=still,lod=0
  }=cfg
  const down=hangDir.clone().normalize()
  let front=faceOutDir.clone().addScaledVector(down,-faceOutDir.dot(down))
  if(front.lengthSq()<1e-6)front=point().crossVectors(down,point(1,0,0))
  front.normalize()
  const side=point().crossVectors(down,front).normalize()

  // 1. Solid 3D receptacle collar seated right over the pedicel tip inside the top cleft
  emitShapedOvoid(surf,plus(origin,down,.0008),down,.0018,.0018,.0022,lod===0?6:4,2,
    SEPAL_UV,[.98,.94,.95],wind,{rightRef:side})

  // 2. Two tiny delicate cupped rose-sage calyx sepals hugging the top cleft (LOD 0)
  if(lod===0){
    for(const fs of [-1,1]){
      const sCenter=plus(origin,down,.0005).addScaledVector(front,fs*.0021)
      const sAxis=down.clone().multiplyScalar(.88).addScaledVector(front,fs*.46).normalize()
      emitShapedOvoid(surf,sCenter,sAxis,.0012,.0006,.0024,4,2,SEPAL_UV,[1.0,.94,.96],wind,{rightRef:side})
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
  emitShapedOvoid(surf,plus(origin,down,.0008),down,.0015,.0015,.0018,lod===0?5:4,2,SEPAL_UV,[.98,.94,.95],wind)
  const budCenter=plus(origin,down,size*.52)
  emitShapedOvoid(surf,budCenter,down.clone().negate(),size*.34,size*.27,size*.56,
    lod===0?6:5,lod===0?4:3,BUD_UV,[1.0,.96,.98],wind,{keel:.14,taper:.22,rightRef:sideRef})
}

// Sculpt one curved, cupped, multi-row photographic deeply-divided Dicentra leaf division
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
      const sh=(.84+.22*t)*(1-.04*cf*cf)
      surf.vertex(q,n,u,v,scale(tint,sh),q.y<=.002?still:w)
      if(j&&i){
        const b=surf.count-1
        if(flip>0)surf.quad(b-cols-1,b-cols,b,b-1)
        else surf.quad(b-cols-1,b-1,b,b-cols)
      }
    }
  }
}

// Smooth quadratic-Bezier 3D herbaceous stalk (petiole, petiolule, or curved pedicel)
function emitBezierStalk(wood,p0,ctrl,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube,{cap=false,pointed=false}={}){
  const pts=[],rads=[]
  for(let i=0;i<=segs;i++){
    const t=i/segs,mt=1-t
    pts.push(point(
      mt*mt*p0.x+2*mt*t*ctrl.x+t*t*p1.x,
      mt*mt*p0.y+2*mt*t*ctrl.y+t*t*p1.y,
      mt*mt*p0.z+2*mt*t*ctrl.z+t*t*p1.z
    ))
    rads.push(mix(r0,r1,t))
  }
  barkTube(wood,pts,rads,sides,strip,{cap,pointed,tile:.14,color:colorFn,wind:windFn})
  return pts
}

// Smooth cubic-Bezier 3D shepherd's-crook pedicel (zero polygonal kinks at 10 cm macro!)
function emitCubicStalk(wood,p0,c1,c2,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube){
  const pts=[],rads=[]
  for(let i=0;i<=segs;i++){
    const t=i/segs,mt=1-t
    const mt2=mt*mt,t2=t*t
    pts.push(point(
      mt2*mt*p0.x+3*mt2*t*c1.x+3*mt*t2*c2.x+t2*t*p1.x,
      mt2*mt*p0.y+3*mt2*t*c1.y+3*mt*t2*c2.y+t2*t*p1.y,
      mt2*mt*p0.z+3*mt2*t*c1.z+3*mt*t2*c2.z+t2*t*p1.z
    ))
    rads.push(mix(r0,r1,t))
  }
  barkTube(wood,pts,rads,sides,strip,{cap:false,tile:.14,color:colorFn,wind:windFn})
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

  const crownBark=[.28,.22,.17]
  const petioleBase=[.45,.49,.44]
  const petioleGlaucous=[.44,.68,.66]
  const scapeBaseCol=[.48,.58,.50]
  const scapeRoseCol=[.80,.46,.55]

  // 1. Organic, multi-ring horizontal-creeping fleshy basal rhizome crown rooted
  //    below y = 0 (_WIND = still) with smooth rounded/pointed ends (ZERO flat
  //    barrel caps!) and gracefully curving tapered creeping rootlets!
  const crownDirAz=r(0,TAU)
  const cCos=Math.cos(crownDirAz),cSin=Math.sin(crownDirAz)
  const cPerpX=-cSin,cPerpZ=cCos
  const rzSpan=.030
  const rzSegs=lod===0?10:lod===1?6:4
  const rzSides=lod===0?10:lod===1?6:5
  const rzPath=[],rzRad=[]
  for(let i=0;i<=rzSegs;i++){
    const u=i/rzSegs // 0..1 along horizontal creeping rhizome
    const s=(u-.5)*2 // -1..+1
    const y=-.007-.004*s*s+.002*Math.sin(u*Math.PI)
    const bend=.004*Math.sin(u*Math.PI*1.5)
    rzPath.push(point(cCos*rzSpan*s+cPerpX*bend,y,cSin*rzSpan*s+cPerpZ*bend))
    // Smooth organic spindle swelling at the active growing crown, tapering cleanly at both ends
    const envR=Math.sin(Math.pow(clamp(u,.02,.98),.92)*Math.PI)
    const knot=1+.08*Math.sin(u*Math.PI*3.0+variant)
    rzRad.push(i===0||i===rzSegs?.0012:(.0014+.0080*envR)*knot)
  }
  barkTube(wood,rzPath,rzRad,rzSides,strip,{
    cap:true,tile:.08,
    flute:(t,__,a)=>1+.05*Math.cos(a*3+variant)*Math.sin(t*Math.PI),
    color:t=>scale(crownBark,.80+.34*Math.sin(t*Math.PI)),
    wind:()=>still
  })
  // Close rear end smoothly with a short tapered trailing root tail (no flat cap!)
  const tailStart=rzPath[1]
  emitBezierStalk(wood,tailStart,
    point(tailStart.x-cCos*.012,-.010,tailStart.z-cSin*.012),
    point(tailStart.x-cCos*.022,-.015,tailStart.z-cSin*.022),
    rzRad[1]*.82,.0007,lod===0?5:3,lod===0?6:4,strip,
    t=>scale(crownBark,.88-.22*t),()=>still,barkTube,{cap:true})

  // Six gracefully curving, multi-segment tapering creeping rootlets (zero stubby spikes!)
  if(lod<2){
    const rootCount=lod===0?6:4
    for(let k=0;k<rootCount;k++){
      const ka=crownDirAz+k*(TAU/rootCount)+r(-.35,.35)
      const attachU=mix(.22,.78,k/(rootCount-1))
      const ri=Math.min(rzSegs-1,Math.floor(attachU*rzSegs))
      const basePt=rzPath[ri].clone()
      const rLen=r(.026,.042)
      const ctrl=point(
        basePt.x+Math.cos(ka)*rLen*.52-Math.sin(ka)*r(-.006,.006),
        basePt.y-.001+r(-.003,.002),
        basePt.z+Math.sin(ka)*rLen*.52+Math.cos(ka)*r(-.006,.006)
      )
      const tip=point(
        basePt.x+Math.cos(ka)*rLen,
        basePt.y-r(.007,.014),
        basePt.z+Math.sin(ka)*rLen
      )
      emitBezierStalk(wood,basePt,ctrl,tip,.0040,.0007,lod===0?6:3,lod===0?6:4,strip,
        t=>scale(crownBark,.92-.26*t),()=>still,barkTube,{cap:true})
    }
  }

  // 2. Billowing, organic, asymmetric 3D ferny blue-green basal mound built from
  //    continuous-gradient 3D ternate compound leaves (NO flat horizontal shelves!).
  const totalLeaves=lod===0?form.leaves:lod===1?Math.max(8,Math.round(form.leaves*.62)):Math.max(5,Math.round(form.leaves*.42))
  const clumpBiasAz=r(0,TAU)
  let bestLeafCam=null,bestLeafScore=-Infinity

  for(let k=0;k<totalLeaves;k++){
    // Continuous phyllotactic spiral from outer cascading skirt (u=0) -> billowing mid-dome -> upright center (u=1)
    const u=k/Math.max(1,totalLeaves-1)
    const az=k*2.39996+r(-.26,.26)
    const phase=r(.05,.95)
    const asym=1+.15*Math.cos(az-clumpBiasAz)

    // Smooth continuous variation in petiole reach, elevation, blade pitch & droop (eliminates horizontal shelves!)
    const petReach=mix(S*.40,S*.10,Math.pow(u,.88))*r(.84,1.16)*asym
    const hubY=mix(.038,.158,Math.pow(u,.92))*r(.82,1.18)
    const divLen=mix(S*.43,S*.27,Math.pow(u,1.15))*r(.88,1.12)*(lod===2?1.24:lod===1?1.10:1)
    const basePitch=mix(-.12,.58,Math.pow(u,.95))+r(-.14,.14)
    const leafCurl=mix(-.34,-.16,u)*r(.82,1.18)

    // Emerge smoothly from an active crown node along the creeping rhizome (y <= -0.005 -> still)
    const rzIdx=clamp(Math.round(mix(2,rzSegs-2,r(0,1))),1,rzSegs-1)
    const rootPt=rzPath[rzIdx].clone().add(point(Math.cos(az)*r(.001,.004),0,Math.sin(az)*r(.001,.004)))
    const hubPt=point(Math.cos(az)*petReach,hubY,Math.sin(az)*petReach)
    // Graceful organic S-arch petiole rising gently from crown and sweeping outward
    const c1=point(
      mix(rootPt.x,hubPt.x,.25)+Math.cos(az)*.004,
      mix(rootPt.y,hubPt.y,.52)+.010,
      mix(rootPt.z,hubPt.z,.25)+Math.sin(az)*.004
    )
    const c2=point(
      mix(rootPt.x,hubPt.x,.72)+Math.sin(az)*r(-.009,.009),
      mix(rootPt.y,hubPt.y,.92)+.008,
      mix(rootPt.z,hubPt.z,.72)-Math.cos(az)*r(-.009,.009)
    )
    const petSegs=lod===0?10:lod===1?5:3
    const petSides=lod===0?6:lod===1?4:3
    const hubWind=windTuple(wProf,clamp(hubY/H),.32,0,phase)
    emitCubicStalk(wood,rootPt,c1,c2,hubPt,.0023,.00135,petSegs,petSides,strip,
      t=>blend(petioleBase,petioleGlaucous,ramp(.10,.65,t)),
      (t,p)=>t===0||p.y<=.004?still:windTuple(wProf,clamp(hubY/H*t),.32*t,0,phase),
      barkTube)

    const baseDir=point(Math.cos(az),basePitch,Math.sin(az)).normalize()
    const {along,across,normal}=sprayFrame(baseDir,UP)
    const roll=r(-.32,.32)
    const ac=across.clone().applyAxisAngle(along,roll)
    const fc=normal.clone().applyAxisAngle(along,roll)

    const ao=mix(.91,1.04,u)
    const leafTint=[ao*r(.96,1.02),ao*r(.98,1.04),ao*r(.97,1.04)]
    // Assign natural age stages: aged patina low/outer, mature mid, fresh flush inner!
    const tCell=u>.76?1:u<.28?(k%2?2:0):(k%3===2?2:0)

    // Terminal division seated cleanly on a short curved 3D petiolule (tucking smoothly under the blade base!)
    const tPetLen=divLen*.11
    const tDir=along.clone().addScaledVector(fc,r(-.12,.06)).normalize()
    const tBase=plus(hubPt,tDir,tPetLen)
    if(lod<2){
      emitBezierStalk(wood,hubPt,plus(hubPt,tDir,tPetLen*.5).addScaledVector(fc,.0015),
        plus(tBase,tDir,.006).addScaledVector(fc,-.0016),
        .00132,.00105,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
    }
    emitDividedBlade(foliage,forms[tCell],lod<2?tBase:hubPt,tDir,ac,fc,divLen*r(.96,1.08),leafTint,
      ty=>windTuple(wProf,clamp((hubY+ty*divLen*.25)/H),.34+.38*ty,.85*ty,phase),
      {curl:leafCurl,cup:r(.10,.16),turn:r(-.16,.16),flip:(k%2)?1:-1,lod})

    // Two spreading asymmetric lateral compound divisions fanning at +-56 deg with natural dihedral tilt!
    const emitLaterals=lod<2||(k%2===0)
    if(emitLaterals){
      for(const sgn of [-1,1]){
        const latDir=along.clone().multiplyScalar(.46)
          .addScaledVector(ac,sgn*.86)
          .addScaledVector(fc,r(-.14,.16)).normalize()
        const latFrame=sprayFrame(latDir,fc)
        const latRoll=sgn*r(.08,.28)
        const lAc=latFrame.across.clone().applyAxisAngle(latFrame.along,latRoll)
        const lFc=latFrame.normal.clone().applyAxisAngle(latFrame.along,latRoll)
        const lLen=divLen*r(.74,.86)
        const lPetLen=divLen*.09
        const lBase=plus(hubPt,latDir,lPetLen)
        if(lod<2){
          emitBezierStalk(wood,hubPt,plus(hubPt,latDir,lPetLen*.5).addScaledVector(fc,.0012),
            plus(lBase,latDir,.006).addScaledVector(lFc,-.0016),
            .00124,.00102,lod===0?4:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        }
        const lCell=(tCell+(sgn>0?1:2))%3
        emitDividedBlade(foliage,forms[lCell],lod<2?lBase:hubPt,latFrame.along,lAc,lFc,lLen,
          scale(leafTint,r(.94,1.03)),
          ty=>windTuple(wProf,clamp((hubY+ty*lLen*.2)/H),.34+.36*ty,.82*ty,phase),
          {curl:leafCurl*r(.85,1.12),cup:r(.09,.15),turn:sgn*r(.04,.18),flip:sgn,lod})
      }
    }

    // Frame Panel 5 ('divided-leaf'): sunlit unobstructed macro of a complete mature
    // deeply-cleft blue-green compound leaf blade & its clean 3D petiole/petiolule hub!
    if(lod===0&&u>=.35&&u<=.72&&tCell===0){
      const score=hubY+petReach*.75+(Math.sin(az)>0?.03:0)
      if(score>bestLeafScore){
        bestLeafScore=score
        const focus=plus(hubPt,tDir,divLen*.24)
        const eye=plus(focus,fc,divLen*1.68).addScaledVector(tDir,-divLen*.14).addScaledVector(ac,divLen*.18)
        bestLeafCam={name:'divided-leaf',point:focus.toArray(),eye:eye.toArray(),width:divLen*1.65,fov:38}
      }
    }
  }

  // 3. Silky-smooth arching leafless rose-tinted 3D flower scapes rising cleanly
  //    above the billowing blue-green mound, with collision-free spacing of all
  //    pendant 3D heart corollas on smooth cubic shepherd's-crook 3D pedicels!
  const scapeCount=lod===0?form.scapes:lod===1?Math.max(2,Math.round(form.scapes*.72)):Math.max(2,Math.round(form.scapes*.5))
  const scapeSegs=lod===0?28:lod===1?12:6
  const scapeSides=lod===0?7:lod===1?4:3
  let heroCorollaCam=null
  // Track placed blossom centers + radii so adjacent hearts NEVER clip into each other!
  const placedHearts=[]

  const scapeBaseAz=r(.18,.68)
  for(let s=0;s<scapeCount;s++){
    const az=scapeBaseAz+s*(TAU/scapeCount)+r(-.26,.26)
    const phase=r(.05,.95)
    const hScale=s===0?.98:mix(.92,.76,s/Math.max(1,scapeCount-1))*r(.95,1.04)
    const sH=H*hScale
    const sReach=S*r(.64,.82)*hScale
    const scIdx=clamp(Math.round(mix(2,rzSegs-2,s/Math.max(1,scapeCount-1))),1,rzSegs-1)
    const ox=rzPath[scIdx].x+Math.cos(az)*r(.001,.004)
    const oz=rzPath[scIdx].z+Math.sin(az)*r(.001,.004)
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
      scRad.push(mix(.0031,.0014,Math.pow(u,.78)))
    }
    barkTube(wood,scPath,scRad,scapeSides,strip,{
      cap:true,tile:.18,
      color:u=>blend(scapeBaseCol,scapeRoseCol,ramp(.18,.78,u)),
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

    // Helper: gently nudge a proposed blossomTop if it would clip any previously placed heart!
    const resolveHeartPos=(topPos,fLen,fWid,altSign)=>{
      const rad=fWid*.62
      const pos=topPos.clone()
      for(let iter=0;iter<4;iter++){
        const center=plus(pos,UP,-fLen*.42)
        let moved=false
        for(const other of placedHearts){
          const minD=rad+other.r+.0035
          const diff=center.clone().sub(other.c)
          const d=diff.length()
          if(d<minD){
            if(d<1e-5)diff.copy(scapeSide).multiplyScalar(altSign)
            else diff.divideScalar(d)
            const push=(minD-d)*1.05
            pos.addScaledVector(diff,push)
            moved=true
          }
        }
        if(!moved)break
      }
      placedHearts.push({c:plus(pos,UP,-fLen*.42),r:rad})
      return pos
    }

    for(let b=0;b<blooms;b++){
      const bt=b/Math.max(1,blooms-1)
      // Spread blooms gracefully along the arching upper 48% of the scape (zero crowding!)
      const u=mix(.46,.94,bt)
      const {p:onScape,tang:scTang,rad:scR}=scapeAt(u)
      const nodeH=clamp(onScape.y/H)
      const nodeW=windTuple(wProf,nodeH,u*.78,.42+.35*bt,phase)

      const altSign=(b%2===0?1:-1)
      const latSwing=altSign*r(.011,.018)
      const outSwing=r(.014,.022)
      const dropLen=mix(.030,.017,bt)*r(.92,1.10)

      const bScale=mix(1.04,.78,Math.pow(bt,1.15))*r(.95,1.05)*(lod===2?1.18:lod===1?1.08:1)
      const fLen=.030*bScale
      const fWid=.0245*bScale

      const rawTop=onScape.clone()
        .addScaledVector(scapeOut,outSwing)
        .addScaledVector(scapeSide,latSwing)
        .addScaledVector(UP,-dropLen)
      const blossomTop=resolveHeartPos(rawTop,fLen,fWid,altSign)
      const pEnd=plus(blossomTop,UP,-.0022)

      // Silky-smooth cubic shepherd's-crook 3D pedicel (14 segs x 6 sides at LOD 0 -> zero kinks!)
      const archVec=blossomTop.clone().sub(onScape)
      const c1=onScape.clone()
        .addScaledVector(scTang,.008)
        .addScaledVector(scapeOut,outSwing*.55)
        .addScaledVector(scapeSide,latSwing*.45)
        .addScaledVector(UP,.009)
      const c2=blossomTop.clone()
        .addScaledVector(UP,.016)
        .addScaledVector(scapeOut,-outSwing*.08)
      const pedR0=Math.max(.00135,Math.min(scR*.88,.00148))
      const pedR1=.00118
      const pedSegs=lod===0?14:lod===1?6:3
      const pedSides=lod===0?6:lod===1?4:3
      const pedPts=emitCubicStalk(wood,onScape,c1,c2,pEnd,pedR0,pedR1,pedSegs,pedSides,strip,
        t=>blend(scapeRoseCol,[.84,.54,.62],t),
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

      // Authentic Dicentra formosa cymose panicle fork on the lowest node (cleanly spaced!)
      if(lod===0&&b===0&&s<3){
        const forkBase=pedPts[Math.floor(pedPts.length*.35)].clone()
        const sSign=-altSign
        const rawFTop=forkBase.clone()
          .addScaledVector(scapeSide,sSign*.024)
          .addScaledVector(scapeOut,.016)
          .addScaledVector(UP,-.026)
        const fTop=resolveHeartPos(rawFTop,fLen*.82,fWid*.82,sSign)
        const fc1=forkBase.clone().addScaledVector(scapeSide,sSign*.014).addScaledVector(scapeOut,.010).addScaledVector(UP,.007)
        const fc2=fTop.clone().addScaledVector(UP,.014)
        emitCubicStalk(wood,forkBase,fc1,fc2,plus(fTop,UP,-.0020),.00122,.00112,12,5,strip,
          t=>blend(scapeRoseCol,[.85,.55,.63],t),()=>nodeW,barkTube)
        const fHang=point(sideX*sSign*.08,-1,sideZ*sSign*.08).normalize()
        const fFace=scapeOut.clone().multiplyScalar(.72).addScaledVector(scapeSide,sSign*.69).normalize()
        sculptBleedingHeartBlossom(foliage,fTop,fHang,fFace,{
          length:fLen*.82,width:fWid*.82,tint:scale(petalTint,.98),dropTint,wind:nodeW,lod
        })
      }

      // Frame Panel 4 ('heart-corolla'): crisp unobstructed 3/4 macro of the hero
      // pendant heart blossoms + silky-curved 3D pedicels + arching scape!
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

    // 1-2 smaller, tighter, nodding 3D rosy-magenta buds at the drooping scape apex
    const budCount=lod===0?2:1
    for(let bd=0;bd<budCount;bd++){
      const bu=bd===0?.975:1.0
      const {p:bOnScape}=scapeAt(bu)
      const budW=windTuple(wProf,clamp(bOnScape.y/H),.85,.82,phase)
      const bOut=bd===0?.009:.012
      const bLat=(bd===0?-1:1)*.007
      const bTop=bOnScape.clone().addScaledVector(scapeOut,bOut).addScaledVector(scapeSide,bLat).addScaledVector(UP,-.013)
      const bc1=bOnScape.clone().addScaledVector(scapeOut,bOut*.6).addScaledVector(scapeSide,bLat*.6).addScaledVector(UP,.005)
      const bc2=bTop.clone().addScaledVector(UP,.007)
      emitCubicStalk(wood,bOnScape,bc1,bc2,plus(bTop,UP,-.0015),.00125,.00110,lod===0?8:3,lod===0?5:3,strip,
        ()=>[.80,.46,.54],()=>budW,barkTube)
      const bHang=point(Math.cos(az)*.15,-1,Math.sin(az)*.15).normalize()
      sculptBleedingHeartBud(foliage,bTop,bHang,scapeSide,bd===0?.015:.011,budW,lod)
    }
  }

  const inspect=[
    ...(heroCorollaCam?[heroCorollaCam]:[{name:'heart-corolla',point:[S*.4,H*.75,0],eye:[S*.4,.78*H,.12],width:.10}]),
    ...(bestLeafCam?[bestLeafCam]:[{name:'divided-leaf',point:[S*.25,.10,0],eye:[S*.28,.24,S*.10],width:S*.50}]),
    {name:'basal-crown',point:[0,.020,0],eye:[cPerpX*.145,.058,cPerpZ*.145],width:.15,bareWood:true}
  ]

  model.tags={
    species:species.id,archetype:'forb',variant,lod,inspect,
    animation:{wind:wProf,touchRadius:wProf.touchRadius,height:H,reach:S}
  }
  return model
}
