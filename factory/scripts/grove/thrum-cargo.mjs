// Cargo applies workspace patches from the receiving root. A path
// dependency on the engine or the game bridge cannot supply them.
import {existsSync} from 'node:fs'
import {join,relative,resolve,sep} from 'node:path'

export function cargoPatches(engine,root){
  const crates=['wgpu-core-30.0.1','wgpu-hal-30.0.1','wgpu-30.0.1','raw-window-metal-1.1.0']
  const lines=[]
  for(const name of crates){
    const dir=resolve(engine,'vendor',name)
    if(!existsSync(join(dir,'Cargo.toml')))continue
    const path=(root?relative(root,dir)||'.':dir).split(sep).join('/')
    lines.push(name.slice(0,name.lastIndexOf('-'))+' = { path = '+JSON.stringify(path)+' }')
  }
  return lines.length?'[patch.crates-io]\n'+lines.join('\n')+'\n':''
}
