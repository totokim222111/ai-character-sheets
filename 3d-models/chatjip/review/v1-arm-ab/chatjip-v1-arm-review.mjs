/**
 * Read-only A/B for the sleeveless Chatjip V1, Three.js 0.183.2.
 * Source repo totokim222111/ai-character-sheets, ref 1dcaa09093fd43c4a6c2dc917bcd0432fca55de6.
 * Model and skeleton: Unlicense (3d-models/README.md).
 * Motion: Quaternius UAL Standard (CC0 1.0), 3d-models/motions/dots-verified/
 * chatjip-v1-locomotion.json + Quaternius-CC0.txt. This is NOT the 28-clip
 * intermediate or the FoldArms file. All assets stay in the original loader.
 * Call sample(action) after the animation mixer advances or seeks, reset
 * before a new clip, dispose before removing the current model.
 */
const pairs=[22,160,30,137,41,98,54,53,721,307,725,287,739,270,754,253,757,240,768,214,780,178,781,196,1274,1484,1275,1510,1306,1437,1340,1370,1372,1330,2428,1726,2462,1694,2473,1664,2509,1645,2548,1619,2557,1593,396,851,426,835,457,824,477,801,502,785,525,774,552,759,562,743,575,732,713,720,723,705,729,690,1865,2699,1912,2675,1956,2656,1998,2643,2038,2615,2083,2593,2211,2490,2233,2460,2440,2426,2468,2392,2481,2371];
const inactive=Object.freeze({enabled:false,update(){return false},reset(){},dispose(){}});
function fingerprint(a){
  if (!a?.array?.buffer||a.isInterleavedBufferAttribute) return 0;
  const f=a.array, bytes=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);
  let h=2166136261;for(const b of bytes) h=Math.imul(h^b,16777619);
  return h>>>0;
}
// FNV of immutable Three.js clip track names, times and values, plus allowed side mask.
const profiles = {
  "ChatjipV1_Idle_Loop": [4171270816, 3],
  "ChatjipV1_Walk_Loop": [3860156139, 3],
  "ChatjipV1_Run_Loop": [451162209, 3],

};
function stamp(clip) {
  let h=2166136261;
  for(const track of clip.tracks){
   for(let k=0;k<track.name.length;k++)h=Math.imul(h^track.name.charCodeAt(k),16777619);
   for(const t of [track.times,track.values]){
    const u=new Uint8Array(t.buffer,t.byteOffset,t.byteLength);
    for(let j=0;j<u.length;j++)h=Math.imul(h^u[j],16777619);
   }
  }
  return h>>>0;
}

const signatures=new WeakMap();
function clipMask(clip){
  if(!clip||!Object.hasOwn(profiles,clip.name)||!Array.isArray(clip.tracks))return 0;
  const [expected,mask]=profiles[clip.name];
  if(!signatures.has(clip))signatures.set(clip,stamp(clip));
  return signatures.get(clip)===expected ? mask : 0;
}
function createChatjipArmSeam(T,model){
  const body=model?.getObjectByName?.('Body__jacket');
  const source=body?.geometry, attrs=source?.attributes;
  const bones=body?.skeleton?.bones, dict=body?.morphTargetDictionary;
  const exposed=model?.getObjectByName?.('Body__exposed'),halter=model?.getObjectByName?.('halter');
  // The original sleeveless GLB calls this exposed arm mesh Body__jacket.
  // Validate the actual attributes, not the misleading mesh name alone.
  const shapes=[0x0f5b36d2,0x2577b7be,0x9e44f13d,0x8f9ec50f,0x46fd9b9c,0x61ac82bb];
  if(!body?.isSkinnedMesh||!attrs||!bones||bones.length!==84||!dict||
    fingerprint(exposed?.geometry?.attributes?.position)!==0x9fb24d05||
    fingerprint(halter?.geometry?.attributes?.position)!==0x08e3889a||
    fingerprint(source.index)!==0x207a4f65||!source.morphTargetsRelative||
    shapes.some((hash,i)=>fingerprint(source.morphAttributes.position?.[i])!==hash)||
    fingerprint(attrs.position)!==0xeaa626c0||
    fingerprint(attrs.skinIndex)!==0x695e429a||
    fingerprint(attrs.skinWeight)!==0x932d685e||
    bones[14]?.name!=='J_Bip_L_UpperArm'||bones[34]?.name!=='J_Bip_R_LowerArm'||
    dict.len_arm!==5||!Number.isInteger(dict.len_torso)||!Number.isInteger(dict.len_shoulder)) return inactive;
  const geom=source.clone();
  const skin=geom.attributes.skinWeight;
  skin.setUsage(T.DynamicDrawUsage);
  const baseline=attrs.skinWeight.array,dyn=skin.array;
  const P=bones.map(()=>new T.Vector3());
  const mat=new T.Matrix4(), invWorld=new T.Matrix4();
  const a=new T.Vector3(),b=new T.Vector3(),leftRight=[0,0];
  const seg=new T.Vector3(),tmp=new T.Vector3(),probe=new T.Vector3();
  const capsule=(p,i,j)=>{
    seg.subVectors(P[j],P[i]);
    tmp.subVectors(p,P[i]);
    const t=Math.max(0,Math.min(1,tmp.dot(seg)/Math.max(1e-10,seg.lengthSq())));
    return tmp.addScaledVector(seg,-t).length();
  };
  let disposed=false,uploaded=0;
  const shapeRows=[];
  model.traverse(o=>{
    if(!o.isSkinnedMesh||!o.morphTargetDictionary)return;
    for(const name of Object.keys(o.morphTargetDictionary)){
      if(!/^(?:len_|thick_|bust_large$|bust_small$)/.test(name))continue;
      const k=o.morphTargetDictionary[name];
      if(Number.isInteger(k))shapeRows.push({mesh:o,index:k,off:name.startsWith('len_')||(name.startsWith('thick_')&&name!=='thick_arm')});
    }
  });
  function reset(){
    if(body.geometry===geom)body.geometry=source;
  }
  function update(action){
    if(disposed || (body.geometry!==source&&body.geometry!==geom)) return false;
    const clip=action?.getClip?.()||action;
    const mask=clipMask(clip);
    if (!mask || (action?.getEffectiveWeight?.() ?? 1)<.99999){reset();return false;}
    // Stretch sliders can move the skin independently of the elbow pivots.
    // Preserve native playback if any linked mesh uses such a morph.
    for(const row of shapeRows){
      const v=row.mesh.morphTargetInfluences?.[row.index];
      if(!Number.isFinite(v)||v<0||v>1||(row.off&&v>1e-6)){reset();return false;}
    }
    if(body.morphTargetInfluences[dict.bust_large]>1e-6&&body.morphTargetInfluences[dict.bust_small]>1e-6){reset();return false;}
    model.updateWorldMatrix(true,true);
    body.updateMatrixWorld(true); // refresh bindMatrixInverse under a scaled parent
    invWorld.copy(model.matrixWorld).invert();
    for(const i of [1,2,3,4,9,10,14,15,16,33,34,35,58,59,60,61,64,65,66,67])P[i].setFromMatrixPosition(bones[i].matrixWorld).applyMatrix4(invWorld);
    // Read native skinning, never feed a previous output back into the solver.
    body.geometry=source;
    mat.multiplyMatrices(invWorld,body.matrixWorld);
    // Use a constant side mask for the entire known clip. Re-test actual
    // geometry in case another post-process has moved these joints.
    leftRight[0]=mask&1;
    leftRight[1]=(mask>>1)&1;
    for(let n=0;n<pairs.length;n+=2) {
      if(!leftRight[n<46?0:1])continue;
      body.getVertexPosition(pairs[n],a);
      body.getVertexPosition(pairs[n+1],b);
      probe.addVectors(a,b).multiplyScalar(.5).applyMatrix4(mat);
      const torso=Math.min(capsule(probe,1,2),capsule(probe,2,3),capsule(probe,3,4),capsule(probe,4,9),capsule(probe,9,10));
      const side=n<46?33:14;
      const opposite=Math.min(capsule(probe,side,side+1),capsule(probe,side+1,side+2));
      const thigh=Math.min(capsule(probe,58,59),capsule(probe,64,65));
      const leg=Math.min(capsule(probe,59,60),capsule(probe,65,66),capsule(probe,60,61),capsule(probe,66,67));
      // Guard the original shoulder, chest, chin and crossed arm contact zones.
      const group=n<46?0:1;
      leftRight[group]=Math.min(leftRight[group],Number(torso>=.159),Number(opposite>=.084),Number(thigh>=.129),Number(leg>=.088));
    }
    const current=leftRight[0]+2*leftRight[1];
    if(current!==3)return false; // Do not switch one arm only in this A/B.
    if(uploaded===current){body.geometry=geom;return true;}
    uploaded=current;
    for(let n=0;n<pairs.length;n+=2) {
      const amount=leftRight[n<46?0:1];
      const la=4*pairs[n],lb=4*pairs[n+1];
      for(let k=0;k<4;k++){
        const va=baseline[la+k],vb=baseline[lb+k],offset=.5*amount*(vb-va);
        dyn[la+k]=va+offset;dyn[lb+k]=vb-offset;
      }
    }
    skin.needsUpdate=true;
    body.geometry=geom;
    return true;
  }
  return {enabled:true,update,reset,dispose(){if(disposed)return;reset();geom.dispose();disposed=true}};
}

const avatarPath='chatjip/original/chatjip-no-jacket';
const motionPath='motions/dots-verified/chatjip-v1-locomotion';
const avatarHash='b29c8087e1193936dcd839147dd6b0a16dbbd40dbac6f35eeff5a6a2d3180a25';
const motionHash='3c2ff271a51cc99bcbcd5aae11ca22e1fc282a2ee2583b56cd32260f83ca23fb';
async function digestOK(bytes,expected){
  if(!globalThis.crypto?.subtle)return false;
  try{
    const h=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')===expected;
  }catch{return false;}
}

/**
 * No extra fetches. The live UI's matched() wraps clips in a new AnimationClip
 * but retains the exact track objects. Accept only these tracks, never a name.
 */
export function createV1ArmReview(T,anchor){
  const approvedRoots=new WeakSet(), certified=new WeakMap();
  const btn=anchor.ownerDocument.createElement('button');
  btn.type='button';btn.id='armSeam';btn.hidden=true;
  anchor.after(btn);
  let guard=null,root=null,current=null,showB=false;
  function ui(label,enabled=false,corrected=false){
    if(btn.textContent===label&&btn.disabled===!enabled)return;
    btn.disabled=!enabled;
    btn.setAttribute('aria-pressed',String(corrected));
    btn.title=enabled?'같은 시점에서 팔 안쪽을 비교해요. 모델 원본은 그대로예요.':'기본 대기·걷기·달리기에서 비교할 수 있어요.';
    btn.textContent=label;
  }
  async function parse(loader,bytes,{path,version,local=false,motion=false,software=false}){
    const isModel=!motion&&!local&&!software&&version==='base'&&path===avatarPath;
    const isPack=motion&&!local&&path===motionPath;
    const verified=(isModel||isPack)&&await digestOK(bytes,isPack?motionHash:avatarHash);
    const gltf=await loader.parseAsync(bytes,'');
    if(verified&&isModel)approvedRoots.add(gltf.scene);
    if(verified&&isPack)for(const clip of gltf.animations){
      if(clipMask(clip)===3)certified.set(clip.tracks[0],{name:clip.name,duration:clip.duration,tracks:clip.tracks.slice()});
    }
    return gltf;
  }
  function reset(){
    guard?.reset();current=null;showB=false;
    if(guard)ui('팔 이음새 · 동작 선택');
  }
  function dispose(){
    reset();guard?.dispose();guard=null;root=null;btn.hidden=true;
  }
  function bind(scene){
    dispose();
    if(!approvedRoots.has(scene))return false;
    const seam=createChatjipArmSeam(T,scene);
    if(!seam.enabled)return false;
    guard=seam;root=scene;btn.hidden=false;reset();
    return true;
  }
  function sample(action){
    if(!guard)return false;
    const clip=action?.getClip?.(), tracks=clip?.tracks;
    const proof=certified.get(tracks?.[0]);
    if(!proof||action.getMixer().getRoot()!==root||clip.name!==proof.name||
       clip.duration!==proof.duration||tracks.length!==proof.tracks.length||
       !tracks.every((t,i)=>t===proof.tracks[i])){
      guard.reset();current=null;showB=false;ui('팔 이음새 · 원본 유지');return false;
    }
    if(current!==action){guard.reset();showB=false;current=action;}
    if(showB&&!guard.update(action)){guard.reset();showB=false;}
    ui(showB?'팔 이음새 · B 보정':'팔 이음새 · A 원본',true,showB);
    return showB;
  }
  btn.onclick=()=>{
    if(!current||btn.disabled)return;
    showB=!showB;if(!showB)guard.reset();
    sample(current);
  };
  return {parse,bind,reset,dispose,sample};
}
