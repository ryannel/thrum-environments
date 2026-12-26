// Red-osier dogwood (Cornus sericea) — crimson-stemmed riparian shrub module.
export const spec={
  id:'dogwood',label:'Red-osier dogwood',scientific:'Cornus sericea',biome:'temperate',
  archetype:'shrub',layer:'shrub',variants:[0,1,2],
  atlas:['pnw-leaves','pnw-forbs','pnw-bark'],foliageMat:'pnwleaves',accentMat:'pnwforbs',woodMat:'pnwbark',
  barkStrip:3,leafSlot:3,accentSlot:4,
  ranges:[4.0,12,48],pitch:1.38,crownRadius:.48,stemRadius:.045,soilDepth:.20,
  niche:{dy:[.06,2.1],slope:[0,.76],moisture:[.62,1],sun:[.30,1],shade:[0,.58],trail:.68,affinity:'waterline'},
  wind:{stem:.52,branch:.76,flutter:.80,gust:.78,touchRadius:.55},
  transmission:[.30,.64,.82,.28],roughness:{foliage:.79,wood:.72},
  forms:[
    {height:1.05,reach:.68,canes:8,arch:.36,blossom:.45,berry:0,woodTint:[.54,.12,.09],opposite:true},
    {height:1.62,reach:.94,canes:10,arch:.45,blossom:.65,berry:0,woodTint:[.58,.11,.08],opposite:true},
    {height:2.12,reach:1.18,canes:11,arch:.52,blossom:.35,berry:0,woodTint:[.52,.10,.08],opposite:true}
  ],
  estMeshKiB:510
}
