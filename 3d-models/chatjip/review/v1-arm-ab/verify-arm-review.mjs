// Run on Node 24 with three@0.183.2, from the repo after installing the two
// staged modules into dist: node verify-arm-review.mjs ./dist model.glb locomotion.glb foldarms.glb
// Pass "-" for model bytes on stdin. BASE_DIST can supply unchanged viewer files.
// Numerical UI test, no network or writes. Real GLTFLoader/Mixer; no pixels rendered.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {setImmediate as tick} from 'node:timers/promises';
const [stage,modelFile,locFile,foldFile]=process.argv.slice(2);
assert(stage&&modelFile&&locFile&&foldFile,'Expected stage, model, locomotion and FoldArms.');
const asURL=p=>pathToFileURL(resolve(p)).href;
const dir=process.env.BASE_DIST||stage, fromDist=p=>asURL(resolve(dir,p)), staged=p=>asURL(resolve(stage,p));
const three=process.env.THREE_HOME?asURL(resolve(process.env.THREE_HOME,'build/three.module.js')):import.meta.resolve('three');
const loader=process.env.THREE_HOME?asURL(resolve(process.env.THREE_HOME,'examples/jsm/loaders/GLTFLoader.js')):import.meta.resolve('three/addons/loaders/GLTFLoader.js');
const T=await import(three), {GLTFLoader}=await import(loader);
assert.equal(T.REVISION,'183');
const {createV1ArmReview}=await import(staged('chatjip-v1-arm-review.mjs'));
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1}); // No GPU in numerical fixture.
const hash=b=>createHash('sha256').update(b instanceof ArrayBuffer?new Uint8Array(b):b).digest('hex');
const load=(path,h)=>{
 const b=readFileSync(path==='-'?0:path);assert.equal(hash(b),h,'Unexpected GLB');
 return b.byteOffset===0&&b.byteLength===b.buffer.byteLength?b.buffer:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const modelHash='b29c8087e1193936dcd839147dd6b0a16dbbd40dbac6f35eeff5a6a2d3180a25';
const clipHash='3c2ff271a51cc99bcbcd5aae11ca22e1fc282a2ee2583b56cd32260f83ca23fb';
const foldHash='805efe69d891756f4e55a815f9e87db023644c796088e751e62093abd7b21430';
const avatar=load(modelFile,modelHash),loc=load(locFile,clipHash),fold=load(foldFile,foldHash);
const modelPath='chatjip/original/chatjip-no-jacket', motionPath='motions/dots-verified/chatjip-v1-locomotion';
const ref='1dcaa09093fd43c4a6c2dc917bcd0432fca55de6';
const base='https://raw.githubusercontent.com/totokim222111/ai-character-sheets/'+ref+'/3d-models/';
const packed=new Map([[modelPath+'_dots_polished.glb',avatar],[motionPath+'.glb',loc],['motions/dots-verified/chatjip-v1-foldarms.glb',fold]]);
const requests=[];
globalThis.fetch=async url=>{
 if(url.startsWith("blob:nodedata:"))return {ok:true,blob:async()=>new Blob()};
 if(url==='./catalog.json')return {ok:true,json:()=>JSON.parse(readFileSync(resolve(dir,'catalog.json'),'utf8'))};
 if(url.endsWith('/review/catalog.json'))return {ok:false};
 const k=url.slice(base.length);requests.push(k);
 assert(url.startsWith(base)&&packed.has(k),'Unexpected download: '+url);
 return {ok:true,arrayBuffer:async()=>packed.get(k)};
};
class Element {
 constructor(){this.ownerDocument=globalThis.document;this.value='';this.options=[];this.textContent='';this.attrs={};this.hidden=false;this.disabled=false;}
 after(x){this.inserted=x;}
 replaceChildren(...options){this.options=options;this.value=options[0]?.value??'';}
 get selectedOptions(){return this.options.filter(o=>o.value===this.value);}
 getAttribute(k){return this.attrs[k]??null;}
 setAttribute(k,v){this.attrs[k]=String(v);}
 append() {}
}
globalThis.document={createElement:()=>new Element(),getElementById:id=>ui[id],querySelectorAll:()=>[]};
globalThis.Option=class{constructor(text,value){this.textContent=text;this.value=value;}};
globalThis.ResizeObserver=class{observe(){}};
globalThis.devicePixelRatio=1;
const ui=Object.fromEntries('stage status family variant version badge change commit local clip toggle speed time frame wire lights'.split(' ').map(k=>[k,new Element()]));
ui.version.options=[{},{}];ui.family.value='chat';ui.speed.value='1';
let loop,scene,camera;
globalThis.QA_Renderer=class{
 domElement=new Element();setPixelRatio(){} setAnimationLoop(f){loop=f}
 render(s,c){s.updateMatrixWorld(true);scene=s;camera=c;}
};
const data=s=>'data:text/javascript,'+encodeURIComponent(s);
const app=staged('viewer.mjs'),runtime=data('export * from '+JSON.stringify(three)+';export const WebGLRenderer=globalThis.QA_Renderer;');
const controls=data('export class OrbitControls{constructor(c){this.target=c.position.clone()} update(){}}');
const hooks=registerHooks({resolve(id,ctx,next){
 if(ctx.parentURL===app){
  if(id==='three')return {shortCircuit:true,url:runtime};
  if(id==='three/addons/controls/OrbitControls.js')return {shortCircuit:true,url:controls};
  if(id==='three/addons/loaders/GLTFLoader.js')return {shortCircuit:true,url:loader};
  if(['./cpu.mjs','./gait-integration.mjs','./gem-v4-gait-guard.mjs','./gem-v4-hair.mjs'].includes(id))return {shortCircuit:true,url:fromDist(id)};
 }
 if(id==='three')return {shortCircuit:true,url:three};
 return next(id,ctx);
}});
try{await import(app);}finally{hooks.deregister();}
async function until(f){const limit=performance.now()+12000;while(!f()){assert(performance.now()<limit,'UI timeout: '+ui.status.textContent);await tick();}}
await until(()=>ui.clip.options.length===5);
let now=performance.now();
const paint=()=>loop(now+=1000/60);
paint();
const model=scene.children.find(o=>o.userData.reviewModel), body=model.getObjectByName('Body__jacket');
const exposed=model.getObjectByName('Body__exposed');
const source=body.geometry,original=source.attributes.skinWeight.array.slice();
const peers=[];model.traverse(m=>{if(m.isMesh&&m!==body)peers.push([m,m.geometry])});
const savedCamera=camera.position.clone(), cert=ui.toggle.inserted;
assert.equal(cert.id,'armSeam');assert(!cert.hidden&&cert.disabled);assert(body.geometry===source);
const names=ui.clip.options.slice(1).map(o=>o.value);
assert.deepEqual(names,['ChatjipV1_Idle_Loop','ChatjipV1_Walk_Loop','ChatjipV1_Run_Loop','UAL2_Idle_FoldArms_Loop']);
const active=names.slice(0,3);
const expected=new Set(packed.keys());
assert.equal(requests.length,3);assert.deepEqual(new Set(requests),expected);
const choose=name=>{ui.clip.value=name;ui.clip.onchange();};
const seek=t=>{ui.frame.value=String(t);ui.frame.oninput();paint();};
const toggle=()=>{cert.onclick();paint();};
const P=new T.Vector3(),Q=new T.Vector3();
const verts=(ids,fn)=>{let d=0;for(let k=0;k<ids.length;k+=2){fn(ids[k],P);fn(ids[k+1],Q);d=Math.max(d,P.distanceTo(Q)*1000);}return d;};
const arm=(id,v)=>body.getVertexPosition(id,v);
const shoulder=(id,v)=>(id<3173?exposed:body).getVertexPosition(id<3173?id:id-3173,v);
const pairs=[22,160,30,137,41,98,54,53,721,307,725,287,739,270,754,253,757,240,768,214,780,178,781,196,1274,1484,1275,1510,1306,1437,1340,1370,1372,1330,2428,1726,2462,1694,2473,1664,2509,1645,2548,1619,2557,1593,396,851,426,835,457,824,477,801,502,785,525,774,552,759,562,743,575,732,713,720,723,705,729,690,1865,2699,1912,2675,1956,2656,1998,2643,2038,2615,2083,2593,2211,2490,2233,2460,2440,2426,2468,2392,2481,2371];
const shoulders=[304,17,306,18,310,25,322,53,333,60,359,84,465,110,519,134,587,263,589,274,591,252,597,243,601,234,605,205,610,162,612,157,643,77,679,297,680,17,684,683,698,119,737,143,738,562,739,567,756,539,775,150,776,157,777,618,782,135,787,626,810,171,828,225,830,265,834,299,836,274,837,571,868,748,880,740,889,567,892,575,905,577,916,590,925,622,928,638,934,655,2670,2664,2685,2658,2701,2666,2740,2712,2798,2793,2805,2788,2818,2794,2853,2829,2906,2901,2915,2896,2930,2902,2962,2941,3179,10,3181,11,3197,28,3223,72,3229,76,3230,77,3237,83,3241,87,3248,99,3253,102,3258,108,3262,110,3263,3207,3266,111,3279,119,3282,122,3300,131,3306,134,3309,135,3311,137,3313,139,3332,158,3336,170,3337,172,3341,181,3345,196,3348,205,3349,208,3359,229,3361,234,3365,246,3368,253,3382,281,3386,290,3389,294,3390,295,3393,301,3397,307,3427,354,3435,366,3439,369,3447,378,3450,382,3455,386,3475,407,3493,429,3503,110,3505,473,3508,3290,3514,492,3522,508,3523,509,3527,514,3529,516,3530,517,3531,518,3533,134,3550,535,3561,555,3564,559,3585,583,3587,584,3591,588,3594,590,3605,598,3610,234,3621,3357,3627,3353,3629,604,3631,205,3635,606,3657,621,3679,77,3700,658,3707,661,3708,3233,3719,669,3741,683,3742,683,3758,695,3764,697,3768,119,3772,702,3778,705,3787,716,3812,748,3819,759,3829,771,3840,135,3854,794,3855,3286,3921,3836,3931,3823,3937,866,3940,748,3959,894,3963,901,3973,903,3976,577,3980,583,3983,910,3985,3589,3988,914,3993,590,4020,946,4025,947,4059,2638,4064,2644,4072,2659,4075,2677,4081,2680,4089,2690,4092,2698,4096,2702,4097,2713,4102,2732,4103,2734,4105,2736,4110,2745,4111,2746,4134,2771,4139,2777,4147,2789,4155,2802,4165,2815,4169,2819,4170,2830,4175,2846,4176,2848,4178,2849,4183,2858,4184,2859,4190,2861,4207,2882,4211,2883,4212,2885,4220,2897,4223,2910,4229,2911,4237,2919,4240,2927,4244,2931,4245,2942,4250,2956,4251,2958,4253,2959,4403,3151,4404,3152,4411,3153,4453,3154,4546,3155,4576,4491,4600,4492,4646,3156,4648,3157,4658,3158,4681,3159,4688,3160,4697,3161,4709,3162,4725,3163,4735,3164,4761,3165,4768,3166,5472,3167,5481,3168,5522,4628,5676,5518,5706,5488,5733,5473,5741,3169,5743,3170,5789,3171,5797,3172];

const controlsA=new Set(pairs);
function shape(name,val){for(const [o] of [[body],...peers]){const k=o.morphTargetDictionary?.[name];if(Number.isInteger(k))o.morphTargetInfluences[k]=val;}}
const zero={thick_arm:0,bust_small:0,bust_large:0};
function setShape(obj){for(const [k,v] of Object.entries({...zero,...obj}))shape(k,v);}
const shapes=[{}, {thick_arm:1,bust_large:1}, {thick_arm:.392,bust_small:.53}, {thick_arm:.151,bust_large:.84}, {thick_arm:1,bust_small:1}];
const report={three:T.REVISION,modelHash,clipHash,foldHash,requests,clips:{},samples:0,shoulderMaxMM:0};
for(const name of active){
 const row={samples:0,corrected:0,originalMM:0,shapesMM:0,outputMM:0};report.clips[name]=row;
 for(const morph of shapes){
  setShape(morph);choose(name);
  assert(!cert.disabled&&cert.getAttribute('aria-pressed')==='false');
  const len=Number(ui.frame.max),count=Math.ceil(240*len);
  for(let i=0;i<=count;i++){
   const t=Math.min(len-.001,i/240);seek(t);
   if(i===0)toggle();
   assert(cert.getAttribute('aria-pressed')==='true'&&body.geometry!==source);
   const fixed=body.geometry;
   body.geometry=source;const before=verts(pairs,arm);body.geometry=fixed;
   const after=verts(pairs,arm);assert(after<1e-7);
   if(morph===shapes[0]&&before>row.originalMM){
    row.originalMM=before;row.timeSeconds=t;
    body.geometry=source;
    row.side=verts(pairs.slice(0,46),arm)>=verts(pairs.slice(46),arm)?'left':'right';
    body.geometry=fixed;
   }
   row.outputMM=Math.max(row.outputMM,after);row.shapesMM=Math.max(row.shapesMM,before);
   report.shoulderMaxMM=Math.max(report.shoulderMaxMM,verts(shoulders,shoulder));
   assert.equal(report.shoulderMaxMM,0);
   if(i===1){
    const vs=fixed.attributes.skinWeight.array;
    for(let j=0;j<vs.length;j++)if(!controlsA.has(j>>2))assert.equal(vs[j],original[j]);
   }
   row.samples++;report.samples++;row.corrected++;
  }
  const before=ui.frame.value;toggle();assert.equal(ui.frame.value,before);assert(body.geometry===source);
  toggle();assert.equal(ui.frame.value,before);assert(body.geometry!==source);
  assert(camera.position.equals(savedCamera));
 }
}
setShape({});choose(active[2]);seek(.17);toggle();const time=Number(ui.frame.value);
ui.speed.value='0.5';ui.toggle.onclick();paint();assert(Number(ui.frame.value)>time&&body.geometry!==source);
ui.toggle.onclick();const held=ui.frame.value;paint();paint();assert.equal(ui.frame.value,held);assert(body.geometry!==source);
shape('len_arm',.5);seek(.45);assert(body.geometry===source);shape('len_arm',0);toggle();assert(body.geometry!==source);
choose(names[3]);assert(cert.disabled&&body.geometry===source);cert.onclick();seek(.87);assert(body.geometry===source);
choose('');assert(cert.disabled&&body.geometry===source);
choose(active[1]);seek(.32);toggle();assert(body.geometry!==source);
let released=0;body.geometry.addEventListener('dispose',()=>released++);
ui.local.onchange({target:{files:[{name:'local.glb',arrayBuffer:async()=>avatar}]}});
await until(()=>ui.status.textContent.startsWith('내 파일 · local.glb'));
assert.equal(released,1);assert(cert.hidden&&cert.disabled);assert(body.geometry===source);
assert.deepEqual(original,source.attributes.skinWeight.array);
for(const [o,g] of peers)assert(o.geometry===g);
// Same bytes but wrong target, mutated metadata (identical poses) and a
// borrowed rig must not be enough. Use independent receipts for stale responses.
const loader2=new GLTFLoader(), button=new Element(), feature=createV1ArmReview(T,button);
const mode={path:modelPath,version:'base'};
const match=(await feature.parse(loader2,avatar,mode)).scene;
const cachedLoader={parseAsync:async()=>({scene:match})};
for(const extra of [{local:true},{software:true},{path:'chatjip/original/chatjip-jacket'},{version:'next'}]){
 const trial=createV1ArmReview(T,new Element());await trial.parse(cachedLoader,avatar,{...mode,...extra});assert(!trial.bind(match));
}
async function withChangedGenerator(bytes,fn){
 const u=new Uint8Array(bytes),tag='"generator":"';
 // Binary GLB headers aren't text; use direct byte offsets instead.
 const j=Buffer.from(bytes).indexOf(tag)+tag.length;assert(j>=tag.length&&u[j]>=65);
 const orig=u[j];u[j]=orig===65?66:65;try{return await fn();}finally{u[j]=orig;}
}
const wrong=createV1ArmReview(T,new Element());
await withChangedGenerator(avatar,async()=>{await wrong.parse(cachedLoader,avatar,mode);assert(!wrong.bind(match));});
assert(feature.bind(match));
const motionMode={motion:true,path:motionPath};
const forged=await withChangedGenerator(loc,()=>feature.parse(loader2,loc,motionMode));
const clips=await feature.parse(loader2,loc,motionMode);
const mixer=new T.AnimationMixer(match),native=match.getObjectByName('Body__jacket').geometry;
for(const clip of [forged.animations[2],clips.animations[2].clone()]){
 const action=mixer.clipAction(clip).play();mixer.setTime(.33);
 assert(!feature.sample(action));assert(button.inserted.disabled);button.inserted.onclick();
 assert(match.getObjectByName('Body__jacket').geometry===native);action.stop();
}
const action=mixer.clipAction(clips.animations[2]).play();mixer.setTime(.22);
assert(!feature.sample(action));assert(!button.inserted.disabled);button.inserted.onclick();assert(feature.sample(action));
action.setEffectiveWeight(.3);assert(!feature.sample(action));assert(match.getObjectByName('Body__jacket').geometry===native);
feature.dispose();feature.dispose();
assert.equal(hash(avatar),modelHash);assert.equal(hash(loc),clipHash);assert.equal(hash(fold),foldHash);
assert.equal(requests.length,3);
report.regression='PASS: same-frame toggle, seek, pause, play, release, non-target, altered hashes, track identity, unsupported clips, stretch and blend guards';
console.log(JSON.stringify(report,null,2));
