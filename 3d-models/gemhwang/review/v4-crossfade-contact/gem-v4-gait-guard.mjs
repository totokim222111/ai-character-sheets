/**
 * Gem v4 Toon / classic gemhwang-motions.glb
 * Pose-space collision guard for the 24 existing pleat chains. No clip or GLB
 * mutations. Call reset before changing the clip/model; update after mixing.
 * The pose itself is the input so seeks, pause, and backwards playback match.
 */
const gaits=new Set(['Walk_Loop','Jog_Fwd_Loop','Sprint_Loop']);
const clipOK=clip=>!!clip && gaits.has(clip.name) &&
 !clip.tracks.some(t=>t.name.includes('J_Sec_Skirt_'));
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const bell=x=>Math.exp(-x*x);
// A narrow conservative support envelope. During a leg switch the two
// derivatives join continuously, without integrating a prior frame.
function envelope(a,b){
  const r=24*smooth((a+b)/48);
  const d=Math.abs(a-b);
  return Math.max(a,b)+(d<r ? r/6*(1-d/r)**3 : 0);
}
const rad=Math.PI/180;
const stub=Object.freeze({compatible:false, update(){return false;}, reset(){}});

export function createGemV4SkirtGuard(T,root) {
  let skeleton;
  root?.traverse(o=>{
    if(!skeleton && o.isSkinnedMesh && o.skeleton?.bones?.length===183 &&
       o.skeleton.bones[87]?.name==='J_Sec_Skirt_00_1')skeleton=o.skeleton;
  });
  if(!skeleton)return stub;
  const bones=skeleton.bones,inv=skeleton.boneInverses,hips=bones[1];
  if(hips.name!=='J_Bip_C_Hips')return stub;
  const hipBind=inv[1].clone().invert(),hipQ=new T.Quaternion().setFromRotationMatrix(hipBind).normalize();
  const toHip=hipQ.clone().invert(),hipPos=new T.Vector3().setFromMatrixPosition(hipBind);
  const legs=[{sign:1,upper:bones[71],lower:bones[72]},{sign:-1,upper:bones[77],lower:bones[78]}];
  for(const l of legs){
    if(l.upper.parent!==hips || l.lower.parent!==l.upper || !l.upper.name.endsWith('_UpperLeg') ||
       !l.lower.name.endsWith('_LowerLeg'))return stub;
  }
  const chain=[];
  for(let i=0;i<24;i++){
    const j=87+4*i,b=bones[j];
    if(b.parent!==hips || b.name!=='J_Sec_Skirt_'+String(i).padStart(2,'0')+'_1')return stub;
    const m=inv[j].clone().invert();
    const P=new T.Vector3().setFromMatrixPosition(m);
    const angle=Math.atan2(P.x,P.z)/rad;
    const local=new T.Matrix4().multiplyMatrices(inv[1],m);
    const basePos=new T.Vector3(),baseQ=new T.Quaternion();
    local.decompose(basePos,baseQ,new T.Vector3());
    const gain=[1,-1].map(sign=>smooth((angle*sign+100)/105));
    const back=[1,-1].map(sign=>smooth((Math.abs(angle)-88)/34)*smooth((angle*sign+180)/240));
    const next=bones[j+1];
    if(next.parent!==b || next.name!==b.name.slice(0,-1)+'2')return stub;
    const nextBind=new T.Matrix4().multiplyMatrices(inv[j],inv[j+1].clone().invert());
    const childPos=new T.Vector3(),childQ=new T.Quaternion();
    nextBind.decompose(childPos,childQ,new T.Vector3());
    // Original pose snapshots are refreshed whenever the guard is reactivated.
    chain.push({b,next,basePos,baseQ,childPos,childQ,pivotX:P.x,angle,gain,back,
      saved:[new T.Vector3(),new T.Quaternion(),new T.Vector3(),new T.Quaternion()],
      front:smooth((115-Math.abs(angle))/79),
      edge:Math.sign(angle)*bell((Math.abs(angle)-64)/39),
      bridge:bell((angle+5)/32)});
  }
  // Spatial only; temporal filters would leave the pose dependent on history.
  const kernel=[-2,-1,0,1,2].map(x=>Math.exp(-x*x/(2*.6*.6)));
  const total=kernel.reduce((a,b)=>a+b,0);
  kernel.forEach((v,i)=>{kernel[i]=v/total;});
  const q=new T.Quaternion(),qBack=new T.Quaternion(),v=new T.Vector3();
  const axis=new T.Vector3(1,0,0),vertical=new T.Vector3(0,1,0).applyQuaternion(toHip);
  const toBase=new T.Quaternion(),upper=new T.Quaternion(),full=new T.Quaternion(),shift=new T.Vector3();
  const thigh=new T.Vector3(),origin=new T.Vector3();
  let installed=false,previous=null,ok=false;
  function reset(){
    if(installed)for(const c of chain){
      c.b.position.copy(c.saved[0]); c.b.quaternion.copy(c.saved[1]);
      c.next.position.copy(c.saved[2]); c.next.quaternion.copy(c.saved[3]);
    }
    installed=false;
  }
  function update(clip){
    if(previous!==clip){ok=clipOK(clip);previous=clip;}
    if(!ok){reset();return false;}
    if(!installed)for(const c of chain){
      c.saved[0].copy(c.b.position);c.saved[1].copy(c.b.quaternion);
      c.saved[2].copy(c.next.position);c.saved[3].copy(c.next.quaternion);
    }
    let arch=0;
    for(const l of legs){
      // Hip-local capsule anchored at the upper leg. 88.5 mm radius at 0.20m
      // includes the ink shell. Centre-line direction also drives the rear fold.
      thigh.copy(l.lower.position).multiply(l.upper.scale).applyQuaternion(l.upper.quaternion).applyQuaternion(hipQ).normalize();
      origin.copy(l.upper.position).applyQuaternion(hipQ).add(hipPos);
      const pitch=Math.atan2(thigh.z,-thigh.y)/rad;
      const side=Math.asin(clamp(thigh.x,-1,1))/rad*l.sign;
      l.bend=clamp((pitch-25)*1.17+.17*clamp(side,-5,25),0,96);
      const support=(origin.x+.20*thigh.x)*l.sign+.0885;
      l.spread=l.bend/80*clamp(6+165*(support-.18),3,17)*smooth((pitch-33)/33);
      l.rear=6.5*smooth((-pitch-20)/13);
      arch=Math.max(arch,10.5*smooth((pitch-85)/15));
    }
    for(const c of chain){
      c.lift=c.front*envelope(c.gain[0]*legs[0].bend,c.gain[1]*legs[1].bend)+arch*c.bridge;
      c.flare=c.edge*(c.gain[0]*legs[0].spread+c.gain[1]*legs[1].spread);
      c.rear=Math.max(c.back[0]*legs[0].rear,c.back[1]*legs[1].rear);
    }
    for(let i=0;i<24;i++){
      const c=chain[i];let x=0,z=0,p=0;
      for(let k=0;k<5;k++){
        const a=chain[(i+k+22)%24],w=kernel[k];
        x+=a.lift*w; z+=a.flare*w; p+=a.rear*w;
      }
      v.set(-x*rad,0,z*rad);
      const len=v.length();
      if(len>1e-10)q.setFromAxisAngle(v.divideScalar(len),len);else q.identity();
      if(p>0)q.premultiply(qBack.setFromAxisAngle(axis,p*rad));
      // Distribute the bend across the first two links. The upper link stays
      // closer to the waistband; the second retains the computed drape in
      // hip space. Rear lift is limited to lower links, not the shirt seam.
      full.multiplyQuaternions(toHip,q).multiply(hipQ).multiply(c.baseQ).normalize();
      // At high flexion, give the upper row room to fold without
      // pulling the side pleats into the waist. Driven by angle, not time.
      const high=smooth((x-58)/33), side=smooth((Math.abs(c.angle)-20)/38);
      const gain=smooth((x-21)/24), rise=.008*(x/80)**2;
      const tilt=1-.52*gain+(-.04+.22*side)*high;
      const height=(16+(5-7*side)*high)*.001;
      const lateral=(5+(-2+5*side)*high)*.01;
      const front=(-5+5*side)*high*.001;
      if(Math.abs(c.angle)>110){
        c.b.quaternion.copy(c.baseQ); c.b.position.copy(c.basePos);
      }else{
        if(len>1e-10)upper.setFromAxisAngle(v,len*tilt);else upper.identity();
        if(p>0)upper.premultiply(qBack.setFromAxisAngle(axis,p*rad));
        c.b.quaternion.multiplyQuaternions(toHip,upper).multiply(hipQ).multiply(c.baseQ).normalize();
        const arc=gain*x/80;
        shift.set(c.pivotX*lateral*arc, rise*tilt+height*arc, front*arc).applyQuaternion(toHip);
        c.b.position.copy(c.basePos).add(shift);
      }
      toBase.copy(c.b.quaternion).invert();
      shift.copy(c.basePos).addScaledVector(vertical,rise).sub(c.b.position).applyQuaternion(toBase);
      upper.multiplyQuaternions(toBase,full);
      c.next.position.copy(c.childPos).applyQuaternion(upper).add(shift);
      c.next.quaternion.multiplyQuaternions(upper,c.childQ).normalize();
    }
    installed=true;
    return true;
  }
  return {compatible:true,update,reset};
}
