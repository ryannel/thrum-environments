// Lady fern (Athyrium filix-femina) — lacy doubly-pinnate wet-hollow fern module.
export const spec={
  id:'ladyfern',label:'Lady fern',scientific:'Athyrium filix-femina',biome:'temperate',
  archetype:'fern',layer:'ground',variants:[0,1,2],
  atlas:['pnw-leaves','pnw-bark'],foliageMat:'pnwleaves',woodMat:'pnwbark',barkStrip:3,leafSlot:6,
  ranges:[4.4,11.5,26],pitch:.92,crownRadius:.28,stemRadius:.02,soilDepth:.16,
  niche:{dy:[.18,8],slope:[0,.92],moisture:[.58,1],sun:[.05,.65],shade:[.25,1],trail:.35,affinity:'wet-hollow'},
  wind:{stem:.62,branch:.78,flutter:.90,gust:.86,touchRadius:.38},
  transmission:[.44,.74,.96,.30],roughness:{foliage:.79,wood:.88},
  forms:[
    {fronds:16,height:.78,width:.24,curl:1.52,lift:1.28,dimorphic:false,tint:[.76,1.02,.52]},
    {fronds:22,height:1.08,width:.27,curl:1.68,lift:1.22,dimorphic:false,tint:[.72,.98,.48]},
    {fronds:12,height:.54,width:.22,curl:1.22,lift:1.36,dimorphic:false,tint:[.82,1.04,.58]}
  ],
  estMeshKiB:280
}
