import {createCrossCheck} from './microcheck.mjs';
import {createGemV4BlendGuard} from './gem-v4-blend-pressure.mjs';
import {createGemV4SkirtGuard} from './gem-v4-gait-guard.mjs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1});
const sha=buf=>createHash('sha256').update(buf).digest('hex');
const qa=JSON.parse(fs.readFileSync(new URL('./qa.json',import.meta.url)));
assert.equal(process.argv.length,4,'Two inputs: Gem v4 Toon GLB, gemhwang-motions.glb');
for(const [file,want] of Object.entries(qa.modules)){
  assert.equal(sha(fs.readFileSync(new URL(file,import.meta.url))),want,file);
}
async function load(p,allowed){
  const buf=fs.readFileSync(p==='0'?0:p),hash=sha(buf);
  assert(allowed.includes(hash),'Input mismatch: '+hash);
  return new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
}
const {scene}=await load(process.argv[2],[qa.model_sha256,qa.v2_sha256]);
const {animations}=await load(process.argv[3],[qa.motion_sha256]);
scene.updateMatrixWorld(true);
let bones;
scene.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones.length===183)bones=o.skeleton.bones;});
const guard=createGemV4BlendGuard(T,scene,createGemV4SkirtGuard);
assert(guard.compatible && guard.pressureSupported,'Incompatible character');
const mx=new T.AnimationMixer(scene);
const permitted=i=>i>=87 && (i-87)%4<=1;
const pose=()=>new Float64Array(bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()]));
const delta=(a,b)=>a.reduce((n,v,i)=>Math.max(n,Math.abs(v-b[i])),0);
const bind=name=>{
  const clip=animations.find(c=>c.name===name);
  assert(clip && !clip.tracks.some(t=>t.name.includes('J_Sec_Skirt_')));
  const a=mx.clipAction(clip).reset().setEffectiveWeight(1).setLoop(T.LoopOnce,1).play();
  a.paused=true;a.clampWhenFinished=true;
  return a;
};
const before=pose(),passes=[];
const crossings=createCrossCheck(T,scene);
for(const [src,dst,p,q,N,mark] of [
  ['Idle_Loop','Sprint_Loop',.7805,.5605,23,12],
  ['Sprint_Loop','Walk_Loop',.3353,.5887,45,30],
  ['Sprint_Loop','Idle_Loop',.395,.212,32,24],
  ['Walk_Loop','Jog_Fwd_Loop',.13,.67,40,-1]
]){
  const a=bind(src),b=bind(dst),ca=a.getClip(),cb=b.getClip();
  const gait=src==='Idle_Loop'?cb:ca;
  function point(i){
    const t=i/120,f=i/N;
    a.time=(ca.duration*p+t)%ca.duration;b.time=(cb.duration*q+t)%cb.duration;
    a.setEffectiveWeight(1-f);b.setEffectiveWeight(f);mx.update(0);
    return f;
  }
  const saved=[];
  let changed=0,pause=0,reversed=0,geometric;
  for(let i=0;i<=N;i++){
    const f=point(i);
    assert(guard.update(gait));
    const x=pose();
    if(i===mark)geometric={frame:i,before:crossings()};
    assert(guard.update(gait,f));
    const y=pose(),d=delta(x,y);
    assert(Number.isFinite(d));
    for(let j=0;j<x.length;j++){
      if(!permitted(Math.floor(j/10))||j%10>=7)assert.equal(x[j],y[j]);
    }
    if(!i||i===N)assert.equal(d,0);
    if(i===mark){
      assert(d>1e-5,'Missing pressure at '+i);
      geometric.after=crossings();
      assert(geometric.before>0,'Missing positive control');
      assert.equal(geometric.after,0,'Hand / skirt crossing after pressure');
    }
    changed+=(d>1e-10);saved.push(y);
    guard.update(gait,f);pause=Math.max(pause,delta(y,pose()));
  }
  for(let i=N;i>=0;i--){
    const f=point(i);
    guard.update(gait,f);reversed=Math.max(reversed,delta(saved[i],pose()));
  }
  guard.reset();a.stop();b.stop();
  const reset=delta(before,pose());
  assert(Math.max(pause,reversed,reset)<1e-7);
  passes.push({src,dst,samples:N+1,changed,pause,reversed,reset,geometric});
}
const keyed=animations.find(c=>c.name==='Sprint_Loop').clone();
keyed.tracks.push(new T.QuaternionKeyframeTrack('J_Sec_Skirt_00_1.quaternion',[0],[0,0,0,1]));
assert(!guard.update(keyed,.5));
assert(!guard.update(null,.5));
console.log(JSON.stringify({three:T.REVISION,passes}));
