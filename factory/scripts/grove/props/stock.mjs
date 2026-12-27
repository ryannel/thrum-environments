import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdirSync} from 'node:fs'
import {dependencyHash} from '../deps.mjs'
import {fileHash,sourceIndex,sha,tools} from '../files.mjs'
import {trailProps} from './index.mjs'

// A same-named game prop is private. This fingerprint belongs only to a
// clean build from this generator and these approved, pinned ingredients.
export function propSource(id){
  assert(Object.hasOwn(trailProps,id),'Unknown trail prop. See describe assets.')
  const {drift}=sourceIndex(['drift'])
  assert.equal(drift.file,'drift.png')
  const stock={drift:drift.sha256}
  const files=['props/index','props/stock','props/workshop','props/waylamp','materials','math','gltf',
    'prop','prop-light','basis','geometry-finish','read','release-prop','prop-level','prop-review',
    'topology','crossings']
  const generator=sha(JSON.stringify({id,stock,dependencyHash,
    files:files.map(name=>[name,fileHash(join(tools,name+'.mjs'))])})).slice(0,24)
  return {generator,stock}
}

export async function makeTimberMaps(dir){
  sourceIndex(['drift'])
  // Compile from the lossless tile directly. The finished kit uses one
  // shared set of PNGs across its scenes, with no intermediate JPEG.
  const {material,rawImage}=await import('../materials.mjs')
  let data
  await material(dir,'drift',512,study=>{data=study})
  for(const [name,map,size] of [['drift','rgb',512],['drift.normal','normal',256],['drift.orm','orm',128]]){
    await rawImage(data[map],data.size).resize(size,size).png().toFile(join(dir,name+'.png'))
  }
}

export async function makeStockProp(root,id){
  const source=propSource(id)
  const dir=join(root,'world/props')
  mkdirSync(join(root,'world'),{recursive:true})
  mkdirSync(dir)
  await makeTimberMaps(dir)
  const {makeWaylamp}=await import('./waylamp.mjs')
  await makeWaylamp(dir)
  assert.deepEqual(propSource(id),source,'The trail generator changed during construction')
  return source
}
