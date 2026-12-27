import test from 'node:test'
import assert from 'node:assert/strict'
import {join,dirname,relative} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {bundle} from './bundle.mjs'
import {starters,starterFiles} from './starters.mjs'
import {json} from './files.mjs'

test('portable kits contain the complete starter inputs and offline skill links',t=>{
  const root=mkdtempSync(join(tmpdir(),'grove kit '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const {dir}=bundle(root,undefined,false)
  const {runtime,game}=json(join(dir,'manifest.json'))
  for(const id of Object.keys(starters))for(const {from,source} of starterFiles(id)){
    const file=source?'factory/environments/grove/sources/'+source+'.png':'examples/'+from
    assert(runtime[file],file)
  }
  assert(!Object.keys(runtime).some(file=>file.endsWith('.test.mjs')))
  const read=path=>readFileSync(join(dir,'game',path),'utf8')
  const headings=new Set([...read('.grove/guide.md').matchAll(/^#+ (.+)$/gm)]
    .map(([,s])=>s.toLowerCase().replace(/[^a-z0-9 -]/g,'').replaceAll(' ','-')))
  const files=Object.keys(game).filter(p=>p.startsWith('.agents/skills/')&&p.endsWith('.md'))
  assert.equal(files.length,6)
  for(const file of files)for(const [,link] of read(file).matchAll(/\]\(([^)]+)\)/g)){
    if(/^https?:/.test(link))continue
    const [path,anchor]=link.split('#')
    const dest=relative('.',join(dirname(file),path)).replaceAll('\\','/')
    assert(game[dest],file+' -> '+dest)
    if(dest==='.grove/guide.md'&&anchor)assert(headings.has(anchor),file+' -> '+anchor)
  }
})
