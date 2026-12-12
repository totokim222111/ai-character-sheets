import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createV1ArmReview} from './chatjip-v1-arm-review.mjs';
import {cpuPreview} from './cpu.mjs';
import {createGaitPipeline} from './gait-integration.mjs';
import {createGemV4SkirtGuard} from './gem-v4-gait-guard.mjs';
import {createGemV4Hair} from './gem-v4-hair.mjs';
const gait=createGaitPipeline(createGemV4SkirtGuard,createGemV4Hair);
const $=s=>document.getElementById(s), stage=$('stage'), status=$('status');
const arm=createV1ArmReview(T,$('toggle'));
const source='totokim222111/ai-character-sheets', branch='agares/3d-polish-63';
const raw=(ref,p)=>'https://raw.githubusercontent.com/'+source+'/'+ref+'/3d-models/'+p+'.glb';
const groups={
 chat:[['V1 · 민소매','chatjip/original/chatjip-no-jacket'],['V1 · 재킷','chatjip/original/chatjip-jacket'],['V2 · 민소매','chatjip/v2/chatjip-v2-no-jacket'],['V2 · 재킷','chatjip/v2/chatjip-v2-jacket'],['V2R · 민소매','chatjip/v2r/chatjip-v2r-no-jacket'],['V2R · 재킷','chatjip/v2r/chatjip-v2r-jacket']],
 gem:[4,3,2,1].flatMap(v=>['toon','pbr'].map(m=>[v<4?'V'+v+' · '+(m==='toon'?'툰':'PBR'):'V4 · '+(m==='toon'?'툰':'PBR'),'gemhwang/'+(v===4?'original/gemhwang':'v'+v+'/gemhwang-v'+v)+'-'+m])),
 chibi:[['툰','chatjip-chibi/original/chatjip-chibi-toon'],['재킷','chatjip-chibi/original/chatjip-chibi-jacket'],['민소매','chatjip-chibi/original/chatjip-chibi-no-jacket']]
};
const mm='motions/dots-verified/';
function motionFiles(f,p){
 if(f==='chat'){if(p.includes('/original/'))return [mm+'chatjip-v1-locomotion',mm+'chatjip-v1-foldarms'];return [mm+'chatjip-'+(p.includes('/v2r/')?'v2r':'v2')+'-run'];}
 return [f==='gem'?'gemhwang/original/gemhwang-motions':'chatjip-chibi/original/chatjip-chibi-motions'];
}
const checks=new Set(Object.values(groups).flat().map(row=>row[1]));
const cat=await fetch('./catalog.json',{cache:'no-cache'}).then(r=>r.json());
const branchRef='refs/heads/agares/3d-polish-63';
const updatesOrigin='https://raw.githubusercontent.com/'+source+'/'+branchRef+'/review/catalog.json';
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const acceptUpdate=x=>{for(const [key,val] of Object.entries(x?.next??{})){if(checks.has(key)&&sha(val.commit)&&typeof val.note==='string')cat.next[key]={commit:val.commit,note:val.note.slice(0,260),sha256:typeof val.sha256==='string'&&/^[a-f0-9]{64}$/.test(val.sha256)?val.sha256:null};}};
if(!sha(cat.baseline))throw new Error('bad baseline');
let renderer,software=false;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){renderer=cpuPreview();software=true;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
stage.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','드래그하거나 터치해 모델 돌리기');
const scene=new T.Scene();scene.background=new T.Color(0x171824);
const camera=new T.PerspectiveCamera(36,1,.001,300);camera.position.set(.7,1.22,2.8);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.12;
controls.target.set(0,.9,0);controls.minDistance=.015;controls.maxDistance=35;controls.maxPolarAngle=Math.PI-.03;
const ambient=new T.HemisphereLight(0xfcf8ff,0x777486,2.1), key=new T.DirectionalLight(0xfff2ec,2.4), rim=new T.DirectionalLight(0xe4deff,1.45);
key.position.set(2,3,5);rim.position.set(-4,2,-4);scene.add(ambient,key,rim);
const grid=new T.GridHelper(4,20,0x655a7b,0x343342);scene.add(grid);
new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}}).observe(stage);
const loader=new GLTFLoader(), motionBank=new Map();
const view={front:[0,.07,1],quarter:[.78,.17,1],side:[1,.07,0],back:[0,.07,-1],low:[.55,-.52,1]};
let model=null,bounds=null,mixer=null,action=null,available=[],running=false,epoch=0,currentPath='',part='all',angle='quarter',lastTime=performance.now(),baseStatus='';
const size=new T.Vector3(), center=new T.Vector3();
function region(code){if(!model)return; const h=Math.max(.01,size.y), b=bounds.min, p=center.clone();let dist=h*1.92;
 const bone=(rx)=>{let found;model.traverse(n=>{if(!found&&n.isBone&&rx.test(n.name))found=n;});return found?.getWorldPosition(new T.Vector3());};
 if(code==='face'){p.y=b.y+h*.89;dist=h*.38;}
 if(code==='shoulder'){p.y=b.y+h*.77;dist=h*.65;}
 if(code==='waist'){p.y=b.y+h*.52;dist=h*.75;}
 if(code==='foot'){p.y=b.y+h*.22;dist=h*.92;}
 if(code==='handL'||code==='handR'){const left=code==='handL';const q=bone(left?/(?:_L_|left).*hand|hand.*(?:\.l|_l$)/i:/(?:_R_|right).*hand|hand.*(?:\.r|_r$)/i);if(q)p.copy(q);else {p.y=b.y+h*.53;p.x+=(left?1:-1)*size.x*.41;}dist=h*.34;}
 if(code==='all')dist=Math.max(h*1.83,size.x*1.8/Math.min(camera.aspect,1));
 controls.target.copy(p);camera.position.copy(p).addScaledVector(new T.Vector3(...view[angle]).normalize(),dist);camera.near=Math.max(h/1700,.0005);camera.updateProjectionMatrix();controls.update();}
function matched(root,clip){const tracks=clip.tracks.filter(t=>{try{const q=T.PropertyBinding.parseTrackName(t.name);return !!T.PropertyBinding.findNode(root,q.nodeName);}catch{return false}});return tracks.length>=Math.max(1,clip.tracks.length*.85)?new T.AnimationClip(clip.name,clip.duration,tracks):null;}
function resetRig(){arm.reset();gait.reset();mixer?.stopAllAction();mixer?.uncacheRoot(model);model?.traverse(n=>{if(n.isSkinnedMesh)n.pose();});mixer=model&&new T.AnimationMixer(model);action=null;running=false;}
function chooseClip(label,previous=0,play=false){resetRig();const clip=available.find(c=>c.name===label);$('toggle').disabled=!clip;$('frame').disabled=!clip;$('frame').max=clip?.duration??1;
 if(clip){action=mixer.clipAction(clip);action.setLoop(T.LoopRepeat,Infinity).play();mixer.setTime(Math.min(previous,Math.max(0,clip.duration-.001)));running=play;arm.sample(action);gait.sample(action,0,{running:false,seek:true,speed:Number($('speed').value)});}else {$('frame').value=0;$('time').value='0.00 s';}
 $('toggle').textContent=running?'일시정지':'재생';}
function addClips(built,extra,sel='',at=0,play=false){available=built.slice();const names=new Set(built.map(c=>c.name));for(const c of extra){const clip=matched(model,c);if(clip&&!names.has(clip.name)){available.push(clip);names.add(clip.name);}}
 const ko={ChatjipV1_Idle_Loop:'기본 대기',ChatjipV1_Walk_Loop:'걷기',ChatjipV1_Run_Loop:'달리기',UAL2_Idle_FoldArms_Loop:'팔짱 · 소매 교차 참고',UAL1_Idle_Loop:'기본 대기',UAL1_Walk_Fwd_Loop:'걷기',UAL1_Jog_Fwd_Loop:'가볍게 뛰기',UAL1_Sprint_Loop:'전력질주',Idle_Loop:'기본 대기',Idle_Talking_Loop:'대화',Walk_Loop:'걷기',Jog_Fwd_Loop:'가볍게 뛰기',Sprint_Loop:'전력질주',Crouch_Idle_Loop:'웅크리기',Sitting_Idle_Loop:'앉기',UAL1_Sitting_Enter:'앉는 전환',UAL1_Sitting_Exit:'일어서기',UAL1_Sitting_Idle_Loop:'앉아서 대기'};
 $('clip').replaceChildren(new Option('기본 자세',''),...available.map(c=>new Option(ko[c.name]??c.name,c.name)));
 $('clip').value=names.has(sel)?sel:'';chooseClip($('clip').value,at,play);status.textContent=baseStatus+' · 동작 '+available.length+'개';}
function materials(){model?.traverse(n=>{if(n.isMesh)for(const m of [n.material].flat()){if(m&&'wireframe' in m)m.wireframe=$('wire').getAttribute('aria-pressed')==='true';}});}
function release(obj){if(!obj)return;const g=new Set(),m=new Set(),tex=new Set();obj.traverse(n=>{if(n.geometry)g.add(n.geometry);if(n.material)for(const a of [n.material].flat())m.add(a);});g.forEach(a=>a.dispose());m.forEach(a=>{Object.values(a).forEach(t=>{if(t?.isTexture)tex.add(t);});a.dispose();});tex.forEach(a=>a.dispose());}
function openMode(family,path,v){const val=cat.next[path];return v==='next'&&val?val.commit:cat.baseline;}
function versionState(path){const has=!!cat.next[path];$('version').options[1].disabled=!has;$('version').options[1].text=has?'폴리시 V2 · 달리기 보정':'다음 폴리시 · 준비 중';if(!has)$('version').value='base';}
async function load(local){const oldClip=$('clip').value, oldTime=action?.time??0,wasRunning=running;const id=++epoch,f=$('family').value,p=$('variant').value,v=$('version').value,ref=openMode(f,p,v);
 const label=$('variant').selectedOptions[0]?.textContent??'';const keep=currentPath===p&&!local&&model;
 $('badge').textContent=local?local.name:label+' · '+(v==='next'?'폴리시 V2':'폴리시 V1 · 기준');$('commit').href='https://github.com/'+source+'/commit/'+ref;$('commit').textContent=ref.slice(0,8)+' · GitHub';$('change').textContent=v==='next'?cat.next[p].note:cat.note;
 $('commit').hidden=!!local;$('change').hidden=!!local;status.textContent='모델 읽는 중… 큰 파일은 처음에 조금 걸려요.';
 try{const url=local?null:raw(ref,p+(v==='next'?'_dots_polished_v2':'_dots_polished'));
  const ab=local?await local.arrayBuffer():await fetch(url).then(response=>{if(!response.ok)throw Error('모델 파일 HTTP '+response.status);return response.arrayBuffer();});
  const guardExpected='87a5a53542f0c23df8b85382ab96b4bdb76356946ec25e2607b1ffb795f7768a';
  let verifiedGait=false;
  if(!local&&v==='next'&&p==='gemhwang/original/gemhwang-toon'&&cat.next[p]?.sha256===guardExpected&&globalThis.crypto?.subtle){
   const h=await crypto.subtle.digest('SHA-256',ab);
   verifiedGait=Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')===guardExpected;
   if(!verifiedGait)throw Error('V2 모델 검증값이 달라 열지 않았어요.');
  }
  if(id!==epoch)return;
  const gl=await arm.parse(loader,ab,{path:p,version:v,local:!!local,software});if(id!==epoch){release(gl.scene);return;}
  if(model){arm.dispose();gait.dispose();mixer?.stopAllAction();mixer?.uncacheRoot(model);scene.remove(model);release(model);}
  model=gl.scene;arm.bind(model);model.userData.reviewModel=true;const guardActive=gait.bind(T,model,{path:p,version:v,approved:verifiedGait});currentPath=local?'':p;scene.add(model);model.updateMatrixWorld(true);
  bounds=new T.Box3().setFromObject(model,true);bounds.getSize(size);bounds.getCenter(center);
  grid.position.set(center.x,bounds.min.y-.006,center.z);materials();if(!keep)region(part);
  baseStatus=local?'내 파일 · '+local.name:'GitHub '+ref.slice(0,8)+' · '+label+(guardActive?' · 달리기 치마·머리 보정':'')+(software?' · 점군 미리보기 (정밀 검수는 WebGL 2 필요)':'');
  addClips(gl.animations,[],oldClip,oldTime,wasRunning);
  if(!local){const tasks=motionFiles(f,p).map(path=>{let item=motionBank.get(path);if(!item){item=fetch(raw(cat.baseline,path)).then(r=>{if(!r.ok)throw Error('motion '+r.status);return r.arrayBuffer();}).then(b=>arm.parse(loader,b,{path,motion:true})).then(g=>{const a=g.animations;release(g.scene);return a;});motionBank.set(path,item);}return item;});const promise=Promise.allSettled(tasks).then(out=>{const arrays=out.filter(x=>x.status==='fulfilled');if(!arrays.length)throw Error('no motion');return arrays.flatMap(x=>x.value);});
   promise.then(extra=>{if(id===epoch){const n=$('clip').value,t=action?.time??oldTime,pl=running;addClips(gl.animations,extra,n||oldClip,t,pl||wasRunning);}}).catch(()=>{if(id===epoch)status.textContent=baseStatus+' · 추가 동작을 불러오지 못했어요. 내장 동작은 사용할 수 있어요.';});
  }
 }catch(e){if(id===epoch){status.textContent='선택한 모델을 열지 못했어요. '+e.message;$('badge').textContent=model?'이전 모델 표시 중':'모델 로드 실패';}}}
function family(){const f=$('family').value;$('variant').replaceChildren(...groups[f].map(a=>new Option(...a)));$('version').value='base';versionState($('variant').value);load();}
$('family').onchange=family;$('variant').onchange=()=>{versionState($('variant').value);load();};$('version').onchange=()=>load();
$('local').onchange=e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value='';};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{angle=b.dataset.view;region(part);});
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{part=b.dataset.part;region(part);});
$('wire').onclick=()=>{$('wire').setAttribute('aria-pressed',$('wire').getAttribute('aria-pressed')==='false');materials();};
$('lights').onclick=()=>{const val=$('lights').getAttribute('aria-pressed')==='false';$('lights').setAttribute('aria-pressed',val);ambient.intensity=val?1.35:2.1;key.intensity=val?3.1:2.4;key.position.set(val?-4:2,3,val?1:5);rim.intensity=val?2.15:1.45;};
$('clip').onchange=()=>chooseClip($('clip').value,0,true);
$('toggle').onclick=()=>{if(action){running=!running;$('toggle').textContent=running?'일시정지':'재생';}};
$('frame').oninput=()=>{if(action){running=false;mixer.setTime(Math.min(Number($('frame').value),Math.max(0,action.getClip().duration-.001)));arm.sample(action);gait.sample(action,0,{running:false,seek:true,speed:Number($('speed').value)});$('toggle').textContent='재생';}};
renderer.setAnimationLoop(now=>{const dt=Math.min((now-lastTime)/1000,.06);lastTime=now;if(action&&running){const speed=Number($('speed').value);mixer.update(dt*speed);arm.sample(action);gait.sample(action,dt,{running:true,speed});}if(action){$('frame').value=action.time;$('time').value=action.time.toFixed(2)+' s';}controls.update();renderer.render(scene,camera);});
family();
fetch(updatesOrigin,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{if(x){acceptUpdate(x);versionState($('variant').value);}}).catch(()=>{});
