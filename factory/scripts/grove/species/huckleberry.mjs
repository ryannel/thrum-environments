// Red huckleberry (Vaccinium parvifolium) — airy green-twigged nurse-wood shrub module.
export const spec={
  id:'huckleberry',label:'Red huckleberry',scientific:'Vaccinium parvifolium',biome:'temperate',
  archetype:'shrub',layer:'shrub',variants:[0,1,2],
  atlas:['pnw-leaves','pnw-forbs','pnw-bark'],foliageMat:'pnwleaves',accentMat:'pnwforbs',woodMat:'pnwbark',
  barkStrip:3,leafSlot:2,accentSlot:5,
  ranges:[3.5,10,38],pitch:1.45,crownRadius:.38,stemRadius:.035,soilDepth:.14,
  niche:{dy:[.45,35],slope:[0,1.02],moisture:[.35,1],sun:[.08,.75],shade:[.22,1],trail:.62,affinity:'nurse-wood'},
  wind:{stem:.54,branch:.80,flutter:.88,gust:.82,touchRadius:.45},
  transmission:[.44,.76,.94,.34],roughness:{foliage:.76,wood:.78},
  forms:[
    {height:.78,reach:.52,canes:6,arch:.24,blossom:0,berry:.75,woodTint:[.22,.39,.15],airy:true},
    {height:1.28,reach:.78,canes:8,arch:.31,blossom:0,berry:.85,woodTint:[.20,.37,.14],airy:true},
    {height:1.72,reach:.96,canes:9,arch:.36,blossom:0,berry:.60,woodTint:[.19,.34,.13],airy:true}
  ],
  estMeshKiB:440
}
