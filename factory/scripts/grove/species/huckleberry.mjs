// Red huckleberry (Vaccinium parvifolium) — AAA botanical nurse-wood shrub.
// Photographic 512x512 POT 2x2 leaf cutout atlas derived strictly from MIT
// macro scans (salal, flush, patina, notch) reshaped into delicate, smooth-
// margined translucent bright-green oval huckleberry leaves across 4 life
// stages (fresh mature, sunlit young flush, weathered woodland, insect-notched).
//
// Botanical anatomy:
// - Grounded crooked woody multi-stem stool with organically flaring curved
//   basal stems and low arching skirt canes (zero bare chopstick funnel).
// - Slender, subtly 4-angled bright green-olive zig-zagging primary canes and
//   fine 2-order collared lateral twigs (woody grey-brown only at older lower
//   root collar, vibrant green-olive above) with continuous bark grain and
//   zero overhang stubs.
// - Delicate photographic oval leaves arranged in airy 2-ranked feathery sprays
//   via LeafSpace spacing and real 3D green petioles.
// - Single plump glossy translucent 3D ruby-red berries with a persistent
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
// (translucent coral-ruby berry skin in lower bottom-left, green calyx sepal in lower-right)
const RUBY_BERRY_UV=[.260,.868,.366,.990]
const SEPAL_UV=[.384,.884,.490,.990]

// Compile a dedicated 512x512 POT 2x2 photographic leaf atlas strictly from
// MIT scans (flush, salal, patina, notch). Each 256x256 cell carries real
// photographic cuticle grain, reticulate micro-venation, and natural flecks
// reshaped into an entire (smooth-margined) oval-elliptic Vaccinium parvifolium
// leaf with a smooth rounded/obtuse apex and slender green petiole so
// traceLeafAtlas() extracts exact 7-row curved blade silhouettes.
async function compileHuckleberryAtlas(outFile){
  const W=512,cell=256
  const out=Buffer.alloc(W*W*4)

  const leafSpecs=[
    // 0: Fresh bright translucent spring-green mature leaf
    {src:'flush',grade:[1.06,1.26,.68],width:.355,tipRound:.76,asym:.016,blush:0,notch:false,seed:107},
    // 1: Sunlit tender lime-chartreuse new-flush shoot leaf with faint warm tip tint
    {src:'salal',grade:[1.18,1.34,.62],width:.340,tipRound:.74,asym:-.018,blush:.14,notch:false,seed:223},
    // 2: Shaded mature woodland green leaf with subtle natural freckles
    {src:'patina',grade:[.92,1.16,.66],width:.362,tipRound:.80,asym:.014,blush:.06,notch:false,seed:331},
    // 3: Mid-season olive-emerald leaf with delicate caterpillar nibble on margin
    //    (samples clean interior cuticle from notch.png without stretching its margin bite across the lamina)
    {src:'notch',grade:[.98,1.20,.68],width:.352,tipRound:.78,asym:-.015,blush:.08,notch:true,seed:449}
  ]

  for(let idx=0;idx<4;idx++){
    const cfg=leafSpecs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    const {data}=await sharp(join(mitSources,cfg.src+'.png'))
      .resize(cell,cell,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
      .ensureAlpha().raw().toBuffer({resolveWithObject:true})

    // Locate interior opaque blade rows of the MIT macro leaf scan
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

    const petBot=cell-12
    const bladeBaseY=cell-34
    const bladeTopY=16
    const bladeSpan=bladeBaseY-bladeTopY
    const cellBuf=Buffer.alloc(cell*cell*4)

    for(let y=0;y<cell;y++){
      // Short slender green petiole stub at bottom so traceLeafAtlas finds neck cleanly
      if(y>=bladeBaseY-3&&y<=petBot){
        const pt=clamp((y-bladeBaseY)/(petBot-bladeBaseY),0,1)
        const pMid=.004*Math.sin(pt*2.8+cfg.seed)
        const pHalf=.0135*(1+.18*pt)
        for(let x=0;x<cell;x++){
          const dx=(x+.5)/cell-.5-pMid
          const edge=(pHalf-Math.abs(dx))*cell
          if(edge<-1.0)continue
          const a=byte(clamp((edge+1.0)/2.0)*255)
          const sh=.80+.26*(1-Math.abs(dx)/Math.max(1e-4,pHalf))
          const o=(y*cell+x)*4
          cellBuf[o]=byte(118*sh)
          cellBuf[o+1]=byte(166*sh)
          cellBuf[o+2]=byte(64*sh)
          cellBuf[o+3]=a
        }
      }

      if(y<bladeTopY-2||y>bladeBaseY+2)continue
      const t=clamp((bladeBaseY-y)/bladeSpan,0,1) // 0=base, 1=smoothly rounded oval apex

      // Smooth C1 Vaccinium parvifolium entire oval-elliptic outline:
      // seamlessly joins petiole at t=0 (zero square shelf) and rounds smoothly to apex at t=1 (zero tip nub!)
      const sinCurve=Math.sin(Math.pow(clamp(t,0,1),.86)*Math.PI)
      const oval=cfg.width*Math.pow(Math.max(0,sinCurve),cfg.tipRound)
      const petJoin=.0135*(1-ramp(0,.07,t))
      const halfW=Math.max(petJoin,oval)
      if(halfW<.0015)continue

      // Smooth entire margin (no serrations), subtle organic waviness
      const waveL=1+cfg.asym*Math.sin(t*4.3+cfg.seed)+.010*(noise(t*7.5,cfg.seed,503)-.5)
      const waveR=1-cfg.asym*Math.sin(t*4.1+cfg.seed+1.7)+.010*(noise(t*7.5,cfg.seed+11,509)-.5)
      const midShift=.007*Math.sin(t*Math.PI*1.15+cfg.seed)

      const srcY=clamp(Math.round(mix(bladeBot-3,bladeTop+4,Math.pow(t,.95))),bladeTop,bladeBot)
      const sb=rowBounds[srcY]
      // For notch.png (which has an indented bite on the left side), mirror/clamp inside clean right-side span
      const cleanHalf=cfg.notch
        ?Math.max(4,Math.min(sb.r-cell*.5,cell*.5-sb.l)*.84)
        :Math.max(4,(sb.w*.5)*.86)
      const srcCenter=cfg.notch?cell*.5:(sb.l+sb.r)*.5

      for(let x=0;x<cell;x++){
        const dx=(x+.5)/cell-.5-midShift
        let sideW=halfW*(dx<0?waveL:waveR)
        // Small authentic caterpillar nibble on one margin of cell 3
        if(cfg.notch&&dx<0){
          const nt=(t-.56)/.072
          if(Math.abs(nt)<1){
            sideW-=halfW*.18*Math.pow(1-nt*nt,1.4)
          }
        }
        const edgePx=(sideW-Math.abs(dx))*cell
        if(edgePx<-1.2)continue
        const alpha=byte(clamp((edgePx+1.2)/2.2)*255)
        if(alpha<4)continue

        const nx=clamp(dx/Math.max(1e-4,sideW),-1,1)
        const anx=Math.abs(nx)
        // For notch.png left-side bitten rows, sample cleanly from intact interior so no bite seam stretches inside
        const sampleNx=cfg.notch&&nx<0&&t>.40&&t<.68?-nx:nx
        const fx=clamp(srcCenter+sampleNx*cleanHalf,sb.l+2,Math.max(sb.l+2,sb.r-2))
        const x0=Math.floor(fx),x1=Math.min(cell-1,x0+1),xf=fx-x0
        const o0=(srcY*cell+x0)*4,o1=(srcY*cell+x1)*4
        let r=mix(data[o0],data[o1],xf)
        let g=mix(data[o0+1],data[o1+1],xf)
        let b=mix(data[o0+2],data[o1+2],xf)

        // Brighten photographic cuticle into thin translucent Vaccinium spring-green
        // while preserving real scanned reticulate micro-venation, pores, and freckles!
        r*=cfg.grade[0];g*=cfg.grade[1];b*=cfg.grade[2]

        // Delicate pale yellow-green midrib
        const midVein=Math.exp(-Math.pow(anx/(.032*(1-.55*t)+.009),2))
        const veinR=174,veinG=210,veinB=102
        r=mix(r,veinR,midVein*.34)
        g=mix(g,veinG,midVein*.34)
        b=mix(b,veinB,midVein*.34)

        if(cfg.blush>0){
          const rim=ramp(.74,.99,anx)*ramp(.30,.90,t)*cfg.blush
          r=mix(r,176,rim*.42);g=mix(g,128,rim*.32);b=mix(b,64,rim*.36)
        }

        const shade=clamp(.90+.14*t+.04*anx-.05*anx*anx,.78,1.16)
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
  transmission:[.48,.82,.96,.36],roughness:{foliage:.72,wood:.78,accent:.28},
  forms:[
    {height:.90,reach:.68,canes:7,arch:.34,blossom:0,berry:.76,woodTint:[.54,.84,.28],airy:true},
    {height:1.30,reach:.92,canes:8,arch:.40,blossom:0,berry:.80,woodTint:[.52,.82,.27],airy:true},
    {height:1.68,reach:1.08,canes:9,arch:.44,blossom:0,berry:.68,woodTint:[.50,.78,.26],airy:true}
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

// Sculpt a single plump glossy translucent 3D ruby-red Vaccinium parvifolium berry:
//   - Small swollen proximal receptacle collar gripping the curved 3D pedicel tip
//   - Smooth slightly-oblate plump 3D ruby-red globe (zero drupelets, zero X-cards!)
//     with glossy translucent ruby-coral shading and subtle distal blossom dimple
//   - Recessed dark floral navel + persistent 5-point 3D calyx crown at the DISTAL
//     (blossom/bottom) end opposite the pedicel!
function sculptHuckleberry(surf,pedicelTip,hangDir,cfg={}){
  const {
    radius=.0086,wind=[0,0,0,0],lod=0,phase=0
  }=cfg
  const {a:down,u:right,v:fwd}=axisFrame(hangDir)
  const rSide=radius
  const rLong=radius*.94
  const center=plus(pedicelTip,down,rLong*.92)

  // 1. Small proximal pedicel collar / bractlet gripping the top of the berry
  if(lod===0){
    emitOvoid(surf,plus(pedicelTip,down,rLong*.04),down,rSide*.23,rLong*.11,6,2,SEPAL_UV,[.90,1.02,.72],wind)
  }

  // 2. Smooth plump translucent ruby-red 3D globe (with slight distal blossom dimple)
  const segs=lod===0?12:6
  const rings=lod===0?7:4
  const [bu0,bv0,bu1,bv1]=RUBY_BERRY_UV
  const sunHint=point(.62,.72,.48).normalize()

  const topPole=plus(center,down,-rLong*.96)
  const topIdx=surf.vertex(topPole,down.clone().negate(),mix(bu0,bu1,.5),bv1,[.88,.72,.70],wind)
  let prevStart=-1
  for(let j=1;j<rings;j++){
    const uRing=j/rings
    const phi=uRing*Math.PI
    const sp=Math.sin(phi),cp=Math.cos(phi)
    const dimple=uRing>.82?1-.12*ramp(.82,1,uRing):1
    const ringStart=surf.count
    for(let i=0;i<=segs;i++){
      const th=(i/segs)*TAU+phase
      const ct=Math.cos(th),st=Math.sin(th)
      const lobe5=1+.018*Math.cos(th*5)*sp
      const radial=right.clone().multiplyScalar(ct).addScaledVector(fwd,st)
      const q=center.clone()
        .addScaledVector(radial,rSide*sp*lobe5)
        .addScaledVector(down,-rLong*cp*dimple)
      const n=radial.clone().multiplyScalar(sp/Math.max(1e-4,rSide))
        .addScaledVector(down,-cp/Math.max(1e-4,rLong)).normalize()
      // Glossy translucent coral-ruby shading: warm backlit lower belly + crisp specular catch
      const nds=clamp(n.dot(sunHint))
      const spec=Math.pow(nds,7)*.34
      const belly=ramp(.32,.86,uRing)*.20
      const col=[
        clamp(.98+belly+spec,.78,1.32),
        clamp(.86+belly*.52+spec*.92,.64,1.22),
        clamp(.84+belly*.44+spec*.88,.62,1.18)
      ]
      const texV=mix(bv1,bv0,clamp(sp*.80+belly))
      surf.vertex(q,n,mix(bu0,bu1,i/segs),texV,col,wind)
      if(i){
        const b=surf.count-1
        if(j===1)surf.i.push(topIdx,b,b-1)
        else{const p=prevStart+i;surf.quad(p-1,p,b,b-1)}
      }
    }
    prevStart=ringStart
  }
  const botPole=plus(center,down,rLong*.82)
  const botIdx=surf.vertex(botPole,down,mix(bu0,bu1,.5),bv1,[.54,.36,.34],wind)
  for(let i=1;i<=segs;i++){
    const p=prevStart+i
    surf.i.push(p-1,p,botIdx)
  }

  // 3. Persistent 5-point 3D calyx crown at the DISTAL (blossom/bottom) end!
  const crownCenter=plus(center,down,rLong*.86)
  emitOvoid(surf,crownCenter,down,rSide*.25,rLong*.07,lod===0?6:5,2,SEPAL_UV,[.58,.48,.38],wind)

  if(lod===0){
    const [su0,sv0,su1,sv1]=SEPAL_UV
    for(let k=0;k<5;k++){
      const az=phase+k*(TAU/5)
      const radDir=right.clone().multiplyScalar(Math.cos(az)).addScaledVector(fwd,Math.sin(az)).normalize()
      const side=point().crossVectors(down,radDir).normalize()
      const tLen=rSide*.32
      const tWid=rSide*.23
      const basePt=plus(crownCenter,radDir,rSide*.20).addScaledVector(down,-rLong*.03)
      const toothPt=(t,sx)=>{
        const hw=tWid*.5*Math.max(.08,1-t*.90)
        const outD=tLen*(.22*t-.14*t*t)
        const dropD=tLen*(.84*t+.10*t*t)
        return plus(basePt,radDir,outD).addScaledVector(down,dropD).addScaledVector(side,sx*hw)
      }
      for(let j=0;j<=2;j++){
        const t=j/2
        for(let i=0;i<=1;i++){
          const sx=(i-.5)*2
          const q=toothPt(t,sx)
          const n=radDir.clone().multiplyScalar(.76).addScaledVector(down,.65).normalize()
          const col=blend([.84,1.00,.54],[.76,.50,.40],t)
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
  const woody=[.66*ageShift,.49*ageShift,.34*ageShift]
  const olive=[.52*ageShift,.84*ageShift,.28*ageShift]
  const fresh=[.64*ageShift,.96*ageShift,.33*ageShift]
  if(u<.30)return blend(woody,olive,ramp(.09,.30,u))
  return blend(olive,fresh,ramp(.30,.95,u))
}

function twigBarkColor(u,parentGreen=1){
  const base=[.56*parentGreen,.88*parentGreen,.29*parentGreen]
  const tip=[.68*parentGreen,.99*parentGreen,.35*parentGreen]
  return blend(base,tip,u)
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
    ?leafForms.map(f=>f.length>=7?[f[0],f[1],f[3],f[5],f[6]]:f)
    :activeForms

  const {height:H,reach,canes,arch,berry=.78}=form
  const wProf=species.wind
  const strip=species.barkStrip??3
  const joints=junctionStats()
  const space=new LeafSpace()

  const primaryCount=lod===0?canes:lod===1?Math.max(4,Math.round(canes*.56)):Math.max(3,Math.round(canes*.40))
  const lowCaneCount=lod===0?(variant===0?4:5):lod===1?2:1
  const caneSegs=lod===0?11:lod===1?7:5
  const caneSides=lod===0?7:lod===1?6:4
  const twigSides=lod===0?5:lod===1?4:3
  const heightLeafBoost=mix(.98,1.14,clamp((H-.88)/.80))

  // 1. Low gnarled basal rootstock burl + subtle surface root knuckles weaving
  //    at soil level between the splayed crooked cane bases (natural nurse-wood stool!).
  if(lod<2){
    const burlR=.024+H*.009
    helpers.barkTube(wood,
      [point(0,-.080,0),point(r(-.005,.005),-.030,r(-.005,.005)),point(r(-.006,.006),.002,r(-.006,.006)),point(0,.018,0)],
      [burlR*1.36,burlR*1.16,burlR*.88,burlR*.44],
      lod===0?7:5,strip,{
        cap:true,aspect:1.5,
        flute:(t,dir,a)=>1+.20*Math.cos(a*4+variant*1.3)+.10*Math.sin(a*3-variant),
        color:t=>[mix(.48,.62,t),mix(.36,.46,t),mix(.25,.32,t)],
        wind:()=>still
      })
    if(lod===0){
      for(let rk=0;rk<3;rk++){
        const raz=rk*(TAU/3)+r(-.4,.4)+.3
        const rLen=.085+H*.03
        const rPath=[
          point(Math.cos(raz)*burlR*.4,-.006,Math.sin(raz)*burlR*.4),
          point(Math.cos(raz)*rLen*.55+r(-.01,.01),.008+r(-.004,.005),Math.sin(raz)*rLen*.55+r(-.01,.01)),
          point(Math.cos(raz)*rLen,-.048,Math.sin(raz)*rLen)
        ]
        helpers.barkTube(wood,rPath,[.0095,.0075,.0045],5,strip,{
          cap:true,aspect:1.5,
          color:t=>[mix(.60,.44,t),mix(.44,.32,t),mix(.30,.22,t)],
          wind:()=>still
        })
      }
    }
  }

  let sampleFork=null
  let sampleBerryLeaf=null
  let sampleLeafPetiole=null
  let sampleBerryCalyx=null
  let berryCount=0
  const maxBerries=lod===0?(variant===0?24:variant===1?30:34):(variant===0?10:12)

  const pickLeafSlot=(u,isFresh)=>{
    const s=r()
    if(isFresh&&s<.52)return 1
    if(u>.74&&s<.44)return 1
    return s<.14?3:s<.34?2:s<.54?1:0
  }

  // Emit delicate alternating 2-ranked photographic oval leaves on real 3D green
  // petioles + selective underside-hanging 3D ruby berries along a zig-zag shoot.
  function populateShoot(path,radii,phase,hBase,nodes,cfg={}){
    const {
      isLateral=false,isSubTwig=false,isLow=false,
      allowBerries=true,leafScale=1,recordHero=false
    }=cfg
    const segs=path.length-1
    // Delicate small Vaccinium oval leaves (scaled clearly smaller than salmonberry's
    // 0.166m compound leaves, yet lush enough to build airy layered woodland tiers!)
    const baseLeafLen=(isSubTwig?.064:isLateral?.076:.080)*leafScale*heightLeafBoost
      *(lod===2?1.46:lod===1?1.22:1)
    const formsForShoot=isSubTwig?subForms:activeForms

    for(let n=0;n<nodes;n++){
      const isTerminal=n===nodes-1
      const uStart=isLateral||isSubTwig?.12:isLow?.14:.18
      const u=nodes===1?.65:(isTerminal?1:mix(uStart,.91,n/Math.max(1,nodes-2)))
      const fi=u*segs,si=Math.min(segs-1,Math.floor(fi)),fu=fi-si
      const p=path[si].clone().lerp(path[si+1],fu)
      const stemR=mix(radii[si],radii[si+1],fu)
      const tang=path[si+1].clone().sub(path[si]).normalize()
      const side=point(-tang.z,0,tang.x)
      if(side.lengthSq()<1e-5)side.set(1,0,0)
      side.normalize()
      const hNorm=clamp(hBase+u*(1-hBase))
      const baseW=p.y<=.01?still:helpers.windTuple(wProf,hNorm,clamp(u*.72),0,phase)

      // Feathery alternating 2-ranked leaf spray (paired on lateral/low shoots at L0 for lush tiered fullness!)
      const sides=isTerminal
        ?[0]
        :(lod===0&&(isLateral||isLow||u>.45)?[-1,1]:[(n%2)?1:-1])

      let lastLeafInfo=null
      for(const sgn of sides){
        // Flattened feathery horizontal leaf spray characteristic of Vaccinium parvifolium
        const leafDir=sgn===0
          ?tang.clone().multiplyScalar(.90).addScaledVector(UP,.14).normalize()
          :tang.clone().multiplyScalar(.44)
            .addScaledVector(side,sgn*.88)
            .addScaledVector(UP,isLow?.22:mix(.16,.02,u)+r(-.09,.11)).normalize()
        const {along,across,normal}=helpers.sprayFrame(leafDir,UP)
        const rawSize=baseLeafLen*mix(1.14,.78,u)*r(.86,1.16)
        const placed=lod===0
          ?space.sprout(p,{dir:along,across,face:normal,size:rawSize,curl:-.11,width:.38})
          :{dir:along,across,face:normal,size:rawSize,reach:.14}

        const petLen=Math.max(stemR*1.6,placed.size*(lod===0?clamp(placed.reach,.10,.22):.14))
        const stalkRoot=isTerminal?plus(p,tang,-Math.min(.004,stemR*1.2)):p
        const leafBase=plus(p,placed.dir,petLen)
        if(lod<2){
          helpers.emitStalk(wood,stalkRoot,leafBase,Math.max(.0012,stemR*.48),.00082,strip,[.62,.90,.34],baseW,baseW)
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
        lastLeafInfo={node:p.clone(),leafBase:leafBase.clone(),dir:placed.dir.clone(),across:placed.across.clone(),face:placed.face.clone(),size:placed.size}
      }

      // Single plump glossy translucent 3D ruby berry hanging individually from twig UNDERSIDE!
      const canBear=accent&&allowBerries&&!isTerminal&&n>=1&&n<=nodes-2&&p.y>.18&&berryCount<maxBerries
      const forceHero=recordHero&&!sampleBerryLeaf&&n===2
      const berryChance=berry*(isLateral?(lod===0?.24:.18):(lod===0?.12:.10))
      if(canBear&&(forceHero||r()<berryChance)){
        berryCount++
        const radialOut=point(p.x,0,p.z)
        if(radialOut.lengthSq()<1e-4)radialOut.copy(side)
        else radialOut.normalize()
        const outDir=radialOut.clone().multiplyScalar(.76).addScaledVector(side,((n%2)?1:-1)*.38).normalize()
        // Graceful slender curved 3D pedicel arching outward & downward from twig underside
        const pedLen=.024*r(.90,1.15)
        const pCtrl=plus(p,outDir,pedLen*.56).addScaledVector(UP,-pedLen*.14)
        const bTop=plus(p,outDir,pedLen*.76).addScaledVector(UP,-pedLen*.92)
        const hangDir=point(outDir.x*.10,-.99,outDir.z*.10).normalize()
        helpers.emitCurvedPedicel(wood,p,pCtrl,bTop,.0011,.00082,strip,[.56,.80,.28],baseW)
        const bRad=.0086*r(.92,1.10)
        sculptHuckleberry(accent,bTop,hangDir,{radius:bRad,wind:baseW,lod,phase:r(0,TAU)})

        // Record crisp unobstructed macro cameras on outer-facing hero fruiting twigs!
        const distFromAxis=Math.hypot(p.x,p.z)
        if(lod===0&&isLateral&&!sampleBerryLeaf&&n>=2&&distFromAxis>reach*.35&&lastLeafInfo){
          const bCenter=plus(bTop,hangDir,bRad*.92)
          const focus=bCenter.clone().lerp(lastLeafInfo.leafBase,.28)
          const viewDir=radialOut.clone().multiplyScalar(.92).addScaledVector(UP,-.20).addScaledVector(side,.18).normalize()
          sampleBerryLeaf={
            name:'berry-and-leaf',
            point:focus.toArray(),
            eye:plus(focus,viewDir,.108).toArray(),
            width:.105,fov:34
          }
        }else if(lod===0&&isLateral&&!sampleBerryCalyx&&sampleBerryLeaf&&n>=2&&u>.56&&distFromAxis>reach*.48){
          const bCenter=plus(bTop,hangDir,bRad*.96)
          // Unobstructed outer low-3/4 view showcasing smooth ruby globe, curved 3D pedicel & distal 5-point calyx crown!
          const viewDir=radialOut.clone().multiplyScalar(.90).addScaledVector(UP,-.38).addScaledVector(side,.16).normalize()
          sampleBerryCalyx={
            name:'berry-calyx',
            point:bCenter.toArray(),
            eye:plus(bCenter,viewDir,.072).toArray(),
            width:.068,fov:32
          }
        }
      }

      if(lod===0&&isLateral&&!sampleLeafPetiole&&n===Math.min(nodes-2,4)&&u>.55&&lastLeafInfo){
        const leafMid=plus(lastLeafInfo.leafBase,lastLeafInfo.dir,lastLeafInfo.size*.42)
        const viewDir=lastLeafInfo.face.clone().multiplyScalar(.84)
          .addScaledVector(lastLeafInfo.across,.30)
          .addScaledVector(lastLeafInfo.dir,-.18).normalize()
        sampleLeafPetiole={
          name:'leaf-and-petiole',
          point:leafMid.toArray(),
          eye:plus(leafMid,viewDir,lastLeafInfo.size*1.85).toArray(),
          width:lastLeafInfo.size*1.7,fov:34
        }
      }
    }
  }

  // 2. Grow slender, angular green-olive zig-zagging primary canes + low skirt canes
  const totalCanes=primaryCount+lowCaneCount
  for(let c=0;c<totalCanes;c++){
    const isLow=c>=primaryCount
    const isInner=!isLow&&c<2
    const az=isLow
      ?(c-primaryCount)*(TAU/Math.max(1,lowCaneCount))+r(-.36,.36)+.42
      :isInner
        ?c*Math.PI+r(-.55,.55)+.35
        :(c-2)*(TAU/Math.max(1,primaryCount-2))+r(-.30,.30)
    const cH=isLow?H*r(.26,.50):isInner?H*r(.76,.98):H*r(.68,1.08)
    const cR=isLow?reach*r(.56,.88):isInner?reach*r(.26,.48):reach*r(.72,1.12)
    const dx=Math.cos(az),dz=Math.sin(az)
    const sideX=-dz,sideZ=dx
    const cPhase=r(.05,.95)
    const segs=isLow?Math.max(5,caneSegs-3):caneSegs

    // Natural crooked multi-stem stool emergence: wider organic footprint with
    // distinct gnarled basal splay and curved lower knees (never a tight V-bundle of straight sticks!)
    const rootOff=isInner?r(.022,.050):isLow?r(.048,.105):r(.036,.088)
    const bx=dx*rootOff,bz=dz*rootOff
    const crookSign=(c%2?1:-1)*r(.032,.068)
    const outKick=isLow?r(.055,.095):r(.024,.056)
    const caneR0=isLow?(.0052+.0016*H):(.0072+.0032*cH)
    const cPath=[],cRad=[]
    let drift=r(-.04,.04)
    for(let s=0;s<=segs;s++){
      const u=s/segs
      // Smooth crooked splay near ground (low knees bending outward then sweeping up into airy fountain arcs!)
      const out=cR*Math.pow(u,isLow?.72:.90)+outKick*Math.sin(clamp(u/.42)*Math.PI)
      const archArc=Math.sin(u*Math.PI*(.48+arch*.32))/Math.max(.32,Math.sin(Math.PI*(.48+arch*.32)))
      const rise=s===0?-.075:Math.max(.022,cH*archArc)
      const basalCrook=crookSign*Math.sin(clamp(u/.40)*Math.PI)
      drift+=r(-.024,.024)*(1-u*.35)
      const zigzag=s<=1||lod===2?0:((s%2?1:-1)*(.018+.024*u)*cR+drift*cR*Math.sin(u*Math.PI))
      const yKink=s<=1||lod===2?0:r(-.015,.015)*cH*Math.sin(u*Math.PI)
      cPath.push(point(
        bx+dx*out+sideX*(basalCrook+zigzag),
        rise+yKink,
        bz+dz*out+sideZ*(basalCrook+zigzag)
      ))
      const flare=s===0?1.48:s===1?1.20:1
      const nodeSwell=lod<2&&s>1&&s<segs?1.05:1
      cRad.push(Math.max(.0016,caneR0*Math.pow(1-u*.80,.82)*flare*nodeSwell))
    }
    for(let s=1;s<cPath.length;s++)space.path([cPath[s-1],cPath[s]],cRad[s-1]*1.4)

    const ageShift=r(.92,1.08)
    const caneSocket=helpers.growWoodStem(wood,cPath,cRad,isLow?twigSides:caneSides,strip,{
      cap:true,aspect:1.7,
      // Subtle 4-angled stem fluting on green upper cane, organic woody flare at brown collar
      flute:(t,dir,a)=>{
        const baseGnarl=.12*(1-ramp(0,.24,t))*Math.cos(a*4+c)
        const greenAngles=.10*ramp(.24,.48,t)*Math.cos(a*4+c*1.7)
        return 1+baseGnarl+greenAngles
      },
      color:u=>caneBarkColor(u,ageShift),
      wind:(u,p)=>u<=.08||p.y<=.01?still:helpers.windTuple(wProf,u,u*.72,0,cPhase)
    },{support:lod<2,report:joints})

    // 3. Collared airy zig-zagging lateral twigs (Order 1 + fine Order-2 twiglets)
    const forks=isLow?(lod===0?4:lod===1?2:1):(lod===0?5:lod===1?3:2)
    for(let fk=0;fk<forks;fk++){
      const fu=mix(isLow?.18:.15,.85,fk/Math.max(1,forks-1))
      const fi=fu*segs,si=Math.min(segs-1,Math.floor(fi)),ff=fi-si
      const origin=cPath[si].clone().lerp(cPath[si+1],ff)
      const parentR=mix(cRad[si],cRad[si+1],ff)
      const parentTang=cPath[si+1].clone().sub(cPath[si]).normalize()
      const sideSign=(fk+c)%2?1:-1
      const fAz=az+sideSign*r(.48,1.14)
      const fLen=cR*(isLow?r(.36,.56):r(.38,.64))*(1-.22*fu)
      const fRise=cH*(isLow?r(.05,.15):r(.08,.22))*(1-.35*fu)
      const fSegs=lod===0?5:lod===1?3:2
      const fPath=[],fRad=[]
      // Strictly keep child start radius well inside parent inscribed room (0 oldOverhangs at every LOD!)
      const fR0=Math.max(.0015,parentR*(lod===0?.46:.40))
      const fdx=Math.cos(fAz),fdz=Math.sin(fAz),fsx=-fdz,fsz=fdx

      for(let s=0;s<=fSegs;s++){
        const u=s/fSegs
        // Crisp green zig-zagging lateral twig nodes fanning in horizontal feathery shelves!
        const zig=s===0||lod===2?0:((s%2?1:-1)*.048*fLen*Math.sin(u*Math.PI*.85+.25))
        const rise=fRise*(u*.92-.34*u*u)
        fPath.push(point(
          origin.x+fdx*fLen*u+fsx*zig,
          Math.max(.05,origin.y+rise),
          origin.z+fdz*fLen*u+fsz*zig
        ))
        fRad.push(Math.max(.00095,fR0*Math.pow(1-u*.74,.82)))
      }
      for(let s=1;s<fPath.length;s++)space.path([fPath[s-1],fPath[s]],fRad[s-1]*1.4)

      const latSocket=helpers.growWoodStem(wood,fPath,fRad,twigSides,strip,{
        cap:true,aspect:1.7,
        flute:(t,dir,a)=>1+.09*Math.cos(a*4+fk),
        color:u=>twigBarkColor(u,ageShift),
        wind:u=>helpers.windTuple(wProf,clamp(fu+u*(1-fu)),clamp(fu*.72+u*.24),0,cPhase)
      },{parent:lod<2?caneSocket:null,detail:lod===0,support:lod===0&&!isLow&&fLen>.22,report:lod<2?joints:null})

      // Side-profile bareWood camera strictly perpendicular to BOTH parent cane and lateral twig!
      if(!sampleFork&&!isLow&&c===2&&fk===2){
        const latDir=fPath[1].clone().sub(fPath[0]).normalize()
        let camDir=point().crossVectors(parentTang,latDir)
        if(camDir.lengthSq()<1e-4)camDir=point(-fdz,0,fdx)
        camDir.normalize()
        // Keep camera on the outward side of the shrub for cleanest framing
        if(camDir.x*origin.x+camDir.z*origin.z<0)camDir.negate()
        const focusPt=plus(origin,latDir,parentR*1.4)
        sampleFork={
          name:'cane-fork',
          point:focusPt.toArray(),
          eye:plus(focusPt,camDir,.145).addScaledVector(UP,.018).toArray(),
          width:.14,fov:34,bareWood:true
        }
      }

      // Fine collared Order-2 zig-zag twiglets off longer primary laterals (LOD 0)
      if(lod===0&&latSocket&&fLen>.22){
        const subCount=fk<=3?2:1
        for(let st=0;st<subCount;st++){
          const su=subCount===1?.50:mix(.32,.66,st)
          const sfi=su*fSegs,ssi=Math.min(fSegs-1,Math.floor(sfi)),sff=sfi-ssi
          const sOrig=fPath[ssi].clone().lerp(fPath[ssi+1],sff)
          const sParentR=mix(fRad[ssi],fRad[ssi+1],sff)
          const sAz=fAz+(st%2?1:-1)*r(.52,.94)
          const sLen=fLen*r(.38,.56)
          const sdx=Math.cos(sAz),sdz=Math.sin(sAz),ssx=-sdz,ssz=sdx
          const sPath=[
            sOrig,
            point(sOrig.x+sdx*sLen*.36+ssx*.012,sOrig.y+sLen*.10,sOrig.z+sdz*sLen*.36+ssz*.012),
            point(sOrig.x+sdx*sLen*.72-ssx*.012,sOrig.y+sLen*.14,sOrig.z+sdz*sLen*.72-ssz*.012),
            point(sOrig.x+sdx*sLen,sOrig.y+sLen*.11,sOrig.z+sdz*sLen)
          ]
          const sR0=Math.max(.0010,sParentR*.44)
          const sRad=[sR0,sR0*.78,sR0*.60,Math.max(.0008,sR0*.44)]
          for(let s=1;s<sPath.length;s++)space.path([sPath[s-1],sPath[s]],sRad[s-1]*1.3)
          helpers.growWoodStem(wood,sPath,sRad,4,strip,{
            cap:true,aspect:1.7,
            color:u=>twigBarkColor(mix(.35,1,u),ageShift),
            wind:u=>helpers.windTuple(wProf,clamp(fu+su*(1-fu)),clamp(fu*.72+su*.22+u*.06),0,cPhase)
          },{parent:latSocket,detail:false,report:joints})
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

    // Clothe the primary cane itself (especially low skirt canes & mid-upper arching canes)
    populateShoot(cPath,cRad,cPhase,0,lod===0?(isLow?8:7):lod===1?4:3,{
      isLateral:false,isLow,allowBerries:!isLow,leafScale:isLow?1.04:.96
    })
  }

  // Record 3 targeted close-up cameras per variant (macro-inspect renders inspect.slice(0, 3)):
  //   v0: [cane-fork (bareWood), berry-and-leaf (3D ruby berry + pedicel + leaf/petiole), stool-base (bareWood)]
  //   v1/v2: [cane-fork (bareWood), leaf-and-petiole (photographic cuticle + 3D petiole), berry-calyx (3D ruby berry + distal 5-pt calyx)]
  const stoolCam={
    name:'stool-base',
    point:[0,.07,0],
    eye:[.36,.15,.36],
    width:.38,fov:36,bareWood:true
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
