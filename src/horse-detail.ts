import * as T from 'three'
import {paint,seeded} from './paint'
import {Surface,V,crest,neckZ,PI,sin,cos,profile} from './horse-shape'

export function bridle(root:T.Group){
  const tack=new Surface()
  const brass=new T.MeshStandardMaterial({color:0xe0ab5d,metalness:.3,roughness:.47})
  const leather=0x3d231e
  const along=V(0,0,1),vertical=V(0,1,0)
  function strap(path:T.Vector3[],axis:T.Vector3,width:number){
    tack.sweep(path,axis,width,.004,leather)
  }
  function ring(pos:T.Vector3,r:number,thickness:number){
    const hoop=new T.Mesh(new T.TorusGeometry(r,thickness,8,36),brass)
    hoop.position.copy(pos)
    hoop.rotation.y=PI/2
    root.add(hoop)
  }
  // Padded crownpiece behind the ears and a narrower browband in front.
  const poll:T.Vector3[]=[]
  for(let i=-12;i<=12;i++){
    const a=i*1.66/12
    poll.push(V(.131*sin(a),-.335-.177*(1-cos(a)),-1.075-.052*sin(a)**2))
  }
  tack.sweep(poll,along,.022,.007,0x291b19)
  tack.sweep(poll.map(p=>p.clone().add(V(.005*p.x/.14,.006,0))),along,.017,.005,0x583326)
  for(const offset of [-.013,.013]){
    tack.sweep(poll.map(p=>p.clone().add(V(.009*p.x/.14,.01,offset))),along,.00095,.001,0xc48651)
  }
  strap([V(-.14,-.478,-1.123),V(-.123,-.462,-1.27),V(0,-.471,-1.374),
    V(.123,-.462,-1.27),V(.14,-.478,-1.123)],vertical,.011)

  for(const side of [-1,1]){
    const p=(x:number,y:number,z:number)=>V(side*x,y,z)
    const bit=p(.105,-.856,-1.466)
    ring(bit,.033,.004)
    strap([p(.13,-.476,-1.122),p(.147,-.543,-1.194),p(.137,-.662,-1.31),
      p(.108,-.756,-1.401),p(.105,-.824,-1.466)],along,.012)
    strap([p(.131,-.494,-1.116),p(.141,-.583,-1.079),p(.14,-.7,-1.112),p(0,-.758,-1.198)],along,.009)
    strap([p(0,-.772,-1.556),p(.074,-.766,-1.514),p(.1,-.765,-1.443),
      p(.081,-.774,-1.344),p(0,-.794,-1.315)],vertical,.014)
    const keeper=p(.133,-.465,-1.104)
    const button=new T.Mesh(new T.SphereGeometry(.012,24,14),brass)
    button.position.copy(keeper)
    button.scale.z=.79
    root.add(button)
    // Both reins run from the bit, outside the cheek, back towards the hands.
    const line=[p(.122,-.852,-1.44),p(.161,-.794,-1.333),p(.201,-.732,-1.19),
      p(.223,-.671,-1.03),p(.237,-.613,-.85),p(.229,-.566,-.66),p(.174,-.51,-.36)]
    tack.sweep(line,vertical,.012,.006,0x38221c)
    tack.sweep(line.map(q=>q.clone().add(p(.001,.008,.002))),vertical,.002,.0049,0x8a5436)
    tack.sweep(line.slice(0,2),vertical,.014,.006,leather)
  }
  tack.mesh(root)
}

export function mane(root:T.Group){
  const hair=new Surface()
  const rand=seeded(931)
  const colors=[0x281d1c,0x372322,0x46302b,0x31201e,0x50332a,0x251c1e]
  const color=()=>colors[Math.floor(rand()*colors.length)]
  const axis=V(0,0,1)
  // Follow the crest with overlapping locks, each with its own sweep and loose ends.
  for(let i=0;i<66;i++){
    const t=.164+.82*(i+rand()*.8)/66
    const z=neckZ(t),y=crest(t)
    const side=-1
    const height=.021+rand()*.024
    const length=.114+rand()*.157
    const curl=.077+rand()*.168
    const width=profile([.112,.116,.139,.174,.212],t)
    const delay=t*3.3+rand()*.43
    const x=side*width
    const points=[
      V(-side*(.01+.022*rand()),y-.023,z),
      V(.004+.009*sin(t*30)+(rand()-.5)*.016,y+height*.69,z+.01),
      V(x*.4,y+height*.56,z+curl*.38),
      V(x*.71,y-.027,z+curl*.59),
      V(x*1.05,y-length*.42,z+curl*.78),
      V(x*(1.06+rand()*.25),y-length,z+curl)]
    hair.sweep(points,axis,.014+rand()*.016,.006+rand()*.009,color(),{hair:true,delay})
    for(let j=0;j<13;j++){
      const dz=(rand()-.5)*.066
      const spread=rand()*.027
      const fine=points.map((q,k)=>q.clone().add(V(
        side*(spread+sin(k*1.7+i)*.005)*k/5,
        Math.sin(PI*k/5)*spread+(rand()-.5)*.009,
        dz+(rand()-.5)*.012)))
      fine[5].x+=side*(rand()-.3)*.047
      fine[5].y+=rand()*.098-.042
      hair.sweep(fine,axis,.00055+rand()*.00175,.00084,
        j%4===0?0x92634e:color(),{hair:true,delay,segments:16,sides:4})
    }
  }
  // A low forelock falls over the forehead. Loose tips break its silhouette.
  for(let i=0;i<135;i++){
    const x=(rand()-.5)*.101,h=.008+rand()*.032-.017*(x/.052)**2
    const fine=i%3!==0
    const dx=.031+(rand()-.5)*.037
    const knots=[V(x,-.352,-1.126),V(x+.003,-.342-.013*(x/.052)**2,-1.165),
      V(x+dx*.5,-.349+h,-1.19),V(x+dx,-.367+h*.44,-1.237),
      V(x+dx+.019,-.442,-1.344)]
    hair.sweep(knots,V(1,0,0),fine?.001:.011,fine?.001:.008,
      i%11===0?0x865e49:color(),{hair:true,delay:rand(),segments:15,sides:6})
  }
  for(let i=0;i<74;i++){
    const x=(rand()-.5)*.075
    const spread=(rand()-.27)*.093,h=.013+rand()*.039
    hair.sweep([V(x,-.35,-1.156),V(x+.005,-.333,-1.154),
      V(x+.58*spread,-.348+h,-1.174),V(x+spread,-.362+h*.93,-1.18-rand()*.042)],
      axis,.0014,.00087,i%5===0?0x94644c:color(),{hair:true,delay:rand(),segments:12,sides:4})
  }
  const wave={value:new T.Vector3()}
  const material=paint('coat',{vertexColors:true,side:T.DoubleSide})
  const coatShader=material.onBeforeCompile.bind(material)
  material.customProgramCacheKey=()=>'horse-mane'
  material.onBeforeCompile=(shader,renderer)=>{
    coatShader(shader,renderer)
    shader.uniforms.wave=wave
    shader.vertexShader='attribute vec2 flex; uniform vec3 wave;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        float beat=wave.x-flex.y-1.7*flex.x;
        transformed+=wave.y*flex.x*vec3(.017*sin(beat),.014*cos(beat*2.),.024*wave.z+.011*sin(beat));`)
  }
  hair.mesh(root,material)
  return wave.value
}



