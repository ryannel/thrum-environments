// Pacific bleeding heart (Dicentra formosa) — AAA woodland wildflower forb module.
// Dedicated 512x512 POT photographic cutout atlas compiled strictly from MIT
// macro botanical scans (maple, salal, flush, patina, notch, lupine, wax):
//   - Cells 0,1,2 (256x256 each): 3 distinct feathery, deeply bipinnatifid
//     glaucous blue-green Dicentra formosa leaf divisions carrying real 2D
//     photographic reticulate venation, smooth lobule-junction blending, waxy
//     glaucous bloom, and organic weathering/margin variation (zero detached
//     islands or synthetic vector teeth).
//   - Cell 3 (256x256): 4 opaque (alpha=255) photographic 3D floral organ
//     fabrics derived from MIT lupine.png and wax.png (silky veined rosy-pink
//     outer heart petals, luminous pearl-blush protruding inner petal drop with
//     delicate rose-plum tip, deep rosy-magenta buds, and rose-sage sepals).
// True 3D sculpted botanical anatomy:
//   - Grounded creeping fleshy basal rhizome crown rooted below y = 0 (_WIND = still)
//   - Layered asymmetric basal mound of 3D ternate compound leaves on curved
//     3D herbaceous petioles and petiolules
//   - Gracefully arching leafless rose-tinted 3D scapes rising above the mound
//   - Continuous silky-curved 3D pedicels (with lower cymose forks) socketed
//     into the scape and carrying true 3D sculpted pendant heart corollas
//     (plump rounded spurred outer heart pouches kissing along the heart seam
//     with delicate recurved lower petal wings, tiny cupped calyx sepals, and
//     slender protruding keeled pearl-blush inner petal drop) plus nodding
//     apical 3D buds (zero flat X-cards).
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

// Smooth 2D bilinear sampler for RGB/RGBA buffers (zero horizontal row banding!)
function sample2D(buf,w,h,u,v,ch=4){
  const fx=clamp(u,0,.9995)*(w-1),fy=clamp(v,0,.9995)*(h-1)
  const x0=Math.floor(fx),y0=Math.floor(fy)
  const x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1)
  const tx=fx-x0,ty=fy-y0
  const out=[0,0,0]
  for(let c=0;c<3;c++){
    const a=buf[(y0*w+x0)*ch+c],b=buf[(y0*w+x1)*ch+c]
    const d=buf[(y1*w+x0)*ch+c],e=buf[(y1*w+x1)*ch+c]
    out[c]=mix(mix(a,b,tx),mix(d,e,tx),ty)
  }
  return out
}

// Measure opaque interior lamina bounds of a single-leaf MIT scan so we sample
// strictly inside photographed leaf tissue (carrying real reticulate venation,
// cuticle pores, and natural mottling without any alpha border artifacts).
function measureLeafScan(buf,size){
  const rows=[]
  let maxW=0
  for(let y=0;y<size;y++){
    let l=size,r=-1
    for(let x=0;x<size;x++){
      if(buf[(y*size+x)*4+3]>127){if(x<l)l=x;r=x}
    }
    const w=r>=l?r-l+1:0
    rows.push({l,r,w})
    if(w>maxW)maxW=w
  }
  let top=0,bot=size-1
  for(let y=0;y<size;y++){if(rows[y].w>maxW*.20){top=y;break}}
  for(let y=size-1;y>=0;y--){if(rows[y].w>maxW*.30){bot=y;break}}
  return {rows,top,bot,maxW}
}

// Continuous 2D bilinear sampling along a lobe's local coordinates (t in [0,1]
// base->tip, nx in [-1,1] left->right) inside an MIT leaf scan.
function sampleOrientedLeaf(buf,size,bounds,t,nx){
  const fy=clamp(mix(bounds.bot-3,bounds.top+4,clamp(t,0,1)),bounds.top,bounds.bot-1)
  const y0=Math.floor(fy),y1=Math.min(bounds.bot,y0+1),yf=fy-y0
  const sampleRow=(ry)=>{
    const sb=bounds.rows[ry]
    const cx=(sb.l+sb.r)*.5
    const hw=Math.max(4,(sb.w*.5)*.82)
    const fx=clamp(cx+clamp(nx,-1,1)*hw,sb.l+1,Math.max(sb.l+1,sb.r-1))
    const x0=Math.floor(fx),x1=Math.min(size-1,x0+1),xf=fx-x0
    const o0=(ry*size+x0)*4,o1=(ry*size+x1)*4
    return [
      mix(buf[o0],buf[o1],xf),
      mix(buf[o0+1],buf[o1+1],xf),
      mix(buf[o0+2],buf[o1+2],xf)
    ]
  }
  const r0=sampleRow(y0),r1=sampleRow(y1)
  return [mix(r0[0],r1[0],yf),mix(r0[1],r1[1],yf),mix(r0[2],r1[2],yf)]
}

// Evaluate one smooth, cuneate-based, rounded-acute Dicentra formosa leaflet
// lobule (strictly bounded at along <= len so zero needle whiskers can form!).
function evalLobule(u,v,lobe){
  const dx=u-lobe.bx,dy=lobe.by-v // +y is upward in image space
  const ca=Math.cos(lobe.ang),sa=Math.sin(lobe.ang)
  const along=dx*sa+dy*ca
  const across=dx*ca-dy*sa
  if(along<-.010||along>lobe.len)return null
  const t=clamp(along/lobe.len,0,1)
  const curve=lobe.curve*t*t*lobe.len
  const ac=across-curve
  const baseW=mix(lobe.baseFrac,1,ramp(0,.34,t))
  const body=Math.sin(Math.pow(clamp(t,.001,.999),.66)*Math.PI)
  const tipCap=Math.pow(clamp(1-Math.pow(t,3.4),0,1),.58)
  let hw=lobe.wid*.5*baseW*Math.pow(Math.max(0,body),.68)*tipCap
  if(lobe.cleft){
    const sc=lobe.cleft
    if((sc.side>0&&ac>0)||(sc.side<0&&ac<0)){
      const d=(t-sc.t)/sc.span
      hw*=1-sc.depth*Math.exp(-d*d)
    }
  }
  hw*=1+.040*(noise(t*7.5+lobe.seed,ac>0?2.7:6.9,521)-.5)
  const dist=hw-Math.abs(ac)
  const nx=clamp(ac/Math.max(1e-4,hw),-1,1)
  return {dist,t,nx,hw}
}

// Build a 100% physically-connected, deeply bipinnatifid fern-like Dicentra formosa
// leaf division tree with distinct stage-specific proportions and organic asymmetry.
function buildDicentraDivision(cfg){
  const {seed,rachisBend,spread,asymmetry,lenScale=1,widScale=1,lowerShift=0}=cfg
  const rMidAt=y=>{
    const rt=clamp((.94-y)/(.94-.30),0,1)
    return .50+rachisBend*Math.sin(rt*Math.PI)
  }
  const lobes=[]
  const bridges=[]

  const addPinna=(yAttach,side,angMag,len,wid,hasSub,sSeed)=>{
    const bx=rMidAt(yAttach),by=yAttach
    const ang=side*angMag+asymmetry*(side>0?.06:-.05)
    const sa=Math.sin(ang),ca=Math.cos(ang)
    const curve=side*-.045
    const ptOn=(f)=>{
      const along=len*f,ac=curve*f*f*len
      return {x:bx+along*sa+ac*ca,y:by-(along*ca-ac*sa)}
    }
    lobes.push({
      bx,by,ang,len,wid,baseFrac:.34,curve,seed:sSeed,
      cleft:{side,t:.62,span:.11,depth:.26}
    })
    const pMid=ptOn(.56)
    bridges.push({x0:bx,y0:by,x1:pMid.x,y1:pMid.y,w0:.014,w1:.008})

    if(hasSub){
      const f0=ptOn(.30)
      lobes.push({
        bx:f0.x,by:f0.y,ang:ang-side*.58,len:len*.56,wid:wid*.84,
        baseFrac:.38,curve:-side*.02,seed:sSeed+7,cleft:null
      })
      const b0=ptOn(.24)
      lobes.push({
        bx:b0.x,by:b0.y,ang:ang+side*.56,len:len*.58,wid:wid*.86,
        baseFrac:.38,curve:side*.03,seed:sSeed+13,cleft:null
      })
      const u0=ptOn(.52)
      lobes.push({
        bx:u0.x,by:u0.y,ang:ang+side*.46,len:len*.44,wid:wid*.76,
        baseFrac:.40,curve:side*.02,seed:sSeed+19,cleft:null
      })
    }else{
      const f1=ptOn(.34)
      lobes.push({
        bx:f1.x,by:f1.y,ang:ang-side*.48,len:len*.50,wid:wid*.80,
        baseFrac:.40,curve:-side*.02,seed:sSeed+23,cleft:null
      })
      const b1=ptOn(.38)
      lobes.push({
        bx:b1.x,by:b1.y,ang:ang+side*.46,len:len*.48,wid:wid*.78,
        baseFrac:.40,curve:side*.02,seed:sSeed+29,cleft:null
      })
    }
  }

  addPinna(.72+lowerShift,-1,1.06*spread,.42*lenScale,.132*widScale,true,seed+11)
  addPinna(.69-lowerShift,1,1.00*spread,.40*lenScale,.128*widScale,true,seed+41)
  addPinna(.52+lowerShift*.5,-1,.76*spread,.35*lenScale,.126*widScale,false,seed+71)
  addPinna(.49-lowerShift*.5,1,.73*spread,.34*lenScale,.122*widScale,false,seed+101)
  addPinna(.35,-1,.48*spread,.24*lenScale,.114*widScale,false,seed+131)
  addPinna(.33,1,.45*spread,.23*lenScale,.110*widScale,false,seed+161)

  const tx=rMidAt(.32)
  lobes.push({
    bx:tx,by:.33,ang:asymmetry*.10,len:.275*lenScale,wid:.138*widScale,baseFrac:.36,curve:asymmetry*.04,seed:seed+191,
    cleft:{side:-1,t:.58,span:.11,depth:.24}
  })
  lobes.push({
    bx:tx-.005,by:.31,ang:-.38,len:.185*lenScale,wid:.098*widScale,baseFrac:.42,curve:-.02,seed:seed+197,cleft:null
  })
  lobes.push({
    bx:tx+.005,by:.31,ang:.36,len:.180*lenScale,wid:.096*widScale,baseFrac:.42,curve:.02,seed:seed+203,cleft:null
  })

  return {lobes,bridges,rMidAt}
}

// Compile dedicated 512x512 POT photographic cutout atlas strictly from MIT sources:
//   - Cells 0,1,2: 3 distinct feathery deeply-bipinnatifid glaucous blue-green
//     Dicentra formosa leaf divisions (2D bilinearly sampled from salal/flush/
//     patina/notch/maple + smooth junction blending + glaucous bloom from wax.png).
//   - Cell 3: 4 opaque 128x128 photographic floral fabrics from lupine.png + wax.png.
async function compileBleedingHeartAtlas(outFile){
  const W=512,cell=256
  const out=Buffer.alloc(W*W*4)

  const [salalRaw,flushRaw,patinaRaw,notchRaw,mapleRaw,waxRaw,lupineRaw]=await Promise.all([
    sharp(join(mitSources,'salal.png')).resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'flush.png')).resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'patina.png')).resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'notch.png')).resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'maple.png')).resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer(),
    sharp(join(mitSources,'wax.png')).resize(cell,cell,{fit:'cover'}).removeAlpha().raw().toBuffer(),
    sharp(join(mitSources,'lupine.png')).metadata().then(async m=>({
      w:m.width,h:m.height,
      petal:await sharp(join(mitSources,'lupine.png'))
        .extract({left:Math.round(m.width*.14),top:Math.round(m.height*.34),width:Math.round(m.width*.18),height:Math.round(m.height*.26)})
        .resize(128,128,{fit:'cover'}).removeAlpha().raw().toBuffer()
    }))
  ])

  const scanBufs=[salalRaw,flushRaw,patinaRaw,notchRaw]
  const scanBounds=scanBufs.map(b=>measureLeafScan(b,cell))
  const mapleBounds=measureLeafScan(mapleRaw,cell)

  // Three genuinely varied cool glaucous blue-green Dicentra formosa leaf stages:
  //   0: Mature lush glaucous blue-green (classic misty teal-sage Pacific bleeding heart)
  //   1: Fresh young spring flush (slenderer, airier, brighter seafoam-sage tips)
  //   2: Aged woodland patina (broader deeper cool blue-teal with subtle rust patina flecks & natural margin nibble)
  const stageConfigs=[
    {
      srcIdx:0,altIdx:3,waxMix:.42,mapleMix:.25,
      grade:[.62,.96,1.10],glaucousRgb:[88,144,136],veinRgb:[138,184,170],
      seed:101,rachisBend:.009,spread:1.00,asymmetry:.05,lenScale:1.00,widScale:1.00,lowerShift:.01,
      patina:0,nibble:false
    },
    {
      srcIdx:1,altIdx:0,waxMix:.35,mapleMix:.22,
      grade:[.72,1.08,1.04],glaucousRgb:[106,164,144],veinRgb:[156,200,178],
      seed:211,rachisBend:-.014,spread:.88,asymmetry:-.10,lenScale:.96,widScale:.90,lowerShift:-.02,
      patina:0,nibble:false
    },
    {
      srcIdx:2,altIdx:3,waxMix:.46,mapleMix:.28,
      grade:[.56,.88,1.12],glaucousRgb:[76,130,130],veinRgb:[124,170,162],
      seed:307,rachisBend:.013,spread:1.05,asymmetry:.09,lenScale:1.02,widScale:1.06,lowerShift:.02,
      patina:.28,nibble:false
    }
  ]

  for(let idx=0;idx<3;idx++){
    const cfg=stageConfigs[idx]
    const div=buildDicentraDivision(cfg)
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const cellBuf=Buffer.alloc(cell*cell*4)
    const srcBuf=scanBufs[cfg.srcIdx],srcB=scanBounds[cfg.srcIdx]
    const altBuf=scanBufs[cfg.altIdx],altB=scanBounds[cfg.altIdx]

    for(let py=0;py<cell;py++){
      const v=(py+.5)/cell
      if(v<.025||v>.975)continue
      for(let px=0;px<cell;px++){
        const u=(px+.5)/cell
        if(u<.025||u>.975)continue

        // Evaluate top-2 overlapping lobules for seamless photographic lamina blending
        let bestDist=-1,bestHit=null,bestIdx=-1
        let secDist=-1,secHit=null,secIdx=-1
        for(let li=0;li<div.lobes.length;li++){
          const hit=evalLobule(u,v,div.lobes[li])
          if(!hit)continue
          if(hit.dist>bestDist){
            secDist=bestDist;secHit=bestHit;secIdx=bestIdx
            bestDist=hit.dist;bestHit=hit;bestIdx=li
          }else if(hit.dist>secDist){
            secDist=hit.dist;secHit=hit;secIdx=li
          }
        }

        // Slender tapering herbaceous central rachis
        const rT=clamp((.95-v)/(.95-.31),0,1)
        const rMid=div.rMidAt(v)
        const rHalfW=mix(.019,.008,rT)
        const rachisDist=(v<=.955&&v>=.30)?(rHalfW-Math.abs(u-rMid)):-1

        // Connected lateral rachis vein bridges
        let bridgeDist=-1
        for(const br of div.bridges){
          const vx=br.x1-br.x0,vy=br.y1-br.y0
          const proj=clamp(((u-br.x0)*vx+(v-br.y0)*vy)/(vx*vx+vy*vy),0,1)
          const d=Math.hypot(u-(br.x0+proj*vx),v-(br.y0+proj*vy))
          bridgeDist=Math.max(bridgeDist,mix(br.w0,br.w1,proj)-d)
        }

        let unionDist=Math.max(bestDist,rachisDist,bridgeDist)
        // Subtle authentic caterpillar nibble on one outer lobe of aged patina Cell 2
        if(cfg.nibble){
          const nd=Math.hypot((u-.17)/.032,(v-.64)/.026)+.14*(noise(u*48,v*48,619)-.5)
          if(nd<1.0)unionDist=Math.min(unionDist,(nd-1.0)*.03)
        }
        const edgePx=unionDist*cell
        if(edgePx<-1.1)continue
        const alpha=byte(clamp((edgePx+1.1)/2.1)*255)
        if(alpha<6)continue

        const [waxR,waxG,waxB]=sample2D(waxRaw,cell,cell,(u*1.7+idx*.31)%1,(v*1.7+idx*.23)%1,3)
        const waxLum=(waxR*.30+waxG*.58+waxB*.12)/255

        const shadeLobe=(hit,li)=>{
          const useAlt=(li%3===2)
          const [lr,lg,lb]=sampleOrientedLeaf(
            useAlt?altBuf:srcBuf,cell,useAlt?altB:srcB,
            mix(.12,.90,hit.t),hit.nx*.84
          )
          const [mr,mg,mb]=sampleOrientedLeaf(
            mapleRaw,cell,mapleBounds,
            clamp(1-v*.95,.15,.85),clamp((u-.5)*1.7,-.82,.82)
          )
          let r=mix(lr,mr,cfg.mapleMix)*cfg.grade[0]
          let g=mix(lg,mg,cfg.mapleMix)*cfg.grade[1]
          let b=mix(lb,mb,cfg.mapleMix)*cfg.grade[2]

          const bloom=cfg.waxMix*(.74+.50*waxLum)
          r=mix(r,waxR*.50+cfg.glaucousRgb[0]*.50,bloom)
          g=mix(g,waxG*.52+cfg.glaucousRgb[1]*.48,bloom)
          b=mix(b,waxB*.56+cfg.glaucousRgb[2]*.44,bloom)

          const anx=Math.abs(hit.nx)
          const midVein=Math.exp(-Math.pow(anx/(.085*(1-.42*hit.t)+.028),2))*(1-ramp(.84,1,hit.t))
          r=mix(r,cfg.veinRgb[0],midVein*.34)
          g=mix(g,cfg.veinRgb[1],midVein*.34)
          b=mix(b,cfg.veinRgb[2],midVein*.34)

          const edgeRim=ramp(.76,1.0,anx)
          const shade=clamp(.88+.16*hit.t-.06*edgeRim+(waxLum-.55)*.14,.74,1.16)
          return [r*shade,g*shade,b*shade]
        }

        let cr,cg,cb
        const stemDist=Math.max(rachisDist,bridgeDist)
        if(bestHit&&bestDist>=stemDist-.002){
          const c1=shadeLobe(bestHit,bestIdx)
          cr=c1[0];cg=c1[1];cb=c1[2]
          // Smoothly blend overlapping lobule junctions so zero hard seam line appears!
          if(secHit&&secDist>-.004){
            const gap=clamp((bestDist-secDist)/.024,0,1)
            const w2=.5*(1-gap)
            if(w2>.01){
              const c2=shadeLobe(secHit,secIdx)
              cr=mix(cr,c2[0],w2);cg=mix(cg,c2[1],w2);cb=mix(cb,c2[2],w2)
            }
          }
          // Subtle natural aged woodland patina flecks on Cell 2
          if(cfg.patina>0){
            const sp=noise(u*24,v*24,733)*.65+noise(u*52,v*52,821)*.35
            if(sp>.74){
              const f=ramp(.74,.90,sp)*cfg.patina
              cr=mix(cr,128,f);cg=mix(cg,104,f);cb=mix(cb,74,f)
            }
          }
        }else{
          const [wr,wg,wb]=sample2D(waxRaw,cell,cell,(u*2.2+.15)%1,(v*1.4+.1)%1,3)
          const [sr,sg,sb]=sampleOrientedLeaf(srcBuf,cell,srcB,clamp(.25+.55*rT,.2,.8),.12)
          const cyl=.82+.26*clamp(1-Math.abs(u-rMid)/Math.max(.006,rHalfW))
          cr=mix(sr*cfg.grade[0],wr*.45+cfg.veinRgb[0]*.55,.52)*cyl
          cg=mix(sg*cfg.grade[1],wg*.45+cfg.veinRgb[1]*.55,.52)*cyl
          cb=mix(sb*cfg.grade[2],wb*.48+cfg.veinRgb[2]*.52,.52)*cyl
        }

        const d0=(py*cell+px)*4
        cellBuf[d0]=byte(cr);cellBuf[d0+1]=byte(cg);cellBuf[d0+2]=byte(cb);cellBuf[d0+3]=alpha
      }
    }

    const bled=bleed(cellBuf,cell,10)
    for(let y=0;y<cell;y++){
      bled.copy(out,((oy+y)*W+ox)*4,y*cell*4,(y+1)*cell*4)
    }
  }

  // Cell 3 (bottom-right 256x256): 4 opaque (alpha = 255) photographic floral organ fabrics
  const pSrc=lupineRaw.petal
  let pLumSum=0
  for(let i=0;i<128*128;i++){
    pLumSum+=pSrc[i*3]*.30+pSrc[i*3+1]*.58+pSrc[i*3+2]*.12
  }
  const pLumMean=pLumSum/(128*128)

  for(let ly=0;ly<128;ly++){
    const v=ly/127 // 0 = upper spur/base of heart, 1 = lower petal tip
    for(let lx=0;lx<128;lx++){
      const u=lx/127
      const su=Math.abs(u-.5)*2
      const sx=Math.min(127,Math.floor(su*127))
      const psi=(ly*128+sx)*3
      const pLum=pSrc[psi]*.30+pSrc[psi+1]*.58+pSrc[psi+2]*.12
      const veinDelta=(pLum-pLumMean)/255

      const [wxR,wxG,wxB]=sample2D(waxRaw,cell,cell,(u*1.2)%1,(v*1.2)%1,3)
      const wLum=(wxR*.30+wxG*.58+wxB*.12)/255-.58

      // 3A (top-left of Cell 3): Silky veined rosy-pink outer heart corolla fabric
      {
        const lipFade=ramp(.66,1.0,v)
        const spurRich=1-ramp(.0,.34,v)
        const veinTint=clamp(1+veinDelta*.46+wLum*.18,.84,1.12)
        let r=mix(234,250,lipFade),g=mix(116,184,lipFade),b=mix(156,204,lipFade)
        r=mix(r,204,spurRich*.40);g=mix(g,74,spurRich*.46);b=mix(b,118,spurRich*.40)
        if(veinDelta<-.02){
          const dv=clamp(-veinDelta*2.2,0,.26)
          r=mix(r,176,dv);g=mix(g,56,dv);b=mix(b,100,dv)
        }
        const o=((256+ly)*W+(256+lx))*4
        out[o]=byte(r*veinTint);out[o+1]=byte(g*veinTint);out[o+2]=byte(b*veinTint);out[o+3]=255
      }

      // 3B (top-right of Cell 3): Luminous silky pearl-blush protruding inner petal drop
      // with authentic soft rose-pink lower tip blush (warm & luminous even in shade!)
      {
        const throat=1-ramp(.0,.26,v)
        const apexBlush=ramp(.64,1.0,v)
        const detail=clamp(1+veinDelta*.30+wLum*.12,.90,1.06)
        let r=mix(252,246,throat*.28),g=mix(244,218,throat*.34),b=mix(246,228,throat*.30)
        r=mix(r,226,apexBlush*.58);g=mix(g,128,apexBlush*.68);b=mix(b,162,apexBlush*.54)
        const o=((256+ly)*W+(384+lx))*4
        out[o]=byte(r*detail);out[o+1]=byte(g*detail);out[o+2]=byte(b*detail);out[o+3]=255
      }

      // 3C (bottom-left of Cell 3): Deep rosy-magenta unopened bud fabric
      {
        const tipFade=ramp(.64,1.0,v)
        const detail=clamp(1+veinDelta*.44+wLum*.18,.84,1.12)
        const r=mix(198,242,tipFade)*detail
        const g=mix(68,158,tipFade)*detail
        const b=mix(112,186,tipFade)*detail
        const o=((384+ly)*W+(256+lx))*4
        out[o]=byte(r);out[o+1]=byte(g);out[o+2]=byte(b);out[o+3]=255
      }

      // 3D (bottom-right of Cell 3): Paired tiny rosy-sage calyx sepal fabric
      {
        const detail=clamp(1+wLum*.32+veinDelta*.24,.82,1.14)
        const r=mix(146,184,v)*detail
        const g=mix(124,104,v)*detail
        const b=mix(118,124,v)*detail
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
    {style:'bleedingheart',height:.35,spread:.30,leaves:14,scapes:4,blooms:5},
    {style:'bleedingheart',height:.42,spread:.37,leaves:18,scapes:5,blooms:7}
  ],
  estMeshKiB:240
}

// ---------------------------------------------------------------------------
// Bleeding-heart-specific 3D organ & compound foliage helpers
// (kept isolated inside species/bleedingheart.mjs).
// ---------------------------------------------------------------------------

// Smooth closed 3D solid ovoid/spindle (receptacle, inner petal drop, flower bud)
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
      const sh=luminous?(.92+.14*(.5+.5*cp)):(.80+.26*(.5+.5*cp))
      surf.vertex(q,n,mix(u0,u1,i/segs),mix(v0,v1,j/rings),scale(color,sh),wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b-1,b)
        else{const p=prevStart+i;surf.quad(p-1,b-1,b,p)}
      }
    }
    prevStart=ringStart
  }
  const botIdx=surf.vertex(botPt,a.clone().negate(),mix(u0,u1,.5),v1,scale(color,luminous?.95:.78),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,botIdx,p)
  }
}

// Sculpt ONE plump, rounded, inflated 3D outer heart-petal pouch (left or right half
// of the Dicentra formosa heart corolla).
function emitHeartOuterLobe(surf,origin,down,sideDir,frontDir,sideSign,L,W,tint,wind,lod){
  const rings=lod===0?10:lod===1?6:4
  const segs=lod===0?10:lod===1?6:5
  const [u0,v0,u1,v1]=OUTER_HEART_UV

  const profile=(v)=>{
    let x,y,rLat,rFr
    if(v<=.80){
      const s=v/.80
      const domeY=.5-.5*Math.cos(s*Math.PI*.92)
      y=mix(-.15,.72,domeY)*L
      x=(.205+.048*Math.sin(s*Math.PI)-.118*Math.pow(s,1.45))*W
      const domeR=Math.sin(Math.pow(clamp(s,0,1),.66)*Math.PI*.86)
      rLat=W*(.285*domeR+.010*s)
      rFr=W*(.255*domeR+.010*s)
    }else{
      const u=(v-.80)/.20
      const ease=u*u*(3-2*u)
      y=(.72+.105*u)*L
      x=(.135+.140*ease)*W
      const tipTap=Math.max(.010,1-Math.pow(u,1.25))
      rLat=W*.068*tipTap
      rFr=W*.056*tipTap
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

// Sculpt a complete genuine AAA 3D pendant Pacific bleeding heart (Dicentra formosa)
// corolla suspended at `origin` (where the curved 3D pedicel sockets directly in!):
function sculptBleedingHeartBlossom(surf,origin,hangDir,faceOutDir,cfg){
  const {
    length=.030,width=.025,tint=[1,1,1],dropTint=[1,1,1],wind=still,lod=0
  }=cfg
  const down=hangDir.clone().normalize()
  let front=faceOutDir.clone().addScaledVector(down,-faceOutDir.dot(down))
  if(front.lengthSq()<1e-6)front=point().crossVectors(down,point(1,0,0))
  front.normalize()
  const side=point().crossVectors(down,front).normalize()

  // 1. Solid 3D receptacle collar seated right over the pedicel tip inside the top cleft
  emitShapedOvoid(surf,plus(origin,down,.0008),down,.0018,.0018,.0022,lod===0?6:4,2,
    SEPAL_UV,[.98,.94,.95],wind,{rightRef:side})

  // 2. Two delicate miniature cupped rose-sage calyx sepals hugging the top cleft (LOD 0)
  if(lod===0){
    for(const fs of [-1,1]){
      const sCenter=plus(origin,down,.0005).addScaledVector(front,fs*.0021)
      const sAxis=down.clone().multiplyScalar(.88).addScaledVector(front,fs*.46).normalize()
      emitShapedOvoid(surf,sCenter,sAxis,.0012,.0006,.0024,4,2,SEPAL_UV,[1.0,.94,.96],wind,{rightRef:side})
    }
  }

  // 3. Paired plump rounded 3D rosy-pink outer heart-petal pouches (left & right!)
  emitHeartOuterLobe(surf,origin,down,side,front,1,length,width,tint,wind,lod)
  emitHeartOuterLobe(surf,origin,down,side,front,-1,length,width,tint,wind,lod)

  // 4. Slender, luminous, keeled 3D pearl-blush inner petal drop ("bleeding drop")!
  const dropCenter=plus(origin,down,length*.79)
  const dropLen=length*.33
  const dropRSide=width*.118
  const dropRFront=width*.132
  emitShapedOvoid(surf,dropCenter,down.clone().negate(),dropRSide,dropRFront,dropLen,
    lod===0?8:lod===1?6:4,lod===0?6:lod===1?4:3,
    INNER_DROP_UV,dropTint,wind,{keel:.15,taper:.20,rightRef:side,luminous:true})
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
function emitDividedBlade(surf,shape,origin,dir,across,face,len,tint,windFn,{curl=-.24,cup=.11,turn=0,flip=1,lod=0}){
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
      const tipDroop=-.045*len*absCf*absCf*Math.sin(t*Math.PI)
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
      surf.vertex(q,n,u,v,scale(tint,sh),w)
      if(j&&i){
        const b=surf.count-1
        if(flip>0)surf.quad(b-cols-1,b-cols,b,b-1)
        else surf.quad(b-cols-1,b-1,b,b-cols)
      }
    }
  }
}

// Smooth quadratic-Bezier 3D herbaceous stalk (petiole, petiolule, or curved pedicel)
function emitBezierStalk(wood,p0,ctrl,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube,{cap=false}={}){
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

  // Natural herbaceous stem palette on bright neutral barkStrip 3
  const crownBark=[.27,.22,.17]
  const petioleBase=[.45,.48,.42]
  const petioleGlaucous=[.44,.68,.66]
  const scapeBaseCol=[.48,.58,.50]
  const scapeRoseCol=[.80,.46,.55]

  // 1. Low, horizontal-creeping fleshy basal rhizome crown rooted below y = 0
  //    (_WIND = still) with gracefully tapering creeping rootstock knuckles!
  const crownDirAz=r(0,TAU)
  const rx=Math.cos(crownDirAz)*.024,rz=Math.sin(crownDirAz)*.024
  barkTube(wood,
    [point(-rx,-.013,-rz),point(-rx*.3,-.008,-rz*.3),point(rx*.3,-.003,rz*.3),point(rx,.003,rz)],
    [.0055,.0115,.0110,.0055],lod===0?8:5,strip,{
      cap:true,tile:.09,
      flute:(_,__,a)=>1+.08*Math.cos(a*3+variant*1.3)+.04*Math.sin(a*5),
      color:t=>scale(crownBark,.82+.32*t),
      wind:()=>still
    })
  if(lod<2){
    for(let k=0;k<4;k++){
      const ka=crownDirAz+k*(TAU/4)+r(-.35,.35)
      const kl=r(.024,.036)
      const kx=Math.cos(ka)*kl,kz=Math.sin(ka)*kl
      barkTube(wood,
        [point(0,-.007,0),point(kx*.50,-.005,kz*.50),point(kx,-.002,kz)],
        [.0050,.0030,.0013],5,strip,{
          cap:true,tile:.08,color:crownBark,wind:()=>still
        })
    }
  }

  // 2. Lush, layered, asymmetric feathery blue-green basal mound built from real 3D
  //    ternate compound leaves emerging along the creeping rhizome crown!
  const totalLeaves=lod===0?form.leaves:lod===1?Math.max(7,Math.round(form.leaves*.62)):Math.max(5,Math.round(form.leaves*.42))
  const outerCount=Math.ceil(totalLeaves*.45)
  const midCount=Math.ceil(totalLeaves*.35)
  const innerCount=Math.max(2,totalLeaves-outerCount-midCount)

  const clumpBiasAz=r(0,TAU)
  const tiers=[
    {name:'outer',count:outerCount,petMin:S*.26,petMax:S*.42,yMin:.036,yMax:.076,divMin:S*.36,divMax:S*.46,pitch:.04,curl:-.28,cells:[0,2,0,2]},
    {name:'mid',count:midCount,petMin:S*.18,petMax:S*.31,yMin:.078,yMax:.136,divMin:S*.34,divMax:S*.44,pitch:.22,curl:-.22,cells:[0,1,2,0]},
    {name:'inner',count:innerCount,petMin:S*.07,petMax:S*.16,yMin:.098,yMax:.156,divMin:S*.26,divMax:S*.34,pitch:.44,curl:-.16,cells:[1,0,1]}
  ]

  let bestLeafCam=null,bestLeafScore=-Infinity
  let leafGlobal=0

  for(const tier of tiers){
    const azStart=r(0,TAU)
    for(let k=0;k<tier.count;k++){
      const az=azStart+k*(TAU/tier.count)+r(-.28,.28)
      const phase=r(.05,.95)
      const asym=1+.15*Math.cos(az-clumpBiasAz)
      const petReach=r(tier.petMin,tier.petMax)*asym
      const hubY=r(tier.yMin,tier.yMax)
      const divLen=r(tier.divMin,tier.divMax)*(lod===2?1.24:lod===1?1.10:1)

      // Distribute petiole roots organically along the low creeping rhizome crown (y = -0.006 -> still)
      const alongCrown=r(-.55,.55)
      const rOff=r(.002,.007)
      const rootPt=point(rx*alongCrown+Math.cos(az)*rOff,-.006,rz*alongCrown+Math.sin(az)*rOff)
      const hubPt=point(Math.cos(az)*petReach,hubY,Math.sin(az)*petReach)
      const ctrlPt=point(
        mix(rootPt.x,hubPt.x,.48)+Math.sin(az)*r(-.011,.011),
        hubY*.74+.014,
        mix(rootPt.z,hubPt.z,.48)-Math.cos(az)*r(-.011,.011)
      )
      const petSegs=lod===0?6:lod===1?4:2
      const petSides=lod===0?5:lod===1?4:3
      const hubWind=windTuple(wProf,clamp(hubY/H),.32,0,phase)
      emitBezierStalk(wood,rootPt,ctrlPt,hubPt,.0022,.00145,petSegs,petSides,strip,
        t=>blend(petioleBase,petioleGlaucous,ramp(.12,.68,t)),
        t=>t===0?still:windTuple(wProf,clamp(hubY/H*t),.32*t,0,phase),
        barkTube,{cap:lod===2})

      const baseDir=point(Math.cos(az),tier.pitch+r(-.10,.12),Math.sin(az)).normalize()
      const {along,across,normal}=sprayFrame(baseDir,UP)
      const roll=r(-.20,.20)
      const ac=across.clone().applyAxisAngle(along,roll)
      const fc=normal.clone().applyAxisAngle(along,roll)

      const ao=tier.name==='outer'?r(.90,.98):tier.name==='mid'?r(.95,1.03):r(.98,1.05)
      const leafTint=[ao*r(.96,1.02),ao*r(.98,1.04),ao*r(.97,1.04)]

      // Terminal compound division on forward 3D petiolule
      const tPetLen=divLen*.14
      const tDir=along.clone().addScaledVector(fc,r(-.10,.06)).normalize()
      const tBase=plus(hubPt,tDir,tPetLen)
      if(lod<2){
        emitBezierStalk(wood,hubPt,plus(hubPt,tDir,tPetLen*.5).addScaledVector(fc,.002),
          plus(tBase,tDir,.005).addScaledVector(fc,-.0012),
          .00140,.00112,2,lod===0?4:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
      }
      const tCell=tier.cells[(leafGlobal+k)%tier.cells.length]
      emitDividedBlade(foliage,forms[tCell],lod<2?tBase:hubPt,tDir,ac,fc,divLen*r(.96,1.08),leafTint,
        ty=>windTuple(wProf,clamp((hubY+ty*divLen*.25)/H),.34+.38*ty,.85*ty,phase),
        {curl:tier.curl*r(.88,1.15),cup:r(.09,.14),turn:r(-.12,.12),flip:(leafGlobal%2)?1:-1,lod})

      // Two spreading asymmetric lateral compound divisions at +-58 deg!
      const emitLaterals=lod<2||(k%2===0)
      if(emitLaterals){
        for(const sgn of [-1,1]){
          const latDir=along.clone().multiplyScalar(.44)
            .addScaledVector(ac,sgn*.88)
            .addScaledVector(fc,r(-.08,.12)).normalize()
          const latFrame=sprayFrame(latDir,fc)
          const lLen=divLen*r(.72,.84)
          const lPetLen=divLen*.11
          const lBase=plus(hubPt,latDir,lPetLen)
          if(lod<2){
            emitBezierStalk(wood,hubPt,plus(hubPt,latDir,lPetLen*.5).addScaledVector(fc,.0015),
              plus(lBase,latDir,.005).addScaledVector(latFrame.normal,-.0012),
              .00132,.00108,2,lod===0?4:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
          }
          const lCell=tier.cells[(leafGlobal+k+(sgn>0?1:2))%tier.cells.length]
          emitDividedBlade(foliage,forms[lCell],lod<2?lBase:hubPt,latFrame.along,latFrame.across,latFrame.normal,lLen,
            scale(leafTint,r(.94,1.03)),
            ty=>windTuple(wProf,clamp((hubY+ty*lLen*.2)/H),.34+.36*ty,.82*ty,phase),
            {curl:tier.curl*r(.82,1.12),cup:r(.08,.13),turn:sgn*r(.04,.16),flip:sgn,lod})
        }
      }

      // Frame Panel 5 ('divided-leaf'): crisp unobstructed sunlit view of a mature
      // photographic divided blue-green compound leaf & its 3D petiole/petiolule hub!
      if(lod===0&&tier.name==='mid'&&tCell===0){
        const score=hubY+petReach*.8+(Math.sin(az)>0?.04:0)
        if(score>bestLeafScore){
          bestLeafScore=score
          const focus=plus(hubPt,tDir,divLen*.36)
          const eye=plus(focus,fc,divLen*1.38).addScaledVector(tDir,divLen*.24).addScaledVector(ac,divLen*.10)
          bestLeafCam={name:'divided-leaf',point:focus.toArray(),eye:eye.toArray(),width:divLen*1.45,fov:36}
        }
      }
      leafGlobal++
    }
  }

  // 3. Gracefully arching leafless rose-tinted 3D flower scapes rising cleanly above
  //    the blue-green foliage mound, bearing pendant 3D heart corollas on silky-curved
  //    3D pedicels (with lower cymose 2-blossom forks) + nodding apical 3D buds!
  const scapeCount=lod===0?form.scapes:lod===1?Math.max(2,Math.round(form.scapes*.72)):Math.max(2,Math.round(form.scapes*.5))
  const scapeSegs=lod===0?18:lod===1?9:6
  const scapeSides=lod===0?5:lod===1?4:3
  let heroCorollaCam=null

  const scapeBaseAz=r(.18,.68)
  for(let s=0;s<scapeCount;s++){
    const az=scapeBaseAz+s*(TAU/scapeCount)+r(-.28,.28)
    const phase=r(.05,.95)
    const hScale=s===0?.98:mix(.92,.74,s/Math.max(1,scapeCount-1))*r(.95,1.04)
    const sH=H*hScale
    const sReach=S*r(.58,.76)*hScale
    const scCrown=mix(-.35,.35,s/Math.max(1,scapeCount-1))
    const ox=rx*scCrown+Math.cos(az)*r(.002,.006),oz=rz*scCrown+Math.sin(az)*r(.002,.006)
    const sideX=-Math.sin(az),sideZ=Math.cos(az)
    const lateralSway=r(-.015,.015)

    const scPath=[],scRad=[]
    for(let i=0;i<=scapeSegs;i++){
      const u=i/scapeSegs
      const reach=sReach*Math.pow(u,1.24)
      const archY=i===0?-.009:sH*(Math.sin(u*Math.PI*.68)+.20*u-.16*Math.pow(u,2.7))
      const sway=Math.sin(u*Math.PI)*lateralSway
      scPath.push(point(ox+Math.cos(az)*reach+sideX*sway,archY,oz+Math.sin(az)*reach+sideZ*sway))
      scRad.push(mix(.0031,.0014,Math.pow(u,.78)))
    }
    barkTube(wood,scPath,scRad,scapeSides,strip,{
      cap:true,tile:.18,
      color:u=>blend(scapeBaseCol,scapeRoseCol,ramp(.18,.78,u)),
      wind:u=>u===0?still:windTuple(wProf,clamp(scPath[Math.round(u*scapeSegs)].y/H),u*.78,0,phase)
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
      const u=mix(.56,.94,bt)
      const {p:onScape,rad:scR}=scapeAt(u)
      const nodeH=clamp(onScape.y/H)
      const nodeW=windTuple(wProf,nodeH,u*.78,.42+.35*bt,phase)

      const altSign=(b%2===0?1:-1)
      const latSwing=altSign*r(.007,.014)
      const outSwing=r(.011,.018)
      const dropLen=mix(.026,.016,bt)*r(.90,1.10)

      const pStart=onScape.clone()
      const pCtrl=onScape.clone()
        .addScaledVector(scapeOut,outSwing*.82)
        .addScaledVector(scapeSide,latSwing*.72)
        .addScaledVector(UP,.0075*r(.80,1.20))
      const blossomTop=onScape.clone()
        .addScaledVector(scapeOut,outSwing)
        .addScaledVector(scapeSide,latSwing)
        .addScaledVector(UP,-dropLen)
      const pEnd=plus(blossomTop,UP,-.0022)

      const pedR0=Math.max(.00135,Math.min(scR*.88,.00148))
      const pedR1=.00118
      const pedSegs=lod===0?8:lod===1?4:2
      const pedSides=lod===0?5:lod===1?4:3
      emitBezierStalk(wood,pStart,pCtrl,pEnd,pedR0,pedR1,pedSegs,pedSides,strip,
        t=>blend(scapeRoseCol,[.84,.54,.62],t),
        t=>windTuple(wProf,nodeH,u*.78,mix(.12,.52,t),phase),
        barkTube)

      const hangDir=point(Math.cos(az)*r(.04,.13)+sideX*altSign*.06,-1,Math.sin(az)*r(.04,.13)+sideZ*altSign*.06).normalize()
      const yawOff=r(-.40,.40)+altSign*.22
      const faceOut=scapeSide.clone().multiplyScalar(Math.cos(yawOff))
        .addScaledVector(scapeOut,Math.sin(yawOff)).normalize()

      const bScale=mix(1.06,.78,Math.pow(bt,1.15))*r(.94,1.06)*(lod===2?1.18:lod===1?1.08:1)
      const fLen=.031*bScale
      const fWid=.026*bScale
      const deep=variant===1?.96:1.0
      const petalTint=[r(.96,1.04)*deep,r(.94,1.03)*(variant===1?.93:1),r(.96,1.04)]
      const dropTint=[r(.99,1.04),r(.98,1.03),r(.98,1.04)]

      sculptBleedingHeartBlossom(foliage,blossomTop,hangDir,faceOut,{
        length:fLen,width:fWid,tint:petalTint,dropTint,wind:nodeW,lod
      })

      if(lod===0&&b<2&&s<3){
        const forkBase=point(
          .25*pStart.x+.50*pCtrl.x+.25*pEnd.x,
          .25*pStart.y+.50*pCtrl.y+.25*pEnd.y,
          .25*pStart.z+.50*pCtrl.z+.25*pEnd.z
        )
        const sSign=-altSign
        const fCtrl=forkBase.clone()
          .addScaledVector(scapeSide,sSign*.013)
          .addScaledVector(scapeOut,.009)
          .addScaledVector(UP,.004)
        const fTop=forkBase.clone()
          .addScaledVector(scapeSide,sSign*.019)
          .addScaledVector(scapeOut,.013)
          .addScaledVector(UP,-.019)
        emitBezierStalk(wood,forkBase,fCtrl,plus(fTop,UP,-.0020),.00122,.00112,7,4,strip,
          t=>blend(scapeRoseCol,[.85,.55,.63],t),()=>nodeW,barkTube)
        const fHang=point(sideX*sSign*.08,-1,sideZ*sSign*.08).normalize()
        const fFace=scapeOut.clone().multiplyScalar(.70).addScaledVector(scapeSide,sSign*.71).normalize()
        sculptBleedingHeartBlossom(foliage,fTop,fHang,fFace,{
          length:fLen*.82,width:fWid*.82,tint:scale(petalTint,.98),dropTint,wind:nodeW,lod
        })
      }

      // Frame Panel 4 ('heart-corolla'): complete unobstructed 3/4 macro of the hero
      // pendant heart pair + curved 3D pedicels + arching scape with clean margins!
      if(!heroCorollaCam&&lod===0&&s===0&&b===1){
        const focus=plus(blossomTop,hangDir,fLen*.36)
          .addScaledVector(UP,.008)
          .addScaledVector(scapeOut,-.004)
        const camDir=faceOut.clone().multiplyScalar(.88)
          .addScaledVector(scapeOut,.36)
          .addScaledVector(UP,.06).normalize()
        heroCorollaCam={
          name:'heart-corolla',
          point:focus.toArray(),
          eye:plus(focus,camDir,.128).toArray(),
          width:.105,fov:38
        }
      }
    }

    const budCount=lod===0?2:1
    for(let bd=0;bd<budCount;bd++){
      const bu=bd===0?.972:1.0
      const {p:bOnScape}=scapeAt(bu)
      const budW=windTuple(wProf,clamp(bOnScape.y/H),.85,.82,phase)
      const bOut=bd===0?.008:.011
      const bLat=(bd===0?-1:1)*.005
      const bCtrl=bOnScape.clone().addScaledVector(scapeOut,bOut*.6).addScaledVector(scapeSide,bLat*.6).addScaledVector(UP,.0035)
      const bTop=bOnScape.clone().addScaledVector(scapeOut,bOut).addScaledVector(scapeSide,bLat).addScaledVector(UP,-.012)
      emitBezierStalk(wood,bOnScape,bCtrl,plus(bTop,UP,-.0015),.00125,.00110,lod===0?5:2,lod===0?4:3,strip,
        ()=>[.80,.46,.54],()=>budW,barkTube)
      const bHang=point(Math.cos(az)*.15,-1,Math.sin(az)*.15).normalize()
      sculptBleedingHeartBud(foliage,bTop,bHang,scapeSide,bd===0?.015:.011,budW,lod)
    }
  }

  const inspect=[
    ...(heroCorollaCam?[heroCorollaCam]:[{name:'heart-corolla',point:[S*.4,H*.75,0],eye:[S*.4,.78*H,.12],width:.10}]),
    ...(bestLeafCam?[bestLeafCam]:[{name:'divided-leaf',point:[S*.25,.10,0],eye:[S*.28,.24,S*.10],width:S*.50}]),
    {name:'basal-crown',point:[0,.028,0],eye:[.135,.064,-.125],width:.15,bareWood:true}
  ]

  model.tags={
    species:species.id,archetype:'forb',variant,lod,inspect,
    animation:{wind:wProf,touchRadius:wProf.touchRadius,height:H,reach:S}
  }
  return model
}
