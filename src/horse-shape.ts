import * as T from 'three'
import {paint} from './paint'

export const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
export const {sin,cos,PI,exp}=Math

export const smooth=T.MathUtils.smoothstep
export const tint=(a:number,b:number,t:number)=>new T.Color(a).lerp(new T.Color(b),t)

// Closed cross sections share their seam vertices, including their normals.
// The last two coordinates store free length and phase for flexible hair.
type Sample=(t:number,angle:number)=>[T.Vector3,T.Color,number?,number?]
export class Surface {
  private xyz:number[]=[]
  private rgb:number[]=[]
  private flex:number[]=[]
  private indices:number[]=[]

  rings(steps:number,sides:number,sample:Sample){
    for(let i=0;i<=steps;i++){
      const start=this.xyz.length/3
      for(let j=0;j<sides;j++){
        const [p,c,weight=0,delay=0]=sample(i/steps,2*PI*j/sides)
        this.xyz.push(p.x,p.y,p.z)
        this.rgb.push(c.r,c.g,c.b)
        this.flex.push(weight,delay)
        if(i){
          const a=start+j,b=start+(j+1)%sides
          this.indices.push(a-sides,a,b,b,b-sides,a-sides)
        }
      }
    }
  }

  // A flattened, swept section keeps the width of a leather strap or a lock of hair.
  sweep(points:T.Vector3[],axis:T.Vector3,width:number,depth:number,
        color:number,options:{hair?:boolean,delay?:number,segments?:number,sides?:number}={}){
    const curve=new T.CatmullRomCurve3(points)
    const {hair=false,delay=0,segments=24,sides=10}=options
    const base=new T.Color(color)
    const p=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3()
    this.rings(segments,sides,(t,a)=>{
      if(a===0){
        curve.getPoint(t,p)
        const forward=curve.getTangent(t)
        normal.crossVectors(forward,axis).normalize()
        across.crossVectors(normal,forward).normalize()
      }
      const taper=hair?(.16+.84*smooth(t,0,.21))*(1-.998*Math.pow(t,2.2)):1
      const q=p.clone().addScaledVector(across,width*sin(a)*taper)
        .addScaledVector(normal,depth*cos(a)*taper)
      const shade=hair? .67+.29*cos(a)**2+.32*exp(-((t-.38)**2)/.031) : .68+.32*cos(a)**2
      return [q,base.clone().multiplyScalar(shade),hair?t*t:0,delay]
    })
  }

  mesh(parent:T.Group,material=paint('coat',{vertexColors:true,side:T.DoubleSide})){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('flex',new T.Float32BufferAttribute(this.flex,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const model=new T.Mesh(g,material)
    parent.add(model)
    return model
  }
}

// Interpolate measured profiles without hard breaks between sections.
export function profile(values:number[],t:number){
  const u=T.MathUtils.clamp(t,0,1)*(values.length-1)
  const i=Math.floor(u),f=u-i
  const at=(n:number)=>values[T.MathUtils.clamp(n,0,values.length-1)]
  const a=at(i),b=at(i+1),m=(b-at(i-1))*.5,n=(at(i+2)-a)*.5
  return a+f*(m+f*(3*(b-a)-2*m-n+f*(2*(a-b)+m+n)))
}

export function crest(t:number){
  return profile([-.355,-.353,-.368,-.398,-.441,-.488,-.535,-.572,-.59],t)
}
export const neckZ=(t:number)=>-1.155+t*.88

// Fine streaks follow the lay of the coat in model space, even when the ears swivel.
function fur(ear=false){
  const mat=paint('coat',{vertexColors:true,side:T.DoubleSide})
  const compile=mat.onBeforeCompile.bind(mat)
  mat.customProgramCacheKey=()=>ear?'ear-fur':'neck-fur'
  mat.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('brushUV = position.xy;',
      ear?'brushUV=vec2(position.x+.18*position.y+.21*position.z,position.y);':
      'brushUV=vec2(position.x+.18*position.y+.09*position.z,position.z-.41*position.y);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`
      vec2 hairUV=vec2(brushUV.x+.004*sin(26.*brushUV.y+13.*brushUV.x),brushUV.y);
      vec4 fibres=texture2D(pigment,hairUV*vec2(1.85,.19));
      diffuseColor.rgb*=.74+.28*fibres.b+.13*fibres.g+.11*fibres.r;
      #include <alphamap_fragment>`)
  }
  return mat
}

export function anatomy(root:T.Group){
  const coat=new Surface()
  coat.rings(72,64,(t,a)=>{
    const y=crest(t),z=neckZ(t)
    const depth=profile([.175,.195,.218,.254,.285,.31,.325,.34,.352],t)
    const radius=profile([.107,.115,.12,.138,.166,.186,.204,.224,.254],t)
    const down=1-cos(a)
    const ridge=exp(-((down-.32-.24*t)**2)/.061)
    const hollow=exp(-((down-.72-.29*t)**2)/.035)
    const shoulder=exp(-((down-1.06)**2)/.11)*t
    const x=radius*sin(a)*(1+.103*ridge-.074*hollow+.11*shoulder)
    const p=V(x,y-depth*down,z)
    const color=tint(0x6e3327,0xbe7247,.21+.61*exp(-down*1.65)+.16*ridge)
    const shadow=exp(-((x+.036)**2)/.003)*exp(-down*3.5)
    color.multiplyScalar(1-.45*shadow-.23*hollow+.12*shoulder+.045*sin(17*t+6*down))
    return [p,color]
  })

  // Poll, temples, cheeks and the longer, narrowing bridge of the nose.
  coat.rings(68,56,(t,a)=>{
    const y=-.336-.636*t
    const z=profile([-1.163,-1.184,-1.21,-1.245,-1.29,-1.35,-1.412,-1.464,-1.504,-1.53],t)
    const w=profile([.002,.116,.132,.139,.128,.106,.088,.081,.089,.003],t)
    const depth=profile([.002,.139,.165,.174,.186,.158,.124,.108,.105,.003],t)
    const cheek=exp(-((t-.38)**2)/.014)
    const x=sin(a)*w*(1+.052*cheek*cos(a))
    const c=tint(0x8a422b,0xc37a4b,.3+.6*exp(-t*4)+.08*cos(a*4))
    c.lerp(new T.Color(0x4a3029),smooth(t,.68,.93))
    return [V(x,y,z+depth*cos(a)),c]
  })
  coat.mesh(root,fur())
}

export function ear(root:T.Group,side:number){
  const pivot=new T.Group()
  pivot.position.set(side*.081,-.393,-1.155)
  root.add(pivot)
  const shell=new Surface()
  shell.rings(48,48,(t,a)=>{
    const w=profile([.027,.034,.04,.044,.044,.041,.034,.021,.0003],t)
    const d=profile([.034,.034,.032,.028,.025,.022,.015,.009,.0003],t)
    const fold=smooth(t,.06,.34)*(1-smooth(t,.84,1))
    const u=sin(a),back=cos(a)
    // The opening faces forward. Curl the edges around a shallow concave bowl.
    const inside=smooth(-back,.06,.68)*fold
    const x=side*(.017*sin(t*PI)-.024*t*t*t*t)+w*u
    const z=d*back+.033*inside-.014*u*u*fold-.039*t*t+.012*sin(PI*t)
    const rim=smooth(Math.abs(u),.73,.99)
    const c=tint(0x9f5537,0x281f20,smooth(t,.05,.83))
    c.lerp(new T.Color(0x22191a),.69*rim+.28*smooth(t,.79,1))
    c.lerp(new T.Color(0x694039),inside)
    c.multiplyScalar(1.01+.42*exp(-((u-side*.33)**2)/.16)+.065*cos(a*11+t*3))
    return [V(x,.214*t+.007*u*side*fold,z),c]
  })
  // Short hairs follow the fold towards the tip.
  for(let i=0;i<38;i++){
    const f=i/38,u=side*(.015+.018*sin(i*13))
    const y=.008+f*.072,z=.031+.006*cos(i*4)
    shell.sweep([V(u,y,z-.014),V(u+.008*side,y+.014,z),
      V(u+.014*side,y+.023+.01*sin(i*17),z-.003)],V(1,0,0),
      .00072,.00056,i%3?0x5b3326:0xb77848,{hair:true,segments:6,sides:4})
  }
  shell.mesh(pivot,fur(true))
  return pivot
}




