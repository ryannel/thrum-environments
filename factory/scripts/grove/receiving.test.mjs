import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {detect} from './game.mjs'
import {doctor,init} from './project.mjs'
import {json,fileHash} from './files.mjs'
function host(t,dependency){
  const root=mkdtempSync(join(tmpdir(),'grove rust '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  writeFileSync(join(root,'Cargo.toml'),'[package]\nname = "estuary"\n[dependencies]\n'+dependency+'\n')
  return root
}
test('detect outside consumers, including a renamed dependency, without executing the receiving game',t=>{
  for(const entry of ['thrum-app = { path = "../engine/crates/thrum-app" }',
    'sky={package="thrum-app",version="0.1"}','thrum-engine.workspace = true','[dependencies.thrum-engine]'])
    assert.deepEqual(detect(host(t,entry)),['thrum'])
  assert.deepEqual(detect(host(t,'# thrum-engine = { path = "other" }')),[])
})
test('newly installed worlds each get their own playable Thrum recipe',t=>{
  for(const target of ['both','cinder','river-bend']){
    const root=host(t,'thrum-app="0.1"')
    const file=join(root,'Cargo.toml'),before=fileHash(file)
    const result=init(root,undefined,target)
    const pinned=join(root,'world/grove/river-bend.choices.json')
    assert.equal(existsSync(pinned),target!=='cinder')
    if(target!=='cinder'){
      const {id,trees:[held]}=json(pinned)
      assert.equal(id,'river-bend')
      assert.equal(held.id,'fir/-6/-8')
      assert.equal(held.action,'keep')
    }
    const {selection,project}=doctor(root)
    assert.equal(project.name,'estuary')
    assert.equal(selection.engine,'thrum')
    for(const id of ['river-bend','cinder']){
      const path=join(root,'world',id+'.thrum.json')
      if(target!=='both'&&target!==id){assert(!existsSync(path));continue}
      const {opening,projection,visit,browser}=json(path)
      assert(opening&&visit.length>0&&browser&&projection.scatter.grass>0)
      assert.equal(json(join(root,result.worlds[id])).id,id)
    }
    assert.equal(fileHash(file),before)
    assert.throws(()=>init(root),/already has/)
  }
})
test('a project-owned biome prevents initialisation without partially installing another',t=>{
  const root=host(t,'thrum-engine="0.1"')
  mkdirSync(join(root,'world'))
  const path=join(root,'world/cinder.thrum.json')
  writeFileSync(path,'{}')
  assert.throws(()=>init(root),/already exists/)
  assert.equal(readFileSync(path,'utf8'),'{}')
  assert(!existsSync(join(root,'world/river-bend.thrum.json')))
  assert(!existsSync(join(root,'grove.json')))
})

test('an existing tree choice stays game-owned during sample installation',t=>{
  const root=host(t,'thrum-engine="0.1"')
  mkdirSync(join(root,'world/grove'),{recursive:true})
  const custom=join(root,'world/grove/river-bend.choices.json')
  writeFileSync(custom,'{"trees":[]}')
  assert.throws(()=>init(root),/already exists/)
  assert.equal(readFileSync(custom,'utf8'),'{"trees":[]}')
  assert(!existsSync(join(root,'world/grove/stand.json')))
  assert(!existsSync(join(root,'grove.json')))
})

