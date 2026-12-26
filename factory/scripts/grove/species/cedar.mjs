// Western redcedar (Thuja plicata) — temperate rainforest conifer species module.
// Builders upgrading cedar edit this file (and reusable helpers in organ-mesh.mjs)
// without touching sibling species.
export const spec={
  id:'cedar',label:'Western redcedar',scientific:'Thuja plicata',biome:'temperate',
  archetype:'conifer',layer:'tree',variants:[0,1,2,3],
  atlas:['pnw-leaves','pnw-bark'],foliageMat:'pnwleaves',woodMat:'pnwbark',barkStrip:0,leafSlot:4,
  ranges:[11,30,180],pitch:6.8,crownRadius:2.4,stemRadius:.36,soilDepth:.28,
  niche:{dy:[.35,28],slope:[0,.95],moisture:[.48,1],sun:[0,.85],shade:[.15,1],trail:1.8,affinity:'wet-shelf'},
  wind:{stem:.42,branch:.68,flutter:.54,gust:.65,touchRadius:0},
  transmission:[.20,.44,.68,.24],roughness:{foliage:.80,wood:.90},
  forms:[
    {role:'riparian',height:16.4,radius:.34,reach:3.6,crown:.14,rings:22,lean:.048,droop:.34,sweep:.42},
    {role:'shade',height:20.8,radius:.42,reach:3.9,crown:.22,rings:25,lean:.022,droop:.41,sweep:.48},
    {role:'veteran',height:25.2,radius:.56,reach:4.8,crown:.18,rings:26,lean:.031,droop:.46,sweep:.52},
    {role:'young',height:6.4,radius:.11,reach:1.75,crown:.08,rings:13,lean:.045,droop:.24,sweep:.30}
  ],
  estMeshKiB:1650
}
