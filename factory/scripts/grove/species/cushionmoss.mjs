// Forest cushion moss (Hylocomium splendens) — rock-and-root bryophyte cushion module.
export const spec={
  id:'cushionmoss',label:'Forest cushion moss',scientific:'Hylocomium splendens',biome:'temperate',
  archetype:'bryophyte',layer:'ground',variants:[0,1],
  atlas:['pnw-forbs'],foliageMat:'pnwforbs',leafSlot:7,
  ranges:[2.8,7.8,18.0],pitch:.54,crownRadius:.22,stemRadius:0,soilDepth:.02,
  niche:{dy:[.16,38],slope:[0,1.15],moisture:[.55,1],sun:[0,.56],shade:[.30,1],trail:.35,affinity:'rock-and-root'},
  wind:{stem:0,branch:0,flutter:.08,gust:.1,touchRadius:0},
  transmission:null,roughness:{foliage:.92},
  forms:[
    {lobes:4,radius:.24,height:.085},
    {lobes:6,radius:.34,height:.115}
  ],
  estMeshKiB:120
}
