import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs'
import {join} from 'node:path'
import {BoxGeometry,Matrix4,Vector3} from 'three'
import sharp from 'sharp'
import {foundation,wallBodies,worldXZ,foundationDistance,bearing} from './foundation.mjs'
import {decodeProp,checkProp} from './prop.mjs'
import {Document} from './gltf.mjs'
import {asModel} from './read.mjs'
import {distanceTo} from '../world/habitat.mjs'
import {compileLayout,gradeLayout} from './layout.mjs'
import {survey,sample} from './survey.mjs'
import {collar} from './collar.mjs'
import {planEmbeds,seatEmbeds,saveEmbeds} from './embed-plan.mjs'
import {publishEmbeds} from './thrum-props.mjs'
import {embedTile} from './portable.mjs'
import {inspect} from './catalog.mjs'
import {fileHash} from './files.mjs'
import {scatter} from './scatter.mjs'
import {localContact} from './occlusion.mjs'

const player={radius:.24,eyeHeight:1.65}
const house={id:'refuge',kind:'embed',asset:'props/refuge.glb',center:[-4,2],size:[6,4],yaw:31,
  entry:{side:'-z',width:1.6,depth:2.5}}
const site=foundation(house,()=>true)
async function fixture(t,{blocked=false,external=false,reflected=false}={}){
  const dir=mkdtempSync(join(tmpdir(),'glb-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const doc=new Document({wind:false})
  const png=join(dir,'wall.png')
  await sharp({create:{width:8,height:8,channels:3,background:'#844f28'}}).png().toFile(png)
  doc.g.materials.push({pbrMetallicRoughness:{baseColorTexture:doc.texture('wall.png'),roughnessFactor:.82,metallicFactor:.1}})
  doc.material=()=>0
  function box(x,y,z,w,h,d){
    const shape=new BoxGeometry(w,h,d).translate(x,y,z),{position,normal,uv}=shape.attributes
    return {material:'wood',indices:shape.index.array,attributes:{
      POSITION:position.array,NORMAL:normal.array,TEXCOORD_0:uv.array}}
  }
  const parts=[box(0,1.5,1.9,6,3,.2),box(-1.9,1.5,-1.9,2.2,3,.2),
    box(1.9,1.5,-1.9,2.2,3,.2),box(0,blocked?1.42:2.75,-1.9,6,.22,.21)]
  doc.add(asModel({name:'frame',parts}))
  doc.place('frame',{x:3,y:7,z:-4,scale:[reflected?-1:1,1,1]})
  const file=join(dir,'house.glb')
  doc.glb(file,external?undefined:dir)
  return readFileSync(file)
}

test('a rotated foundation keeps the aperture and apron free between physical jambs',()=>{
  const walls=wallBodies(site)
  assert.equal(walls.length,5)
  const clearance=(u,v)=>Math.min(...walls.map(p=>distanceTo(p,...worldXZ(site,u,v))))
  assert(Math.abs(clearance(0,-2)-.8)<1e-8)
  assert(clearance(.91,-2)<0&&clearance(0,2)<0)
  assert(foundationDistance(site,...worldXZ(site,0,-4))<0)
  assert(foundationDistance(site,...worldXZ(site,1,-4))>0)
  assert.equal(bearing(site,()=>4,4).maxError,0)
  assert.throws(()=>bearing(site,()=>4.02,4),/delivered ground/)
  for(const entry of [{...house.entry,offset:2.8},{...house.entry,depth:0},{...house.entry,side:'north'}])
    assert.throws(()=>foundation({...house,entry},()=>true))
  assert.throws(()=>foundation(house,()=>false),/centre/)
  assert.throws(()=>foundation({...house,asset:'frame.obj'},()=>true),/GLB/)
})
test('a textured GLB retains its authored transforms, scale, material and local origin',async t=>{
  const a=await decodeProp(await fixture(t)),b=await decodeProp(await fixture(t,{reflected:true}))
  assert.equal(a.triangles,48)
  assert.equal(a.maps.size,1)
  assert.equal(a.paints.get(0).rough,.82)
  assert.equal(a.maps.get(a.paints.get(0).color).width,8)
  assert.deepEqual(a.pivot.slice(0,2),[3,7])
  assert.equal(b.geometry[0].indices[1],a.geometry[0].indices[0])
  assert.deepEqual(b.size,a.size)
  assert(checkProp(site,a,player).feet>0)
  assert(checkProp(site,b,player).opening)
  assert.throws(()=>checkProp({...site,scale:2},a,player),/outside its footprint/)
  assert.throws(()=>checkProp(site,a,{...player,radius:.9}),/narrow/)
})
test('an entry fails on a beam across the opening even with no vertices inside the doorway',async t=>{
  const model=await decodeProp(await fixture(t,{blocked:true}))
  assert.throws(()=>checkProp(site,model,player),/blocks the doorway/)
  await assert.rejects(decodeProp(await fixture(t,{external:true})),/Embed buffers/)
  await assert.rejects(decodeProp(Buffer.from('not a model')),/glTF/)
})

const land={seed:91,grid:{origin:[-20,-20],width:40,length:40,step:1},
  trail:{enabled:false,offset:99,width:1,side:1},
  river:{enabled:false,datum:-80,course:[[-20,0],[20,0]],width:0,depth:0,fall:0}}
function sloped(w){
  const data=survey(w,{h:Float32Array.from({length:41**2},(_,i)=>(i%41-20)*.87+Math.floor(i/41)*.56)})
  const graded={...data,h:gradeLayout(w,data)}
  return (x,z)=>sample(graded,w,x,z)
}
test('all four entry orientations carry a level threshold and swept walls on a steep hill',()=>{
  for(const side of ['+x','-x','+z','-z']){
    const w={...land,features:[{...house,entry:{...house.entry,side,offset:.29}}]}
    const {embeds:[f],blocker,cover}=compileLayout(w)
    const ground=sloped(w),level=ground(...f.center)
    assert.equal(bearing(f,ground,level).checks.length,8)
    const walls=wallBodies(f),{dx,dz,offset}=f.apron
    for(let i=0;i<80;i++){
      const u=dx?dx*(f.size[0]/2+i/32):offset,v=dz?dz*(f.size[1]/2+i/32):offset
      const [x,z]=worldXZ(f,u,v)
      assert(Math.abs(ground(x,z)-level)<.00001)
      assert.equal(cover(x,z).floor,0)
      assert.equal(blocker({x,z,radius:.1}),house.id)
      assert(walls.every(p=>distanceTo(p,x,z)>player.radius))
    }
    const [x,z]=worldXZ(f,-9,0),[endX,endZ]=worldXZ(f,9,0)
    assert.equal(blocker({x,z,endX,endZ,radius:.12}),house.id)
    const route={id:'bad',points:[[x,z],[endX,endZ]],width:2}
    const conflict=compileLayout({...w,paths:[route]})
    assert(walls.some(p=>conflict.blocker(p)==='bad'))
  }
})

test('collar pockets cross tile seams once, follow the local palette and leave the entry bare',()=>{
  const scatter=(bounds,rock)=>{
    const rows=[]
    collar(site,bounds,{seed:18,stock:rock?{rock:[3],tuft:[1]}:{litter:[1]},margin:()=>.12,
      density:()=>1,bank:()=>({dy:1,slope:0,clearance:99,y:4,dz:0,dx:0}),
      put:(id,asset,x,z,size)=>rows.push({id,asset,x,z,size})})
    return rows
  }
  const all=scatter([-20,-20,20,20],true)
  const divided=[...scatter([-20,-20,-4,20],true),...scatter([-4,-20,20,20],true)]
  assert(all.length>50)
  assert.equal(new Set(divided.map(p=>p.id)).size,all.length)
  assert.deepEqual(new Map(divided.map(p=>[p.id,p])),new Map(all.map(p=>[p.id,p])))
  for(const p of all){
    assert(['rock-3','tuft-1'].includes(p.asset))
    assert(foundationDistance(site,p.x,p.z)>.12*p.size)
  }
  assert(scatter([-20,-20,20,20],false).every(p=>p.asset==='litter-1'))
})

test('a wide building cannot hide a collision in an unloaded owner page',()=>{
  const f=foundation({...house,size:[48,43]},()=>true)
  const bodies=wallBodies(f)
  for(const s of bodies)assert(Math.hypot(s.endX-s.x,s.endZ-s.z)<=20.001)
  for(let u=-24;u<24;u+=.05){
    const gap=Math.min(...bodies.map(s=>distanceTo(s,...worldXZ(f,u,-21.5))))
    if(Math.abs(u)>.8)assert(gap<.001)
  }
})

test('fine streamed cover and wall contact shadows both respect the opening',()=>{
  const f=foundation({...house,center:[0,0],yaw:0},()=>true)
  const walk={bounds:[-9,-9,9,9],origin:[-10,-10],size:[81,81],step:.25,water:[0,0],solids:[]}
  const data=new Float32Array(81*81).fill(.26)
  const settings={seed:721,grass:2,gravel:2,needles:true}
  const needles=Buffer.alloc(28)
  needles.writeFloatLE(.06,12)
  needles[26]=24
  const count=spec=>{
    let inside=0,total=0
    for(const {bytes} of scatter(spec,data,settings,null,needles)){
      for(let i=0;i<bytes.length;i+=28){
        const d=foundationDistance(f,bytes.readFloatLE(i),bytes.readFloatLE(i+8))
        if(d<=bytes.readFloatLE(i+12)-.00001)inside++
        total++
      }
    }
    return {inside,total}
  }
  const before=count(walk),after=count({...walk,footprints:[f]})
  assert(before.inside>1&&after.total>0&&after.inside===0)
  const scene={world:{...land,features:[{...house,center:[0,0],yaw:0}]},embeds:'test',patch:[-5,-5,5,5]}
  const ao=localContact({scene,instances:[]},101)
  assert(ao[30*101+50]>.99&&ao[30*101+65]<.6)
})

test('one game GLB serves two rotated placements and one set of cooked meshes and textures',async t=>{
  const root=mkdtempSync(join(tmpdir(),'foundations-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const terrain=join(root,'map.json')
  mkdirSync(join(root,'props'))
  mkdirSync(join(root,'source'))
  const file=join(root,house.asset)
  const bytes=await fixture(t)
  writeFileSync(file,bytes)
  const world={...land,features:[house,{...house,id:'other',center:[9,-9],yaw:-61}]}
  const plan=await planEmbeds(terrain,root,world,player)
  const manifest=seatEmbeds(plan,world,sloped(world))
  assert.equal(plan.models.size,1)
  for(const p of manifest.placements){
    const {pivot}=manifest.assets[p.asset]
    const origin=new Vector3(...pivot).applyMatrix4(new Matrix4().fromArray(p.matrix.flat()))
    assert(origin.distanceTo(new Vector3(...p.at))<1e-8)
    assert(p.support.maxError<.00001)
  }
  saveEmbeds(root,plan,manifest)
  const row=Object.values(manifest.assets)[0]
  const source={site:root,scene:{embeds:plan.key,patch:[-20,-20,20,20]},siteReport:{files:{[row.file]:fileHash(file)}}}
  const textures={}
  const out=await publishEmbeds(source,root,file=>file.replace(/(\.linear)?\.(glb|png)$/,''),textures)
  assert.equal(out.meshCount,4)
  assert.equal(out.draws.length,8)
  assert.equal(out.triangles,96)
  assert.equal(Object.keys(textures).length,1)
  const doc=new Document(),report={nodes:0,triangles:0}
  await embedTile(source,doc,root,report)
  assert.equal(doc.meshes.size,1)
  assert.deepEqual(report,{embeds:2,nodes:2,triangles:96})
  const tile=join(root,'tile.glb')
  doc.glb(tile,root)
  assert.equal((await inspect(tile)).errors,0)
  symlinkSync(file,join(root,'sym.glb'))
  const use=asset=>planEmbeds(terrain,root,{...land,features:[{...house,asset}]},player)
  await assert.rejects(use('../other.glb'),/inside the game/)
  await assert.rejects(use('sym.glb'),/linked/)
  await assert.rejects(use(file),/relative/)
})
