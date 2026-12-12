/**
 * Gemhwang Toon / rear hair. Asset geometry: 1dcaa09, blob 519efd5.
 * After the mixer, before rendering:
 *   const hair = createGemV4Hair(THREE, model);
 *   hair.update(action, dtSeconds, { running }); // player
 *   hair.update(action, 0, { running:false, seek:true }); // after mixer.setTime()
 *   hair.reset(); // before rest pose / switching manually
 *   hair.dispose(); // before destroying the avatar
 * Optional travel in [0,1] means physical speed, not slow-motion playback rate.
 * Invalid geometry, mismatched rig and clips with explicit tail tracks fail closed.
 * No changes to source geometry, head, bangs, brows, clothing or animation data.
 */
const clamp01 = v => Math.max(0, Math.min(1, v));
const DEG = Math.PI/180;
const turns = [0.60,0.40,0.12,-0.18];
const widen = [0.39,0.26,0,-0.234];
const yaw = [0.66,0.34,0,0];
const nullHair = Object.freeze({enabled:false,update(){return false},reset(){},dispose(){}});
function positionFingerprint(attribute){
  const f=attribute?.array;
  if(!(f instanceof Float32Array) || f.length!==33314*3 || attribute.isInterleavedBufferAttribute) return 0;
  let h=2166136261;
  const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);
  for(let i=0;i<u.length;i++) h=Math.imul(h^u[i],16777619);
  return h>>>0;
}
// Per-source-vertex harmonic freedom field, generated on the welded strands.
// The ink shell has the same ordering; both use the very same skin map.
function buildSkin(geo){
  const runs=atob(FIELD);
  const positions=geo.attributes.position;
  const skinIndex=geo.attributes.skinIndex.clone(), skinWeight=geo.attributes.skinWeight.clone();
  const i=skinIndex.array,w=skinWeight.array;
  let vertex=0;
  for(let off=0;off<runs.length;off+=2){
    const end=vertex+runs.charCodeAt(off), free=runs.charCodeAt(off+1)/255;
    for(;vertex<end;vertex++){
      const c=4*vertex;
      if(!free){
        let tail=false;
        for(let k=c;k<c+4;k++) if(i[k]>=13 && i[k]<=20 && w[k]>0) tail=true;
        if(!tail) continue;
      }
      const y=positions.getY(vertex), first=positions.getX(vertex)>0?13:17;
      // Crossfade adjacent sections, never more than two moving bones + head.
      const f1=clamp01((1.567-y)/0.063), f2=clamp01((1.501-y)/0.058), f3=clamp01((1.443-y)/0.061);
      const second=f2>0, third=f3>0;
      const t=third?f3:second?f2:f1;
      i[c]=10;i[c+1]=first+(third?2:second?1:0);i[c+2]=i[c+1]+1;i[c+3]=0;
      w[c]=1-free;w[c+1]=free*(1-t);w[c+2]=free*t;w[c+3]=0;
    }
  }
  if(vertex!==33314) throw new Error('Invalid twin-tail field');
  return {skinIndex,skinWeight};
}
export function createGemV4Hair(T,model){
  const rear=model?.getObjectByName('hair'),ink=model?.getObjectByName('hair__outline');
  if(!rear?.isSkinnedMesh || !ink?.isSkinnedMesh ||
     positionFingerprint(rear.geometry.attributes.position)!==0xaa95e03c ||
     positionFingerprint(ink.geometry.attributes.position)!==0xdbd00913) return nullHair;
  const {bones,boneInverses}=rear.skeleton;
  const head=bones[10], arms=[bones[34],bones[53]];
  if(head?.name!=='J_Bip_C_Head' || arms[0]?.name!=='J_Bip_L_UpperArm' ||
    arms[1]?.name!=='J_Bip_R_UpperArm' || bones.length!==183) return nullHair;
  const links=[];
  for(let j=13;j<=20;j++){
    const b=bones[j];
    if(b?.name!=='J_Sec_Hair_'+(j<17?'L':'R')+'_'+(1+(j-13)%4) ||
      b.parent!==((j-13)%4?bones[j-1]:head) || ink.skeleton.bones[j]!==b) return nullHair;
    const inv=new T.Quaternion().setFromRotationMatrix(boneInverses[j]).normalize();
    links.push({b,bind:b.quaternion.clone(),inv,rest:inv.clone().invert()});
  }
  const original=[rear.geometry,ink.geometry], meshes=[rear,ink];
  const work=[]; let disposed=false, active=false, air=0, lastClip=null, lastTime=-1;
  const headBind=boneInverses[10].clone().invert(), toRest=new T.Matrix4(), armPos=new T.Vector3();
  const e=new T.Euler(0,0,0,'YZX'),delta=new T.Quaternion(), safeClips=new WeakMap();
  function activate(){
    if(!work.length){
      const {skinIndex,skinWeight}=buildSkin(original[0]);
      for(const source of original){
        const g=source.clone();
        g.setAttribute('skinIndex',skinIndex);g.setAttribute('skinWeight',skinWeight);work.push(g);
      }
    }
    for(let i=0;i<2;i++) meshes[i].geometry=work[i];
    active=true;
  }
  function reset(){
    if(!active) return;
    for(let i=0;i<2;i++) if(meshes[i].geometry===work[i])meshes[i].geometry=original[i];
    for(const link of links) link.b.quaternion.copy(link.bind);
    active=false;air=0;lastClip=null;lastTime=-1;
  }
  function dispose(){ if(!disposed){reset();for(const g of work)g.dispose();work.length=0;disposed=true;} }
  function update(action,dt=0,opts={}){
    if(disposed) return false;
    const clip=action?.getClip?.(), jog=clip?.name==='Jog_Fwd_Loop';
    if(!clip || (!jog && clip.name!=='Sprint_Loop') || !(clip.duration>0) ||
       !Number.isFinite(action.time)){ reset();return false; }
    if(!safeClips.has(clip)) safeClips.set(clip,!clip.tracks.some(t=>/J_Sec_Hair_[LR]_[1-4]/.test(t.name)));
    if(!safeClips.get(clip)){reset();return false;}
    const moving=(opts.running??!action.paused) && opts.speed!==0;
    const seek=opts.seek===true;
    const drive=Number.isFinite(opts.travel)?clamp01(opts.travel):1;
    if(!active)activate();
    if(seek || (!moving && (lastTime!==action.time||lastClip!==clip))) air=drive;
    else if(moving){
      const step=Number.isFinite(dt)?Math.max(0,Math.min(0.12,dt)):0;
      air+=(drive-air)*(-Math.expm1(-step/(drive>=air ? .074 : .118)));
      if(Math.abs(drive-air)<.0001)air=drive;
    }
    lastClip=clip;lastTime=action.time;
    const phase=2*Math.PI*action.time/clip.duration;
    head.updateWorldMatrix(true,false);
    toRest.copy(head.matrixWorld).invert().premultiply(headBind);
    for(let s=0;s<2;s++){
      const k=s*Math.PI, side=s?-1:1;
      arms[s].updateWorldMatrix(true,false);
      armPos.setFromMatrixPosition(arms[s].matrixWorld).applyMatrix4(toRest);
      const {x,y,z}=armPos;
      // Guard measured in head bind space: invariant under viewer yaw/scale.
      const near=Math.max(0,(-z-.060)*.58+(y-1.38)*.89+(Math.abs(x)-.10)*.09);
      const guard=Math.min(72,24+near*248+Math.max(0,y-1.41)*276);
      const wind=((jog?30:40)+2.4*Math.sin(phase*2+.2*k-.7)+1.4*Math.sin(phase+k))*air;
      const pitch=(Math.hypot(4,wind-guard)+wind+guard)*.5;
      const flare=((jog?9:12)+2.8*Math.sin(phase+k)+.9*Math.sin(phase*2+.6*k))*(.75+.25*air);
      const lag=2.5*Math.sin(phase+k-.75)*air;
      const roll=4*Math.sin(2*phase+.15*k-1)*air, tip=5*Math.sin(2*phase+.09*k-2.3)*air;
      for(let n=0;n<4;n++){
        const link=links[s*4+n];
        // Extrinsic X,Z,Y => intrinsic Y,Z,X. Transform from bind world to bone-local.
        e.set((pitch*turns[n]+(n===2?roll:n===3?tip:0))*DEG,
          -side*8*yaw[n]*DEG,side*(flare*widen[n]+(n===2?lag:0))*DEG,'YZX');
        delta.setFromEuler(e);
        link.b.quaternion.copy(link.bind).multiply(link.inv).multiply(delta).multiply(link.rest).normalize();
      }
    }
    return true;
  }
  return {enabled:true,update,reset,dispose};
}
const FIELD='/////+f/AeoZ/wL0LP8B6BH/Au9E/wLqNv8B7yT/BlgGeBX/CEwK/wVsB/8Ecgd/CP8GdQH/BVoFWQT/Bk0K/wL1BP8FiQ//BkET/waVAf8EmAVKAv8Bcgf/AuMB/wgxAv8GTAdzCP8CWAP/A0UGkCH/A5sK/wQwCP8C6wr/Bbgh/wWfBP8FnwT/A1IZ/wU1Af8EuAf/AUAB6wH/BEEE/wY0BHUX/wPLAkQM/wLvBTAQ/wEwAv8GzxH/ArsL/wJVBf8HIQKAFf8B8SH/A78S/wFVC/8CYwL/Aj4F/wHaD/8HJAP/Al4B/wUjDv8EpgFPCv8BUw7/AVUE/wbPAV0CsAJmBP8BswH/Ac0E/wFFAf8ChgL/AisBRQRTBf8B1Af/AtUM/wGzAv8BgAEqA/8B7wFABB4E/wIjBPUC/wcZAewC/wHvBP8B0wX/AUYB/wHtA/8B2Qf/AnsEGAL/A6oB7gH/BRsCwAHPBP8B2Bb/AXAf/wHOBv8CNgT/Bo8J/wUTAv8BwAL/BBsE6wH/AagB/wE8A5kD/wK0A4MC/wQTAf8GFQG/BH8T/wKgB/8FewH/AcEFgAX/ATIB1AZhD/8FdAEyB/8Fagb/AbsClQUMAi0FmQT/BGUC/wGHBWgDjAH/AqoCzAH/BBID/wG4BoYF/wJqDf8CGgKxAf8CXQT/BE0BogL2B1AC/wHXBf8BmQJtB/8BDQFnCP8BtAJUBP8C9A//BQACRAIABP8C1Q3/AWYF/wGXA/8BygL/AzsC/wKwDP8FDALWAfsJ/wY2AiIENQYAAf8CiQSCBTICogL/AUECiQ//ApQC/wFiCDQEMQj/AY4E/wRSAf8EAAINAy8BrAJbBAACFRD/BgAC9AG/BP8BYAL/AxoC/wKSCv8EMgX/AtQBdgz/AVkS/wJhAT0C/wHTAX4C/wGTAWUGAAQsAnsL/wKuBP8CkQr/AVIBJwH/BEAF/wQAAYcE/wFtATgI/wL7AwABqgQiAf8BVAH/AVsD/wGGBSEFHAL/BAcC/wJ+Bv8E7wv/AgAF/wKMCv8GAAL/AioE+AK2Bv8BpQHtAYgB7gH/AT4BKAPyA/8DHgL/AVQD/wIdAT4B/wLqCf8BWQz/AwAEFwX/AowB/wEjAv8BdwIbBP8FAAULARgDHwT/ATUG/wQXBBsG/wLdBP8E7QIZAv8Bdgf/AtgE/wIABf8B8AP/ASMC/wJmAv8E7gP/A+4E/wEAAf8CAAFABP8BswIACf8BLQHdAf8CUwEAAv8CAAIWBv8CAAL/AukC/wGBBAAD/wL5Av8EAAHbBv8CAAL/ASUD/wMAA/8BDAL/ARUE/wJzAv8CAAP/Ao8BAAP/BgAC/wJXAf8C2gEaAQgU/wGIB/8B5AQABf8ErgLrAv8DWwn/AgAD/wG/Ev8CAAj/Au8CZgf/AlsB/wMABv8B2gH/AwAC5gX/AgAB/wEHAf8COgT/AgAK/wGHAv8FAAT/AgADRAP/AiUC2gKBAf8BvwL3Cf8CAAL/AWICKQEABv8FpwLsA/8CAAIVBN8c/wEHA/8BAAf/AgAC/wIAEP8BSAP/AZ4C/wL6E/8C3AL/AQwC/wTCA/8BZAIAA/8DAAP/AW8G/wKDAuADJgH/AQAEOAMAAuoBAAPGB/8DAAv/AYYC/wHTBP8BNAP/AgAE/wOSA6gDIQMAAf8DAAL/AkwD/wMGA/8BKAr/ArMDAAP/AwAC/wLlC/8CIQEAAv8DHQj/Ao4BRwT/AgAC/wKJBf8C7wP/ArEG/wITAv8BAAPbAv8CvQH/AesE/wbxAvkI/wFdEv8EEgv/AwAC/wIAAXMDAAr/AgAR/wYAAv8BbQJrCv8CDAT/AnwD6wT/ARYl/wIADv8CGwH/AQAI/wLsE/8BDRn/BAAV/wIQCP8BKwH/ApoI/wTyBLcH/wEoBf8BwAL/AgAC/wIAAf8JAAT/AiED/wMAAv8BXQH/AQAC/wQFAwAF/wIzAQAb/wMAB/8CAAFQAgAEIwr/AnUR/wLiAToCAAT/AXQB/wEtDP8BLAf/Ag0F/wF9AgAD/wE2AV4C/wFfAgAC/wG4HP8CAAHdAgAB/wIABKQS/wTCB/8DAAv/AfQK/wIAIP8BAA//AQAK/wEVA/8BAAX/AgAG/wG4EP8DAA3/Au8E/wEADP8CWQv/BQAB3QQABf8BAAT/ARgCywX/AgAF/wFCAf8CpAf/AY4M/wEAAv8CAAv/AgwCAAv/AgACPwz/AckM/wEAAf8CAAHzBP8CAAIUBP8BNwEABP8B1Ar/AgAL/wHqBv8EDwL/AUAG/wGrDf8C8QP/AZgE/wJ+ASwB/wFAAm8K/wEADf8CAAb/AgAO/wJFAgAB/wIAA/8BmQIAAv8B2gEADf8CwwIAB/8CAAH/AlkD/wE9Av8EAAT/ARkH/wIAAbsG/wHYDP8EABD/BAAH/wHyFP8BfAj/Am4F/wEABf8BKgELAwAB7QIADP8CAAL/AuEC/wIAA/8CAAX/AYoB/wIAAf8CAAL9Av8CAAL/ArYF/wHaAv8BGAL/AwAE/wIAD/8BigIAAbsC/wEABv8CABn/AfAD/wEAFP8CWAEABf8DXQH/BMABjQP/AgAC/wFfAlwE/wIABf8BAAL/AW8E/wJGAVUCMAX/AuIE/wQAA/8CYxH/AbUD/wQAAv8CWgH/AQAC/wIjAgAN/walCf8BTgP/BgAU/wMAAgEBnQJPBf8B2AL/AgAE/wGDBv8DMAL/AcEE/wMABf8CGwb/AVwE/wIAAVoF/wEAAlIEAAGbAgACbwL/BAAS/wLQAgAG/wKhAf8BAAHzAdcEwAP/AwAO/wIABP8DOAUAA/8CZAP/BIMBAAn/BOwENgNAAv8DAAX/Ay8E/wEAAv8BAAJMA/8DABT/AqYE/wMAAv8CAAP/ApwH/wMAAhcB/wIwA/8ClAMnBf8EAAH/AnQB/wJWF/8EagJxB/8CEwJBBv8DZwT/An8E/wLjCf8CAALQA/8DAAX/AbECAAz/AQACIAP/AQABmAH/AwAB/wIlAgAI/wJUAv8CeAP/A0kCaQJPAlsC/wIABP8BwwX/AWEB/wJzAykG/wJSAcYF/wIAAv8BtAH/AuMCOgP/AlAD/wGLAf8BcAJkA/8DAAP/AugBAQP/AQcF/wIACP8DSgFhBAAE/wI+AlUK/wMYAuYG/wExA/8JAAf/AgABuAE1C/8BLQT/AgAD/wIAA/8CigL/BAAERwT/AqICAAb/AuUBcwr/ARIBhwb/AjsBJAIAAv8CCQj/BAAJ/wG6Ah0C/wIXA/8CAAGQCv8CAAJNAmMF/wFsA/8CiwT/ATgC/wJDAf8CAAKKBf8DAAI7A/8EAAj/AgAF/wIHAv8EQQQAAV8EAAT/AwAJ/wQABh8K/wEnAf8E0QT/AgAI/wJQA/8B6wGnBP8DAAf/AcsE/wMdBAAC/wQAApUL/wIMAv8CAAFqAdYC/wJiAf8CAAL/AgMCLgP/AyECAAX/AioCAwIAB/8EAwJpA6AK/wIAA/8BbwJQAgAB/wIqAv8CYAL/BAAD/wHnBP8B2AL/A5cCMgIEDf8BZAIABP8CpwL/AywDlwMAD/8BBQz/BUcC/wJVAv8BsQT/Ao8C/wVDAQAE/wMQAo0CjAP/AgABGwL/AgQCcQG6AmYDAAKAB/8EAAJlA/8DWwIABv8DAAP/AR8D/wGVArMC/wIFAQAF/wI8AYYDMQHkAf8CDwT/AV4CAAX/AooBJQHnAgAC/wK1BgACdwUABf8BqAb/AgICAAH/BAAB9wK6A/8BZgIABCgDNwEAAv8CLAL/AvMCAAL/AQAM/wQAD/8DAAX/AlgCIgQABP8CAAb/AtwC/wGAB/8CAAb/AgAD/wQABP8BCQb/A0EBBAT/AgAB2gL/AQAD/wIAAcIE/wIAATkCAAL/AgAK/wNYAv8EAAT/ApID/wEAA7YC/wUoAmsD/wHlBAAB/wFeBP8CNAL/AwAD/wUABP8DEgT/AgABmgL/ApoF/wISBf8CAAP/AhcF/wQAAqIH/wIAAv8DPAL/AlICAAGRAWYI/wMAA/8CAAP/AhUj/wJrAzwCZAIAAlgW/wG6AocCBgL/A7ECAAIdAV4G/wHgD/8BAAP/AacC/wIAAgYCXgL/AsgE/wIlAf8CAAX/AQABFQP/AgAH/wIAAv8CAAP/AyAC/wFaBP8CAAKtAqwE/wIAAf8CEwf/Aq0B/wFhAV0FAAT/BQACHwMEAv8C5wL/AQABjwJ6Bf8CYwOoA/8EAwP/AgAB/wRXBP8BAAX/BAABLwH/AuQCvgIAAf8CXwL/AdkD/wYABv8BWwKiAf8CAAG9CQAC/wMAAv8BAAj/BAME0AL/ApsCGQIAAoMBxAQAAgICXQ//AgAGIwUAA/8FAAT/Br0CvwMMAeAI/wLoBf8E6gT/ARQBXAL/AucBAAL/BgAD/wIAApsCAAL/AgAC/wYAA/8EOwSjA/8EDAMAAlkF/wEAAZoD/wJhBAAC/wK/D/8B7AP/AgABWwJ2BQAB/wM7Ao8BXwL/Az8C/wMdApIC/wEAAu0C/wQAAo8B7AJ+Cf8CWwEAAf8BAAITApQCAAT/AQAEYQL/AwAC/wToAhAFAAH/BAAEJQIdBP8BZgQEAv8DEwMACP8DDQKNC/8BAAj/BBcCfAP/AwAC/wQABP8DAAILCP8CAAH/AzcB/wFGAQAB/wMAAgoDAAH/AgADFQIyAlcCCAMAAlkEAAL/BBQLAAL/AfAFAAT/AgAC/wIGC/8CYQz/BwAB/wESBf8BEQL/AQAO/wEAAREBAAEOAgAC/wEPAv8GAAMTAQkF/wMSAnYDawERAf8EDwH/ARIC/wJPAf8DEAIAAQ8DAAESARQD/wI1AQcCDgH/AiACOwMrBP8CVwEAAlcDQwIABRcFAAENAv8DBQEOBJ4BDwN9ASABHAL/AQ4DAAQ/AhMBCAEPBP8BFgH/ATsCKgR8AQ4F/wICAQAB/wEZAgQBDgH/ARAC/wIYAQcCDQEAAScC/wIaBAABMQQOARIDBAEGAg8CAAJ8Av8BegT/Aw4B/wETBAAE/wIAAv8BDgESAisBAAEPAQAB/wIrAf8CDgM9AnYCAwEAAQ4ClgX/Bm8CAAEDAQAH/wEPA/8CAAEOAgADDwMAAgMDVAL/Ag4CDwcAARQB/wIAAlQFAAQPAv8EYgEAAQgEAAQPBf8CFQEEBA4BLAL/AxIBDwH/AkID/wIPAngDUwL/ASQBBAE0AQAGSQEPAhQB/wEaASwG/wESAgQCVwIAAf8CDwQQAi8G/wEAAv8BAAL/BQAHFAFiAwACagT/BVQFQwIaA3cEWgEABP8EEAMBAwABBAH/BEUD/wJ3AQsCNgL/BBACAAT/AQABKQH/AXcC/wERA/8BAAISA3wDbgNvAXcBAAN2Af8BaQJyAgACAQQTAlICDgNXAmADSQL/BAAB/wVcAVoDagJfAgAB/wJaAVsDAAT/AUQC/wJiAncCAAFUAQEBTwEAAf8CAAFIAf8FAAJKAwACEgMAAU0BTwEAAT8Fdgb/BAACegH/AnEDAAI4BgAB/wIAAocIAAFuAwABWAFTAg4BUAH/AWQDAAT/Ak8EAAFOAf8EAAFRAgABSgIABJAJAAP/AU0BAAFUBAABYAcAAlAB/wIAAf8CAAIIAf8IAAJ5CQAC/wEAAVIL/wQAA/8BSQL/BQAEewM1AkgFAAJxBAAC/wYAAUcDdAYAAlEBWwFmAwACewIAAnsG/wIAAf8CAAFCAf8BAAFPAQABPwR3AQACSQP/AwAB/wEAAk4E/wKQBQAC/wR0Af8CAAFKAwAF/wMABf8BAAJAAT8G/wQAAVoE/wQAA0cB/wN7AwACNwkABP8GAAJMBP8MAAj/AToFAAE+BAADUQEAA3MDdQL/AXoIAAP/AQACWAX/AgABPQFAATkB/wkAAUoC/wMABP8CAAFDAf8BAAJJA/8CaAJvBAADewL/AwAD/wEAATYGAAf/BAAB/wE4EgAC/wcAAl0CYwEAAnIC/wFOBgACTAEAAjQBAARzAkwDAAL/AgABMwJVBQAE/wMAAv8BLgYAA0kBAAX/Aj0B/wIABP8JAAT/BwAF/wMAA/8BLgMAAf8BAAX/AQACgwQABf8HAAIiBP8BIwI0AwACOgH/AQAB/wIAAh8BAAIrAv8BKgYAAR4BdggAASwCAAP/AR0B/woAAf8CAAEmBQACjQ8AAv8BAAREA4IDAAIxBQAC/wkAARoUAAInAkMDMgsAAf8FAAKFARoCQwMAAf8GRQUAAkQEAANLCAAE/wNBARABFQH/AgACSwIzAkkB/wEAAhsBDQwAAiQCAANDCwABCgMAAv8BAAI6AgACYwMAAf8GAANJAwACRQEAAQ0BBQUAAiwBAAL/AgACJAQXA0sRAAN8Aj4BPAQAAUMC/wI7BwAB/wMABP8BAAEqBEAJAAI/BwABBgIiCgABFQEFFAADPgI6Az4BAAJABAACKgIAAjwBAAIhAgACQQEAAScDAAL/AQADPgNDAQACHwEFCAAC/wgAAjICAwIyBgACDwL/AwABLgkAAjYGAAEhBDMBAAEDEAACOwoAAhYBAAU0DQACNAIyDAABAwsAAR8BGBIABCANAAEcAyYLAAQrCAABFQMAAgMEAAIyAwABEQIAAQsSAAQuAwACLQoAAS4CAAEEDgACLAQAAjABAAIaCQABBRIAAikKAAIgBwACKAQAARIOAAEGKwADIwQkBgABHAIRAwACLAgAARAWAAEkFwACHggAAyABAAQNCwACAQkAAx0IAAICAggCEwgAAgQCAAMWCgACBwIXBwACEwQAAgUCAAMQBwABJAEhAwABAgUABAkCAAQbAgMBAAEBBwABJQkAAgQEEgIAAh0eAAIdAwACARcAAQYCIi0AAgQYAAIkDwABBykABAkIAAINDgACDQUAARUCBwsAAxkFAAEXDAACDwYAAg4fAAIQGAADGyIABAEIAAIWMQABDAIXAgACDAwAAQ0MAAERIgADAQUAARkJAAEQBAACBQYAAg0HAAEEcQABFgERAwAECgoAAgoWAAEPARcTAAEFIgADB0cAAQswAAENAgIEAAIMAwABDw4AAgoBDSwAAgcuAAIGGQABEgEHjgABDQgAAQcLAAIGfwADAyEAAQcSAAEPFQABDgUAAgaDAAEHxAABCDIAAQVHAAEI/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wDOAAEMawACBZMAAQY4AAEMAgJlAAEKIQABDQEAARsJAAIHBQACBAcAAQ0BBw8AARUeAAMRHQACDgELaQABEB4AAg0MAAEJAwACGBYAAQ1GAAEDKwABBwQAARorAAMeUAABHSUAARcBHAoAASMEAAENDQACAwEAARJZAAEMCwACHgQFAwABIQgAAQcBAAEjGgADHDwAAR8fAAMvKAABExwAASomAAIUJwABJ1oAAR1LAAEHHAABDgcAAQcGAAErDAABERAAAQ4FJQkAASpBAAEVAS8yAAEcJwABJwUAARALAAIXIAAEIxQAAQpMAAI9EAABHiUAAWsBOAwAASwHAAKGAT0DAAFoCAADhAUAAQoNAAETAyYFAAEFCgACgwQAAjYEAAEIAS4QAAEnAwACbwsAAjsBOAoABCYtAAIbDQADOAcAAkQCSgQpAz4BGAwAARMeAAIzAwACIwEAAjMBHAI8AS8XAAQPCgACQhUAATMBAAEzAUUCSgQAARwBAAElGQADkgoAAgoHAAFRAgABdQkAAjUCEyAAAzoEAAI7CwACkQIAASkBAAQJBwACPAMAAkgFAAEjATYFAAJGAz4OAAKIBDIDAANDCgACRwQAAy0IAAVLBQACFgcAAQwBBQIABgQCAAJJAgABIRwAAv8CAAErAf8DPAEpAgACnREABP8DAAH/BgAH/wMAAf8CAAP/BAAETAb/CAACRwKPATwCAAX/FwAE/wMAA/8EAAUsARUUAAL/AwACRwUAAf8CAAH/BQAF/wUAAv8CAANOAQsD/wYAAv8GAAH/ASIB/wJqAf8CAAEWCP8BAAJJBQAF/wkAAp0B/wIABP8LAAb/A1EDAAT/BDUEAAL/BgAB/wQACP8HAAH/AUYC/wJVAgACoAT/AQAG/wJMAf8CAAJWCgAB/wFXA/8CTgMwBAACYAkAB/8BQAQAASYCAAP/Ak0H/wEbBf8CAAH/BwAC/wUAAv8BFAQAA/8BIgL/ASAB/wQAAU4B/wJuAwAD/wUACf8DAAL/BQAC/wNPBQAE/wUAAf8CAAKVAgABLgIAAnwSAAOVAf8BAAKTAX8FAAH/AgAG/wEAB/8DAAH/ATUJAAOTAv8EAAf/Ao4CAAL/A5ANAAJQAv8BjwoACf8BdQE9AQAClgL/AwAD/wMAAv8KAAX/BAAE/wErBP8CAAOYEQAB/wMAAlQBOQEAAv8CfwP/AgAB/wYAAf8FAAKWBP8HAAL/AQACkwH/BAAE/wIABP8CAAT/AVUCVAKOBP8BiwH/BAAC/wEACv8GAAMzB/8KAAP/BQABLgYAAv8DAAFeAZIJAAH/ASkBAAP/AgAD/w4AAiQFWQT/ARsCAAWZCAACuQEACf8CjwH/AgAC/wUAA/8DnASZBf8CZAE7AgAOmQEABJkE/wMAAmIBAAH/AwABlQL/AlkCAA//AwAFmQL/AgACnAUACf8EAAL/BFkDAASbBQAC/wMAAU4KAAL/DgAB/wOcAQACqgOcAwAD/wIiBgAC/wQAAf8CWQMQAwAE/wFVBP8GAAT/AXsIAAGWAX8B/wGoAaAE/wEAAf8CZQX/AQAC/wEAB/8JAAL/EAACcAEAAf8IAAGFBgAH/wMAAZoBbwQAAYEEAAH/BAAC/wIAAf8CAAFXCAAF/wMAAVMB/wIyBP8EAAFkB/8CtwQ6BgAC/wEAAv8CAAf/CQABWgEAAf8BAAScAv8FAAKWAv8FAAL/BAACnAf/AgAE/wFcBFkCnAL/AgAE/wQAA/8CAAGuBP8CAAT/AvEE/wEAA/8EWwkAAWIFmQObBAwDAAX/AgAC/wcAAZIC/wIABv8BswH/AaADAAH/AgAG/wQAAXkC/wIABv8CAAT/CwAC/wGEA1gDqgUAAv8DAARaAwAB/wQAAbEC/wLqC/8CAAL/BAACGAJeAgACfgL/ApAGAAHwCQAB/wObAhACAAb/AgAC/wcAAv8IAAT/AgAC/wHqAgAB/wgAAq8BAAL/ApICAAIRAm4BAAWbBAAB7AKJAgAB/wQAAu0BAAL/AQAB6QSdA/8BAAQPAf8DAAKaAf8BmgIAAf8BnQP/AuUBgAIPAf8DmgL/AagCAAGRBAABoQgAAg4JAAQXCQABhwMAAf8FAAITBQADYQUABf8B3AYABFwB/wMAA5oC/wYAAv8IAAIYAgAJ/wIADv8EAAT/Ap0FAAMbAtkB/wHSAQADuAf/BAAB2gKWAwAB/wEABGYE/wKZAgAEkwMABf8BAAH/BQAC/wETBgABugHrAgAD/wEABP8BAAH/AcwBAAH/A1gE/wIAAf8BngIAAw8C/wUAA/8DAAEeAv8HAAOSBNICAAMOBAAC/wQAAQ0ByQILAv8B6wQAAf8DMwwAA5MBAAL/BgABGQIAAf8CxgI5Av8EAAUgAQAB/wgABMYB/wgAAloF/wIMAwAE/wcABP8ClQJAAQAB0wH/AyQCyAMAAmICawL/Ap4DVgP/BA0BQwOxAmkCxwLpAf8IAAH/AQAB2QWWA/8DUwEAASQByggAAv8EAAL/BgAC4gIAAyYCAAQmAgAC/wMlCAADJAL/AzUEAATFBAADcgUAAywGAAIvCgAD/wQAAf8BlwcAAv8BAAX/EgAB/wQABf8CAAL/AgAC/wQAA/8EAAX/AgAB/wMAAgoG/wMGAv8EAAT/AqECAAH/ASQCeQgAASQB/wMAAf8DAAH/DAAC/wQAAf8BAAP/AdwBLwEABP8C5Qn/AwAD/wIYAwAF/wYAA/8DAAL/AQAF/wMAAf8EAAEvApgBAAL/A8EE/wUAB/8BygX/Ax8CAAJiA/8DFwOlBAAC/wYAAv8ECgoABP8BAAT2AQACJAf/CQAB/wKuASQBAALlAQAB/wEkAf8DAwWJAisB2AMAAiQCvgEAAW8C/wUAAv8BAAGaAwABJAEAAyQCBQQAAv8BGAQlAQAB/wEAAgICAAT/CgAF/wEkAgAC/wTzBP8BegL/AeoIAAHoBP8IAAJfBgAC/wIAA+ID/wkAAv8CAAQPAwAB2AEAAv8CAAIUBAACGAHkAgUDAAL2AwACZgL/AxQBBAQAASQCAAIkAQADVAQABv8CAAMCBP8BAAT/BAAC/wQAAv8IAAH/AQAE/wQAAykHAAP/ARUCHQIABv8EAAX/CgAB/wGsAZkCpgLWAgAC/wIAAv8DAAIjAxYB/wIAAf8DAwIACf8DTwMAAnQEAAj/AhcBAAJuAgAF/wJuAv8BAAT/BK4FAAv/AisChAQABAYCAAHRAwAE/wJXAv8CMAUyBQAB6AT/AgAB/wYAAgkDTwEjAf8EAAj/AwACZQT/AgAC/wIwAgAD/wK9AfICAAIXBP8BAAL/BLYCAAL/AgAF/wEvAqcEAAH/Ai4CAAj/BQAC/wMAAQYBAAP/AgAN/wIAAv8CyQUAAv8CAAP/BQAC/wIABP8CrgP/AzUDIgH/AgAC/wQACf8CAANIB/8CIAP/BwAB/wHxAgABHgIsAgID/wQAAiYC/wFjBQAG/wIAAf8ClAEAAuQBNAf/BgAENgL/AVkE/wEAApAK/wGYAv8CUgK6AQABGwb/AgAB/wIAAv8DJgI2Cv8EIAL/AikE/wIACv8DAAP/AgAC/wI1A/8CAAT/AT0D/wS/Av8FAAL/AS0D/wEAAv8CzwP/AgACig3/A0gDAAL/AgAJ/wI0AjED/wI4BP8CAALwAf8CAAT/AWMN/wIDAY0E/wEABD8E/wUAAv8CAAf/AgAJ/wJPBv8FAAKpAQAF/wEDAgAD/wQAATQBAAIeB/8DsgICAgAB/wMADv8CAAL/ArcB/wMAAf8C0gP/AXMC8gP/AgAB/wYAAjYC/wIAAgEBHAT/AssCAAH/AgAEGgEABv8EAAP/AgAH/wFsAf8DAAK4Bf8BhgP/AjAB/wLrBP8BQRL/Ak0F/wSvAjIN/wQAArEBVAj/AgAB/wJWBP8BmwH/AgAL/wE1Av8C3wP/Ah4C/wEcA/8CAAIYAf8CAAP/Ab4B/wIAAYgG/wIABf8FAAf/AgAC/wIAEv8CAALQAv8CQwJEAjACAAF9B/8BAAECAgAD/wamBv8B3gIAAv8C7wP/AwAC/weyAT8D/wIABP8CbQv/AQACAQL/BQAG/wSxA/8B5wT/AjoF/wWxBf8EsQKTAv8EAAYcAv8KsQP/AgAC/wWxAdsH/wQwCbEF/wK0AmMCywb/Ai8CAAb/Ab0F/wG9Bv8B5QFsCP8B4Qb/AUsF/wRMA/8GAAL/AUwI/wGOAf8FAAL/AwADsQb/AgAE/wMAATwCAAFZA/8CAAz/AlYG/wEAA/8BhgT/AwAF/wIAAlkF/wGLAQAB/wIAAv8BugIAAtEL/wJaA/8CRQ7/ArkBIgj/AgACFAGECP8CWwL/BK8I/wEAAv8CSwJcAv8CAAn/AgAC7gL/BCkH/wJ2Bf8HAAr/AQACswH/AToG/wIABP8DAA7/Ac0DKgLPA/8BVwz/BQAV/wKdA/8BzRH/AQ0B/wIACv8BVwX/AoAD/wQACP8B6wGLFf8EAAHODP8BuA//AQACgg7/AekN/wF8AVwB/wGmCAADiAIABP8DIgIABP8BAAX/AXMS/wKgA/8BAB7/AoACAAKDAgAK/wIAAf8EAALqCf8CAAf/BEgZ/wEAAv8C9gMABP8BIAb/AQABzAH/AVwCAAv/AgAD/wFIIf8DAAT/Af0B/wK6Aa4B/wIAAYQI/wLtAv8DAANyAXYCAAf/A0sD/wQXAuIBAAb/AQAE/wIADv8BiBH/AgACPAf/AgYB/wVAA/8BiQGMAv8BAAL/Aa0E/wLJA/8CqAL/AvQQ/wEAAv8Cbgn/BAAT/wJoAf8BAA3/AwAB/wFrFf8CACn/Aq8I/wLoCv8CAAKsBv8CAAX/Ag4F/wJ7Cf8CAAL/AgACZQT/Ao0G/wJDAwAEdAz/AgAK/wJ1EP8B8gT/BPAG/wLUAusCAAT/AfIE/wLfD/8EAALJBv8CFQr/BQAN/wGaF/8BpwHoAf8DAAj/BgAF/wIABv8Bqwr/BgAI/wMAAf8BGwLgAv8EAAJfC/8CBRf/ATYC/wIAAqQCdgv/BHYD/wHWAuQFAAP/AvAN/wMUA/8BAAX/AQACORX/ApoH/wEABv8C5AIOF/8BQQP/AQAF/wIAEf8EAAr/AQAS/wIABP8C7gX/AwAB3AMAAugF/wFgAgACcQL/BAAE/wHTAX4BAAJpAv8BKAT/AwAC/wKvIv8C0QIAAv8Cqwn/AgAH/wHMAl4B5gb/Aw0K/wMACP8CAAL/AdwE/wL2Axsa/wISAQABPQG0Bf8EACn/AQAC/wEAAV8G/wHlBP8CAAL/AgAB/wFoCP8BAA7/AQAC/wLCEv8CbAL/ARQC/wLlAf8CAAX/AqwC/wG8Bf8BhQL/AwAD/wHYB/8EIAf/AgAI/wMAAf8CFQQXAQAC/wEABP8BAAv/Ax8e/wFQDv8CAAL/ArYO/wIABv8BFAL/AjwC2wL/AxkBZAL/AZwCAAFaBf8B4Qn/AgAD/wIAB/8BAAr/ARID/wLdAf8BAAH/AiQE/wFACf8B1w3/AvkCtQKAAtkCAAL/AQAE/wETAv8DAAL/BAgD/wEAAvAK/wQAAv8BAALxCf8ClQf/AgAC6QJZAf8CAAj/BO4D/wIAAdQBAAj/AdEG/wEvBNMK/wIAAv8BFAH/AZ8BAAL/Au0EFQL/AVMF/wTfAqQK/wMABMIF/wFzDf8EAAFQAQAD/wLvDf8CwgT/AoAC/wE1BAAI/wEABC4C/wMAAv8B6gf/BiQI/wIPAboB3AFYAe4DAAFABv8CHwT/AqkJ/wUpAv8BOAISBf8EKAFpBP8DAAEbBQAD/wQjAekEAAX/AqUDIQUrBv8FHAH/AWIH/wGHBf8BJwr/AfEFAAYpAf8BUwUvApkFMwUqBv8BIAL/AaoH/wLRDf8CzwL/AVQH/wMAA/8BkwT/AwAN/wI8Cv8BvQP/AkAB7wExBP8BbQL/AhwE/wGRAv8BWQEtB/8Bmwj/Au4BRgX/AuwH/wY+Bz0E+QX/AWoE/wFAB/8FQAMaAv8CHAYUCv8C9gT/AjYC/wGaArYB/wU8Bf8CQwG8BTsCQgT/A/gG/wG5AlwE/wRNDP8CoA//AXQG/wE5A/8BrQH/AWEC4Ab/AqoHFgL/Abcb/wVIAT0B/wRmC/8EbAMYBP8CcgGbCf8BpAVUBhwBuAH/Bg4G/wKOE/8BgAVVAv8FEASMA20S/wEpAv8CaAH/AngB/wE1GP8CmQSoAb8CpQr/A2sD/wGhA/8FbwJDAv8CRwVfApwE6QGfDv8HagSkDv8B3gP/BJoBtQP/A3AF/wIyAsMH/wUiA7QD/wYfFv8CpwT/ArcH/wOOAv8B4gH/ArsF/wLoBKwBSAP/BD0J/wLKCv8EdwL/As8CuwH/BL4J/wPvB/8HtAK4A40D/wPLBv8FMwL/AUsCkQT/Al0DjgGUBZcG/wWmBLEI/wLTAf8C0Az/BOkC/wHKA+QB5gTvEv8BywPuA/8BzALlAv8EtQL/AuEGOwH/BCwCTgz/AVQC/wLEA6cBdRX/AWIFNgL/AXQM/wYkAeIP/wLWAf8D8AX/AVgE/wTeC/8Cdwr/Ar8L/wTgBv8ChQLzEf8BQAP/AuMD/wK9BP8C7AFhC/8EZQFiFP8BXhL/BaQQ/wHTBf8D4Tb/AmAFPQn/BH8I/wWgFv8Fpxv/A58V/wOiEv8FPgSeAVYc/wHWBP8ITgv/BYAF/wFxCv8CjDP/BYQD/wL0BP8IZAz/BOsK/wRYDP8B5wNvFP8B5wv/BYIW/wRkCP8IhRX/B1gL/wHwBv8GdzH/BoQU/wZqCP8FbBf/Bm3///////+2//8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A5QA=';

