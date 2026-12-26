// Red-belted bracket fungus (Fomitopsis pinicola) — deadwood shelf epiphyte module.
export const spec={
  id:'polypore',label:'Red-belted bracket fungus',scientific:'Fomitopsis pinicola',biome:'temperate',
  archetype:'fungi',layer:'epiphyte',variants:[0,1],
  atlas:['pnw-forbs'],foliageMat:'pnwforbs',leafSlot:6,
  ranges:[2.6,7.2,16.5],pitch:1.4,crownRadius:.12,stemRadius:.02,soilDepth:0,
  niche:{dy:[.25,40],slope:[0,1.4],moisture:[.42,1],sun:[0,.75],shade:[.20,1],trail:.4,affinity:'deadwood'},
  wind:{stem:0,branch:0,flutter:0,gust:0,touchRadius:0},
  transmission:null,roughness:{foliage:.58},
  forms:[
    {shelves:3,width:.18,depth:.12,thick:.042},
    {shelves:5,width:.24,depth:.15,thick:.052}
  ],
  estMeshKiB:95
}
