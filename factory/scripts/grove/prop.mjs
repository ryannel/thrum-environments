// Static, self-contained game GLBs. Three handles accessors, node trees,
// meshopt and quantisation. Keep the original material bytes out of the
// browser loader so headless generation never needs a DOM or a network.
import assert from 'node:assert/strict'
import {failure,issue,requireValue} from './problems.mjs'
import {Box3,Matrix3,MeshStandardMaterial,Triangle,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer'
import validator from 'gltf-validator'
import sharp from 'sharp'
import {sha} from './files.mjs'

function chunks(bytes){
  assert(bytes.length>28&&bytes.readUInt32LE(0)===0x46546c67&&bytes.readUInt32LE(4)===2&&
    bytes.readUInt32LE(8)===bytes.length&&bytes.readUInt32LE(16)===0x4e4f534a,'Expected a glTF 2.0 binary')
  const end=20+bytes.readUInt32LE(12)
  assert(end+8<=bytes.length&&bytes.readUInt32LE(end+4)===0x004e4942&&
    end+8+bytes.readUInt32LE(end)===bytes.length,'Expected an embedded GLB binary chunk')
  const doc=JSON.parse(bytes.toString('utf8',20,end))
  assert(doc.buffers?.length&&doc.buffers.every(b=>b.uri===undefined)&&
    (doc.images??[]).every(m=>m.uri===undefined&&Number.isInteger(m.bufferView)),
    'Embed buffers and images directly in the GLB')
  assert(!doc.animations?.length&&!doc.skins?.length&&doc.meshes?.every(m=>m.primitives.every(p=>
    !p.targets&&[4,5,6].includes(p.mode??4))),'Use static triangle meshes without rigs, morphs or animation')
  for(const name of doc.extensionsRequired??[])
    assert(['KHR_mesh_quantization','EXT_meshopt_compression'].includes(name),'Unsupported required GLB extension '+name)
  return {doc,bin:bytes.subarray(end+8)}
}

// Texture identities belong to the bytes and colour space. Instances share
// a single image, including a common white texel field for solid paints.
function images(doc,bin){
  const maps=new Map(),cache=new Map()
  async function texture(ref,linear=false){
    const key=(ref?.index??'white')+'/'+linear
    if(ref)assert((ref.texCoord??0)===0&&!ref.extensions?.KHR_texture_transform,
      'Bake texture transforms into TEXCOORD_0 before embedding')
    if(cache.has(key))return cache.get(key)
    let input
    if(ref){
      const image=doc.images[doc.textures[ref.index].source]
      assert(image&&['image/png','image/jpeg'].includes(image.mimeType),'Use PNG or JPEG material images')
      const v=doc.bufferViews[image.bufferView],offset=v.byteOffset??0
      assert(v.buffer===0&&offset+v.byteLength<=bin.length,'Missing embedded image bytes')
      input=sharp(bin.subarray(offset,offset+v.byteLength))
    }else input=sharp({create:{width:4,height:4,channels:3,background:'#ffffff'}})
    const {info:{width,height},data}=await input.removeAlpha().png({compressionLevel:9,adaptiveFiltering:true}).toBuffer({resolveWithObject:true})
    const name='prop-'+sha(data).slice(0,20)+(linear?'-normal':'')
    const file=name+(linear?'.linear':'')+'.png'
    let rgba8Mips=0,bc7Estimate=0
    for(let w=width,h=height;;w=Math.max(1,w>>1),h=Math.max(1,h>>1)){
      rgba8Mips+=w*h*4
      bc7Estimate+=Math.ceil(w/4)*Math.ceil(h/4)*16
      if(w===1&&h===1)break
    }
    maps.set(name,{file,width,height,linear,data,rgba8Mips,bc7Estimate,stored:data.length})
    cache.set(key,name)
    return name
  }
  return {maps,texture}
}

export async function decodeProp(bytes){
  const {doc,bin}=chunks(bytes)
  const {issues}=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:20})
  assert.equal(issues.numErrors,0,'Invalid GLB '+JSON.stringify(issues.messages.filter(q=>q.severity===0).slice(0,3)))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(()=>({name:'GroveMaterial',loadMaterial(index){
    const material=new MeshStandardMaterial()
    material.userData.slot=index
    return Promise.resolve(material)
  }}))
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  const geometry=[],bounds=new Box3(),paints=new Map(),textured=new Set(),sided=new Set()
  const {maps,texture}=images(doc,bin)
  const point=new Vector3()
  let triangles=0,meshBytes=0
  scene.traverse(node=>{
    if(!node.isMesh)return
    assert(!node.isInstancedMesh&&!node.isSkinnedMesh,'Apply instancing or deformation before embedding')
    const slot=node.material.userData.slot??-1
    const g=node.geometry,attr=g.attributes
    assert(!attr.color,'Bake vertex colours into the base colour image before embedding')
    const count=attr.position.count
    const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2)
    const matrix=node.matrixWorld,det=matrix.determinant()
    assert(Number.isFinite(det)&&det!==0,'GLB node transform collapses a dimension')
    if(!attr.normal)g.computeVertexNormals()
    const normal=new Matrix3().getNormalMatrix(matrix)
    for(let i=0;i<count;i++){
      point.fromBufferAttribute(attr.position,i).applyMatrix4(matrix).toArray(p,i*3)
      point.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal).toArray(n,i*3)
      if(attr.uv){uv[2*i]=attr.uv.getX(i);uv[2*i+1]=attr.uv.getY(i)}
    }
    const indices=Uint32Array.from({length:g.index?.count??count},(_,i)=>g.index?.getX(i)??i)
    if(det<0)for(let k=0;k<indices.length;k+=3)[indices[k],indices[k+1]]=[indices[k+1],indices[k]]
    assert(indices.length%3===0&&indices.every(i=>i<count)&&p.every(Number.isFinite)&&n.every(Number.isFinite)&&uv.every(Number.isFinite),
      'Invalid transformed GLB primitive')
    for(const i of indices)bounds.expandByPoint(point.fromArray(p,3*i))
    triangles+=indices.length/3
    meshBytes+=count*40+indices.length*4
    geometry.push({slot,indices,attributes:{POSITION:p,NORMAL:n,TEXCOORD_0:uv}})
  })
  assert(triangles>0&&!bounds.isEmpty(),'No triangles in the active GLB scene')
  for(const {slot} of geometry)if(!paints.has(slot)){
    const mat=doc.materials?.[slot]??{},pbr=mat.pbrMetallicRoughness??{}
    if(pbr.baseColorTexture||mat.normalTexture)textured.add(slot)
    if(mat.doubleSided)sided.add(slot)
    assert((mat.alphaMode??'OPAQUE')==='OPAQUE','Use opaque surfaces for solid structures')
    assert(!pbr.metallicRoughnessTexture&&!mat.occlusionTexture&&!mat.emissiveTexture&&
      !(mat.emissiveFactor??[]).some(Boolean),'Bake occlusion and use scalar metalness and roughness for this structure')
    const paint={color:await texture(pbr.baseColorTexture),tint:pbr.baseColorFactor??[1,1,1,1],
      rough:pbr.roughnessFactor??1,metal:pbr.metallicFactor??1}
    if(mat.normalTexture){
      paint.normal=await texture(mat.normalTexture,true)
      paint.relief=[1,mat.normalTexture.scale??1]
    }
    paints.set(slot,paint)
  }
  // An asymmetric canopy or roof overhang must not move the supports.
  const feet=new Box3()
  for(const {attributes:{POSITION:p},indices} of geometry)for(const i of indices)
    if(p[i*3+1]<=bounds.min.y+.0001)feet.expandByPoint(point.fromArray(p,i*3))
  const pivot=feet.getCenter(new Vector3())
  pivot.y=bounds.min.y
  // Bake child transforms but retain a single placement matrix for the game.
  for(const {attributes:{POSITION:p}} of geometry)for(let i=0;i<p.length;i+=3)
    point.fromArray(p,i).sub(pivot).toArray(p,i)
  return {hash:sha(bytes),bytes,geometry,paints,maps,textured,sided,triangles,meshBytes,pivot:pivot.toArray(),
    size:bounds.getSize(new Vector3()).toArray(),warnings:issues.numWarnings}
}

// Test the opening against real triangles, including a lintel crossing the
// gap with all three vertices outside it. Wall dimensions are in game metres.
export function checkProp(f,model,player){
  const {scale,entry,id}=f,[width,depth]=f.size
  const a=f.apron
  let opening
  if(a){
    assert(player?.radius>0&&player?.eyeHeight>0,id+' needs a player radius and eye height to check the entry')
    requireValue(entry.width>2*player.radius,id+' doorway is too narrow for the player',
      'ENTRY_WIDTH','features/'+id+'/entry/width',entry.width,2*player.radius,'Widen the door beyond the player diameter.',{unit:'m'})
    const span=a.dx?width:depth,offset=a.offset
    const lo=offset-entry.width/2+.001,hi=offset+entry.width/2-.001
    const y=player.eyeHeight+.19
    const ends=[(a.dx||a.dz)*(span/2-player.radius*1.5),(a.dx||a.dz)*(span/2+entry.depth)]
    const min=Math.min(...ends),max=Math.max(...ends)
    opening=new Box3(new Vector3(a.dx?min:lo,.04,a.dx?lo:min),new Vector3(a.dx?max:hi,y,a.dx?hi:max))
  }
  const t=new Triangle()
  const feet=new Set()
  for(const {attributes:{POSITION:p},indices} of model.geometry){
    for(let i=0;i<indices.length;i+=3){
      t.a.fromArray(p,indices[i]*3).multiplyScalar(scale)
      t.b.fromArray(p,indices[i+1]*3).multiplyScalar(scale)
      t.c.fromArray(p,indices[i+2]*3).multiplyScalar(scale)
      for(const v of [t.a,t.b,t.c])if(v.y<=.01){
        if(Math.abs(v.x)>width/2+.001||Math.abs(v.z)>depth/2+.001)throw failure(id+' GLB base extends outside its footprint',
          issue('PROP_FOOTPRINT','features/'+id+'/size',[Math.abs(v.x),Math.abs(v.z)],[width/2,depth/2],
            'Measure the local X and Z extents at ground level and adjust size or scale.',
            {unit:'m',local:[v.x,v.z],measure:'half-extents'}))
        feet.add(Math.round(10000*v.x)+'/'+Math.round(10000*v.z))
      }
      if(opening&&opening.intersectsTriangle(t))throw failure(id+' GLB blocks the doorway or entry apron',
        issue('ENTRY_BLOCKED','features/'+id+'/entry',true,false,
          'Check the clear height, jambs and offset against the GLB and the player.',{triangle:i/3}))
    }
  }
  requireValue(feet.size,id+' GLB has no support points','PROP_CONTACT','features/'+id+'/asset',0,1,
    'Check the bearing face of the exported mesh with craft prop.',{unit:'count'})
  return {feet:feet.size,opening:!!opening}
}
