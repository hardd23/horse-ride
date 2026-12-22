import {anatomy,ear,smooth} from './horse-shape'
import {bridle,mane} from './horse-detail'
import * as T from 'three'

export const gaits=['Стоим','Шаг','Рысь','Галоп']
const speeds=[0,1.8,3.9,7.6]
export class Ride {
  gait=1
  speed=speeds[1]
  distance=0
  offset=0
  turn=0
  phase=0
  change(delta:number){this.gait=T.MathUtils.clamp(this.gait+delta,0,3)}
  advance(dt:number,steer:number){
    this.speed=T.MathUtils.damp(this.speed,speeds[this.gait],2.4,dt)
    if(this.speed<.005)this.speed=0
    this.turn=T.MathUtils.damp(this.turn,steer*.34,5,dt)
    this.offset=T.MathUtils.clamp(this.offset+Math.sin(this.turn)*this.speed*dt,-1.58,1.58)
    this.distance+=this.speed*Math.cos(this.turn)*dt
    this.phase+=dt*Math.PI*2*Math.min(1,this.speed)*(.69+.135*this.speed)
  }
}

export function horse(){
  const model=new T.Group()
  const neck=new T.Group()
  model.add(neck)
  anatomy(neck)
  bridle(neck)
  const ears=[ear(neck,-1),ear(neck,1)]
  const wave=mane(neck)
  let time=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')

  function animate(ride:Ride,dt:number){
    time+=dt
    const {phase,speed,turn}=ride
    const run=smooth(speed,3.9,7.6)
    const motion=Math.min(1,speed)*(reduced.matches?.2:1)
    const beat=phase*2-.6
    // Shorter head movement at trot, then a longer nod in the canter.
    const nod=(.016-.009*smooth(speed,1.8,3.9))*Math.sin(beat)*(1-run)+.026*run*Math.sin(phase-.8)
    neck.rotation.x=motion*nod
    neck.rotation.y=-.082*turn+motion*.009*Math.sin(phase-.42)
    neck.position.z=-.014*motion*Math.cos(beat)
    wave.set(phase,motion*(.38+.62*run),run)
    ears.forEach((pivot,i)=>{
      const side=i*2-1
      const cycle=(time+i*3.4)%(i?7.3:5.8)
      const listen=smooth(cycle,1.3,1.79)*(1-smooth(cycle,2.12,2.82))
      const flick=Math.sin(cycle*24)*Math.exp(-((cycle-3.7)**2)/.018)
      const alert=reduced.matches?0:listen+.16*flick
      pivot.rotation.set(
        -.12+.14*alert+.035*motion*Math.cos(beat+i*.34),
        -side*(.65+.16*i+.97*alert+.083*Math.sin(time*1.4+i)),
        -side*(.21+.053*i+.29*alert+.042*motion*Math.sin(phase+i)),
        'ZXY')
    })
  }
  return {model,animate}
}

