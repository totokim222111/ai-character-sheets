/**
 * Claude / Three.js — additive controls on the shipped, baked animation.
 * const extras = createClaudeRig(THREE, gltf.scene)
 * Each tick: extras.restore(); mixer.update(dt); extras.apply(dt,{wind:0.45})
 * Close the layer with restore() before changing clips, blending or changing scale.
 * Dimensions in metres. The spring overlay does not replace the offline cloth solver.
 */
export function createClaudeRig(T,root) {
 const lookup=n=>root.getObjectByName(n)
 const layers=[],face=[],parts=[],eyes=[],spectacles=[]
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
 const local=(obj)=>{const a={obj,base:Q(),position:V()};layers.push(a);return a}
 const chains=[],petals=[],drops=[],locks=[],head=lookup('J_Bip_C_Head'),hips=lookup('J_Bip_C_Hips')
 if(!head||!hips)throw Error('Claude skeleton not found')
 root.updateMatrixWorld(true)
 const pOf=o=>o.getWorldPosition(V())
 for(const s of ['L','R']){
   eyes.push(local(lookup('J_Adj_'+s+'_FaceEye')))
   drops.push(local(lookup('Drop_'+s+'_1')))
 }
 for(const id of ['B180','L152','R152','L124','R124','L96','R96']){
   const rows=[2,3,4].map(k=>local(lookup('Sway_Hair_'+id+'_'+k)))
   const tip=lookup('Sway_Hair_'+id+'_end')
   // Same independent tip joints as the baked groom. Air acts locally on each wave.
   const [hz,damp,phase]={
     R96:[4.17,.32,-2.54],R124:[2.08,.405,-.61],R152:[3.37,.286,-1.95],
     B180:[1.76,.51,.2],L152:[2.67,.335,2.28],L124:[3.86,.285,.74],L96:[2.36,.32,3.36]
   }[id]
   rows.push(local(tip))
   const curls=[1.54,1.18,.91].map((scale,k)=>({
       omega:hz*2*Math.PI*scale,damp:damp+.04*k,phase:phase+2.27*k,air:0,rate:0
   }))
   chains.push({rows,tip,phase,curls})
 }
 for(const s of ['L','R'])locks.push(local(lookup('Sway_Hair_'+s+'42_4')))
 for(let i=0;i<24;i++){
    const stem=lookup('J_Sec_Skirt_'+String(i).padStart(2,'0')+'_4')
    const rel=pOf(stem).sub(pOf(hips))
    petals.push({...local(stem),angle:Math.atan2(rel.x,rel.z)})
 }
 root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.morphTargetDictionary
  if(m&&m.blink!==undefined)face.push(o)
  if(m&&['waistIn','waistOut','hipWidth','legWidth','armWidth','torsoShape'].some(k=>k in m))parts.push(o)
  if(['Glasses gold','Tortoiseshell','Optical glass'].includes(o.material.name))spectacles.push(o)
 })
 const capsules=[]
 for(const s of ['L','R']){
  const b=n=>lookup('J_Bip_'+s+'_'+n)
  capsules.push([b('Hand'),b('Middle3'),.086],[b('Hand'),b('Index3'),.074],[b('UpperLeg'),b('LowerLeg'),.103],[b('UpperArm'),b('LowerArm'),.087],[b('LowerArm'),b('Hand'),.076])
 }
 capsules.push([hips,lookup('J_Bip_C_UpperChest'),.154])
 const clamp=T.MathUtils.clamp
 let time=0,amp=0,speed=0,changed=false
 const beforeFace=face.map(o=>new Float32Array(o.morphTargetInfluences.length))
 function restore(){
   if(!changed)return
   for(const a of layers){a.obj.quaternion.copy(a.base);a.obj.position.copy(a.position)}
   face.forEach((o,i)=>{for(let j=0;j<beforeFace[i].length;j++)o.morphTargetInfluences[j]=beforeFace[i][j]})
   changed=false
 }
 function reset(){
   restore();time=amp=speed=0
   for(const chain of chains)for(const c of chain.curls)c.air=c.rate=0
 }
 function setFit(values={}){
  for(const o of parts)for(const [k,i]of Object.entries(o.morphTargetDictionary)){
    o.morphTargetInfluences[i]=clamp(Number(values[k])||0,0,1)
  }
 }
 const a0=V(),a1=V(),a2=V(),a3=V(),inv=Q(),rot=Q()
 function outside(p,abrs,margin) {
    let depth=1
    for(const [a,b,r]of abrs){
       const l=a0.subVectors(b,a),d=a1.subVectors(p,a)
       const proj=clamp(d.dot(l)/Math.max(l.lengthSq(),1e-8),0,1)
       depth=Math.min(depth,d.addScaledVector(l,-proj).length()-r-margin)
    }
    return depth
 }
 // Limit the extra motion only. Preserve the original skin solution in close-fitting poses.
 function safeOffset(sample,delta,abrs,margin) {
   const limit=Math.min(0,outside(sample,abrs,margin))
   for(let it=0;it<6;it++){
      const next=outside(a3.copy(sample).add(delta),abrs,margin)
      if(next>=limit-.00002)return delta
      delta.multiplyScalar(.5)
   }
   return delta.setScalar(0)
 }
 function displace(a,world) {
   a.obj.parent.getWorldQuaternion(inv).invert()
   a.obj.position.add(world.applyQuaternion(inv))
 }
 function apply(dt=0,opts={}){
   if(changed)restore()
   for(const a of layers){a.base.copy(a.obj.quaternion);a.position.copy(a.obj.position)}
   face.forEach((o,i)=>beforeFace[i].set(o.morphTargetInfluences))
   changed=true
   const strength=clamp(Number(opts.wind)||0,-1,1)
   dt=clamp(dt,0,.1)
   time+=dt
   for(let t=dt;t>1e-9;t-=1/150){
     const h=Math.min(t,1/150)
     speed+=h*(91*(strength-amp)-16*speed)
     amp+=h*speed
     for(const chain of chains)for(const c of chain.curls){
       const t0=time-t, x=strength*(.78+.142*Math.sin(3.66*t0+c.phase)+.105*Math.sin(7.43*t0-1.9*c.phase))
       c.rate+=h*(c.omega*c.omega*(x-c.air)-2*c.damp*c.omega*c.rate)
       c.air+=h*c.rate
     }
   }
   if(opts.expression&&opts.expression!=='auto'){
     for(const o of face){
       const i=o.morphTargetDictionary[opts.expression]
       o.morphTargetInfluences.fill(0)
       if(i!==undefined)o.morphTargetInfluences[i]=clamp(opts.amount??1,0,1)
     }
   }
   const gy=clamp(opts.gazeY||0,-1,1)*.047
   if(opts.gazeX||opts.gazeY){
     const x=clamp(opts.gazeX||0,-1,1)*.094
     // The eye bones face backwards (180 deg about Y), so a positive X turn looks up.
     for(const e of eyes){
       e.obj.quaternion.copy(e.base).multiply(rot.setFromEuler(new T.Euler(gy,x,0,'YXZ')))
     }
   }
   // v3: the lids follow the eyeballs. lookUp reaches 1 at 4 deg up, lookDown at 5 deg down.
   // An explicit expression clears the face, so the baked lid pose is put back here as well.
   face.forEach((o,i)=>{
     const u=o.morphTargetDictionary.lookUp,d=o.morphTargetDictionary.lookDown
     if(u===undefined||d===undefined)return
     const v=o.morphTargetInfluences,deg=beforeFace[i][u]*4-beforeFace[i][d]*5+gy*T.MathUtils.RAD2DEG
     const open=1-clamp(v[o.morphTargetDictionary.blink]||0,0,1)
     v[u]=clamp(deg/4,0,1)*open
     v[d]=clamp(-deg/5,0,1)*open
   })
   if(opts.glasses!==undefined)for(const o of spectacles)o.visible=opts.glasses
   if(Math.abs(amp)>.00008){
      root.updateMatrixWorld(true)
      const space=root.getWorldQuaternion(Q())
      const abrs=capsules.map(([a,b,r])=>[pOf(a),pOf(b),r])
      const arms=abrs.filter(z=>z[2]===.087||z[2]===.076)
      // Yield to the authored collision solution as the torso folds into a landing.
      const torso=pOf(head).sub(pOf(hips)).normalize()
      const liftAxis=V().set(0,1,0).applyQuaternion(space)
      const upright=T.MathUtils.smoothstep(torso.dot(liftAxis),.909,.984)
      const muted=clamp(opts.attenuation??1,0,1)*upright
      const gust=muted*amp*(.71+.18*Math.sin(time*2.69)+.093*Math.sin(time*5.03+.68))
      for(const chain of chains){
        const f=.28*gust+.72*muted*clamp(chain.curls[2].air,-1,1)
        const lift=.014+.012*Math.sin(7.92*time+chain.phase*1.62)
        const drag=.048+.012*Math.cos(6.48*time-chain.phase)
        const desired=a2.set(.078*f,lift*Math.abs(f),-drag*Math.abs(f)).applyQuaternion(space)
        const tip=pOf(chain.tip)
        safeOffset(tip,desired,abrs,.039)
        // When the elbow sweeps behind the coat, keep the mid-lengths close
        // to their baked path. Give the remaining impulse to the free ends.
        const room=Math.min(...chain.rows.slice(0,2).map(a=>outside(pOf(a.obj),arms,0)))
        const free=.14+.86*T.MathUtils.smoothstep(room,.012,.102)
        const ratios=[.079*free,.217*free,.385,.615-.296*free]
        let prev=0,depth=0
        for(let j=0;j<4;j++){
           const offset=a3.copy(desired).multiplyScalar(ratios[j])
           if(j>0){
              const q=chain.curls[j-1],response=muted*clamp(q.air,-1,1)*free
              const dx=.023*(response-f*free)
              const dz=-.008*Math.abs(response)*(1+Math.cos(6.37*time+q.phase))
              // Parent translation is inherited. Add only the relative lag.
              offset.add(a1.set(dx-prev,0,dz-depth).applyQuaternion(space))
              prev=dx;depth=dz
           }
           displace(chain.rows[j],offset)
        }
      }
      for(const petal of petals) {
        const th=petal.angle
        const here=pOf(petal.obj)
        const clearance=Math.min(...abrs.filter(z=>z[2]===.086).map(([w,v])=>here.distanceTo(v)))
        const free=clamp((clearance-.116)/.112,0,1)
        const lift=free*.0084*Math.abs(gust)*(.55+.45*Math.sin(3.2*time+th*2.))
        const spread=lift*(.9+.64*Math.sin(th)*Math.sign(gust))
        const delta=a2.set(Math.sin(th)*spread,lift*.77,Math.cos(th)*spread).applyQuaternion(space)
        safeOffset(here,delta,abrs,.022)
        displace(petal,delta)
      }
      for(const e of drops)e.obj.rotateZ(.058*gust)
      for(const e of locks){
        const target=a2.set(gust*.007,.003*Math.abs(gust),.008*Math.abs(gust)).applyQuaternion(space)
        safeOffset(pOf(e.obj),target,abrs,.021)
        displace(e,target)
      }
   }
   root.updateMatrixWorld(true)
 }
 return {apply,restore,reset,setFit,head,hips,parts,face,eyes,spectacles}
}
