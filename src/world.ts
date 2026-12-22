import {grove} from './botany'
import {paint} from './paint'
const soil=paint('soil',{vertexColors:true})
import * as T from 'three'

const {sin,cos,abs} = Math
const length = 24
export const path = (s:number) => 6*sin(s*.064+.4)+3.2*sin(s*.103-1.6)+9*sin(s*.027)
export const level = (s:number) => .8*sin(s*.074)+1.5*sin(.033*s+1)
function height(x:number,s:number){
  const bank = Math.max(0,abs(x)-1.8)
  return level(s)+Math.min(bank*.23,1)*(1.2+.75*sin(x*.5+s*.22)+.55*cos(s*.38)+.3*sin(x*1.7-s*.54)) + bank*.034
}
function randomSource(seed:number){
  let n = (seed+571)*32423
  return ()=> ((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
const surface = new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const solid = new T.MeshLambertMaterial({flatShading:true})
const trunk = new T.CylinderGeometry(.57,1,1,8)
const crown = new T.DodecahedronGeometry(1)
const rock = new T.IcosahedronGeometry(1)
function geometry(points:number[],colors:number[]){
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
// A single spruce has overlapping whorls and uneven drooping tips.
function spruce(){
  const rand=randomSource(87), points:number[]=[], colors:number[]=[]
  for(let i=0;i<7;i++){
    const y=.31+i*.097,r=1-i*.113
    for(let j=0;j<11;j++){
      const a=j*2*Math.PI/11+i*4, b=a+.62
      const shade=.6+.25*rand()+i*.04
      const t=y-rand()*.08
      points.push(0,y+.25-i*.019,0, r*cos(b),y,r*sin(b), r*1.12*cos(a+.24),t,r*1.12*sin(a+.24),
                  0,y+.25-i*.019,0,r*1.12*cos(a+.24),t,r*1.12*sin(a+.24),r*cos(a),y,r*sin(a))
      for(let k=0;k<18;k++) colors.push(shade)
    }
  }
  return geometry(points,colors)
}
const pine=spruce()
function section(id:number){
  const start=id*length,rand=randomSource(id)
  const group=new T.Group()
  group.position.z=-start
  const contacts=id===0?grove(group,path,height):[]
  const uv:number[]=[]
  const pts:number[]=[],rgb:number[]=[],indices:number[]=[]
  const offsets=[-65,-45,-32,-24,-18,-14,-11,-9,-7,-6,-5,-4,-3.5,-3,-2.7,-2.4,-2.2,-2]
  for(let i=-9;i<=9;i++) offsets.push(i*.2)
  offsets.push(...offsets.slice(0,18).reverse().map(x=>-x))
  const stride=offsets.length
  for(let row=0;row<=72;row++){
    const s=start+row/3
    const noise=randomSource(id*72+row)
    for(const u of offsets){
      const x=u+(noise()-.5)*.17
      const d=abs(x)
      const edge=1.92+.13*sin(s*1.3)+.12*sin(x*4+s*2)+.26*noise()
      const dirt=new T.Color(0xc69962).lerp(new T.Color(0xe7bd83),.5+.43*cos((d-1)*4))
      const grass=new T.Color(0x658034).lerp(new T.Color(0xa4ad46),.5+.4*sin(s*.68+x))
      const c=dirt.lerp(grass,T.MathUtils.smoothstep(d,edge-.21,edge+.17)).multiplyScalar(.82+noise()*.27)
      uv.push(x,s)
      if(id===0){
        let shade=1
        for(const [u,along,r] of contacts){
          const d2=((x-u)**2+(s-along)**2)/(r*r)
          if(d2<1)shade=Math.min(shade,.47+.53*T.MathUtils.smoothstep(d2,0,1))
        }
        c.setScalar(shade)
      }
      const k=pts.length/3
      if(row && k%stride)indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
      pts.push(path(s)+x,height(x,s),start-s)
      rgb.push(c.r,c.g,c.b)
    }
  }
  const ground=geometry(pts,rgb)
  ground.setIndex(indices)
  ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ground.computeVertexNormals()
  const floor=new T.Mesh(ground,id===0?soil:surface)
  floor.receiveShadow=true
  group.add(floor)
  const batches=new Map<T.BufferGeometry,Array<[T.Matrix4,T.Color]>>()
  const obj=new T.Object3D()
  function place(g:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.rotation.set(0,rand()*6.28,tilt)
    obj.updateMatrix()
    if(!batches.has(g))batches.set(g,[])
    batches.get(g)!.push([obj.matrix.clone(),new T.Color(color).multiplyScalar(.78+rand()*.4)])
  }
  const pick=(list:number[])=>list[Math.floor(rand()*list.length)]
  if(id!==0)for(const side of [-1,1]){
    for(let i=0;i<64;i++){
      const s=start+rand()*length, u=side*(4.2+rand()*38)
      const x=path(s)+u,y=height(u,s)-.52,z=start-s
      const h=7.5+rand()*9, w=.012*h+rand()*.12
      const fir=rand()<.58,birch=!fir && rand()<.52
      const bark=birch?0xeee5c9:pick([0x634130,0x543729,0x79513a])
      place(trunk,bark,x,y+h*.44,z,w,h*.88,w)
      if(fir){
        const r=h*(.12+rand()*.09)
        place(pine,pick([0x285839,0x3f723b,0x23543b,0x537b36]),x,y,z,r,h,r)
      }else{
        if(birch)for(let j=0;j<12;j++){
          const a=rand()*.61, radius=w*(1-.48*a)
          place(trunk,0x493c32,x+rand()*.09-.045,y+h*a,z,radius,.04+rand()*.13,radius)
        }
        for(let j=0;j<6;j++){
          const a=j*2.4,r=1.4+rand()*1.7
          const by=y+h*(.58+j*.055)
          place(trunk,bark,x,by-1.1,z,w*.42,2.8,w*.42,.66)
          place(crown,pick([0x84a63a,0x52822e,0x719932,0xa9b936]),x+cos(a)*1.65,by,z+sin(a)*1.65,r,r*.86,r)
        }
      }
    }
  }
  const blades:number[]=[],tones:number[]=[]
  for(let i=0;i<2450;i++){
    const u=(rand()<.5?-1:1)*(1.92+rand()**2*10),s=start+rand()*length
    const x=path(s)+u,y=height(u,s)-.045,z=start-s
    if(id===0){
      const a=(rand()-.5)*4.45,r=.009+rand()**4*.057
      if(i%3===0)place(rock,pick([0x9c896e,0x786956,0xe3d2b3]),path(s)+a,height(a,s),z,r*1.35,r*.31,r)
      continue
    }
    const h=(.11+rand()*.36)*Math.min(1,abs(u)-1.67)
    const c=new T.Color(pick([0x92af36,0xbac94c,0x648833,0x50792b,0xd5c750]))
    for(let j=-1;j<=1;j++){
      const dx=j*h*.4
      blades.push(x-.045,y,z,x+.045,y,z,x+dx,y+h*(.67+rand()*.58),z+rand()*.15)
      tones.push(c.r*.44,c.g*.44,c.b*.44,c.r*.6,c.g*.6,c.b*.6,c.r,c.g,c.b)
    }
    if(i%16===0 && h>.18){
      const petals=pick([0xffcc32,0xfff5d8,0xb195fa])
      for(let j=0;j<4;j++)place(rock,petals,x+rand()*.3,y+h*.8+rand()*.15,z+rand()*.27,.052,.046,.052)
    }
    if(i%12===0 && abs(u)>2.6){
      const r=.12+rand()**2*.73
      place(rock,pick([0x71852a,0x507b29,0x3f692d,0x85806a]),x,y,z,r*1.35,r*.87,r)
    }
    if(i%9===0){
      const a=(rand()-.5)*4.5,r=.014+rand()**3*.075
      place(rock,pick([0xa68359,0x967450,0xe8c989]),path(s)+a,height(a,s),z,r,r*.38,r*.76)
    }
  }
  const herbs=new T.Mesh(geometry(blades,tones),surface)
  herbs.receiveShadow=true
  group.add(herbs)
  for(const [g,instances] of batches){
    const mesh=new T.InstancedMesh(g,g===pine?surface:solid,instances.length)
    instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.castShadow=g!==rock
    mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
export function forest(scene:T.Scene){
  const segments=new Map<number,T.Group>()
  return (distance:number)=>{
    const current=Math.floor(distance/length)
    for(const [id,part] of segments)if(id<current-1){
      scene.remove(part)
      for(const item of part.children){
        if(item instanceof T.InstancedMesh)item.dispose()
        else if(item instanceof T.Mesh)item.geometry.dispose()
      }
      segments.delete(id)
    }
    for(let i=current-1;i<=current+3;i++)if(!segments.has(i)){
      const part=section(i)
      segments.set(i,part)
      scene.add(part)
    }
  }
}


