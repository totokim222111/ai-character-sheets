import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {lens} from './light.js'

const byId=id=>document.getElementById(id)
const status=byId('status')
function bytes(){
  const node=byId('data'),raw=node.textContent.trim()
  const buf=new Uint8Array(raw.length/4*3-(raw.endsWith('==')?2:raw.endsWith('=')?1:0))
  for(let i=0,j=0;i<raw.length;i+=1048576){
    const part=atob(raw.slice(i,i+1048576))
    for(let k=0;k<part.length;k++)buf[j++]=part.charCodeAt(k)
  }
  node.remove()
  return buf.buffer
}
async function boot(){
  const studio=lens(document.querySelector('main'))
  const {world,renderer,camera,floor}=studio
  const canvas=renderer.domElement
  const controls=new OrbitControls(camera,canvas)
  const data=await new GLTFLoader().parseAsync(bytes(),'')
  const model=data.scene,clips=data.animations
  model.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(model,true)
  const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
  if(!Number.isFinite(size.y)||size.y<1e-6)throw Error('Invalid height')
  // Uniform parent only. Do not scale joints or alter the source scene.
  const stage=new T.Group()
  stage.add(model)
  const height=1.78,scale=height/size.y
  stage.scale.setScalar(scale)
  stage.position.set(-center.x,-bounds.min.y,-center.z).multiplyScalar(scale)
  floor.position.y=-.0005
  world.add(stage)
  stage.updateMatrixWorld(true)
  const morphs=[],names=new Set(),bones=[]
  model.traverse(o=>{
    if(o.isBone)bones.push(o)
    if(!o.isMesh)return
    o.frustumCulled=false
    o.castShadow=o.receiveShadow=!o.material.transparent
    if(o.material.map)o.material.map.anisotropy=8
    if(o.morphTargetDictionary && o.morphTargetInfluences){
      morphs.push([o,Array.from(o.morphTargetInfluences)])
      Object.keys(o.morphTargetDictionary).forEach(k=>names.add(k))
    }
  })
  const head=bones.find(b=>/(^|[_:. ])head$/i.test(b.name))
  const keys=byId('keys'),select=byId('clips'),play=byId('play'),time=byId('time')
  keys.add(new Option('기본 표정·체형',''))
  for(const name of names)keys.add(new Option(name,name))
  keys.hidden=!names.size
  const mixer=new T.AnimationMixer(model)
  const facePoint=new T.Vector3()
  let action,clip,playing=false,dirty=true,close=false,following=false
  function centerFace(){
    if(head){
      head.getWorldPosition(facePoint)
      facePoint.y+=.06
      facePoint.z+=.045
    }else facePoint.set(0,1.61,0)
  }
  function frame(isFace){
    close=isFace
    centerFace()
    if(close)controls.target.copy(facePoint)
    else controls.target.set(0,.90,0)
    const extent=close?Math.max(.422,.425/camera.aspect):Math.max(2.03,1.17*size.x*scale/camera.aspect)
    const distance=extent/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)))
    camera.position.copy(controls.target).add(new T.Vector3(0,0,distance))
    controls.minDistance=.155
    controls.maxDistance=24
    following=close
    controls.update()
    for(const k of ['full','face'])byId(k).setAttribute('aria-pressed',String((k==='face')===close))
    dirty=true
  }
  controls.addEventListener('change',()=>{dirty=true})
  controls.addEventListener('start',()=>{following=false})
  function resize(){
    studio.resize(Math.min(1.75,devicePixelRatio))
    frame(close)
  }
  function restore(){
    for(const [o,base] of morphs){
      const a=o.morphTargetInfluences
      for(let i=0;i<base.length;i++)a[i]=base[i]
    }
  }
  function draw(){
    if(keys.value){
      for(const [o] of morphs)if(Object.hasOwn(o.morphTargetDictionary,keys.value)){
        o.morphTargetInfluences.fill(0)
        o.morphTargetInfluences[o.morphTargetDictionary[keys.value]]=1
      }
    }
    if(following){
      centerFace()
      camera.position.add(facePoint).sub(controls.target)
      controls.target.copy(facePoint)
    }
    controls.update()
    studio.draw()
    dirty=false
  }
  function setPlay(b){
    playing=!!b
    play.textContent=playing?'일시정지':'재생'
  }
  function sample(t){
    if(clip){
      // Keep the mixer independent of display overrides. Restore the current pose before applying a key.
      mixer.setTime(Math.min(+t,clip.duration))
      time.value=String(action.time)
    }
    dirty=true
  }
  function load(){
    if(!clips.length)return
    if(action)action.stop()
    restore()
    clip=clips[select.selectedIndex]
    time.max=String(clip.duration)
    action=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1).play()
    action.clampWhenFinished=true
    sample(0)
    setPlay(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  }
  for(const [i,c]of clips.entries())select.add(new Option(c.name||'Clip '+(i+1),String(i)))
  for(const el of [select,time,play])el.hidden=!clips.length
  byId('full').onclick=()=>frame(false)
  byId('face').onclick=()=>frame(true)
  byId('spin').onclick=e=>{
    controls.autoRotate=!controls.autoRotate
    e.currentTarget.setAttribute('aria-pressed',String(controls.autoRotate))
  }
  byId('save').onclick=()=>{
    const link=document.createElement('a')
    link.download='review.png';link.href=canvas.toDataURL('image/png');link.click()
  }
  select.onchange=load
  time.oninput=()=>{setPlay(false);action.paused=false;sample(time.value)}
  play.onclick=()=>{if(action.time>=clip.duration){action.paused=false;sample(0)}setPlay(!playing)}
  keys.onchange=()=>{dirty=true}
  // Swap display weights back after each draw. Mixer caches unchanged tracks.
  function render(){
    const original=keys.value?morphs.map(([o])=>Array.from(o.morphTargetInfluences)):null
    draw()
    if(original)morphs.forEach(([o],i)=>original[i].forEach((v,j)=>o.morphTargetInfluences[j]=v))
  }
  let then=performance.now()
  function tick(now){
    const dt=Math.min(.1,(now-then)*.001)
    then=now
    if(playing){
      const next=action.time+dt
      const repeat=data.parser.json.animations[select.selectedIndex].extras?.loop!==false
      if(next>=clip.duration && !repeat)setPlay(false)
      action.paused=false
      sample(next>=clip.duration && repeat?0:next)
    }
    if(dirty||controls.autoRotate)render()
    requestAnimationFrame(tick)
  }
  addEventListener('resize',resize)
  load();resize();render()
  status.hidden=true
  window.view={ready:true,studio,model,clips,controls,mixer}
  requestAnimationFrame(tick)
}
boot().catch(e=>{status.textContent='Error · '+e.message;status.hidden=false;console.error(e)})
