// Red alder (Alnus rubra) — riparian broadleaf pioneer tree species module.
export const spec={
  id:'alder',label:'Red alder',scientific:'Alnus rubra',biome:'temperate',
  archetype:'broadleaf-tree',layer:'tree',variants:[0,1,2,3],
  atlas:['pnw-leaves','pnw-bark'],foliageMat:'pnwleaves',woodMat:'pnwbark',barkStrip:1,leafSlot:0,
  ranges:[9,24,140],pitch:4.4,crownRadius:1.85,stemRadius:.19,soilDepth:.18,
  niche:{dy:[.14,4.8],slope:[0,.88],moisture:[.42,1],sun:[.35,1],shade:[0,.68],trail:1.5,affinity:'riparian-pioneer'},
  wind:{stem:.58,branch:.82,flutter:.86,gust:.82,touchRadius:0},
  transmission:[.36,.68,.88,.26],roughness:{foliage:.78,wood:.82},
  forms:[
    {role:'sapling',height:3.6,radius:.052,reach:1.25,trunks:1,tiers:3,lean:.09,spread:.78},
    {role:'bank',height:7.8,radius:.135,reach:2.55,trunks:2,tiers:4,lean:.14,spread:.92},
    {role:'canopy',height:12.6,radius:.215,reach:3.45,trunks:1,tiers:5,lean:.06,spread:.86},
    {role:'gap',height:9.4,radius:.165,reach:3.1,trunks:2,tiers:4,lean:.11,spread:1.04}
  ],
  estMeshKiB:1420
}
