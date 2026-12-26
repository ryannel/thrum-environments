#!/usr/bin/env node
// Publish one or more verified ready-to-use species kits into thrum-assets.
// Usage:
//   node factory/scripts/grove/publish-asset.mjs salmonberry [--out ../thrum-assets]
import {parseArgs} from 'node:util'
import {resolve} from 'node:path'
import {publishSpeciesAsset} from './thrum-assets.mjs'

const {values,positionals}=parseArgs({
  allowPositionals:true,
  options:{
    out:{type:'string',default:'../thrum-assets'},
    size:{type:'string'}
  }
})
if(!positionals.length){
  console.error('Usage: node factory/scripts/grove/publish-asset.mjs <species-id...> [--out ../thrum-assets]')
  process.exit(2)
}
const outRoot=resolve(values.out)
const results=[]
for(const id of positionals){
  const {assetDir,manifest}=await publishSpeciesAsset(id,outRoot,{
    panelSize:values.size?Number(values.size):512
  })
  results.push({id,assetDir,fingerprint:manifest.fingerprint,files:Object.keys(manifest.files).length})
}
console.log(JSON.stringify(results,null,2))
