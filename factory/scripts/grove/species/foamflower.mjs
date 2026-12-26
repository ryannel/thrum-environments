// Three-leaf foamflower (Tiarella trifoliata) — delicate raceme damp-shade forb module.
export const spec={
  id:'foamflower',label:'Three-leaf foamflower',scientific:'Tiarella trifoliata',biome:'temperate',
  archetype:'forb',layer:'ground',variants:[0,1],
  atlas:['pnw-forbs','pnw-bark'],foliageMat:'pnwforbs',woodMat:'pnwbark',barkStrip:3,leafSlot:4,flowerSlot:4,
  ranges:[2.1,5.6,13.5],pitch:.58,crownRadius:.17,stemRadius:.008,soilDepth:.12,
  niche:{dy:[.22,18],slope:[0,.92],moisture:[.52,1],sun:[.04,.60],shade:[.30,1],trail:.20,affinity:'damp-shade'},
  wind:{stem:.42,branch:.62,flutter:.82,gust:.70,touchRadius:.20},
  transmission:[.40,.74,.92,.38],roughness:{foliage:.77},
  forms:[
    {style:'foamflower',height:.26,spread:.24,leaves:9,spikes:2},
    {style:'foamflower',height:.36,spread:.30,leaves:13,spikes:4}
  ],
  estMeshKiB:145
}
