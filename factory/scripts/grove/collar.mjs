// Rain falls in streaks off a wall. Debris settles in small pockets at its
// base. Seed the pocket in wall space and give the final root to one tile.
import {random,TAU} from './math.mjs'
import {worldXZ,foundationDistance} from './foundation.mjs'

export function collar(f,bounds,{seed,stock,density,bank,put,margin}){
  const [l,t,r,b]=bounds,[x,z]=f.center
  if(x+f.reach<l||x-f.reach>r||z+f.reach<t||z-f.reach>b)return
  const types=['rock','litter','tuft','sorrel','fern'].filter(k=>stock[k]?.length)
  if(!types.length)return
  for(let edge=0;edge<4;edge++){
    const across=edge<2,sign=edge%2?1:-1
    const length=f.size[across?0:1],half=f.size[across?1:0]*.5
    const n=Math.ceil(length/.39)
    for(let j=0;j<n;j++){
      const key='collar/'+f.id+'/'+edge+'/'+j,q=random(seed,key)
      const along=((j+q())/n-.5)*length
      const reach=q(.095,.33),leaves=q()<.32
      const count=q()<.28?1:Math.floor(q(4,11))
      for(let i=0;i<count;i++){
        const id=key+'/'+i,p=random(seed,id)
        const kind=i===0&&stock.fern?.length&&p()<.18?'fern':
          i===0&&stock.tuft?.length?'tuft':
          leaves&&stock.litter?.length&&p()<.78?'litter':
          stock.rock?.length&&p()<.78?'rock':types[Math.floor(p()*types.length)]
        const ids=stock[kind],asset=kind+'-'+ids[Math.floor(p()*ids.length)]
        const size=kind==='rock'?p(.021,.095):kind==='fern'?p(.32,.68):
          kind==='tuft'?p(.42,.92):p(.55,1.08)
        const radius=margin(asset)*size+.004
        const u=along+p(-.24,.24),d=Math.max(radius,reach*p(.5,1.9))
        if(d>1)continue
        const v=sign*(half+d)
        const [a,c]=across?worldXZ(f,u,v):worldXZ(f,v,u)
        if(a<l||a>=r||c<t||c>=b||foundationDistance(f,a,c)<radius-.001)continue
        if(p()>=density(kind,a,c))continue
        const h=bank(a,c)
        if(h.dy<.09||h.slope>.68||h.clearance<radius)continue
        const stone=kind==='rock',leaf=kind==='litter'
        put(id,asset,a,c,size,p(0,TAU),{collar:true,sy:stone?size*p(.52,.96):size,
          y:h.y+(stone?-size*.075:leaf?.001:-.007),tilt:[-h.dz,h.dx],
          tone:p(.64,1.09),range:stone?.41:.92})
      }
    }
  }
}
