import {illustration} from './paint'
import * as T from 'three'

export function createView() {
  const scene = new T.Scene()
  scene.background = new T.Color(0xffeabb)
  scene.fog = new T.FogExp2(0xd4e1dd, .031)
  const renderer = new T.WebGLRenderer({antialias:true})
  document.body.prepend(renderer.domElement)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const camera = new T.PerspectiveCamera(64, 1, .025, 130)
  const sun = new T.DirectionalLight(0xffe3ac, 2.72)
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:95})
  sun.shadow.normalBias = .035
  sun.shadow.bias = -.00025
  scene.add(new T.HemisphereLight(0xfff9ed,0xe5dbca,1.96), sun, sun.target)
  function resize(){
    camera.aspect = innerWidth/innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(innerWidth,innerHeight)
  }
  resize()
  addEventListener('resize',resize)
  const render=illustration(renderer)
  function draw(){
    if (Math.abs(camera.position.z-10-sun.target.position.z)>3) {
      sun.target.position.copy(camera.position).add(new T.Vector3(0,-2,-10))
      sun.position.copy(sun.target.position).add(new T.Vector3(8,43,-14))
      sun.shadow.needsUpdate = true
    }
    render(scene,camera)
  }
  return {scene,camera,draw}
}




