// Red alder (Alnus rubra) — AAA Pacific Northwest riparian broadleaf pioneer tree.
// Photographic 512x512 POT 2x2 leaf atlas derived strictly from MIT macro leaf
// scans (salal, flush, patina, notch) sculpted into doubly-serrated lobulate-dentate
// red alder blades with 10-11 pairs of straight deeply-impressed pleated lateral
// veins. True 3D anatomy: fluted buttressed pale silver-grey trunks with crisp
// horizontal dark lenticels (pnw-bark.jpg Strip 1 at 1:4 aspect), leaning single
// and double-stemmed riverbank habits, 3-order collared wood forks (trunk ->
// ascending primary limb -> secondary branch -> fine twig), lush layered alternate
// 7-row traced photographic leaves on 3D petioles staged via LeafSpace, and
// persistent clusters of sculpted 3D woody alder strobiles ("alder cones" with
// individual flaring 3D woody scales) plus curved scaly 3D male catkins on
// branched 3D stalks.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import sharp from 'sharp'
import {sources as mitSources} from '../files.mjs'
import {bleed,rawImage} from '../materials.mjs'
import {Model} from '../mesh.mjs'
import {junctionStats} from '../shoot-junction.mjs'
import {LeafSpace} from '../leaf-space.mjs'
import {leaf} from '../broadleaf.mjs'
import {clamp,mix,ramp,point,plus,scale,blend,noise,random,UP,TAU,still} from '../math.mjs'

const byte=v=>clamp(Math.round(v),0,255)

// Compose a genuine 512x512 (2x2 of 256x256) photographic Red alder (Alnus rubra)
// leaf atlas strictly from MIT macro leaf scans (salal, flush, patina, notch).
// Strips source painted petioles cleanly, handles notch.png's interior without
// seams, carves organic asymmetric forward-pointing doubly-serrate (lobulate-
// dentate) alder margins, and impresses fine straight parallel pleated pinnate
// venation into each primary marginal lobe while preserving real photographic
// cuticle grain and reticulate micro-venation.
async function compileAlderAtlas(outFile){
  const cell=256,W=cell*2
  const out=Buffer.alloc(W*W*4)

  const stages=[
    // 0: Mature rich Pacific Northwest riparian alder green
    {src:'salal',grade:[.90,1.12,.76],warmth:.06,widthScale:.352,pleat:.105,asym:.018,seed:131,nibble:false},
    // 1: Fresh bright spring yellow-green terminal shoot flush
    {src:'flush',grade:[1.00,1.18,.72],warmth:.04,widthScale:.332,pleat:.092,asym:-.015,seed:257,nibble:false},
    // 2: Sun-warmed late-summer leaf with subtle olive-gold mottling & weathered rims
    {src:'patina',grade:[1.06,1.12,.74],warmth:.30,widthScale:.356,pleat:.110,asym:.018,seed:389,nibble:false},
    // 3: Weathered mature leaf with clean interior sampling + small authentic insect edge nibble
    {src:'notch',grade:[.96,1.12,.76],warmth:.16,widthScale:.344,pleat:.102,asym:-.016,seed:521,nibble:true}
  ]

  for(let idx=0;idx<4;idx++){
    const cfg=stages[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const {data}=await sharp(join(mitSources,cfg.src+'.png'))
      .resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
      .ensureAlpha().raw().toBuffer({resolveWithObject:true})

    // Measure photographed lamina bounds cleanly (stripping source petiole)
    const rowBounds=[]
    let maxRowW=0
    for(let y=0;y<cell;y++){
      let l=cell,r=-1
      for(let x=0;x<cell;x++){
        if(data[(y*cell+x)*4+3]>127){if(x<l)l=x;r=x}
      }
      const w=r>=l?r-l+1:0
      rowBounds.push({l,r,w})
      if(w>maxRowW)maxRowW=w
    }
    let bladeTop=0,bladeBot=cell-1
    for(let y=0;y<cell;y++){if(rowBounds[y].w>maxRowW*.14){bladeTop=y;break}}
    for(let y=cell-1;y>=0;y--){if(rowBounds[y].w>maxRowW*.26){bladeBot=y;break}}

    // Smooth, notch-free interior horizontal envelope per row so notch.png's
    // left-edge caterpillar bite never causes a horizontal stretch band.
    const smoothBounds=rowBounds.map((rb,y)=>{
      let lSafe=rb.l,rSafe=rb.r
      if(cfg.src==='notch'){
        const center=cell*.50
        const safeHalf=Math.max(8,(rb.r-center)*.78)
        lSafe=Math.max(rb.l+2,Math.round(center-safeHalf))
        rSafe=Math.min(rb.r-2,Math.round(center+safeHalf))
        while(lSafe<center&&data[(y*cell+lSafe)*4+3]<200)lSafe++
        while(rSafe>center&&data[(y*cell+rSafe)*4+3]<200)rSafe--
      }
      if(rSafe-lSafe<12){lSafe=rb.l;rSafe=rb.r}
      return {l:lSafe,r:rSafe,w:Math.max(4,rSafe-lSafe)}
    })

    const marginTop=10,marginBot=cell-10,destSpan=marginBot-marginTop
    const cellBuf=Buffer.alloc(cell*cell*4)
    const veinPairs=10.2

    // Organic asymmetric forward-pointing sawtooth function for real doubly-serrate margins
    const sawTooth=(phase)=>{
      const f=((phase%1)+1)%1
      return f<.74?Math.pow(f/.74,1.25):Math.pow((1-f)/.26,.78)
    }

    for(let y=0;y<cell;y++){
      if(y<marginTop-2||y>marginBot+2)continue
      const t=clamp((marginBot-y)/destSpan,0,1) // 0=rounded-cuneate base, 1=pointed acute apex

      // Smooth rounded-cuneate base into broad ovate-elliptic Alnus rubra blade and acute tip
      const baseCurve=Math.pow(clamp(t/.10,0,1),.65)
      const body=Math.sin(Math.pow(clamp(t,.001,.999),.75)*Math.PI)
      const shoulder=1+.13*Math.exp(-(((t-.45)/.27)**2))
      const tipTaper=1-.15*Math.pow(t,2.5)
      const baseW=cfg.widthScale*body*shoulder*tipTaper*mix(.12,1,baseCurve)

      const serrateMask=ramp(.07,.16,t)*(1-ramp(.89,.975,t))
      const midShift=.006*Math.sin(t*Math.PI*1.3+cfg.seed)
      const srcY=clamp(Math.round(mix(bladeBot-4,bladeTop+5,Math.pow(t,.94))),bladeTop,bladeBot)
      const sb=smoothBounds[srcY]
      const srcCenter=(sb.l+sb.r)*.5
      const srcHalf=Math.max(4,(sb.w*.5)*.82)

      for(let x=0;x<cell;x++){
        const dx=(x+.5)/cell-.5-midShift
        const sideSeed=dx<0?0:.41
        const asymWave=1+(dx<0?cfg.asym:-cfg.asym)*Math.sin(t*5.1+cfg.seed+sideSeed)
          +.010*(noise(t*6.8,cfg.seed+(dx<0?3:19),613)-.5)

        // Organic jitter on primary lobe & fine secondary serration phases so teeth look natural
        const jitter=.22*(noise(t*13.5,cfg.seed+(dx<0?7:29),701)-.5)
        const lobePhase=(t-.29)*veinPairs+sideSeed+jitter
        const primaryLobe=sawTooth(lobePhase)
        const secFreq=2.6+.55*noise(t*9.2,cfg.seed+(dx<0?11:37),757)
        const secondaryTooth=sawTooth(lobePhase*secFreq+.21)
        const toothScale=.78+.40*noise(t*17,cfg.seed+(dx<0?13:41),797)
        const doubleSer=(.038*primaryLobe+.013*secondaryTooth-.024)*serrateMask*toothScale*(.68+.44*Math.sin(t*Math.PI))
        const sideW=Math.max(0,baseW*asymWave+doubleSer)

        let edgePx=(sideW-Math.abs(dx))*cell
        if(edgePx<-1.2)continue

        // Stage 3: small authentic organic caterpillar edge nibble along upper-left margin
        if(cfg.nibble&&dx<0){
          const nu=(x+.5)/cell,nv=(y+.5)/cell
          const nd=Math.hypot((nu-.20)/.036,(nv-.39)/.024)+.18*(noise(nu*52,nv*52,733)-.5)
          if(nd<1.0){
            edgePx=Math.min(edgePx,(nd-.92)*18)
            if(edgePx<-1.2)continue
          }
        }

        const alpha=byte(clamp((edgePx+1.2)/2.2)*255)
        if(alpha<4)continue

        const nx=clamp(dx/Math.max(1e-4,sideW),-1,1)
        const anx=Math.abs(nx)
        const fx=clamp(srcCenter+nx*srcHalf,sb.l+1,Math.max(sb.l+1,sb.r-1))
        const x0=Math.floor(fx),x1=Math.min(cell-1,x0+1),xf=fx-x0
        const o0=(srcY*cell+x0)*4,o1=(srcY*cell+x1)*4
        let cr=mix(data[o0],data[o1],xf)*cfg.grade[0]
        let cg=mix(data[o0+1],data[o1+1],xf)*cfg.grade[1]
        let cb=mix(data[o0+2],data[o1+2],xf)*cfg.grade[2]

        // Signature Alnus rubra crisp straight parallel pinnate venation + subtle pleated relief
        // Fine tapering veins preserve the real photographic cuticle & reticulate veinlets underneath!
        const midWidth=.019*(1-.66*t)+.0045
        const midVein=Math.exp(-((anx/midWidth)**2))
        const vCoord=(t-.29*anx*(1-.10*t))*veinPairs+sideSeed
        const vSin=Math.sin(vCoord*Math.PI)
        const latWidth=.068+.026*anx
        const latBand=Math.exp(-Math.pow(vSin/latWidth,2))
        const veinMask=ramp(.03,.11,anx)*(1-ramp(.94,1.0,anx))*ramp(.04,.14,t)*(1-ramp(.90,.99,t))
        const latVein=latBand*veinMask

        // Subtle impressed vein crease + soft sunlit corrugated inter-vein dome
        const furrow=-(midVein*.058+latVein*.066)
        const pleat=cfg.pleat*Math.sin((vCoord-.24)*TAU)*.48*veinMask*(1-.26*anx)
        const veinWeight=clamp(midVein*.62+latVein*.42)
        const veinR=148,veinG=178,veinB=88
        cr=mix(cr,veinR,veinWeight*.44)
        cg=mix(cg,veinG,veinWeight*.44)
        cb=mix(cb,veinB,veinWeight*.44)

        // Subtle revolute (rolled-under) rim shadow characteristic of Alnus rubra
        const revoluteRim=ramp(.85,1.0,anx)*.085

        // Late-summer warm olive-ochre mottling on patina/notch stages
        if(cfg.warmth>0){
          const blotch=noise(x*.045+cfg.seed,y*.045+cfg.seed,887)
          const rimW=ramp(.66,.98,anx)
          const wMask=clamp((rimW*.42+ramp(.55,.95,t)*.28+.32*(blotch-.45))*cfg.warmth*(1-veinWeight*.4),0,.48)
          cr=mix(cr,158,wMask)
          cg=mix(cg,138,wMask*.62)
          cb=mix(cb,58,wMask*.82)
        }

        const shade=clamp(.92+.13*t-.05*anx*anx+pleat+furrow-revoluteRim,.74,1.18)
        const d0=(y*cell+x)*4
        cellBuf[d0]=byte(cr*shade)
        cellBuf[d0+1]=byte(cg*shade)
        cellBuf[d0+2]=byte(cb*shade)
        cellBuf[d0+3]=alpha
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
  'alder-leaves':{
    file:'alder.cutout.png',width:512,height:512,
    rgba8Mips:1398101,blockMips:349525,cutout:true,
    traceGrid:2,
    sources:['salal','flush','patina','notch'],
    compile:dir=>compileAlderAtlas(join(dir,'alder.cutout.png'))
  }
}

export const spec={
  id:'alder',label:'Red alder',scientific:'Alnus rubra',biome:'temperate',
  archetype:'broadleaf-tree',layer:'tree',variants:[0,1,2,3],
  atlas:['alder-leaves','pnw-bark'],foliageMat:'alder',woodMat:'pnwbark',barkStrip:1,leafSlot:0,
  ranges:[9,24,140],pitch:4.4,crownRadius:1.85,stemRadius:.19,soilDepth:.18,
  niche:{dy:[.14,4.8],slope:[0,.88],moisture:[.42,1],sun:[.35,1],shade:[0,.68],trail:1.5,affinity:'riparian-pioneer'},
  wind:{stem:.58,branch:.82,flutter:.86,gust:.82,touchRadius:0},
  transmission:[.36,.68,.88,.26],roughness:{foliage:.74,wood:.80},
  forms:[
    {role:'sapling',height:3.6,radius:.058,reach:1.15,trunks:1,tiers:4,lean:.09,spread:.84,strobiles:0},
    {role:'bank',height:7.6,radius:.144,reach:1.95,trunks:2,tiers:4,lean:.13,spread:.86,strobiles:4},
    {role:'canopy',height:12.2,radius:.215,reach:2.65,trunks:1,tiers:5,lean:.06,spread:.82,strobiles:4},
    {role:'gap',height:9.2,radius:.165,reach:2.30,trunks:2,tiers:4,lean:.11,spread:.88,strobiles:4}
  ],
  estMeshKiB:1420
}

// ---------------------------------------------------------------------------
// Alder-specific 3D woody strobile ("alder cone") & pendulous catkin helpers
// (isolated in species/alder.mjs).
//
// Mapped onto pnw-bark.jpg Strip 2 (u in [0.508, 0.742], dark woody chestnut/
// charcoal bark) and Strip 3 (u in [0.758, 0.992], warm russet-tawny scaly bark)
// with near-neutral COLOR_0 so Thrum Metal exhibit.mjs:tone() keeps pale
// silver-grey Strip 1 trunks bright and faithful!
// ---------------------------------------------------------------------------

const STRIP2_UV=[.520,.08,.730,.92]

function axisFrame(axis){
  const a=axis.clone().normalize()
  const u=point().crossVectors(a,Math.abs(a.y)>.92?point(1,0,0):UP).normalize()
  const v=point().crossVectors(a,u).normalize()
  return {a,u,v}
}

// Distance from point p to line segment [a, b] (for camera sightline clearance).
function pointToSegmentDist(p,a,b){
  const ab=b.clone().sub(a)
  const lenSq=ab.lengthSq()
  if(lenSq<1e-9)return p.distanceTo(a)
  const t=clamp(p.clone().sub(a).dot(ab)/lenSq,0,1)
  return p.distanceTo(plus(a,ab,t))
}

// Compact closed 3D ovoid core on pnwbark Strip 2 (smooth outward normals, zero seams).
function emitWoodyOvoid(surf,center,axis,rSide,rLong,segs,rings,uvRect,color,wind){
  const {a,u,v}=axisFrame(axis)
  const [u0,v0,u1,v1]=uvRect
  const topPt=plus(center,a,rLong),botPt=plus(center,a,-rLong)
  const topIdx=surf.vertex(topPt,a,mix(u0,u1,.5),v0,scale(color,1.06),wind)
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
      const sh=.74+.28*(.5+.5*cp)
      surf.vertex(q,n,mix(u0,u1,i/segs),mix(v0,v1,j/rings),scale(color,sh),wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b-1,b)
        else{const p=prevStart+i;surf.quad(p-1,b-1,b,p)}
      }
    }
    prevStart=ringStart
  }
  const botIdx=surf.vertex(botPt,a.clone().negate(),mix(u0,u1,.5),v1,scale(color,.72),wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,botIdx,p)
  }
}

// Compact closed 3D sculpted woody bract scale for an Alnus rubra strobile ("alder cone"):
// 7-vertex, 8-triangle closed octahedral woody wedge! Starts embedded inside the woody
// ovoid core (guaranteeing solid bearing() contact!), flares into a wide thick woody
// shoulder, and terminates in a blunt sunlit woody bract apex. Strictly outward normals
// (> 0.55 dot on every vertex) and non-zero UV area on every triangle!
function emitWoodyScale(surf,basePt,outDir,tangentDir,len,wid,thick,uvRect,color,wind){
  const f=outDir.clone().normalize()
  const side=tangentDir.clone().addScaledVector(f,-tangentDir.dot(f)).normalize()
  const upS=point().crossVectors(f,side).normalize()
  const [u0,v0,u1,v1]=uvRect
  const uMid=mix(u0,u1,.5),vMid=mix(v1,v0,.58)

  const hw=wid*.58,ht=thick*.60
  const midCenter=plus(basePt,f,len*.72).addScaledVector(upS,thick*.05)
  const tipPt=plus(basePt,f,len*1.08).addScaledVector(upS,thick*.04)

  const rootIdx=surf.vertex(basePt,f.clone().negate(),uMid,v1,scale(color,.68),wind)
  const tipIdx=surf.vertex(tipPt,f,uMid,v0,scale(color,1.18),wind)
  const ringStart=surf.count
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(let k=0;k<=4;k++){
    const [sx,sy]=dirs[k%4]
    const q=midCenter.clone().addScaledVector(side,sx*hw).addScaledVector(upS,sy*ht)
    const n=side.clone().multiplyScalar(sx/Math.max(1e-5,hw))
      .addScaledVector(upS,sy/Math.max(1e-5,ht)).normalize()
    const sh=sy>0?1.08:sy<0?.86:.98
    surf.vertex(q,n,mix(u0,u1,k/4),vMid,scale(color,sh),wind)
  }
  for(let k=0;k<4;k++){
    surf.i.push(tipIdx,ringStart+k,ringStart+k+1)
    surf.i.push(rootIdx,ringStart+k+1,ringStart+k)
  }
}

// Sculpt one unmistakable 3D woody Red alder female strobile ("alder cone"):
//   - Dark woody ovoid core (Strip 2) penetrated deeply by its 3D pedicel
//   - 14 spiraling, flaring 3D woody bract scales with warm chestnut-brown lips!
// Size: ~1.8-2.4 cm long x ~1.1-1.5 cm wide (true to Alnus rubra botany).
function sculptAlderStrobile(wood,origin,hangDir,cfg={}){
  const {length=.022,width=.0145,wind=still,phase=0,scaleCount=14}=cfg
  const {a:down,u:right,v:fwd}=axisFrame(hangDir)
  const rLong=length*.5
  const rSide=width*.40
  const center=plus(origin,down,rLong*.82)

  // Recessed dark woody core so gaps between flaring scales read with crisp shadow depth
  emitWoodyOvoid(wood,center,down,rSide*.82,rLong*.92,5,3,STRIP2_UV,[.74,.70,.66],wind)

  for(let k=0;k<scaleCount;k++){
    const u=(k+.5)/scaleCount
    const ang=phase+k*2.39996
    const env=Math.sin(Math.pow(u,.78)*Math.PI*.88+.16)
    const along=mix(-rLong*.74,rLong*.78,u)
    const radVec=right.clone().multiplyScalar(Math.cos(ang)).addScaledVector(fwd,Math.sin(ang)).normalize()
    const tangVec=point().crossVectors(down,radVec).normalize()
    // Root inside core so every scale triangle intersects the solid core (bearing()!)
    const basePt=plus(center,down,along).addScaledVector(radVec,rSide*env*.38)
    const flareTilt=mix(.36,.80,u)
    const outDir=radVec.clone().multiplyScalar(1.0).addScaledVector(down,flareTilt).normalize()
    const sLen=rSide*(.82+.38*env)
    const sWid=width*(.42+.20*env)
    const sThick=width*(.22+.08*env)
    // Weathered woody chestnut-brown scale tips (neutral-warm COLOR_0 on Strip 2!)
    const col=u>.68?[1.06,.98,.90]:[1.00,.93,.86]
    emitWoodyScale(wood,basePt,outDir,tangVec,sLen,sWid,sThick,STRIP2_UV,col,wind)
  }

  return {center,tip:plus(center,down,rLong*1.05)}
}

// Sculpt one pendulous scaly 3D Red alder male catkin (3.8-5.0 cm drooping curved
// russet-olive tassel with distinct scalloped bract rings on Strip 3, rooted inside peduncle).
function sculptAlderCatkin(wood,origin,outHint,cfg,helpers){
  const {length=.044,radius=.0032,wind=still,r}=cfg
  const {barkTube}=helpers
  const segs=12
  const start=plus(origin,outHint,-.003)
  const pts=[],rads=[]
  const curveX=outHint.x*.28+r(-.14,.14)
  const curveZ=outHint.z*.28+r(-.14,.14)
  for(let i=0;i<=segs;i++){
    const t=i/segs
    const drop=length*Math.pow(t,.92)
    const arc=length*.22*Math.sin(t*Math.PI*.82)
    pts.push(point(start.x+curveX*arc,start.y-drop,start.z+curveZ*arc))
    // Distinct scaly bract-ring beading along the hanging catkin (not a smooth spike!)
    const profile=t<.10?mix(.42,.95,t/.10):Math.sin(Math.pow(t,.72)*Math.PI*.88+.16)
    const bractRing=1+.18*Math.sin(t*12*Math.PI)
    rads.push(Math.max(.0011,radius*profile*bractRing))
  }
  barkTube(wood,pts,rads,5,3,{
    cap:true,tile:.038,
    color:(t)=>{
      const ring=.86+.20*Math.sin(t*12*Math.PI)
      return [clamp(.84*ring,.65,1.06),clamp(.72*ring,.56,.94),clamp(.56*ring,.44,.76)]
    },
    wind:()=>wind
  })
  return pts.at(-1)
}

// Sculpt a realistic hanging raceme of 3-4 dark woody 3D alder strobiles (plus
// optional pendulous scaly male catkins) on branched 3D woody stalks (Strip 2).
// Every pedicel penetrates deeply into its strobile core so solid bearing() is 100%!
function sculptAlderFruitingCluster(wood,origin,twigTang,outDir,cfg,helpers){
  const {strobileCount=4,includeCatkins=false,scaleFactor=1,wind=still,r,heroDetail=false}=cfg
  const {barkTube}=helpers
  const out=outDir.clone().normalize()
  const side=point().crossVectors(UP,out)
  if(side.lengthSq()<1e-5)side.set(1,0,0)
  side.normalize()

  // Main curved woody peduncle emerging from INSIDE the twig centerline and arching outward/downward
  const pedLen=.036*scaleFactor*r(.92,1.10)
  const p0=plus(origin,out,-.004)
  const p1=plus(origin,out,pedLen*.48).addScaledVector(UP,-pedLen*.15)
  const p2=plus(origin,out,pedLen).addScaledVector(UP,-pedLen*.48)
  const pedR=.0020*scaleFactor
  barkTube(wood,[p0,p1,p2],[pedR*1.15,pedR*.95,pedR*.82],4,2,{
    cap:true,tile:.08,color:[.92,.89,.85],wind:()=>wind
  })

  const centers=[]
  for(let k=0;k<strobileCount;k++){
    const u=strobileCount===1?1:mix(.44,1.0,k/(strobileCount-1))
    const forkPt=u<.5?p0.clone().lerp(p1,u*2):p1.clone().lerp(p2,(u-.5)*2)
    const fanSign=k===strobileCount-1?0:(k%2?1:-1)
    const spreadAz=fanSign*r(.54,.96)
    const sDir=out.clone().multiplyScalar(Math.cos(spreadAz)*.74)
      .addScaledVector(side,Math.sin(spreadAz)*.84)
      .addScaledVector(UP,r(-.74,-.34)).normalize()
    const stalkLen=(k===strobileCount-1?.016:.020)*scaleFactor*r(.88,1.12)
    const coneLen=.023*scaleFactor*r(.92,1.12)
    const coneWid=.0145*scaleFactor*r(.92,1.10)
    const coneOrigin=plus(forkPt,sDir,stalkLen)
    const hangDir=sDir.clone().multiplyScalar(.42).addScaledVector(UP,-.90).normalize()
    // Penetrate pedicel deeply past the strobile's basal pole into core center (bearing()!)
    const stalkEnd=plus(coneOrigin,hangDir,coneLen*.45)
    const midStalk=plus(forkPt,sDir,stalkLen*.54).addScaledVector(UP,-.002)
    barkTube(wood,[plus(forkPt,sDir,-.0025),midStalk,coneOrigin,stalkEnd],[pedR*.84,pedR*.72,pedR*.66,pedR*.58],4,2,{
      cap:true,tile:.06,color:[.92,.89,.85],wind:()=>wind
    })
    const {center}=sculptAlderStrobile(wood,coneOrigin,hangDir,{
      length:coneLen,width:coneWid,wind,phase:r(0,TAU),scaleCount:heroDetail?14:10
    })
    centers.push(center)
  }

  // Optional paired pendulous scaly 3D male catkins hanging cleanly beside the strobile raceme!
  if(includeCatkins){
    const catkinAnchor=p1.clone().lerp(p2,.38)
    for(let c=0;c<2;c++){
      const cSide=c===0?-1:1
      const cOff=plus(catkinAnchor,side,cSide*.011).addScaledVector(out,.006)
      barkTube(wood,[catkinAnchor,cOff],[pedR*.72,pedR*.58],3,2,{tile:.06,color:[.92,.89,.85],wind:()=>wind})
      const tip=sculptAlderCatkin(wood,cOff,out.clone().addScaledVector(side,cSide*.55).normalize(),{
        length:.044*scaleFactor*r(.90,1.12),radius:.0032*scaleFactor,wind,r
      },helpers)
      centers.push(cOff.clone().lerp(tip,.42))
    }
  }

  const centroid=point()
  for(const c of centers)centroid.add(c)
  centroid.multiplyScalar(1/Math.max(1,centers.length))
  return {centroid,peduncleStart:origin.clone(),peduncleTip:p2.clone()}
}

// ---------------------------------------------------------------------------
// Custom AAA Red alder (Alnus rubra) procedural tree generator
// ---------------------------------------------------------------------------
export function grow(species,variant,lod=0,env=null,helpers){
  const form=species.forms[variant]
  assert(form,`Missing ${species.id} form ${variant}`)
  const {barkTube,growWoodStem,emitStalk,sprayFrame,windTuple,defaultFourPanelForms}=helpers
  const r=random('alder-aaa',variant)
  const model=new Model(`${species.id}-${variant}-${lod}`)
  const wood=model.part(species.woodMat)
  const foliage=model.part(species.foliageMat)

  const leafForms=env?.leafForms?.length>=4?env.leafForms:defaultFourPanelForms()
  const activeForms=lod===0
    ?leafForms
    :lod===1
      ?leafForms.map(f=>f.length>=7?[f[0],f[2],f[4],f[6]]:f)
      :leafForms.map(f=>f.length>=7?[f[0],f[3],f[6]]:f)

  const {height:H,radius:R,reach,trunks=1,tiers=4,lean=.09,spread=.90,strobiles=0}=form
  const strip=species.barkStrip??1
  const wProf=species.wind
  const joints=junctionStats()
  const space=new LeafSpace()
  const sunDir=point(.62,.72,.48).normalize()

  const leanAz=env?.lightAzimuth??r(.25,1.25)
  const leanAmt=env?.leanBoost?lean*env.leanBoost:lean

  // World-Y pinned wind helper: strictly zero at/below soil (y <= 0.02) on all rooted trunks!
  const pinnedWind=(hNorm,bNorm,fNorm,phase,p)=>
    p&&p.y<=.02?still:windTuple(wProf,hNorm,bNorm,fNorm,phase)

  // Pale silver-grey alder bark ramp kept near neutral [1,1,1] so Thrum Metal tone()
  // never darkens Strip 1! Slightly moss-cool near root flare, pale silver-grey above.
  const trunkBarkColor=t=>[mix(.90,1.02,t),mix(.92,1.03,t),mix(.89,1.00,t)]
  const limbBarkColor=u=>[mix(.95,1.02,u),mix(.96,1.02,u),mix(.93,.99,u)]
  const twigBarkColor=[.94,.94,.90]
  // Petioles mapped onto Strip 2 with near-neutral COLOR_0 (dark woody brown from texture!)
  const petioleColor=[.90,.92,.84]

  const trunkSegs=lod===0?14:lod===1?8:5
  const trunkSides=lod===0?12:lod===1?7:5
  const limbSides=lod===0?9:lod===1?5:4
  const secSides=lod===0?5:lod===1?4:3
  const twigSides=lod===0?4:3

  // Natural Pacific Northwest alder blade scale: crisp & legible close up and lush
  // at play scale with varied 3D canopy pitch (avoiding flat edge-on horizontal shelves!)
  const treeLeafBase=mix(.295,.545,clamp((H-3.4)/8.8))
  const petioleStrip=2

  let sampleCollar=null
  let sampleLeafJoin=null
  let sampleStrobile=null
  let bestCollarScore=-Infinity
  let bestLeafScore=-Infinity
  let heroShootFocus=null
  let bestShootScore=-Infinity

  // Sightline clearance capsule for the hero 3D strobile close-up camera (populated in Phase 2)
  let heroSightA=null,heroSightB=null,heroSightRadius=.16

  function blocksHeroSight(leafCenter,leafRadius){
    if(!heroSightA||!heroSightB)return false
    return pointToSegmentDist(leafCenter,heroSightA,heroSightB)<heroSightRadius+leafRadius*.42
  }

  // Emit an alternate spray of 7-row traced photographic alder leaves along a shoot
  // (plus a lush terminal fan right at the apex so zero twigs end in bare spikes!).
  function emitAlderShootLeaves(path,radii,hNorm,bNorm,phase,{count=4,sizeScale=1,isTerminal=true,uStart=.16,uEnd=.99,recordLeafCam=false}={}){
    const segs=path.length-1
    const baseW=windTuple(wProf,hNorm,clamp(bNorm*.84),0,phase)
    const nNodes=lod===0?count:lod===1?Math.max(2,Math.round(count*.62)):Math.max(2,Math.round(count*.45))

    for(let k=0;k<nNodes;k++){
      const terminal=isTerminal&&k===nNodes-1
      const u=nNodes===1?uEnd:mix(uStart,uEnd,k/(nNodes-1))
      const fi=u*segs,si=Math.min(segs-1,Math.floor(fi)),fu=fi-si
      const p=path[si].clone().lerp(path[si+1],fu)
      const stemR=mix(radii[si],radii[si+1],fu)
      const tang=path[si+1].clone().sub(path[si]).normalize()
      const side=point(-tang.z,0,tang.x)
      if(side.lengthSq()<1e-5)side.set(1,0,0)
      side.normalize()
      const upS=point().crossVectors(side,tang).normalize()
      if(upS.y<0){upS.negate();side.negate()}

      // Alternate phyllotaxis along shoot + lush 3-leaf terminal fan clothing every tip!
      const fanAngles=terminal
        ?(lod===0?[-.84,0,.84]:lod===1?[-.64,.64]:[0])
        :[k%2?1:-1]

      for(const fan of fanAngles){
        // Rich 3D pitch cascade: upper/inner leaves lift toward sky while outer skirt
        // leaves angle downward so side views show full billowing broadleaf volume
        // instead of flat edge-on horizontal shelves!
        const pitchBias=terminal
          ?mix(.18,-.28,bNorm)+r(-.15,.15)
          :mix(.30,-.26,u*bNorm)+r(-.18,.18)
        let rawDir
        if(terminal){
          rawDir=tang.clone().multiplyScalar(.74)
            .addScaledVector(side,Math.sin(fan)*.74)
            .addScaledVector(UP,pitchBias).normalize()
        }else{
          const twist=(k%3-1)*.30
          rawDir=tang.clone().multiplyScalar(.34)
            .addScaledVector(side,fan*.88)
            .addScaledVector(upS,twist*.38)
            .addScaledVector(UP,pitchBias).normalize()
        }
        const {along,across,normal}=sprayFrame(rawDir,UP)
        // Natural bank/roll around the leaf axis breaks up flat horizontal alignment
        const rollAngle=lod===2?0:r(-.34,.34)
        const rolledAcross=across.clone().applyAxisAngle(along,rollAngle)
        const rolledNormal=normal.clone().applyAxisAngle(along,rollAngle)

        const targetSize=treeLeafBase*sizeScale*mix(1.16,.92,u)*r(.88,1.16)*(lod===2?1.60:lod===1?1.26:1)
        const placed=lod===0
          ?space.sprout(p,{dir:along,across:rolledAcross,face:rolledNormal,size:targetSize,curl:-.18,width:.35})
          :{dir:along,across:rolledAcross,face:rolledNormal,size:targetSize,reach:.14}

        const petLen=clamp(placed.size*clamp(placed.reach??.15,.12,.17),.018,.044)
        const bladeBase=plus(p,placed.dir,(terminal?stemR*.45:stemR*1.12)+petLen)
        const bladeCenter=plus(bladeBase,placed.dir,placed.size*.48)
        if(blocksHeroSight(bladeCenter,placed.size*.5))continue

        // Real 3D petiole rooted strictly inside twig centerline & exiting past bark surface!
        if(lod<2){
          const petStart=terminal?plus(p,tang,-Math.max(.010,stemR*1.4)):p
          const petTip=plus(bladeBase,placed.dir,.006)
          emitStalk(wood,petStart,petTip,Math.max(.0018,Math.min(.0030,stemR*.55)),.0014,petioleStrip,petioleColor,baseW,baseW)
        }

        const rDist=Math.hypot(p.x,p.z)/Math.max(.6,reach)
        const sunlit=clamp(hNorm*.58+rDist*.46)
        const roll=r()
        const slot=terminal&&roll<.54?1
          :sunlit>.58&&roll<.32?2
            :roll<.15?3:0

        const ao=mix(.78,1.06,sunlit)
        const tint=[ao*r(.92,1.04),ao*r(.95,1.06),ao*r(.88,1.00)]
        const bladeStart=lod<2?bladeBase:p
        const curl=lod===2?r(-.14,-.04):r(-.24,-.08)
        const cup=lod===2?r(.06,.12):r(.10,.20)
        const turn=lod===2?r(-.08,.08):r(-.18,.18)

        leaf(foliage,activeForms[slot],bladeStart,placed.dir.clone().multiplyScalar(placed.size),
          placed.across,placed.face,tint,baseW,curl,cup,turn)

        // Pick an outermost, exterior sunlit leaf + 3D petiole-to-twig join for inspect[1]
        if(lod===0&&recordLeafCam&&!terminal&&k>=1&&k<=nNodes-2){
          const sunDot=p.x*sunDir.x+p.z*sunDir.z
          const faceSun=placed.face.dot(sunDir)
          const outRad=point(p.x,0,p.z).normalize()
          const outFacing=placed.dir.dot(outRad)
          const camView=outRad.clone().multiplyScalar(.62)
            .addScaledVector(placed.face,.56)
            .addScaledVector(sunDir,.28).normalize()
          const faceVis=placed.face.dot(camView)
          const score=sunDot*1.1+rDist*2.4+faceVis*1.8+outFacing*1.1+(slot===0?.45:0)
          if(score>bestLeafScore&&rDist>.65&&faceSun>.25&&faceVis>.62){
            bestLeafScore=score
            const focus=p.clone().lerp(plus(bladeStart,placed.dir,placed.size*.45),.54)
            const span=Math.max(.36,placed.size*1.68)
            sampleLeafJoin={
              name:'leaf-petiole',
              point:focus.toArray(),
              eye:plus(focus,camView,span*1.20).toArray(),
              width:span,fov:36
            }
          }
        }
      }
    }
  }

  // PHASE 1: Grow rooted pale silver-grey trunk(s) with buttress flare & 3-order
  //          collared forks, collecting leaf-bearing shoots and strobile hooks!
  const allStrobileHooks=[]
  const pendingShoots=[]

  for(let ti=0;ti<trunks;ti++){
    const subScale=ti===0?1:r(.76,.86)
    const tH=H*subScale,tR=R*subScale
    // Double-stemmed riverbank alders emerge from a shared swollen rooted basal crown
    // and sweep organically apart (avoiding stiff parallel poles!).
    const tAz=ti===0?leanAz:leanAz+Math.PI*.78+r(-.32,.32)
    const tLean=leanAmt*(ti===0?1:1.45)
    const baseOff=ti===0?point(0,0,0):point(Math.cos(tAz)*R*.48,0,Math.sin(tAz)*R*.48)
    const tPath=[],tRad=[]
    for(let i=0;i<=trunkSegs;i++){
      const t=i/trunkSegs
      const y=mix(-.10,tH,t)
      const diverge=ti===0?0:Math.pow(t,.72)*R*2.1
      const arch=Math.pow(t,1.32)*tLean*tH+diverge
      const wobble=.050*tH*Math.sin(t*4.5+ti*2.3+variant)
      const q=point(
        baseOff.x+Math.cos(tAz)*arch+Math.sin(tAz)*wobble*.34,
        y,
        baseOff.z+Math.sin(tAz)*arch-Math.cos(tAz)*wobble*.34
      )
      tPath.push(q)
      const flare=i===0?1.64:i===1?1.25:i===2?1.08:1
      tRad.push(Math.max(.009,tR*Math.pow(1-t*.86,.84)*flare))
    }

    const trunkPhase=r(.05,.95)
    const trunkSocket=growWoodStem(wood,tPath,tRad,trunkSides,strip,{
      pointed:true,aspect:3.7,
      flute:(t,dir,a)=>1+.14*Math.pow(1-t,3.4)*Math.cos(a*5+variant*1.7+ti),
      color:trunkBarkColor,
      wind:(t,p)=>pinnedWind(t,0,0,trunkPhase,p)
    },{support:lod<2,report:joints})

    const trunkAt=hT=>{
      const fi=clamp(hT)*trunkSegs,si=Math.min(trunkSegs-1,Math.floor(fi)),fu=fi-si
      return {
        p:tPath[si].clone().lerp(tPath[si+1],fu),
        rad:mix(tRad[si],tRad[si+1],fu),
        tang:tPath[si+1].clone().sub(tPath[si]).normalize()
      }
    }

    // Order 1: Ascending primary limbs with verified collared joins
    // Budgeted cleanly across single- and double-stemmed variants so every LOD-0
    // variant stays lush, layered, and strictly < 950 KiB (< 983 KiB treeLimit)!
    const baseLimbCount=trunks===1
      ?(lod===0?(H>10?12:11):lod===1?Math.max(6,tiers+1):Math.max(4,tiers))
      :(ti===0
        ?(lod===0?8:lod===1?5:4)
        :(lod===0?6:lod===1?4:3))
    const crownFloor=H<5?.20:trunks>1?.22:.28
    let ang=r(.2,1.2)+ti*1.9

    for(let li=0;li<baseLimbCount;li++){
      const lt=li/Math.max(1,baseLimbCount-1)
      const hT=clamp(mix(crownFloor,.92,lt)+r(-.018,.018),crownFloor,.93)
      const {p:p0,rad:parentR}=trunkAt(hT)
      ang+=2.39996+r(-.20,.20)
      const dx=Math.cos(ang),dz=Math.sin(ang)
      // Cohesive Pacific Northwest broadleaf crown envelope: fuller mid-upper dome
      const envW=.58+.46*Math.sin(Math.pow(1-lt,.66)*Math.PI*.88)+.06*(1-lt)
      let len=reach*spread*envW*subScale*r(.86,1.10)
      if(env?.boughScale)len*=env.boughScale(p0.x,p0.y,p0.z,dx,dz,len)
      if(len<.30)continue
      const bPhase=r(.04,.96)
      const segs=lod===0?5:lod===1?3:2
      const bPath=[],bRad=[]
      const r0=Math.min(parentR*.40,Math.max(.011,len*.029))
      const riseSlope=mix(.56,.74,lt)+r(-.05,.05)
      const droopTip=mix(.20,.08,lt)
      const sideWob=r(-.07,.07)*len
      for(let s=0;s<=segs;s++){
        const u=s/segs,dist=u*len
        const rise=(riseSlope*u-droopTip*u*u)*len
        const wob=s<=1?0:Math.sin(u*Math.PI)*sideWob
        bPath.push(point(
          p0.x+dx*dist-dz*wob,
          Math.max(.35,p0.y+rise),
          p0.z+dz*dist+dx*wob
        ))
        bRad.push(Math.max(.0042,r0*Math.pow(1-u*.80,.86)))
      }

      let limbSock=null
      if(lod<2||li%2===0){
        limbSock=growWoodStem(wood,bPath,bRad,limbSides,strip,{
          cap:true,aspect:3.6,
          color:limbBarkColor,
          wind:(u,p)=>pinnedWind(hT,u*.82,0,bPhase,p)
        },{parent:lod<2?trunkSocket:null,support:lod===0,detail:lod===0,report:lod<2?joints:null})
      }

      // Pick the best SUNLIT trunk-to-primary-limb collared fork for inspect[0] (bareWood: true)!
      if(lod===0&&ti===0&&lt>.16&&lt<.56){
        const exitDir=point(dx,.24,dz).normalize()
        const sunAlign=exitDir.dot(sunDir)
        const score=sunAlign*2.0+(r0/Math.max(.02,R))
        if(score>bestCollarScore){
          bestCollarScore=score
          const exitPt=plus(p0,point(dx,0,dz),parentR*.85)
          const sideCam=point(-dz,0,dx).normalize()
          const camDir=sideCam.dot(sunDir)>0?sideCam:sideCam.clone().negate()
          const eyeDir=camDir.multiplyScalar(.78).addScaledVector(exitDir,.42).addScaledVector(UP,.16).normalize()
          const span=Math.max(.38,parentR*3.8)
          sampleCollar={
            name:'branch-collar',
            point:plus(exitPt,exitDir,r0*.9).toArray(),
            eye:plus(exitPt,eyeDir,span*1.46).toArray(),
            width:span,fov:34,bareWood:true
          }
        }
      }

      // Interior foliage along primary limbs fills inner crown volume and eliminates
      // sparse bare sticks & detached silhouette islands!
      if(lod<2){
        pendingShoots.push({
          path:bPath,radii:bRad,hNorm:hT,bNorm:.52,phase:bPhase,
          opt:{count:lod===0?5:2,sizeScale:1.15,isTerminal:false,uStart:.18,recordLeafCam:false}
        })
      }

      // Order 2: Secondary limbs forking alternately along each primary limb!
      const secCount=lod===0?(lt<.58?3:2):lod===1?2:1
      for(let sc=0;sc<secCount;sc++){
        const su=secCount===1?.64:mix(.24,.80,sc/(secCount-1))
        const bfi=su*segs,bsi=Math.min(segs-1,Math.floor(bfi)),bfu=bfi-bsi
        const base=bPath[bsi].clone().lerp(bPath[bsi+1],bfu)
        const limbR=mix(bRad[bsi],bRad[bsi+1],bfu)
        const tang=bPath[bsi+1].clone().sub(bPath[bsi]).normalize()
        const sideSign=(sc+li)%2?1:-1
        const subAz=Math.atan2(tang.z,tang.x)+sideSign*r(.48,.88)
        const sdx=Math.cos(subAz),sdz=Math.sin(subAz)
        const secLen=len*r(.34,.46)*(1-.18*su)
        const secRise=secLen*r(.20,.38)
        const sPath=[
          base.clone(),
          plus(base,point(sdx*secLen*.50,secRise*.58,sdz*secLen*.50),1),
          plus(base,point(sdx*secLen,secRise*.94,sdz*secLen),1)
        ]
        const sR0=Math.max(.0034,Math.min(limbR*.52,secLen*.026))
        const sRad=[sR0,sR0*.68,Math.max(.0020,sR0*.40)]

        let secSock=null
        if(lod<2){
          secSock=growWoodStem(wood,sPath,sRad,secSides,strip,{
            cap:true,aspect:3.5,
            color:limbBarkColor,
            wind:(u,p)=>pinnedWind(hT,clamp(su*.82+u*.16),0,bPhase,p)
          },{parent:lod===0?limbSock:null,support:lod===0&&sc===secCount-1,detail:false,report:lod===0?joints:null})
        }

        pendingShoots.push({
          path:sPath,radii:sRad,hNorm:hT,bNorm:clamp(su*.85),phase:bPhase,
          opt:{count:lod===0?4:3,sizeScale:mix(1.06,.94,su),isTerminal:true,recordLeafCam:sc===secCount-1}
        })

        // Order 3: Fine outer leaf-bearing twigs forking off outer secondary branches (LOD 0)
        if(lod===0&&secSock){
          const twOrigin=sPath[0].clone().lerp(sPath[1],.56)
          const twR0=Math.max(.0020,Math.min(sRad[1]*.52,.0032))
          const twSign=(sc+li+1)%2?1:-1
          const twAz=subAz+twSign*r(.46,.80)
          const twLen=secLen*r(.40,.52)
          const twPath=[
            twOrigin.clone(),
            plus(twOrigin,point(Math.cos(twAz)*twLen*.52,twLen*.18,Math.sin(twAz)*twLen*.52),1),
            plus(twOrigin,point(Math.cos(twAz)*twLen,twLen*.24,Math.sin(twAz)*twLen),1)
          ]
          const twRad=[twR0,twR0*.68,Math.max(.0016,twR0*.44)]
          growWoodStem(wood,twPath,twRad,twigSides,strip,{
            cap:true,aspect:3.5,
            color:twigBarkColor,
            wind:(u,p)=>pinnedWind(hT,clamp(su*.85+u*.15),0,bPhase,p)
          },{parent:secSock,detail:false,report:joints})

          const shootIdx=pendingShoots.length
          pendingShoots.push({
            path:twPath,radii:twRad,hNorm:hT,bNorm:clamp(su*.92),phase:bPhase,
            opt:{count:3,sizeScale:.94,isTerminal:true,recordLeafCam:true}
          })

          const twEnd=twPath[2]
          const outRad=point(twEnd.x,0,twEnd.z)
          const rOut=outRad.length()
          if(strobiles>0&&rOut>reach*.42){
            const sunScore=twEnd.x*sunDir.x+twEnd.z*sunDir.z+rOut*1.4+(twEnd.y/H)*.5
            allStrobileHooks.push({
              score:sunScore,
              pt:twPath[1].clone().lerp(twPath[2],.95),
              tang:twPath[2].clone().sub(twPath[1]).normalize(),
              out:outRad.clone().normalize(),
              wind:windTuple(wProf,hT,clamp(su*.90),.14,bPhase),
              shootIdx
            })
          }

          // Track a distinct wider sunlit upper-crown shoot view for v0 inspect[2]
          if(strobiles===0&&hT>.58&&rOut>reach*.42){
            const scScore=(twEnd.x*sunDir.x+twEnd.z*sunDir.z)+hT*1.6+rOut*.8
            if(scScore>bestShootScore){
              bestShootScore=scScore
              const outN=outRad.clone().normalize()
              const sideN=point(-outN.z,0,outN.x).normalize()
              const camDir=outN.clone().multiplyScalar(.66).addScaledVector(sideN,.42).addScaledVector(UP,.30).normalize()
              const focusPt=sPath[1].clone().lerp(twPath[2],.45)
              heroShootFocus={
                name:'crown-shoot',
                point:focusPt.toArray(),
                eye:plus(focusPt,camDir,1.08).toArray(),
                width:.95,fov:38
              }
            }
          }
        }
      }

      // Lush terminal foliage spray clothing every primary limb tip (zero bare spikes!)
      const tipSeg=[bPath.at(-2),bPath.at(-1)]
      const tipRads=[bRad.at(-2),bRad.at(-1)]
      pendingShoots.push({
        path:tipSeg,radii:tipRads,hNorm:hT,bNorm:.96,phase:bPhase,
        opt:{count:lod===0?4:3,sizeScale:1.04,isTerminal:true,uStart:.28,recordLeafCam:false}
      })
    }

    // Interior upper-trunk foliage clusters fill the upper-center crown seamlessly
    if(lod===0){
      const midCrownSeg=tPath.slice(Math.floor(trunkSegs*.56))
      const midCrownRad=tRad.slice(Math.floor(trunkSegs*.56))
      pendingShoots.push({
        path:midCrownSeg,radii:midCrownRad,hNorm:.76,bNorm:.35,phase:trunkPhase,
        opt:{count:trunks>1?4:5,sizeScale:.96,isTerminal:false,uStart:.08,recordLeafCam:false}
      })
    }

    // Lush terminal crown leader spray clothing the very top of each trunk (zero bare spire!)
    const apexSeg=[tPath.at(-2),tPath.at(-1)]
    const apexRads=[tRad.at(-2),tRad.at(-1)]
    pendingShoots.push({
      path:apexSeg,radii:apexRads,hNorm:1,bNorm:.92,phase:trunkPhase,
      opt:{count:lod===0?5:3,sizeScale:1.0,isTerminal:true,uStart:.26,recordLeafCam:false}
    })
  }

  // PHASE 2: Place persistent clusters of sculpted 3D woody alder strobiles ("alder cones")
  //          and pendulous scaly 3D male catkins on outer twigs of mature variants (v1-v3)
  //          at LOD 0, and lock the hero camera sightline cone BEFORE placing leaves!
  if(lod===0&&strobiles>0&&allStrobileHooks.length>0){
    allStrobileHooks.sort((a,b)=>b.score-a.score)
    const chosen=[]
    for(const cand of allStrobileHooks){
      if(chosen.length>=strobiles)break
      if(chosen.some(c=>c.pt.distanceTo(cand.pt)<reach*.24))continue
      chosen.push(cand)
    }

    for(let idx=0;idx<chosen.length;idx++){
      const hk=chosen[idx]
      const isHero=idx===0
      const clusterOut=hk.out.clone().multiplyScalar(.82).addScaledVector(sunDir,.36).normalize()
      const res=sculptAlderFruitingCluster(wood,hk.pt,hk.tang,clusterOut,{
        strobileCount:isHero?4:3,
        includeCatkins:isHero||idx===2,
        scaleFactor:isHero?1.20:1.0,
        heroDetail:isHero,
        wind:hk.wind,
        r
      },helpers)

      if(isHero){
        // On the hero fruiting spur, let the terminal 3D woody strobile raceme & catkins
        // cap the spur cleanly while leaves clothe its basal/mid portion (zero bare stub!).
        const spurShoot=pendingShoots[hk.shootIdx]
        if(spurShoot){spurShoot.opt.isTerminal=false;spurShoot.opt.uEnd=.68}
        const sideView=point(-clusterOut.z,0,clusterOut.x).normalize()
        const viewSide=sideView.dot(sunDir)>0?sideView:sideView.clone().negate()
        const camDir=clusterOut.clone().multiplyScalar(.74)
          .addScaledVector(viewSide,.50)
          .addScaledVector(sunDir,.30)
          .addScaledVector(UP,-.12).normalize()
        const focus=res.centroid.clone()
        const eyePt=plus(focus,camDir,.235)
        // Guarantee ZERO foreground leaves obstruct the macro close-up lens!
        heroSightA=plus(focus,camDir,.055)
        heroSightB=eyePt.clone()
        sampleStrobile={
          name:'strobile-cluster',
          point:focus.toArray(),
          eye:eyePt.toArray(),
          width:.18,fov:34
        }
      }
    }
  }

  // PHASE 3: Emit all layered photographic foliage shoots on 3D petioles!
  for(const sh of pendingShoots){
    emitAlderShootLeaves(sh.path,sh.radii,sh.hNorm,sh.bNorm,sh.phase,sh.opt)
  }

  // Order model.tags.inspect.slice(0, 3) explicitly:
  //   [0] branch-collar (bareWood: true)
  //   [1] leaf-petiole
  //   [2] strobile-cluster (on mature v1/v2/v3) or crown-shoot (on sapling v0)
  const fallbackCollar={
    name:'branch-collar',point:[0,H*.45,0],eye:[R*4.8,H*.48,R*4.8],width:Math.max(.4,R*4),bareWood:true
  }
  const fallbackLeaf={
    name:'leaf-petiole',point:[reach*.6,H*.68,reach*.3],eye:[reach*1.1,H*.76,reach*.8],width:.55
  }
  const inspect=[
    sampleCollar??fallbackCollar,
    sampleLeafJoin??fallbackLeaf,
    sampleStrobile??heroShootFocus??{
      name:'crown-upper',point:[0,H*.74,0],eye:[reach*1.25,H*.86,reach*1.25],width:reach*1.7
    }
  ]

  model.tags={
    species:species.id,archetype:'broadleaf-tree',variant,lod,
    ...(lod<2&&joints.shoots?{junctions:joints}:{}),
    inspect,
    animation:{wind:wProf,touchRadius:0,height:H,reach}
  }
  return model
}
