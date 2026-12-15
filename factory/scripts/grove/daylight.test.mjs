import test from 'node:test'
import assert from 'node:assert/strict'
import {deviceSettings,lightSetting,shooting} from './thrum-scene.mjs'
import {daylight} from './daylight.mjs'

const world={river:{fall:.02},grid:{origin:[-43,-256],width:113,length:398}}
const shot={eye:[7,3,8],at:[0,1.3,-1],name:'Main'}
const probe={water:{},shots:[shot],extent:[1280,720]}
const banks=[
  {affinity:'land',amount:.87,depth:12,softness:1.75,granularity:3,erosion:.72,centre:[3,-14]},
  {affinity:'water',amount:.76,depth:3,softness:1,granularity:4.7,erosion:.95},
  {amount:.66,depth:50,softness:22,granularity:28}
]
const settings={
  sun:[179,20],weather:{coverage:.71,depth_scale:.34,kind:.19,banks},
  river:{foam:1.5,bands:[.11,.22]},metal:{detail:'quality'},browser:{detail:'quality',economy:true},
  lighting:{grove:{daylight:{softMist:1,brokenSky:1,coolShade:.92}}},
}
test('a woodland light works with the active banks and a named grade, preserving game data and point of view',()=>{
  const original=structuredClone(settings)
  const setup=key=>shooting(probe,{world},'stills',deviceSettings(lightSetting(settings,key),'metal'))
  const a=setup(),b=setup('grove')
  assert.deepEqual(setup('grove'),b)
  assert.deepEqual(settings,original)
  for(const key of ['water','shots','sun','extent','grove','temporal'])assert.deepEqual(a[key],b[key])
  assert.equal(a.weather.depth_scale,.34)
  assert(b.weather.depth_scale>a.weather.depth_scale&&b.weather.coverage>a.weather.coverage)
  assert.deepEqual(b.weather.banks.map(b=>b.amount),banks.map(b=>b.amount))
  assert.deepEqual(b.weather.banks[0].centre,banks[0].centre)
  assert(b.weather.banks[0].softness>banks[0].softness)
  assert(b.weather.banks[0].erosion<b.weather.banks[1].erosion)
  assert.equal(b.weather.banks[1].softness,banks[1].softness)
  assert.deepEqual(b.weather.banks[2],banks[2])
  assert(!a.look&&b.look.shadow[2]>b.look.shadow[0])
  assert.deepEqual(b.look.sunlit,[1,1,1])
})
test('sky, shade and mist can be evaluated independently without replacing a storm, clear sky or disabled weather',()=>{
  for(const shape of [{depth_scale:.42,coverage:0},{depth_scale:.38,coverage:1},{depth_scale:1.8,coverage:.68}]){
    const original={weather:{...shape,kind:.16,banks}}
    const test=structuredClone(original)
    daylight(test,{brokenSky:1})
    assert.deepEqual(test,original)
    daylight(test,{coolShade:.5})
    assert.deepEqual(test.weather,original.weather)
  }
  for(const weather of [false,null,undefined]){
    const s={weather}
    daylight(s,{softMist:1,brokenSky:.78})
    assert.deepEqual(s,{weather})
  }
  for(const control of [{coolShade:2},{softMist:'1'},{brokenSky:-.1},{light:.5},false,[]])
    assert.throws(()=>daylight({},control))
})
test('High water is a default only on quality devices and still respects cost and explicit choices',()=>{
  const preset=(options,device)=>shooting(probe,{world},'stills',deviceSettings(options,device)).water
  const metal=preset(settings,'metal'),web=preset(settings,'browser')
  assert.equal(metal.lean,false)
  assert.equal(web.lean,true)
  assert.equal(preset({...settings,metal:{}},'metal').lean,true)
  assert.equal(preset({...settings,river:{...settings.river,lean:true}},'metal').lean,true)
  assert.equal(preset({...settings,river:{...settings.river,lean:false}},'browser').lean,false)
  assert.equal(settings.river.lean,undefined)
  assert.deepEqual(metal.bands,web.bands)
})

test('distant and walkable materials follow the terrain beds regardless of lens, exposure or backend',()=>{
  const strata={strike:90,dip:-45,spacing:9,fracture:1.2}
  const look=(device,profile)=>shooting(probe,{world,strata:profile},'stills',deviceSettings(settings,device)).grove.bedding
  const p=look('metal',strata)
  assert.deepEqual(p,look('browser',strata))
  assert(Math.abs(p[0])<1e-8&&p[1]===1&&Math.abs(p[2]+1)<1e-8&&p[3]===3.6)
  assert.equal(look('metal',undefined),undefined)
  assert.equal(look('browser',{...strata,fracture:0}),undefined)
  assert.throws(()=>look('browser',{...strata,dip:90}),/bedding/)
})
