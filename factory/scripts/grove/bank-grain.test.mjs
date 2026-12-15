import test from 'node:test'
import assert from 'node:assert/strict'
import {coverTextureBytes,gradeGrain,scatterLayer} from './bank-grain.mjs'

test('the browser reserves both mip chains and the white fallback even when the field is empty',()=>{
  assert.equal(coverTextureBytes(),0)
  for(const [side,total] of [[64,43692],[128,174764],[256,699052]]){
    assert.equal(coverTextureBytes({grain:Buffer.alloc(side*side)}),total)
  }
  assert.throws(()=>coverTextureBytes({grain:[]}),/Unsupported/)
})

test('shingle follows its parent mineral and spends memory only on admitted stones',async()=>{
  const chip=async (mineral,grainSize,n=1)=>scatterLayer({product:{layer:{pages:[{counts:[n,1]}]}}},{},{mineral,grainSize})
  const water=await chip('riverstone')
  assert.deepEqual(water,await chip('riverstone',256))
  assert.equal(water.grain.length,65536)
  const patches=Array.from({length:4},()=>[])
  water.grain.forEach((v,i)=>patches[(i>>15)*2+((i>>7)&1)].push(v))
  assert.equal(new Set(patches.map(p=>p.join(','))).size,4)
  for(const p of patches){
    assert(p.every(v=>Number.isInteger(v)&&v>=83&&v<=253))
    const mean=p.reduce((a,b)=>a+b)/p.length
    assert(Math.abs(mean-168)<9)
  }
  assert.notDeepEqual(water.mineral.pixels,(await chip('basalt',256)).mineral.pixels)
  assert.equal((await chip('basalt',128)).grain.length,128**2)
  assert.equal((await chip('gneiss',256,0)).grain.length,64**2)
  await assert.rejects(chip('riverstone',1024),/grain sheet/)
  const flat=Buffer.alloc(64,123)
  assert(gradeGrain(flat,8).every(v=>v===168))
  flat[7]=255
  assert(gradeGrain(flat,8)[7]>240)
})
