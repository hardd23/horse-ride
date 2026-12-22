import * as T from 'three'
import {level,path} from './world'
import type {Ride} from './horse'

export function pose(camera:T.Camera,head:T.Group,ride:Ride){
  const {distance:s,phase:p,speed:v,offset,turn}=ride
  const trot=T.MathUtils.smoothstep(v,1.8,3.9)
  const run=T.MathUtils.smoothstep(v,3.9,7.6)
  const motion=Math.min(1,v)*(matchMedia('(prefers-reduced-motion: reduce)').matches?.2:1)
  const sway=Math.sin(p)*(.032-.017*trot)*motion
  const lift=motion*((.018+trot*.032)*(1-run)*Math.sin(2*p)+run*.068*Math.sin(p+.6))
  const yaw=-Math.atan((path(s+4)-path(s-1))/5)-turn*.72
  const pitch=-.105+Math.atan((level(s+5)-level(s))/5)
  camera.position.set(path(s)+offset+sway,level(s)+2.12+lift,-s)
  camera.rotation.set(pitch+lift*.1,yaw,-sway*.32-turn*.042,'YXZ')
  head.position.copy(camera.position)
  head.position.y+=-.073+motion*.028*Math.sin(p+.9)-lift*.56
  head.rotation.set(pitch+.105+motion*.025*Math.sin(p-.7),yaw+sway*.57-turn*.12,-sway,'YXZ')
}

