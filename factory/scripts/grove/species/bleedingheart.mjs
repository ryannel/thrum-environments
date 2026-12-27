// Pacific bleeding heart (Dicentra formosa) — AAA woodland wildflower forb module.
// Dedicated 512x512 POT photographic cutout atlas compiled strictly from MIT
// macro botanical scans (lupine, willow, salal, flush, patina, wax):
//   - Cells 0,1,2 (256x256 each, 2x supersampled from 512x512 with Lanczos3):
//     3 genuinely distinct, finely dissected, feathery bipinnatifid glaucous
//     blue-green Dicentra formosa compound leaf divisions assembled directly
//     from UNWARPED real photographed leaflet cutouts (lupine.png right-half
//     smooth cuneate leaflet, willow.png, salal/flush/patina) with luminance-
//     preserving glaucous blue-green color grading & subtle waxy bloom from
//     wax.png (zero polar contour ripples, zero synthetic vector cutouts).
//   - Cell 3 (256x256): 4 seamless, un-mirrored opaque (alpha=255) photographic
//     3D floral organ fabrics derived from MIT lupine.png and wax.png (silky
//     veined rosy-pink outer heart petals, luminous pearl-blush inner petal drop
//     with rose-crimson crest/tip, deep rosy-magenta buds, and rose-sage sepals).
// True 3D sculpted botanical anatomy:
//   - Organic multi-ring horizontal-creeping fleshy basal rhizome crown rooted
//     below y = 0 (_WIND = still) with sinuous fibrous rootlets & crown scales
//   - Billowing, asymmetric 3D feathery blue-green basal mound of ternate
//     compound leaves on smoothly curved 3D petioles and petiolules
//   - Slender, silky-smooth arching leafless rose-tinted 3D scapes rising above
//     the foliage mound
//   - Graceful wide-arc cubic-Bezier 3D pedicels with non-overlapping 3D blossom
//     spacing and paired miniature calyx sepals cradling sculpted 3D pendant
//     heart corollas (plump rounded outer heart pouches with spoon-rounded
//     recurved petal tips and articulated keeled pearl-blush inner petal drop
//     with paired dorsal wings) plus nodding apical 3D buds (zero X-cards).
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
// Shifts warm yellow-green photographic leaf scans into authentic Pacific
// bleeding heart (Dicentra formosa) misty glaucous blue-green while keeping
// 100% of the crisp reticulate venation, pale midribs, cuticle pores, and
// natural weathering flecks intact!
function gradeGlaucous(r,g,b,waxR,waxG,waxB,cfg){
  // Preserve natural warm-brown rust patina spots (where red > green * 0.96)
  const isPatina=clamp((r-g*.92)/32,0,1)
  // Channel-mix into authentic cool misty blue-green (R muted, G crisp, B lifted into sea-teal!)
  let gr=r*cfg.rGain+b*.08
  let gg=g*cfg.gGain+b*.06
  let gb=mix(b,g*cfg.bFromG,cfg.bShift)*cfg.bGain
  // Subtle powdery glaucous waxy cuticle bloom from MIT wax.png (12-18%)
  const waxLum=(waxR*.30+waxG*.58+waxB*.12)/255
  const bloom=cfg.waxMix*(.74+.52*waxLum)
  gr=mix(gr,waxR*.55+cfg.bloomRgb[0]*.45,bloom)
  gg=mix(gg,waxG*.55+cfg.bloomRgb[1]*.45,bloom)
  gb=mix(gb,waxB*.58+cfg.bloomRgb[2]*.42,bloom)
  // Keep authentic subtle rust spots visible on aged patina stage
  if(isPatina>0&&cfg.keepPatina>0){
    const kp=isPatina*cfg.keepPatina
    gr=mix(gr,r*.92,kp);gg=mix(gg,g*.86,kp);gb=mix(gb,b*.82,kp)
  }
  return [gr,gg,gb]
}

// Stamp ONE UNWARPED real photographed botanical leaflet cutout (preserving its
// real alpha silhouette, smooth botanical margin, pale midrib, and branching
// reticulate venation!) onto a supersampled RGBA canvas at (bx, by) oriented
// along `ang` (0 = straight up, + = right, - = left) with length `len` and width `wid`.
function stampPhotoLeaflet(dst,S,src,sw,sh,wax,wW,cfg,spec){
  const {bx,by,ang,len,wid,flipX=1,shade=1,tipRound=0}=spec
  const ca=Math.cos(ang),sa=Math.sin(ang)
  // Tight pixel bounding box around the affine-transformed leaflet
  const margin=Math.max(len,wid)*1.12
  const x0=Math.max(4,Math.floor((bx-margin)*S))
  const x1=Math.min(S-5,Math.ceil((bx+margin)*S))
  const y0=Math.max(4,Math.floor((by-margin)*S))
  const y1=Math.min(S-5,Math.ceil((by+margin)*S))

  for(let py=y0;py<=y1;py++){
    const v=(py+.5)/S
    for(let px=x0;px<=x1;px++){
      const u=(px+.5)/S
      const dx=u-bx,dy=by-v // +y is upward in image space
      const along=dx*sa+dy*ca
      const across=dx*ca-dy*sa
      if(along<-len*.05||along>len*1.02)continue
      if(Math.abs(across)>wid*.62)continue

      // Map strictly linearly (unwarped affine!) into the real photographed leaflet!
      const t=along/len // 0 = leaflet base, 1 = leaflet tip
      const sx=.5+(across/wid)*flipX
      if(sx<.01||sx>.99)continue
      // Source image has tip at top (sv=0.02) and base at bottom (sv=0.98)
      const sv=clamp(1-t,.01,.99)
      const [sr,sg,sb,saPx]=sampleRGBA(src,sw,sh,sx,sv,4)
      if(saPx<12)continue

      // Optional gentle blunt-acute tip rounding (Dicentra lobes are slightly more
      // softly rounded at the apex than sharp willow tips)
      let a=saPx/255
      if(tipRound>0&&t>.84){
        const rt=(t-.84)/.16
        const capW=.5*Math.sqrt(Math.max(0,1-rt*rt*tipRound))
        const edge=(capW-Math.abs(across/wid))*wid*S
        if(edge<-1)continue
        a*=clamp((edge+1)/2)
      }
      if(a<.03)continue

      const [wr,wg,wb]=sampleRGBA(wax,wW,wW,(u*1.6+cfg.waxOff)%1,(v*1.6+cfg.waxOff*.7)%1,3)
      const [cr,cg,cb]=gradeGlaucous(sr,sg,sb,wr,wg,wb,cfg)
      // Gentle natural depth shading: slightly deeper near base sinus, brighter toward crown
      const shVal=shade*(.90+.14*clamp(t,0,1))
      const rCol=cr*shVal,gCol=cg*shVal,bCol=cb*shVal

      const o=(py*S+px)*4
      const dstA=dst[o+3]/255
      const outA=a+dstA*(1-a)
      if(outA<=1e-4)continue
      dst[o]=byte((rCol*a+dst[o]*dstA*(1-a))/outA)
      dst[o+1]=byte((gCol*a+dst[o+1]*dstA*(1-a))/outA)
      dst[o+2]=byte((bCol*a+dst[o+2]*dstA*(1-a))/outA)
      dst[o+3]=byte(outA*255)
    }
  }
}

// Draw a slender, organically shaded herbaceous rachis / veinlet textured from
// real photographed wax + willow petiole cuticle connecting every pinna cleanly.
function stampPhotoRachis(dst,S,pts,r0,r1,wax,wW,cfg){
  for(let s=0;s<pts.length-1;s++){
    const [x0,y0]=pts[s],[x1,y1]=pts[s+1]
    const steps=Math.max(12,Math.ceil(Math.hypot((x1-x0)*S,(y1-y0)*S)*1.5))
    for(let k=0;k<=steps;k++){
      const f=k/steps,t=(s+f)/(pts.length-1)
      const cx=(x0+(x1-x0)*f)*S,cy=(y0+(y1-y0)*f)*S
      const rad=mix(r0,r1,t)*S
      const pxLo=Math.max(2,Math.floor(cx-rad-1.5)),pxHi=Math.min(S-3,Math.ceil(cx+rad+1.5))
      const pyLo=Math.max(2,Math.floor(cy-rad-1.5)),pyHi=Math.min(S-3,Math.ceil(cy+rad+1.5))
      for(let py=pyLo;py<=pyHi;py++)for(let px=pxLo;px<=pxHi;px++){
        const d=Math.hypot(px+.5-cx,py+.5-cy)
        if(d>rad+1.2)continue
        const a=clamp((rad+1.2-d)/1.8)
        if(a<.03)continue
        const u=(px+.5)/S,v=(py+.5)/S
        const [wr,wg,wb]=sampleRGBA(wax,wW,wW,(u*2.4+cfg.waxOff)%1,(v*2.0)%1,3)
        const cyl=.76+.30*clamp(1-d/(rad+.6))
        const rCol=mix(wr*.55,cfg.stemRgb[0],.55)*cyl
        const gCol=mix(wg*.62,cfg.stemRgb[1],.55)*cyl
        const bCol=mix(wb*.60,cfg.stemRgb[2],.55)*cyl
        const o=(py*S+px)*4
        const dstA=dst[o+3]/255
        const outA=a+dstA*(1-a)
        dst[o]=byte((rCol*a+dst[o]*dstA*(1-a))/outA)
        dst[o+1]=byte((gCol*a+dst[o+1]*dstA*(1-a))/outA)
        dst[o+2]=byte((bCol*a+dst[o+2]*dstA*(1-a))/outA)
        dst[o+3]=byte(outA*255)
      }
    }
  }
}

// Crop a real photographed transparent leaf scan tightly to its opaque blade
// (excluding any bare petiole below the lamina) so every stamped leaflet is
// 100% real photographed lamina with razor-sharp reticulate venation!
async function loadCroppedPhotoLeaflet(file,cropRect,outW,outH){
  let img=sharp(join(mitSources,file))
  if(cropRect)img=img.extract(cropRect)
  const raw=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {data,info:{width,height}}=raw
  // Find tight opaque bounds & trim bare woody petiole at bottom (keep width > 18% of max)
  let maxW=0
  const rowW=new Int32Array(height)
  let minX=width,maxX=0
  for(let y=0;y<height;y++){
    let l=width,r=-1
    for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>127){if(x<l)l=x;r=x}
    if(r>=l){
      rowW[y]=r-l+1
      if(rowW[y]>maxW)maxW=rowW[y]
      if(l<minX)minX=l
      if(r>maxX)maxX=r
    }
  }
  let minY=0,maxY=height-1
  for(let y=0;y<height;y++)if(rowW[y]>2){minY=y;break}
  for(let y=height-1;y>=0;y--)if(rowW[y]>maxW*.16){maxY=y;break}
  const pad=2
  const left=Math.max(0,minX-pad),top=Math.max(0,minY-pad)
  const cw=Math.min(width-left,maxX-minX+1+pad*2)
  const ch=Math.min(height-top,maxY-minY+1+pad*2)
  const cropped=await sharp(data,{raw:{width,height,channels:4}})
    .extract({left,top,width:cw,height:ch})
    .resize(outW,outH,{fit:'fill',kernel:'lanczos3'})
    .ensureAlpha().raw().toBuffer()
  return {data:cropped,w:outW,h:outH}
}

// Compile dedicated 512x512 POT photographic cutout atlas strictly from MIT sources:
//   - Cells 0,1,2 (256x256 each, rendered at 2x 512x512 and Lanczos3 downsampled):
//     3 genuinely distinct feathery, finely dissected bipinnatifid glaucous blue-green
//     Dicentra formosa leaf divisions built by compositing UNWARPED real photographed
//     leaflets (lupine.png leaflet, willow.png, salal.png, flush.png, patina.png)
//     with luminance-preserving glaucous blue-green grading + waxy bloom (wax.png).
//   - Cell 3 (256x256): 4 seamless un-mirrored 128x128 photographic floral fabrics
//     derived from MIT lupine.png (translucent veined petal) + wax.png.
async function compileBleedingHeartAtlas(outFile){
  const W=512,cell=256,SS=512
  const out=Buffer.alloc(W*W*4)

  const lupineMeta=await sharp(join(mitSources,'lupine.png')).metadata()
  const lw=lupineMeta.width,lh=lupineMeta.height

  // Load real photographed individual leaflets (unwarped, cropped cleanly above petioles!)
  const [lupLeaf,willowLeaf,salalLeaf,flushLeaf,patinaLeaf,waxRaw,petalRaw]=await Promise.all([
    // Right half of lupine.png (strictly >= 0.60*lw so zero sliver of left petal enters!):
    loadCroppedPhotoLeaflet('lupine.png',{left:Math.round(lw*.60),top:0,width:lw-Math.round(lw*.60),height:lh},192,384),
    // willow.png: lance-ovate photographic leaflet with crisp pale midrib & arching secondary veins!
    loadCroppedPhotoLeaflet('willow.png',null,224,384),
    // salal/flush/patina: rich reticulate venation + natural patina speckles!
    loadCroppedPhotoLeaflet('salal.png',null,256,320),
    loadCroppedPhotoLeaflet('flush.png',null,256,320),
    loadCroppedPhotoLeaflet('patina.png',null,256,320),
    sharp(join(mitSources,'wax.png')).resize(256,256,{fit:'cover'}).removeAlpha().raw().toBuffer(),
    // Clean evenly-veined interior petal patch from lupine.png left half (zero backdrop edge, zero eye blotch!)
    sharp(join(mitSources,'lupine.png'))
      .extract({left:Math.round(lw*.10),top:Math.round(lh*.32),width:Math.round(lw*.16),height:Math.round(lh*.26)})
      .resize(128,128,{fit:'cover'}).removeAlpha().raw().toBuffer()
  ])

  // Three genuinely distinct glaucous blue-green feathery Dicentra formosa leaf divisions:
  //   0: Mature lush feathery glaucous blue-green division (cool misty sea-teal sage)
  //   1: Fresh young spring-flush airy narrower division (brighter silvery seafoam blue-green)
  //   2: Aged weathered broader division (deeper cool slate blue-teal with natural patina spots)
  const stageConfigs=[
    {
      name:'mature',primary:lupLeaf,secondary:willowLeaf,accent:salalLeaf,
      rGain:.56,gGain:1.00,bFromG:.88,bShift:.76,bGain:1.02,
      waxMix:.18,waxOff:.11,bloomRgb:[88,154,144],stemRgb:[104,154,140],keepPatina:.35,
      bend:.010,pinnae:[
        // Lower pair: wide feathery 3-parted compound pinnae fanning cleanly off central rachis
        {y:.73,side:-1,ang:-1.06,len:.36,sub:[
          {f:.18,da:-.54,l:.22,w:.095,src:'sec',sh:.94},{f:.26,da:.52,l:.23,w:.098,src:'pri',sh:.98},
          {f:.48,da:-.46,l:.20,w:.090,src:'pri',sh:.99},{f:.54,da:.44,l:.19,w:.088,src:'sec',sh:1.01},
          {f:.66,da:0,l:.21,w:.095,src:'pri',sh:1.03}
        ]},
        {y:.70,side:1,ang:1.02,len:.35,sub:[
          {f:.20,da:.52,l:.21,w:.094,src:'sec',sh:.95},{f:.28,da:-.50,l:.22,w:.096,src:'pri',sh:.98},
          {f:.50,da:.44,l:.19,w:.088,src:'pri',sh:1.00},{f:.56,da:-.42,l:.18,w:.086,src:'sec',sh:1.02},
          {f:.68,da:0,l:.20,w:.092,src:'pri',sh:1.04}
        ]},
        // Middle pair: spreading 3-cleft ferny lateral pinnae
        {y:.51,side:-1,ang:-.76,len:.27,sub:[
          {f:.22,da:-.48,l:.19,w:.088,src:'pri',sh:.97},{f:.32,da:.46,l:.18,w:.086,src:'sec',sh:1.00},
          {f:.58,da:0,l:.21,w:.096,src:'pri',sh:1.03}
        ]},
        {y:.48,side:1,ang:.72,len:.26,sub:[
          {f:.24,da:.46,l:.18,w:.086,src:'pri',sh:.97},{f:.34,da:-.45,l:.18,w:.085,src:'sec',sh:1.01},
          {f:.60,da:0,l:.20,w:.094,src:'pri',sh:1.03}
        ]},
        // Upper pair: delicate ascending cleft lobes framing the terminal apex
        {y:.34,side:-1,ang:-.48,len:.16,sub:[
          {f:.20,da:-.36,l:.14,w:.074,src:'pri',sh:1.00},{f:.42,da:0,l:.17,w:.084,src:'sec',sh:1.04}
        ]},
        {y:.32,side:1,ang:.45,len:.15,sub:[
          {f:.22,da:.34,l:.13,w:.072,src:'pri',sh:1.00},{f:.44,da:0,l:.16,w:.082,src:'sec',sh:1.04}
        ]}
      ],
      apex:[
        {dx:-.012,dy:.31,ang:-.36,l:.19,w:.088,src:'pri',sh:1.01},
        {dx:.012,dy:.30,ang:.34,l:.18,w:.086,src:'sec',sh:1.02},
        {dx:.0,dy:.29,ang:.02,l:.23,w:.102,src:'pri',sh:1.05}
      ]
    },
    {
      name:'flush',primary:lupLeaf,secondary:flushLeaf,accent:willowLeaf,
      rGain:.62,gGain:1.08,bFromG:.84,bShift:.70,bGain:1.02,
      waxMix:.15,waxOff:.37,bloomRgb:[104,168,148],stemRgb:[114,164,142],keepPatina:.20,
      bend:-.014,pinnae:[
        {y:.71,side:-1,ang:-.94,len:.33,sub:[
          {f:.20,da:-.48,l:.20,w:.086,src:'pri',sh:.95},{f:.30,da:.46,l:.21,w:.088,src:'acc',sh:.99},
          {f:.54,da:-.40,l:.18,w:.082,src:'pri',sh:1.01},{f:.68,da:0,l:.20,w:.088,src:'pri',sh:1.04}
        ]},
        {y:.68,side:1,ang:.98,len:.34,sub:[
          {f:.18,da:.50,l:.20,w:.086,src:'pri',sh:.95},{f:.28,da:-.48,l:.21,w:.088,src:'acc',sh:.99},
          {f:.52,da:.42,l:.18,w:.082,src:'pri',sh:1.01},{f:.66,da:0,l:.20,w:.088,src:'pri',sh:1.04}
        ]},
        {y:.48,side:-1,ang:-.66,len:.25,sub:[
          {f:.22,da:-.44,l:.17,w:.080,src:'pri',sh:.99},{f:.36,da:.42,l:.17,w:.080,src:'acc',sh:1.01},
          {f:.60,da:0,l:.19,w:.088,src:'pri',sh:1.04}
        ]},
        {y:.45,side:1,ang:.68,len:.25,sub:[
          {f:.24,da:.44,l:.17,w:.080,src:'pri',sh:.99},{f:.38,da:-.42,l:.17,w:.078,src:'acc',sh:1.01},
          {f:.62,da:0,l:.19,w:.088,src:'pri',sh:1.04}
        ]},
        {y:.31,side:-1,ang:-.42,len:.14,sub:[{f:.36,da:0,l:.16,w:.078,src:'pri',sh:1.03}]},
        {y:.29,side:1,ang:.44,len:.14,sub:[{f:.38,da:0,l:.16,w:.078,src:'acc',sh:1.03}]}
      ],
      apex:[
        {dx:-.010,dy:.28,ang:-.32,l:.17,w:.080,src:'pri',sh:1.02},
        {dx:.010,dy:.27,ang:.30,l:.17,w:.078,src:'acc',sh:1.03},
        {dx:-.004,dy:.26,ang:-.04,l:.22,w:.092,src:'pri',sh:1.06}
      ]
    },
    {
      name:'patina',primary:willowLeaf,secondary:patinaLeaf,accent:lupLeaf,
      rGain:.52,gGain:.94,bFromG:.92,bShift:.80,bGain:1.03,
      waxMix:.20,waxOff:.63,bloomRgb:[74,136,134],stemRgb:[92,140,134],keepPatina:.75,
      bend:.012,pinnae:[
        {y:.75,side:-1,ang:-1.12,len:.37,sub:[
          {f:.18,da:-.54,l:.22,w:.098,src:'acc',sh:.93},{f:.28,da:.50,l:.22,w:.100,src:'pri',sh:.97},
          {f:.50,da:-.44,l:.20,w:.092,src:'sec',sh:.99},{f:.56,da:.44,l:.19,w:.090,src:'acc',sh:1.00},
          {f:.68,da:0,l:.21,w:.098,src:'pri',sh:1.02}
        ]},
        {y:.72,side:1,ang:1.06,len:.36,sub:[
          {f:.20,da:.52,l:.22,w:.096,src:'acc',sh:.94},{f:.30,da:-.48,l:.22,w:.098,src:'pri',sh:.97},
          {f:.52,da:.42,l:.19,w:.090,src:'sec',sh:1.00},{f:.58,da:-.42,l:.19,w:.088,src:'acc',sh:1.01},
          {f:.70,da:0,l:.20,w:.096,src:'pri',sh:1.03}
        ]},
        {y:.53,side:-1,ang:-.80,len:.28,sub:[
          {f:.22,da:-.48,l:.19,w:.090,src:'acc',sh:.96},{f:.34,da:.46,l:.18,w:.092,src:'sec',sh:.99},
          {f:.58,da:0,l:.21,w:.098,src:'pri',sh:1.02}
        ]},
        {y:.50,side:1,ang:.76,len:.27,sub:[
          {f:.24,da:.46,l:.19,w:.088,src:'acc',sh:.96},{f:.36,da:-.44,l:.18,w:.090,src:'sec',sh:1.00},
          {f:.60,da:0,l:.20,w:.096,src:'pri',sh:1.02}
        ]},
        {y:.35,side:-1,ang:-.50,len:.16,sub:[
          {f:.22,da:-.36,l:.14,w:.078,src:'acc',sh:.99},{f:.44,da:0,l:.17,w:.088,src:'pri',sh:1.03}
        ]},
        {y:.33,side:1,ang:.48,len:.16,sub:[
          {f:.24,da:.34,l:.14,w:.076,src:'acc',sh:.99},{f:.46,da:0,l:.17,w:.086,src:'pri',sh:1.03}
        ]}
      ],
      apex:[
        {dx:-.012,dy:.32,ang:-.38,l:.19,w:.092,src:'acc',sh:1.00},
        {dx:.012,dy:.31,ang:.36,l:.18,w:.090,src:'sec',sh:1.01},
        {dx:.004,dy:.30,ang:.03,l:.23,w:.104,src:'pri',sh:1.04}
      ]
    }
  ]

  for(let idx=0;idx<3;idx++){
    const cfg=stageConfigs[idx]
    const ox=(idx%2)*cell,oy=Math.floor(idx/2)*cell
    // Compose at 2x supersampled 512x512 then downsample with Lanczos3 to 256x256
    // for silky anti-aliased botanical margins and razor-sharp micro-venation!
    const hi=Buffer.alloc(SS*SS*4)
    const rMidAt=y=>{
      const t=clamp((.94-y)/(.94-.28),0,1)
      return .50+cfg.bend*Math.sin(t*Math.PI)
    }
    const pickSrc=tag=>tag==='pri'?cfg.primary:tag==='sec'?cfg.secondary:cfg.accent

    // 1. Slender tapering herbaceous central rachis & lateral pinna midribs (100% connected!)
    const mainRachis=[]
    for(let i=0;i<=8;i++){
      const y=mix(.94,.29,i/8)
      mainRachis.push([rMidAt(y),y])
    }
    stampPhotoRachis(hi,SS,mainRachis,.011,.0042,waxRaw,256,cfg)

    for(const p of cfg.pinnae){
      const bx=rMidAt(p.y),by=p.y
      const sa=Math.sin(p.ang),ca=Math.cos(p.ang)
      const ex=bx+sa*p.len*.72,ey=by-ca*p.len*.72
      stampPhotoRachis(hi,SS,[[bx,by],[(bx+ex)*.5,(by+ey)*.5],[ex,ey]],.0068,.0032,waxRaw,256,cfg)
    }

    // 2. Stamp UNWARPED real photographed individual leaflets along every lateral pinna
    for(const [pi,p] of cfg.pinnae.entries()){
      const bx=rMidAt(p.y),by=p.y
      const sa=Math.sin(p.ang),ca=Math.cos(p.ang)
      for(const [si,s] of p.sub.entries()){
        const sx=bx+sa*(p.len*s.f),sy=by-ca*(p.len*s.f)
        const src=pickSrc(s.src)
        stampPhotoLeaflet(hi,SS,src.data,src.w,src.h,waxRaw,256,cfg,{
          bx:sx,by:sy,ang:p.ang+s.da,len:s.l,wid:s.w,
          flipX:((pi+si)%2===0?1:-1)*p.side,shade:s.sh,tipRound:.35
        })
      }
    }

    // 3. Stamp deeply 3-cleft lacy terminal apex leaflets
    for(const [ai,ap] of cfg.apex.entries()){
      const src=pickSrc(ap.src)
      stampPhotoLeaflet(hi,SS,src.data,src.w,src.h,waxRaw,256,cfg,{
        bx:rMidAt(ap.dy)+ap.dx,by:ap.dy,ang:ap.ang,len:ap.l,wid:ap.w,
        flipX:ai%2?1:-1,shade:ap.sh,tipRound:.30
      })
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
    const v=ly/127 // 0 = upper spur/base of heart, 1 = lower petal tip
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
    sources:['lupine','willow','salal','flush','patina','wax'],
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
// of the Dicentra formosa heart corolla) with a soft spoon-rounded recurved tip.
function emitHeartOuterLobe(surf,origin,down,sideDir,frontDir,sideSign,L,W,tint,wind,lod){
  const rings=lod===0?11:lod===1?6:4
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

// Sculpt one curved, cupped, multi-row photographic feathery Dicentra leaf division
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
      const sh=(.85+.20*t)*(1-.04*cf*cf)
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

// Smooth cubic-Bezier 3D herbaceous stalk (silky-curved petioles & shepherd's-crook pedicels!)
function emitCubicStalk(wood,p0,c1,c2,p1,r0,r1,segs,sides,strip,colorFn,windFn,barkTube,{cap=false}={}){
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
  const crownBark=[.44,.34,.26]
  const petioleBase=[.46,.52,.48]
  const petioleGlaucous=[.42,.66,.68]
  const scapeBaseCol=[.46,.58,.54]
  const scapeRoseCol=[.82,.48,.58]

  // 1. Organic, sculpted, horizontal-creeping fleshy basal rhizome crown rooted
  //    below y = 0 (_WIND = still) with warm fibrous bark grain, rounded crown
  //    nodules, and sinuous, gracefully curving fine rootlets (zero stiff spikes!).
  const crownDirAz=r(0,TAU)
  const cCos=Math.cos(crownDirAz),cSin=Math.sin(crownDirAz)
  const cPerpX=-cSin,cPerpZ=cCos
  const rzSpan=.032
  const rzSegs=lod===0?14:lod===1?7:4
  const rzSides=lod===0?12:lod===1?6:5
  const rzPath=[],rzRad=[]
  for(let i=0;i<=rzSegs;i++){
    const u=i/rzSegs
    const s=(u-.5)*2
    const y=-.007-.0035*s*s+.0022*Math.sin(u*Math.PI)
    const bend=.0045*Math.sin(u*Math.PI*1.6)
    rzPath.push(point(cCos*rzSpan*s+cPerpX*bend,y,cSin*rzSpan*s+cPerpZ*bend))
    const envR=Math.sin(Math.pow(clamp(u,.02,.98),.90)*Math.PI)
    const nodule=1+.12*Math.sin(u*Math.PI*4.2+variant)
    rzRad.push(i===0||i===rzSegs?.0010:(.0016+.0076*envR)*nodule)
  }
  barkTube(wood,rzPath,rzRad,rzSides,strip,{
    cap:true,tile:.06,
    flute:(t,__,a)=>1+.06*Math.cos(a*3+t*4+variant)*Math.sin(t*Math.PI),
    color:t=>scale(crownBark,.78+.36*Math.sin(t*Math.PI)),
    wind:()=>still
  })

  // Slender, sinuous, organically curved fibrous creeping rootlets (zero conical spikes!)
  if(lod<2){
    const rootCount=lod===0?7:4
    for(let k=0;k<rootCount;k++){
      const ka=crownDirAz+k*(TAU/rootCount)+r(-.32,.32)
      const attachU=mix(.18,.82,k/(rootCount-1))
      const ri=Math.min(rzSegs-1,Math.floor(attachU*rzSegs))
      const basePt=rzPath[ri].clone()
      const rLen=r(.028,.044)
      const sgn=(k%2?1:-1)
      const c1=point(
        basePt.x+Math.cos(ka)*rLen*.35-Math.sin(ka)*sgn*.008,
        basePt.y-.001,
        basePt.z+Math.sin(ka)*rLen*.35+Math.cos(ka)*sgn*.008
      )
      const c2=point(
        basePt.x+Math.cos(ka)*rLen*.72+Math.sin(ka)*sgn*.007,
        basePt.y-r(.005,.009),
        basePt.z+Math.sin(ka)*rLen*.72-Math.cos(ka)*sgn*.007
      )
      const tip=point(
        basePt.x+Math.cos(ka)*rLen,
        basePt.y-r(.010,.016),
        basePt.z+Math.sin(ka)*rLen
      )
      emitCubicStalk(wood,basePt,c1,c2,tip,.0026,.0007,lod===0?8:4,lod===0?6:4,strip,
        t=>scale(crownBark,.90-.24*t),()=>still,barkTube,{cap:true})
    }
  }

  // 2. Billowing, organic, asymmetric 3D feathery glaucous blue-green basal mound
  //    built from continuous-gradient 3D ternate compound leaves!
  const totalLeaves=lod===0?form.leaves:lod===1?Math.max(8,Math.round(form.leaves*.62)):Math.max(5,Math.round(form.leaves*.42))
  const clumpBiasAz=r(0,TAU)
  let bestLeafCam=null,bestLeafScore=-Infinity

  for(let k=0;k<totalLeaves;k++){
    const u=k/Math.max(1,totalLeaves-1)
    const az=k*2.39996+r(-.26,.26)
    const phase=r(.05,.95)
    const asym=1+.15*Math.cos(az-clumpBiasAz)

    const petReach=mix(S*.40,S*.10,Math.pow(u,.88))*r(.84,1.16)*asym
    const hubY=mix(.042,.158,Math.pow(u,.92))*r(.84,1.16)
    const divLen=mix(S*.44,S*.28,Math.pow(u,1.15))*r(.88,1.12)*(lod===2?1.24:lod===1?1.10:1)
    const basePitch=mix(-.12,.56,Math.pow(u,.95))+r(-.14,.14)
    const leafCurl=mix(-.32,-.16,u)*r(.84,1.16)

    const rzIdx=clamp(Math.round(mix(2,rzSegs-2,r(0,1))),1,rzSegs-1)
    const rootPt=rzPath[rzIdx].clone().add(point(Math.cos(az)*r(.001,.003),0,Math.sin(az)*r(.001,.003)))
    const hubPt=point(Math.cos(az)*petReach,hubY,Math.sin(az)*petReach)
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
    const petSegs=lod===0?12:lod===1?5:3
    const petSides=lod===0?6:lod===1?4:3
    const hubWind=windTuple(wProf,clamp(hubY/H),.32,0,phase)
    // Slender graceful herbaceous petioles (3.8mm base -> 2.3mm apex)
    emitCubicStalk(wood,rootPt,c1,c2,hubPt,.00195,.00120,petSegs,petSides,strip,
      t=>blend(petioleBase,petioleGlaucous,ramp(.10,.65,t)),
      (t,p)=>t===0||p.y<=.004?still:windTuple(wProf,clamp(hubY/H*t),.32*t,0,phase),
      barkTube)

    const baseDir=point(Math.cos(az),basePitch,Math.sin(az)).normalize()
    const {along,across,normal}=sprayFrame(baseDir,UP)
    const roll=r(-.32,.32)
    const ac=across.clone().applyAxisAngle(along,roll)
    const fc=normal.clone().applyAxisAngle(along,roll)

    const ao=mix(.91,1.04,u)
    const leafTint=[ao*r(.96,1.02),ao*r(.98,1.04),ao*r(.98,1.05)]
    const tCell=u>.76?1:u<.28?(k%2?2:0):(k%3===2?2:0)

    // Terminal division seated cleanly on a slender curved 3D petiolule
    const tPetLen=divLen*.10
    const tDir=along.clone().addScaledVector(fc,r(-.12,.06)).normalize()
    const tBase=plus(hubPt,tDir,tPetLen)
    if(lod<2){
      emitBezierStalk(wood,hubPt,plus(hubPt,tDir,tPetLen*.5).addScaledVector(fc,.0015),
        plus(tBase,tDir,.006).addScaledVector(fc,-.0014),
        .00118,.00095,lod===0?5:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
    }
    emitDividedBlade(foliage,forms[tCell],lod<2?tBase:hubPt,tDir,ac,fc,divLen*r(.96,1.08),leafTint,
      ty=>windTuple(wProf,clamp((hubY+ty*divLen*.25)/H),.34+.38*ty,.85*ty,phase),
      {curl:leafCurl,cup:r(.10,.16),turn:r(-.16,.16),flip:(k%2)?1:-1,lod})

    // Two spreading asymmetric lateral compound divisions at +-56 deg!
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
        const lPetLen=divLen*.085
        const lBase=plus(hubPt,latDir,lPetLen)
        if(lod<2){
          emitBezierStalk(wood,hubPt,plus(hubPt,latDir,lPetLen*.5).addScaledVector(fc,.0012),
            plus(lBase,latDir,.006).addScaledVector(lFc,-.0014),
            .00112,.00092,lod===0?5:2,lod===0?5:3,strip,()=>petioleGlaucous,()=>hubWind,barkTube)
        }
        const lCell=(tCell+(sgn>0?1:2))%3
        emitDividedBlade(foliage,forms[lCell],lod<2?lBase:hubPt,latFrame.along,lAc,lFc,lLen,
          scale(leafTint,r(.94,1.03)),
          ty=>windTuple(wProf,clamp((hubY+ty*lLen*.2)/H),.34+.36*ty,.82*ty,phase),
          {curl:leafCurl*r(.85,1.12),cup:r(.09,.15),turn:sgn*r(.04,.18),flip:sgn,lod})
      }
    }

    // Frame Panel 5 ('divided-leaf'): sunlit unobstructed macro of a mature feathery
    // glaucous blue-green compound leaf blade & its clean 3D petiole/petiolule hub!
    if(lod===0&&u>=.35&&u<=.72&&tCell===0){
      const score=hubY+petReach*.75+(Math.sin(az)>0?.03:0)
      if(score>bestLeafScore){
        bestLeafScore=score
        const focus=plus(hubPt,tDir,divLen*.28)
        const eye=plus(focus,fc,divLen*1.82).addScaledVector(tDir,-divLen*.08).addScaledVector(ac,divLen*.14)
        bestLeafCam={name:'divided-leaf',point:focus.toArray(),eye:eye.toArray(),width:divLen*1.75,fov:38}
      }
    }
  }

  // 3. Slender, silky-smooth arching leafless rose-tinted 3D flower scapes rising
  //    cleanly above the feathery blue-green mound, bearing collision-free pendant
  //    3D heart corollas on wide-arc, kink-free cubic-Bezier 3D pedicels!
  const scapeCount=lod===0?form.scapes:lod===1?Math.max(2,Math.round(form.scapes*.72)):Math.max(2,Math.round(form.scapes*.5))
  const scapeSegs=lod===0?36:lod===1?14:7
  const scapeSides=lod===0?7:lod===1?4:3
  let heroCorollaCam=null
  const placedHearts=[]

  const scapeBaseAz=r(.18,.68)
  for(let s=0;s<scapeCount;s++){
    const az=scapeBaseAz+s*(TAU/scapeCount)+r(-.26,.26)
    const phase=r(.05,.95)
    const hScale=s===0?.98:mix(.92,.76,s/Math.max(1,scapeCount-1))*r(.95,1.04)
    const sH=H*hScale
    const sReach=S*r(.64,.82)*hScale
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
      // Graceful botanical taper: 4.8mm dia at base -> 2.4mm dia at arching apex
      scRad.push(mix(.0024,.00120,Math.pow(u,.78)))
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
            pos.addScaledVector(diff,(minD-d)*1.05)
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
      const u=mix(.46,.94,bt)
      const {p:onScape,tang:scTang,rad:scR}=scapeAt(u)
      const nodeH=clamp(onScape.y/H)
      const nodeW=windTuple(wProf,nodeH,u*.78,.42+.35*bt,phase)

      const altSign=(b%2===0?1:-1)
      const latSwing=altSign*r(.011,.018)
      const outSwing=r(.016,.024)
      const dropLen=mix(.030,.018,bt)*r(.92,1.10)

      const bScale=mix(1.04,.78,Math.pow(bt,1.15))*r(.95,1.05)*(lod===2?1.18:lod===1?1.08:1)
      const fLen=.030*bScale
      const fWid=.0245*bScale

      const rawTop=onScape.clone()
        .addScaledVector(scapeOut,outSwing)
        .addScaledVector(scapeSide,latSwing)
        .addScaledVector(UP,-dropLen)
      const blossomTop=resolveHeartPos(rawTop,fLen,fWid,altSign)
      const pEnd=plus(blossomTop,UP,-.0022)

      // Wide-radius, silky-smooth cubic shepherd's-crook 3D pedicel (18 segs x 6 sides,
      // gentle tangential exit along scape & smooth vertical entry into calyx — ZERO kinks!)
      const horiz=blossomTop.clone().sub(onScape)
      horiz.y=0
      const c1=onScape.clone()
        .addScaledVector(scTang,.010)
        .addScaledVector(horiz,.42)
        .addScaledVector(UP,.0065)
      const c2=blossomTop.clone()
        .addScaledVector(UP,Math.max(.014,dropLen*.55))
        .addScaledVector(horiz,-.14)
      // Slender tapered pedicel: 2.4mm dia at scape axil -> 1.85mm dia at calyx receptacle
      const pedR0=Math.max(.00112,Math.min(scR*.82,.00122))
      const pedR1=.00094
      const pedSegs=lod===0?18:lod===1?7:3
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
          .addScaledVector(scapeSide,sSign*.024)
          .addScaledVector(scapeOut,.016)
          .addScaledVector(UP,-.026)
        const fTop=resolveHeartPos(rawFTop,fLen*.82,fWid*.82,sSign)
        const fHoriz=fTop.clone().sub(forkBase);fHoriz.y=0
        const fc1=forkBase.clone().addScaledVector(fHoriz,.48).addScaledVector(UP,.005)
        const fc2=fTop.clone().addScaledVector(UP,.015).addScaledVector(fHoriz,-.10)
        emitCubicStalk(wood,forkBase,fc1,fc2,plus(fTop,UP,-.0020),.00105,.00090,14,5,strip,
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
      const bu=bd===0?.975:1.0
      const {p:bOnScape}=scapeAt(bu)
      const budW=windTuple(wProf,clamp(bOnScape.y/H),.85,.82,phase)
      const bOut=bd===0?.009:.012
      const bLat=(bd===0?-1:1)*.007
      const bTop=bOnScape.clone().addScaledVector(scapeOut,bOut).addScaledVector(scapeSide,bLat).addScaledVector(UP,-.013)
      const bc1=bOnScape.clone().addScaledVector(scapeOut,bOut*.6).addScaledVector(scapeSide,bLat*.6).addScaledVector(UP,.005)
      const bc2=bTop.clone().addScaledVector(UP,.007)
      emitCubicStalk(wood,bOnScape,bc1,bc2,plus(bTop,UP,-.0015),.00108,.00090,lod===0?10:3,lod===0?5:3,strip,
        ()=>[.82,.48,.56],()=>budW,barkTube)
      const bHang=point(Math.cos(az)*.15,-1,Math.sin(az)*.15).normalize()
      sculptBleedingHeartBud(foliage,bTop,bHang,scapeSide,bd===0?.015:.011,budW,lod)
    }
  }

  // Tight unobstructed soil-line basal-crown camera showing grounded creeping rhizome
  // and smooth emergence of petioles & scapes (zero cut petiolule stubs in upper frame!)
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
