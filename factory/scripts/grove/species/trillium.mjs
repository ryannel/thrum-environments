// Western trillium (Trillium ovatum) — three-bract old-growth duff wildflower module.
export const spec={
  id:'trillium',label:'Western trillium',scientific:'Trillium ovatum',biome:'temperate',
  archetype:'forb',layer:'ground',variants:[0,1],
  atlas:['pnw-forbs','pnw-bark'],foliageMat:'pnwforbs',woodMat:'pnwbark',barkStrip:3,leafSlot:0,flowerSlot:1,
  ranges:[2.2,5.8,14.0],pitch:.96,crownRadius:.14,stemRadius:.008,soilDepth:.18,
  niche:{dy:[.38,22],slope:[0,.78],moisture:[.44,1],sun:[.04,.55],shade:[.36,1],trail:.32,affinity:'old-growth-duff'},
  wind:{stem:.36,branch:.48,flutter:.68,gust:.55,touchRadius:.18},
  transmission:[.48,.96,.92,.88],roughness:{foliage:.70},
  forms:[
    {style:'trillium',height:.29,spread:.17,stems:1,blush:0},
    {style:'trillium',height:.34,spread:.21,stems:2,blush:.45}
  ],
  estMeshKiB:110
}
