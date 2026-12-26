// Pacific bleeding heart (Dicentra formosa) — woodland wildflower forb module.
export const spec={
  id:'bleedingheart',label:'Pacific bleeding heart',scientific:'Dicentra formosa',biome:'temperate',
  archetype:'forb',layer:'ground',variants:[0,1],
  atlas:['pnw-forbs','pnw-bark'],foliageMat:'pnwforbs',woodMat:'pnwbark',barkStrip:3,leafSlot:2,flowerSlot:3,
  ranges:[2.4,6.4,15.5],pitch:.68,crownRadius:.19,stemRadius:.01,soilDepth:.14,
  niche:{dy:[.24,14],slope:[0,.84],moisture:[.48,1],sun:[.08,.72],shade:[.22,.92],trail:.26,affinity:'humus-carpet'},
  wind:{stem:.46,branch:.68,flutter:.84,gust:.74,touchRadius:.24},
  transmission:[.42,.86,.58,.68],roughness:{foliage:.76},
  forms:[
    {style:'bleedingheart',height:.34,spread:.28,leaves:11,scapes:3,blooms:5},
    {style:'bleedingheart',height:.44,spread:.36,leaves:15,scapes:5,blooms:7}
  ],
  estMeshKiB:190
}
