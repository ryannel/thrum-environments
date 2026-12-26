// Deer fern (Struthiopteris spicant) — dimorphic evergreen shaded-bank fern module.
export const spec={
  id:'deerfern',label:'Deer fern',scientific:'Struthiopteris spicant',biome:'temperate',
  archetype:'fern',layer:'ground',variants:[0,1,2],
  atlas:['pnw-leaves','pnw-bark'],foliageMat:'pnwleaves',woodMat:'pnwbark',barkStrip:3,leafSlot:7,
  ranges:[3.8,9.8,22],pitch:.84,crownRadius:.22,stemRadius:.015,soilDepth:.14,
  niche:{dy:[.32,26],slope:[.12,1.08],moisture:[.46,1],sun:[0,.58],shade:[.34,1],trail:.28,affinity:'shaded-bank'},
  wind:{stem:.34,branch:.52,flutter:.62,gust:.58,touchRadius:.28},
  transmission:[.24,.46,.72,.22],roughness:{foliage:.72,wood:.88},
  forms:[
    {fronds:18,height:.46,width:.14,curl:.92,lift:.54,dimorphic:true,fertile:5,tint:[.42,.66,.38]},
    {fronds:22,height:.58,width:.15,curl:.86,lift:.48,dimorphic:true,fertile:7,tint:[.38,.62,.35]},
    {fronds:13,height:.34,width:.13,curl:.78,lift:.62,dimorphic:true,fertile:3,tint:[.46,.70,.42]}
  ],
  estMeshKiB:250
}
