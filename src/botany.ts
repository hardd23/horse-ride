import * as T from 'three'
import { paint,seeded } from './paint'

// Draw small, transparent sprays to layer on the branches of the 3D trees.
function brush(type:'leaves'|'sprig'|'fir'|'grass'|'daisy'|'blue'|'gold'){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')!
  const rnd=seeded(34)
  function line(x:number,y:number,a:number,b:number,width:number,color:string){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(a,b)
    ctx.stroke()
  }
  function dab(x:number,y:number,w:number,h:number,angle:number,color:string){
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,angle,0,Math.PI*2)
    ctx.fillStyle=color
    ctx.fill()
  }
  if(type==='leaves'||type==='sprig'){
    for(let i=0;i<60;i++){
      const a=i*2.4,r=Math.sqrt(rnd())*178
      const x=256+r*Math.cos(a),y=250+r*Math.sin(a)
      const tone=96+Math.floor(100*rnd()+.13*(440-y))
      dab(x,y,46,36,a,'#555950')
      for(let j=0;j<85;j++){
        const px=x+(rnd()-.5)*118,py=y+(rnd()-.5)*103
        const lum=tone+Math.floor((y-py)*.59+48*rnd())
        dab(px,py,7+rnd()*12,4+rnd()*5,rnd()*2-1,`rgb(${lum},${lum},${lum-5})`)
      }
    }
  }else if(type==='fir'){
    for(let i=0;i<44;i++){
      const x=30+rnd()*452,y=130+Math.abs(x-256)*.87+rnd()*48
      const tone=105+Math.floor(rnd()*145)
      line(256,24,x,y,9,'#777977')
      for(let j=0;j<55;j++){
        const t=rnd(),u=256+(x-256)*t,v=24+(y-24)*t
        line(u,v,u+(rnd()-.5)*86,v+18+rnd()*65,4+rnd()*5,`rgb(${tone},${tone},${tone})`)
      }
    }
  }else if(type==='grass'){
    for(let i=0;i<114;i++){
      const x=rnd()*512,y=60+rnd()*384,dx=(rnd()-.5)*190
      const shade=90+Math.floor(rnd()*160)
      ctx.beginPath()
      ctx.moveTo(x-4,512)
      ctx.quadraticCurveTo(x+dx*.24,y+35,x+dx,y)
      ctx.quadraticCurveTo(x+dx*.32,y+50,x+4,512)
      ctx.fillStyle=`rgb(${shade},${shade},${shade-14})`
      ctx.fill()
    }
  }else{
    for(let i=0;i<10;i++){
      const x=38+rnd()*436,y=55+rnd()*230,w=11+rnd()*10
      const base=x+(.5-rnd())*99
      line(base,512,x,y,4,'#58662e')
      for(let j=0;j<5;j++){
        const t=.14+rnd()*.72
        dab(x+(base-x)*t,y+(512-y)*t,22,5,(j%2?1:-1)*.8,'#829044')
      }
      const color=type==='daisy'?'#fff9dd':type==='gold'?'#ffc24a':'#889be0'
      for(let j=0;j<9;j++){
        const a=j*.698
        dab(x+w*Math.cos(a),y+w*.61*Math.sin(a),w*.82,w*.36,a,color)
      }
      dab(x,y,w*.69,w*.48,0,type==='blue'?'#4a568c':'#cd821e')
    }
  }
  if(type==='leaves'){
    ctx.fillStyle='#979b8d'
    ctx.fillRect(0,0,512,512)
    for(let j=0;j<220;j++){
      const x=rnd()*512,y=rnd()*512,tone=92+rnd()*100
      for(let k=0;k<36;k++){
        const px=x+(rnd()-.5)*69,py=y+(rnd()-.5)*48
        const t=tone+rnd()*55
        dab(px,py,3+rnd()*9,2+rnd()*4,rnd()*2-1,`rgb(${t},${t},${t})`)
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return paint('leaf',{map,alphaTest:.42,side:T.DoubleSide})
}
const sprig=brush('sprig'),leaves=brush('leaves'),fir=brush('fir'),grass=brush('grass')
const flowers=[brush('daisy'),brush('blue'),brush('gold')]
const wood=paint('bark')
const plane=new T.PlaneGeometry()

const foliage=new T.SphereGeometry(1,12,9)
const positions=foliage.getAttribute('position')
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)
  const r=1+.12*Math.sin(7*x+2*y)*Math.cos(8*z)+.08*Math.sin(7*y+5*z)
  positions.setXYZ(i,x*r,y*r,z*r)
}
foliage.computeVertexNormals()
const limb=new T.CylinderGeometry(.46,1,1,11)
const boulder=new T.IcosahedronGeometry(1,1)
const stone=paint('leaf',{flatShading:true})
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const up=v(0,1,0)

export function grove(group:T.Group,path:(s:number)=>number,height:(x:number,s:number)=>number){
  const rng=seeded(562)
  const pick=<A>(a:A[])=>a[Math.floor(rng()*a.length)]
  const batches=new Map<T.Material,Array<[T.Matrix4,T.Color]>>()
  const obj=new T.Object3D()
  const contacts:number[][]=[]
  function add(mat:T.Material,color:number,pos:T.Vector3,w:number,h:number,d:number,rotation:T.Quaternion){
    obj.position.copy(pos)
    obj.scale.set(w,h,d)
    obj.quaternion.copy(rotation)
    obj.updateMatrix()
    if(!batches.has(mat))batches.set(mat,[])
    batches.get(mat)!.push([obj.matrix.clone(),new T.Color(color).multiplyScalar(.83+.29*rng())])
  }
  function branch(a:T.Vector3,b:T.Vector3,w:number,color:number){
    const delta=b.clone().sub(a)
    add(wood,color,a.clone().lerp(b,.5),w,delta.length(),w,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
  }
  function spray(mat:T.Material,color:number,at:T.Vector3,w:number,h:number,count:number,lean=0){
    const a=rng()*Math.PI
    for(let j=0;j<count;j++){
      const rotation=new T.Euler(lean,a+j*Math.PI/count,(rng()-.5)*.32,'YXZ')
      add(mat,color,at,w,h,1,new T.Quaternion().setFromEuler(rotation))
    }
  }

  function foliageTips(center:T.Vector3,r:number,tone:number){
    for(let j=0;j<12;j++){
      const a=j*2.4,t=.25+1.6*rng()
      const offset=v(Math.cos(a)*Math.sin(t),Math.cos(t)*.78,Math.sin(a)*Math.sin(t))
      const pos=center.clone().addScaledVector(offset,r*.94)
      add(sprig,tone,pos,r*1.05,r*.72,1,new T.Quaternion().setFromUnitVectors(v(0,0,1),offset.normalize()))
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<45;i++){
      const s=i<5?[3.9,8,12.6,17,22][i]+(sign===1?1.1:0):rng()*24
      const u=sign*(i<5?3.6+rng()*1.9:6+rng()*30)
      const x=path(s)+u,y=height(u,s),z=-s
      const h=8+rng()*8,w=.17+h*.011+rng()*.11
      const conifer=i<5?(i===2||i===4):rng()<.48
      const birch=!conifer&&(i===1||rng()<.35)
      const color=birch?0xe1d6bc:pick([0x675047,0x715442,0x59413a])
      const base=v(x,y-.44,z),top=v(x+rng()-.5,y+h*.86,z+rng()-.5)
      const at=(t:number)=>base.clone().lerp(top,t)
      branch(base,top,w,color)
      if(Math.abs(u)<12)contacts.push([u,s,w*4])
      if(birch){
        for(let j=0;j<23;j++){
          const t=.04+rng()*.57,a=at(t)
          a.x+=rng()*.075-.04
          branch(a,a.clone().add(v(.01,.035+rng()*.125,.012)),w*(1-.53*t),0x524941)
        }
      }
      if(conifer){
        const tone=pick([0x416858,0x416b5a,0x4a7258,0x536d48])
        for(let j=0;j<11;j++){
          const r=(1-j*.077)*h*.39
          spray(fir,tone,at(.34+j*.078),r,r*.65+1.3,3,.12)
        }
      }else{
        for(let j=0;j<8;j++){
          const a=j*2.4,r=1+rng()*1.9
          const t=.48+.057*j
          const end=at(t+.1).add(v(Math.cos(a)*r,.45,Math.sin(a)*r))
          const fork=at(t-.17).lerp(end,.57).add(v(0,-.33,0))
          branch(at(t-.17),fork,w*.54,color)
          branch(fork,end,w*.3,color)
          const shade=pick([0x879c51,0x748947,0x9caa58,0x65834e,0xb4b964])
          if(Math.abs(u)<9)foliageTips(end,2.13,shade)
          add(leaves,shade,end,2.14,1.68,1.98,new T.Quaternion().setFromEuler(new T.Euler(.23,a,.23)))
        }
      }
    }
    for(let i=0;i<105;i++){
      const s=rng()*24,u=sign*(3.38+rng()*10),r=.23+rng()**2*.87
      const pos=v(path(s)+u,height(u,s)+r*.25,-s)
      if(i%4===0){
        add(stone,0x898571,pos,r*.86,r*.49,r*.7,new T.Quaternion())
      }else{
        for(let k=0;k<4;k++){
          const clump=pos.clone().add(v(Math.sin(k*2)*r*.54,k===0?r*.35:0,Math.cos(k*2)*r*.42))
          if(Math.abs(u)<7)foliageTips(clump,r*.73,0x91a45b)
          add(leaves,pick([0x678046,0x95a154,0x567650,0xa8b460]),clump,r*.74,r*.59,r*.74,new T.Quaternion().setFromEuler(new T.Euler(.33,k,.41)))
        }
      }
      contacts.push([u,s,r*1.22])
    }
    for(let i=0;i<690;i++){
      const s=rng()*24,u=sign*(2.07+rng()**1.6*6.7)
      const h=(.29+rng()*.46)*Math.min(1,Math.abs(u)-1.73)
      const pos=v(path(s)+u,height(u,s)+h*.38-.03,-s)
      spray(grass,pick([0x9eaa58,0x92a050,0xbebb70,0x758f53,0xd1bc70]),pos,.24+rng()*.48,h,2)
      if(i%6===0&&Math.abs(u)<4.6){
        pos.y+=.165
        spray(pick(flowers),0xffffff,pos,.46+rng()*.44,h+.35,2)
      }
    }
  }
  for(let i=0;i<1050;i++){
    const s=rng()*24,u=(i%2?1:-1)*(1.74+rng()*1.41+.12*Math.sin(s*1.6))
    const h=(.09+rng()*.27)*Math.min(1,Math.abs(u)-1.35)
    spray(grass,pick([0xb1b76d,0xa7a359,0x859255]),v(path(s)+u,height(u,s)+h*.37-.012,-s),.15+rng()*.2,h,1)
  }
  for(const [mat,list] of batches){
    const mesh=new T.InstancedMesh(mat===wood?limb:mat===stone?boulder:mat===leaves?foliage:plane,mat,list.length)
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.castShadow=mat===wood||mat===leaves||mat===fir||mat===stone
    mesh.receiveShadow=true
    group.add(mesh)
  }
  return contacts
}



