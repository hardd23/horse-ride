import type {Ride} from './horse'

export function controls(ride:Ride){
  const held=new Set<string>()
  const pause=document.querySelector<HTMLButtonElement>('#pause')!
  const full=document.querySelector<HTMLButtonElement>('#full')!
  let paused=false
  function setPause(value:boolean){
    paused=value
    held.clear()
    document.body.classList.toggle('paused',value)
    pause.ariaLabel=value?'Продолжить':'Пауза'
  }
  pause.onclick=()=>setPause(!paused)
  document.querySelector<HTMLButtonElement>('#resume')!.onclick=()=>setPause(false)
  full.onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.onfullscreenchange=()=>{
    full.ariaLabel=document.fullscreenElement?'Выйти из полного экрана':'На весь экран'
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    if(e.code==='Space'||e.code==='KeyP'){
      e.preventDefault()
      setPause(!paused)
    }
    if(e.code==='KeyF')full.click()
    if(paused)return
    if(e.code==='KeyW')ride.change(1)
    if(e.code==='KeyS')ride.change(-1)
    held.add(e.code)
  })
  addEventListener('keyup',e=>held.delete(e.code))
  addEventListener('blur',()=>held.clear())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)})
  return {get paused(){return paused},get steer(){return Number(held.has('KeyD'))-Number(held.has('KeyA'))}}
}
