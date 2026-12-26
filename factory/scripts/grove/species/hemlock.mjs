// Western hemlock (Tsuga heterophylla) — shade-tolerant nodding-leader conifer module.
export const spec={
  id:'hemlock',label:'Western hemlock',scientific:'Tsuga heterophylla',biome:'temperate',
  archetype:'conifer',layer:'tree',variants:[0,1,2,3],
  atlas:['pnw-leaves','pnw-bark'],foliageMat:'pnwleaves',woodMat:'pnwbark',barkStrip:2,leafSlot:5,
  ranges:[10,27,160],pitch:6.2,crownRadius:2.0,stemRadius:.26,soilDepth:.22,
  niche:{dy:[.65,42],slope:[0,1.05],moisture:[.38,1],sun:[0,.75],shade:[.28,1],trail:1.6,affinity:'deep-shade'},
  wind:{stem:.52,branch:.74,flutter:.66,gust:.74,touchRadius:0},
  transmission:[.24,.48,.74,.26],roughness:{foliage:.81,wood:.88},
  forms:[
    {role:'understory',height:5.4,radius:.082,reach:1.6,crown:.09,rings:14,lean:.035,droop:.32,nodding:.85},
    {role:'pole',height:13.2,radius:.195,reach:2.85,crown:.24,rings:20,lean:.028,droop:.38,nodding:.92},
    {role:'mature',height:19.6,radius:.31,reach:3.65,crown:.28,rings:24,lean:.024,droop:.42,nodding:.88},
    {role:'nurse',height:3.2,radius:.048,reach:1.05,crown:.06,rings:10,lean:.065,droop:.26,nodding:.95}
  ],
  estMeshKiB:1380
}
