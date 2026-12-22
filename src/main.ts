import './style.css'
import { createView } from './render'
import { forest } from './world'
import { horse, Ride, gaits } from './horse'
import { controls } from './controls'
import { pose } from './camera'

const {scene,camera,draw}=createView()
const update=forest(scene)
const {model:head,animate}=horse()
scene.add(head)
const ride=new Ride()
const input=controls(ride)
const label=document.querySelector('#gait')!
const bars=document.querySelectorAll('.bars i')
let last=performance.now(),previous=-1
function frame(now:number){
  const dt=Math.min(.08,(now-last)/1000)
  last=now
  if(!input.paused){
    ride.advance(dt,input.steer)
    update(ride.distance)
    pose(camera,head,ride)
    animate(ride,dt)
    if(previous!==ride.gait){
      previous=ride.gait
      label.textContent=gaits[ride.gait]
      bars.forEach((bar,i)=>bar.classList.toggle('on',i<ride.gait))
    }
    draw()
  }
  requestAnimationFrame(frame)
}
addEventListener('resize',draw)
requestAnimationFrame(frame)

