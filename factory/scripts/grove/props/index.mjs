// Game-independent plans. These camera points are in the placement frame,
// in metres. Loading the catalogue never imports a game's generators.
export const trailProps={
  waylamp:{
    label:'Ridge waylamp',tags:['trail','lantern','lighting','copper','post'],
    distances:[13,34],front:'+z',
    inspect:[
      {name:'Lens and stays',point:[0,1.997,0],eye:[.35,1.91,-.76],width:.82},
      {name:'Enamel badge',point:[0,1.242,-.097],eye:[-.24,1.33,-.74],width:.49},
      {name:'Cast boot',point:[0,.168,0],eye:[.43,.44,-.64],width:.42}
    ]
  }
}

export function propPlan(id,name=id){
  const {label,front,distances,inspect}=trailProps[id]
  const lods=distances.map((distance,i)=>({id:name+['-mid','-far'][i],distance}))
  return {label,closed:true,front,lods,inspect}
}

export function propList(){
  return Object.entries(trailProps).map(([id,{label,tags,distances,front}])=>({
    id,label,kind:'prop',tags,distances,front,source:'stock',command:'prop '+id}))
}
