import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import manifest from '../manifest.json'
import { bodyMotion } from '../../physics/body-motion.mjs'
// Only the rebound comparison bundles both versions of the solver.
import { brakingClip } from '../../physics/braking.mjs'
import { createCharacterPhysics as previous } from 'previous-physics'
import { createCharacterPhysics as current } from '../../physics/character-physics.mjs'
function attachStop(pair,id){
 const versions=[previous,current]
 pair.forEach((p,i)=>{
  const {clip,readings}=brakingClip(T,p.root,id,versions[i])
  p.clips=[clip,...p.clips]
  p.readings=readings
 })
}
function showReadings(){
 const active=$('clip').value==='braking'
 const f=Math.min(80,S.seconds*60),index=Math.floor(f)
 for(const [i,key] of ['old','new'].entries()){
  const el=$(key),title=i?'수정 후':'수정 전'
  if(!active){if(el.textContent!==title)el.textContent=title;continue}
  const samples=players[i].readings
  const values=samples[index].map((x,j)=>{
   const v=T.MathUtils.lerp(x,samples[Math.min(index+1,80)][j],f-index)
   return Math.abs(v)<.05?'0.0':(v>0?'+':'')+v.toFixed(1)
  })
  const compact=S.mode==='pair'&&stage.clientWidth<640&&stage.clientWidth>stage.clientHeight
  el.textContent=title+(compact?'　하 '+values[2]:'　상 '+values[0]+'　중 '+values[1]+'　하 '+values[2])+' mm'
 }
}
const moveFile='motions/dots-verified/chatjip-v1-locomotion.glb'
let sourceMotion
const $=s=>document.getElementById(s), V=(...a)=>new T.Vector3(...a)
const params=new URLSearchParams(location.search), canvas=$('canvas'), stage=$('stage')
const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.toneMapping=T.NoToneMapping
renderer.outputColorSpace=T.LinearSRGBColorSpace
const hdr=new T.WebGLRenderTarget(2,2,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:4})
const ref=hdr.clone(), showDiff={value:false}
const post=new T.Scene(), quadcam=new T.OrthographicCamera(-1,1,1,-1,0,2)
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tex:{value:hdr.texture},refTex:{value:ref.texture},showDiff},
 vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 uv0; uniform sampler2D tex,refTex; uniform bool showDiff;
 void main(){vec3 c=max(texture2D(tex,uv0).rgb,vec3(0.0));c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
 if(showDiff){
  vec3 b=max(texture2D(refTex,uv0).rgb,vec3(0.));
  b=clamp((b*(2.51*b+.03))/(b*(2.43*b+.59)+.14),0.,1.);
  b=mix(12.92*b,1.055*pow(b,vec3(1./2.4))-.055,step(vec3(.0031308),b));
  vec3 d=c-b;
  float lum=dot(d,vec3(.299,.587,.114));
  vec3 tint=mix(vec3(.12,.48,1.),vec3(1.,.30,.17),smoothstep(-.08,.08,lum));
  c=mix(.18+.79*(b+c)*.5,tint,smoothstep(.04,.38,length(d)));
 }
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 gl_FragColor=vec4(c+(noise-.5)*.003,1.);}`})))
const camera=new T.OrthographicCamera(-1,1,1,-1,.02,12)
const scene=new T.Scene()
scene.background=new T.Color(.79,.84,.97)
const key=new T.DirectionalLight(0xfff7ee,1.74), fill=new T.DirectionalLight(0xe7efff,.71), rim=new T.DirectionalLight(0xfff8f2,.73)
scene.add(key,fill,rim,new T.HemisphereLight(0xffffff,0xd6c3c2,.58))
const ktx=new KTX2Loader().detectSupport(renderer).setWorkerLimit(2), loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
const states={actor:'J',mode:'pair',focus:'body',yaw:0,tilt:0,zoom:1,panX:0,panY:0,spin:false,clay:false,playing:false,seconds:0,len:0}
const S=states,players=[],clay=new T.MeshStandardMaterial({color:0xddd9d4,roughness:.86,side:T.DoubleSide})
let serial=0, dirty=true, id='',stack=false,w=0,h=0,span=0,last=0
const interactive=()=>{dirty=true}
function tabs(name,val){for(const b of $(name).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.v===val))}
function enable(k,q){$(k).setAttribute('aria-pressed',String(q));S[k]=q;interactive()}
function reset(full=true){S.zoom=1;S.panX=S.panY=0;if(full){S.yaw=0;S.tilt=0;enable('spin',false)}interactive()}
function mode(v){S.mode=v;tabs('mode',v);stage.classList.toggle('single',v!=='pair');showDiff.value=v==='diff';$('diff').hidden=!showDiff.value;$('old').hidden=v==='new'||showDiff.value;$('new').hidden=v==='old'||showDiff.value;interactive()}
function focus(v){S.focus=v;tabs('focus',v);reset(false)}
function dispose(p){
 p.mixer.stopAllAction();p.mixer.uncacheRoot(p.root);scene.remove(p.root)
 const seen=new Set()
 p.root.traverse(o=>{if(!o.isMesh)return
  o.geometry.dispose();o.skeleton?.dispose();o.userData.cutoutClay?.dispose()
  for(const m of [].concat(o.userData.original||o.material)){
   if(seen.has(m))continue
   seen.add(m);for(const t of Object.values(m))if(t?.isTexture){t.dispose();t.source.data?.close?.()}m.dispose()
  }
 })
}
async function read(path){
 let bytes
 if(OFFLINE){
  const index=DATAFILES[path]
  if(!index)throw Error('로컬 파일 목록에서 모델을 찾을 수 없습니다.')
  bytes=await new Promise((ok,fail)=>{
   const s=document.createElement('script'),key='load'+index
   s.src='./data/'+index+'.js'
   s.onerror=()=>{delete window[key];s.remove();fail(Error('뷰어 옆의 data 폴더를 확인하세요.'))}
   window[key]=b64=>{delete window[key];s.remove()
    if(Uint8Array.fromBase64)ok(Uint8Array.fromBase64(b64).buffer)
    else {const b=atob(b64),d=new Uint8Array(b.length);for(let i=0;i<b.length;i++)d[i]=b.charCodeAt(i);ok(d.buffer)}
   };document.head.append(s)
  })
 }else{
  const base=location.protocol==='file:'?'https://raw.githubusercontent.com/totokim222111/ai-character-sheets/main/3d-models/':'../'
  const r=await fetch(path.startsWith('https://')?path:base+path)
  if(!r.ok)throw Error(path+' ('+r.status+')')
  bytes=await r.arrayBuffer()
 }
 return loader.parseAsync(bytes,'')
}
function make(gltf){
 const root=gltf.scene,mixer=new T.AnimationMixer(root),face=[],rest=[],hide=[]
 root.traverse(o=>{
  if(o.isBone||o.isMesh||o.isGroup)rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()])
  if(!o.isMesh)return
  o.frustumCulled=false
  if(o.morphTargetDictionary?.blink!==undefined)face.push(o)
  o.userData.original=o.material
  if(o.material?.name?.startsWith('Ink')||o.material?.name==='Optical glass'||o.material?.name==='Cornea')hide.push(o)
 })
 const p={root,mixer,face,rest,hide,clips:gltf.animations,action:null}
 root.visible=false;scene.add(root);return p
}
const faces={blink:'눈 감기',blink_l:'왼쪽 윙크',blink_r:'오른쪽 윙크',joy:'활짝 웃기',fun:'미소',sorrow:'슬픔',angry:'화남',aa:'아',ih:'이',ou:'우',ee:'에',oh:'오',eyeWide:'눈 크게',eyeHappy:'웃는 눈',eyeSquint:'눈 가늘게',lookUp:'위 보기',lookDown:'아래 보기',mouthLaugh:'웃기',surprise:'놀람'}
const names={idle:'대기',walk:'걷기',run:'달리기',sprint:'전력 질주',leap:'도약',crouch:'숙이기',low:'낮은 자세',sit:'앉기',sitdown:'의자에 앉기',standup:'일어서기',seattalk:'앉아서 대화',talk:'대화',dance:'춤',interact:'상호작용',cast:'주문',nod:'끄덕이기',folio:'책 안기',distance:'원거리',lift:'팔 들어 올리기',roll:'구르기',awaken:'일어나기',Sitting_Idle_Loop:'앉은 자세',UAL1_Sitting_Enter:'앉기',UAL1_Sitting_Idle_Loop:'앉은 자세 2',UAL1_Sitting_Exit:'일어서기',GemV4_StandBreathe_Loop:'대기',GemV4_Walk_Loop:'걷기',GemV4_Jog_Loop:'달리기',GemV4_Sprint_Loop:'전력 질주',GemV4_ExitToWalk:'걷기 전환',GemV4_Disagree_Loop:'고개 젓기',GemV4_PhoneTalk_Loop:'통화',GemV4_SpellFocus_Loop:'주문',ChatjipV1_Walk_Loop:'걷기',ChatjipV1_Run_Loop:'달리기',ChatjipV1_Idle_Loop:'대기'}
function play(yes){S.playing=yes;$('play').textContent=yes?'정지':'재생';interactive()}
function selectClip(name,run=false){
 play(false);S.seconds=S.len=0
 for(const p of players){
  p.mixer.stopAllAction()
  for(const [o,x,q,s] of p.rest){o.position.copy(x);o.quaternion.copy(q);o.scale.copy(s)}
  for(const o of p.face){delete o.userData.savedWeights;o.morphTargetInfluences.fill(0)}
  if(FIT||REBOUND){
   const weapon=p.root.getObjectByName('spear')
   if(weapon)weapon.visible=!!name&&name!=='braking'&&!name.startsWith('ChatjipV1_')
  }
  const clip=p.clips.find(a=>a.name===name);p.action=null
  if(clip){
   S.len=clip.duration;p.action=p.mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1)
   p.action.clampWhenFinished=true;p.action.play();p.action.paused=true
  }
 }
 $('clip').value=name;$('time').disabled=!S.len
 play(run&&S.len>0)
}
function toggle(){if(!window.ready||!players.length)return
 if(!S.len){const opt=[...$('clip').options].find(x=>/^(walk|ChatjipV1_Walk_Loop|GemV4_Walk_Loop)$/.test(x.value));selectClip((opt||$('clip').options[1]).value,true);if(S.focus==='body')focus('all')}
 else play(!S.playing)}
// Keep cutouts in the game atlas. Removing its alpha channel fills the armholes.
function clayFor(o){
 const source=o.userData.original
 if(!(source.alphaTest>0 && (source.map||source.alphaMap)))return clay
 if(!o.userData.cutoutClay){
  const m=clay.clone()
  m.map=source.map;m.alphaMap=source.alphaMap;m.alphaTest=source.alphaTest;m.side=source.side
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=diffuse;')
  }
  o.userData.cutoutClay=m
 }
 return o.userData.cutoutClay
}
function setClay(on){
 enable('clay',on)
 for(const p of players){
  p.root.traverse(o=>{if(o.isMesh)o.material=on?clayFor(o):o.userData.original})
  p.hide.forEach(o=>o.visible=!on)
 }
}
async function load(actor=S.actor){
 const token=++serial
 play(false);S.actor=actor;tabs('actors',actor);window.ready=false
 const fmt=$('format');fmt.options[2].disabled='JN'.includes(actor);if(fmt.options[2].disabled&&fmt.value==='toon')fmt.value='full'
 id=fmt.value==='game'?actor.toLowerCase():fmt.value==='toon'?(actor==='G'?'T':'U'):actor
 const meta=manifest.files[id]
 const revision=COMPARISON_REF
 const previous='https://raw.githubusercontent.com/totokim222111/ai-character-sheets/'+revision+'/3d-models/'+meta.file
 $('shade').hidden=false;$('retry').hidden=true;$('bar').hidden=false;$('message').textContent='모델을 불러오는 중';$('bar').max=2;$('bar').value=0
 $('play').disabled=true;$('clip').disabled=true;$('time').disabled=true;$('spec').textContent=''
 $('old').textContent=(FIT||BALANCE||CONTOUR||REBOUND)?'수정 전':'직전본';$('new').textContent=(FIT||BALANCE||CONTOUR||REBOUND)?'수정 후':'재조정본'
 for(const p of players.splice(0))dispose(p)
 renderer.renderLists.dispose()
 const temp=[]
 try{
  for(const path of [previous,meta.file]){
   const model=make(await read(path));temp.push(model)
   if(serial!==token){temp.forEach(dispose);return}
   $('bar').value++
  }
  // Start game comparisons in the same unarmed posture as the play stage.
  // Keep every embedded weapon clip and use its original animation when selected.
  const unarmed=(FIT||CONTOUR) && 'jn'.includes(id)
  if(unarmed){
   sourceMotion??=read(moveFile).catch(err=>{sourceMotion=null;throw err})
   const source=await sourceMotion
   if(serial!==token){temp.forEach(dispose);return}
   const locomotion=source.animations.filter(c=>/^ChatjipV1_(Idle|Walk|Run)_Loop$/.test(c.name))
   for(const p of temp)p.clips=[...locomotion.map(c=>bodyMotion(T,c,source.scene,p.root)),...p.clips]
  }
  if(REBOUND)attachStop(temp,id)
  const shared=temp[1].clips.filter(c=>temp[0].clips.some(x=>x.name===c.name))
  if(shared.length!==meta.clips.length+(unarmed?3:0)+(REBOUND?1:0))throw Error('동작 이름이 일치하지 않습니다.')
  players.push(...temp);$('play').disabled=false;$('clip').disabled=false
  $('clip').replaceChildren(new Option('기본 자세',''),...shared.map(a=>new Option((REBOUND&&a.name==='braking'?'수직 급정지 · 0.6 m/s':names[a.name]||a.name)+(unarmed&&a.name.startsWith('ChatjipV1_')?' · 맨손':''),a.name)))
  $('face').replaceChildren(...Object.keys(faces).filter(k=>players.every(p=>p.face.some(o=>o.morphTargetDictionary[k]!==undefined))).map(k=>new Option(faces[k],k)))
  $('weight').value=0;$('intensity').textContent='0%';setClay(S.clay);reset()
  if(REBOUND){
   selectClip('braking',!matchMedia('(prefers-reduced-motion:reduce)').matches)
   S.yaw=-61;S.tilt=1;S.seconds=27/60
  }else if(BALANCE||CONTOUR){
   // Match native GLB tracks at the same timestamp on both revisions.
   const idle=shared.find(a=>/^(idle|ChatjipV1_Idle_Loop|GemV4_StandBreathe_Loop)$/.test(a.name))
   selectClip((idle||shared[0]).name,false)
   S.yaw=CONTOUR?-73:-54;S.tilt=1;S.seconds=Math.min(.34,S.len*.3)
  }else if(FIT){
   selectClip('ChatjipV1_Idle_Loop',false)
   S.yaw=-41;S.tilt=1;S.seconds=Math.min(.34,S.len*.3)
  }else{
   const goal=shared.find(a=>/^(run|ChatjipV1_Run_Loop|GemV4_Jog_Loop|dash)$/.test(a.name))||shared[0]
   selectClip(goal.name,!matchMedia('(prefers-reduced-motion:reduce)').matches);S.yaw=-90;S.seconds=S.len*.44
  }
  $('spec').textContent=((FIT||BALANCE||CONTOUR||REBOUND)?'수정 후　':'재조정본　')+meta.triangles.toLocaleString('ko-KR')+' tris　·　'+meta.clips.length+'개 동작　·　'+(meta.bytes/1048576).toFixed(1)+' MiB'
  $('shade').hidden=true
  draw();window.ready=true
 }catch(err){
  for(const p of temp)dispose(p)
  if(serial!==token)return
  players.length=0
  $('message').textContent='불러오지 못했습니다. '+err.message;$('bar').hidden=true;$('retry').hidden=false;console.error(err)
 }
}
function evaluate(){
 for(const p of players){
  for(const o of p.face)if(o.userData.savedWeights){
   o.morphTargetInfluences.splice(0,o.morphTargetInfluences.length,...o.userData.savedWeights)
   delete o.userData.savedWeights
  }
  if(p.action){p.action.time=Math.min(S.seconds,p.action.getClip().duration-1e-6);p.action.enabled=true;p.mixer.update(0)}
  for(const o of p.face){
   const d=o.morphTargetDictionary,weights=o.morphTargetInfluences
   if(!p.action||!p.action.getClip().tracks.some(t=>t.name.endsWith('.morphTargetInfluences')))weights.fill(0)
   const key=$('face').value,amt=Number($('weight').value)/100
   if(amt>0&&d[key]!==undefined){
    o.userData.savedWeights=weights.slice()
    if(key.startsWith('blink'))for(const name of ['blink','blink_l','blink_r'])if(d[name]!==undefined)weights[d[name]]=0
    weights[d[key]]=amt
   }
  }
  p.root.updateMatrixWorld(true)
 }
 if(REBOUND)showReadings()
 $('clock').textContent=S.seconds.toFixed(2)+' / '+S.len.toFixed(2)
 $('time').value=S.len?S.seconds/S.len:0
}
function draw(shift=0){
 if(players.length!==2)return
 evaluate()
 stack=matchMedia('(max-width:620px) and (orientation:portrait)').matches&&S.mode==='pair'
 const W=stage.clientWidth,H=stage.clientHeight,ratio=renderer.getPixelRatio()
 if(w!==W||h!==H){w=W;h=H;renderer.setSize(w,h,false);hdr.setSize(canvas.width,canvas.height)}
 const count=S.mode==='pair'?2:1, cols=stack?1:count,rows=stack?2:1
 const aspect=w*rows/(h*cols)
 const root=players[0].root,head=root.getObjectByName('J_Bip_C_Head'),hips=root.getObjectByName('J_Bip_C_Hips'),chest=root.getObjectByName('J_Bip_C_UpperChest')
 const pos=o=>o.getWorldPosition(V()), hp=pos(hips),hd=pos(head),cp=pos(chest)
 const upper=hd.clone().lerp(cp,.61).add(V(0,.052,0))
 const aim=S.focus==='torso'?cp.clone().add(V(0,REBOUND ? .084 : (FIT||BALANCE||CONTOUR) ? .027 : -.018,(FIT||BALANCE||CONTOUR||REBOUND) ? .045 : .055)):S.focus==='pleat'?hp.clone().add(V(0,-.05,.035)):S.focus==='motion'?hp.clone().lerp(cp,.53).add(V(0,-.012,.03)):S.focus==='all'?V(hp.x,.87+Math.max(0,hp.y-1.04)*.6,hp.z):
  S.focus==='body'?upper:S.focus==='hip'?hp.clone().add(V(0,-.17,0)):
  hd.clone().add(V(0,S.actor==='C'?.052:.056,S.focus==='eyes'?.072:.022))
 const framing={motion:[1.12,.88],torso:REBOUND?[.772,.652]:(FIT||BALANCE||CONTOUR)?[.87,.73]:[.56,.62],pleat:[.65,.80],all:[2.04,1.11],body:[.79,.84],head:[.389,S.actor==='G'?.465:.384],eyes:[.14,.206],hip:[.97,.78]}[S.focus]
 span=Math.max(framing[0],framing[1]/aspect)/S.zoom
 const y=S.yaw*Math.PI/180,p=S.tilt*Math.PI/180,d=V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))
 const right=V(Math.cos(y),0,-Math.sin(y)),up=V().crossVectors(d,right)
 aim.addScaledVector(right,S.panX+shift*span*rows/(h*ratio)).addScaledVector(up,S.panY)
 camera.position.copy(aim).addScaledVector(d,3.2);camera.lookAt(aim)
 Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2})
 camera.updateProjectionMatrix()
 key.position.copy(d).addScaledVector(right,-.57).addScaledVector(up,.73)
 fill.position.copy(d).addScaledVector(right,1.35).addScaledVector(up,.27)
 rim.position.copy(d).multiplyScalar(-1).addScaledVector(right,.65).addScaledVector(up,1.1)
 renderer.setRenderTarget(hdr);renderer.autoClear=false
 renderer.setScissorTest(false);renderer.clear()
 const tw=hdr.width,th=hdr.height
 if(showDiff.value){
  ref.setSize(canvas.width,canvas.height)
  players[0].root.visible=true;players[1].root.visible=false
  renderer.setRenderTarget(ref);renderer.clear();renderer.render(scene,camera)
 }
 for(let i=0;i<count;i++){
  const active=S.mode==='new'||showDiff.value?1:i
  players.forEach((a,j)=>a.root.visible=active===j)
  const x=Math.floor(tw/cols*(i%cols)),y=stack&&i===0?Math.floor(th/2):0
  const vw=cols===2&&i===0?Math.floor(tw/2):tw-x,vh=stack&&i===1?Math.floor(th/2):th-y
  hdr.viewport.set(x,y,vw,vh);hdr.scissor.set(x,y,vw,vh);hdr.scissorTest=true
  renderer.setRenderTarget(hdr);renderer.render(scene,camera)
 }
 hdr.viewport.set(0,0,tw,th);hdr.scissorTest=false
 renderer.setRenderTarget(null);renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);renderer.render(post,quadcam);renderer.autoClear=true
 $('angle').textContent=Math.round(((S.yaw+540)%360+360)%360-180)+'° / '+Math.round(S.tilt)+'°　'+S.zoom.toFixed(1)+'×'
 dirty=false
}
function tick(now){
 const dt=last?Math.min(.12,(now-last)/1000):0;last=now
 if(!document.hidden&&window.ready){
  if(S.playing&&S.len){S.seconds=(S.seconds+dt*Number($('speed').value))%S.len;interactive()}
  if(S.spin){S.yaw+=dt*25;interactive()}
  if(dirty)draw()
 }
 requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{last=0})
for(const [group,handler] of [['actors',load],['mode',mode],['focus',focus]])for(const b of $(group).querySelectorAll('button'))b.onclick=()=>handler(b.dataset.v)
for(const b of $('views').querySelectorAll('button'))b.onclick=()=>{[S.yaw,S.tilt]=b.dataset.a.split(',').map(Number);enable('spin',false)}
$('play').onclick=toggle;$('spin').onclick=()=>enable('spin',!S.spin);$('clay').onclick=()=>setClay(!S.clay)
$('time').oninput=()=>{play(false);S.seconds=Number($('time').value)*S.len}
$('weight').oninput=()=>{$('intensity').textContent=$('weight').value+'%';interactive()}
$('face').onchange=()=>{$('weight').value=100;$('weight').oninput()}
$('clip').onchange=()=>{selectClip($('clip').value,!matchMedia('(prefers-reduced-motion:reduce)').matches);if(S.focus==='body'&&S.len)focus('all')}
$('format').onchange=()=>load();$('retry').onclick=()=>load();$('reset').onclick=()=>reset()
const touches=new Map()
function distance(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});enable('spin',false)}
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
canvas.onpointermove=e=>{
 const old=touches.get(e.pointerId);if(!old)return
 const x=e.clientX,y=e.clientY,dx=x-old.x,dy=y-old.y,before=touches.size>1?distance():0
 touches.set(e.pointerId,{x,y})
 if(before)S.zoom=T.MathUtils.clamp(S.zoom*distance()/before,.45,8)
 else if(e.buttons===2||e.shiftKey){S.panX-=dx*span*(stack?2:1)/h;S.panY+=dy*span*(stack?2:1)/h}
 else {S.yaw-=dx*.36;S.tilt=T.MathUtils.clamp(S.tilt+dy*.32,-84,84)}
 interactive()
}
canvas.addEventListener('wheel',e=>{e.preventDefault();S.zoom=T.MathUtils.clamp(S.zoom*Math.exp(-e.deltaY*.001),.45,8);interactive()},{passive:false})
canvas.ondblclick=()=>reset()
addEventListener('keydown',e=>{
 if(e.target.matches('select,input'))return
 if(e.code==='Space'&&!e.target.matches('button')){toggle();e.preventDefault()}
 if(e.key==='Escape')reset()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){play(false);S.seconds=T.MathUtils.clamp(S.seconds+(e.key==='ArrowRight'?1:-1)/60,0,S.len);e.preventDefault()}
})
new ResizeObserver(interactive).observe(stage)
window.__qaHook={freeze:()=>{play(false);enable('spin',false)},render:draw,step:d=>{S.seconds=Math.min(S.len,Math.max(0,S.seconds+d));draw()}}
window.review={state:S,load,draw,selectClip,focus,mode,players,show:(az,el,part,t)=>{Object.assign(S,{yaw:az,tilt:el,seconds:t,playing:false,spin:false});focus(part);draw()}}
if(FIT){
 document.title='지피 · 상의 비교'
 document.querySelector('h1').lastChild.textContent='지피 비교'
 for(const b of $('actors').querySelectorAll('button'))if(!'JN'.includes(b.dataset.v))b.remove()
 $('format').options[2].hidden=true
 $('focus').querySelector('[data-v="pleat"]').textContent='허리'
}
if(BALANCE||CONTOUR||REBOUND){
 if(REBOUND)$('speed').value='.25'
 const title=REBOUND?'반동 비교':CONTOUR?'실루엣 비교':'상체 비교'
 document.title=title+' · 지피 · 젬 · 클로드'
 document.querySelector('h1').lastChild.textContent=title
}
if(FIT||BALANCE||CONTOUR||REBOUND){
 $('mode').querySelector('[data-v="old"]').textContent='수정 전'
 $('mode').querySelector('[data-v="new"]').textContent='수정 후'
 const labels=$('diff').querySelectorAll('span')
 labels[0].textContent='수정 전';labels[1].textContent='수정 후'
}
const allowed=FIT?/^[JNjn]$/:/^[JNGCjngcUT]$/
const initial=allowed.test(params.get('id'))?params.get('id'):(FIT||BALANCE||CONTOUR||REBOUND)?'n':'C'
if('jngc'.includes(initial))$('format').value='game'
else if('UT'.includes(initial))$('format').value='toon'
mode('pair');focus(FIT||BALANCE||CONTOUR||REBOUND?'torso':'motion');requestAnimationFrame(tick)
load(({U:'C',T:'G'})[initial]||initial.toUpperCase())
