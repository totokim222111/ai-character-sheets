/**
 * Qwen Plum 20. Live torso support and head ornament for custom motion.
 * Pass the same THREE namespace used by GLTFLoader. Units: metres and seconds, Y up.
 * Run after AnimationMixer and world movement, before render. In the shipped clips
 * these four controls already have keys. Filter their tracks (see clipForLive)
 * when mixing live response with baked motion. Do not modify the torso twice.
 */
export function createQwenResponse(T, root, options = {}) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion()
  const need = name => {
    const b = root.getObjectByName(name)
    if (!b?.isBone) throw new Error('Qwen Plum 17 requires bone ' + name)
    return b
  }
  const chest = need('upperChest'), head = need('head')
  const left = need('L_Satin'), right = need('R_Satin')
  const cord = need('GoldCord'), fringe = need('SilkFringe')
  if (left.parent !== chest || right.parent !== chest || cord.parent !== head || fringe.parent !== cord)
    throw new Error('Unexpected Qwen Plum bone hierarchy')
  const controls = [left,right,cord,fringe]
  const settings = {gain:1,tasselGain:1,...options}
  const gain = x => Math.max(0,Math.min(1,Number.isFinite(x)?x:1))
  const axis = V(), g = V(), inv = Q(), scl = V(), disp = V()
  const PI2 = Math.PI*2
  // All anchors are independent of the output channels, including during blending.
  function probe(bone,x,y,z) {
    return {bone,rest:V().set(x,y,z),p:V(),prev:V(),v:V(),a:V(),local:V()}
  }
  const center = probe(chest,0,-.009,.098)
  const pivot = probe(head,-.139,.156,.098)
  const l = probe(chest,.06,-.003,.110), r = probe(chest,-.06,-.003,.110)
  const probes = [center,l,r,pivot]
  let fresh = true, lastDt = 0
  function anchor(s) {
    s.p.copy(s.rest).applyMatrix4(s.bone.matrixWorld)
    if (s.p.distanceToSquared(s.prev)>.16) fresh=true
  }
  function sample(s,dt,scale) {
    if (fresh) {
      s.v.setScalar(0);s.a.setScalar(0)
    } else {
      // Smooth acceleration, not position. A constant velocity cannot create drag.
      disp.subVectors(s.p,s.prev).multiplyScalar(1/dt)
      axis.subVectors(s.v,disp).multiplyScalar(2/((dt+lastDt)*scale)).clampLength(0,75)
      s.a.lerp(axis,1-Math.exp(-dt*41))
      s.v.copy(disp)
    }
    s.prev.copy(s.p)
    s.local.copy(s.a).applyQuaternion(inv)
  }
  function basis(obj) {
    obj.matrixWorld.decompose(axis,inv,scl)
    inv.invert()
    g.set(0,-9.81,0).applyQuaternion(inv);g.y+=9.81
    return Math.max(.0001,Math.abs(scl.y))
  }
  const limit=(a,m)=>m*Math.tanh(a/m)
  const springs=[]
  function stage(hz,damping,maxX,maxY,maxZ) {
    const w=PI2*hz
    const s={k:w*w,c:2*w*damping,x:V(),v:V(),out:V(),max:V().set(maxX,maxY,maxZ)}
    springs.push(s)
    return s
  }
  function advance(s,fx,fy,fz,h) {
    const x=s.x,v=s.v,k=s.k,c=s.c
    v.x+=h*(fx-k*x.x-c*v.x);v.y+=h*(fy-k*x.y-c*v.y);v.z+=h*(fz-k*x.z-c*v.z)
    x.addScaledVector(v,h)
    return s.out.set(limit(x.x,s.max.x),limit(x.y,s.max.y),limit(x.z,s.max.z))
  }
  function side(bone,pt,sign) {
    return {bone,pt,sign,main:stage(4.96,.72,.004,.0087,.0045),follow:stage(3.83,.48,.0065,.017,.0075)}
  }
  const a=side(left,l,1),b=side(right,r,-1)
  const chain=stage(2.36,.53,.212,.06,.187),end=stage(3.47,.45,.17,.065,.183)
  function rot(bone,x,y,z) {
    const len=Math.hypot(x,y,z)
    if(len<1e-10) bone.quaternion.identity()
    else bone.quaternion.setFromAxisAngle(axis.set(x/len,y/len,z/len),len)
  }
  function torso(s,n,h,weight) {
    const d=s.pt.local, p=center.local
    const x=.39*(.54*p.x+.46*d.x+.38*g.x)
    const f=.54*p.z+.46*d.z+.38*g.z
    const z=.40*f, y=.81*(.54*p.y+.46*d.y+.38*g.y+.10*f)
    const k=s.follow.k
    for(let i=0;i<n;i++) {
      const top=advance(s.main,x,y,z,h)
      advance(s.follow,.24*x+1.26*k*top.x,.34*y+1.46*k*top.y,.31*z+1.23*k*top.z,h)
    }
    const u=s.main.out,q=s.follow.out, node=s.bone
    node.position.set(s.sign*.060+(.29*u.x+.71*q.x)*weight,
      .033+Math.min(.0143,.29*u.y+.71*q.y)*weight,
      .045+(.29*u.z+.71*(q.z-.12*q.y))*weight)
    rot(node,-2.55*q.y*weight,2.30*u.x*weight,s.sign*.60*u.y*weight)
    node.updateMatrixWorld(true)
  }
  function trim(n,h,weight) {
    const d=pivot.local
    const x=-(d.z+g.z)*5.85,y=(d.x+g.x)*.13*5.85,z=(d.x+g.x)*5.85
    for(let i=0;i<n;i++) {
      const q=advance(chain,x,y,z,h)
      advance(end,x*.83+66*q.x,y*.83+66*q.y,z*.83+66*q.z,h)
    }
    const u=chain.out,q=end.out
    rot(cord,u.x*weight,u.y*weight,u.z*weight)
    rot(fringe,q.x*weight,q.y*weight,q.z*weight)
    cord.updateMatrixWorld(true)
  }
  function update(dt) {
    if(!Number.isFinite(dt)||dt<0)throw new RangeError('dt must be seconds >= 0')
    if(dt>.1)fresh=true
    head.updateWorldMatrix(true,false)
    for(let i=0;i<probes.length;i++)anchor(probes[i])
    if(fresh)for(let i=0;i<springs.length;i++){
      const s=springs[i];s.x.setScalar(0);s.v.setScalar(0);s.out.setScalar(0)
    }
    const n=fresh||dt===0?0:Math.ceil(dt*240),h=n?dt/n:0
    if(dt>0) {
      const scale=basis(chest)
      sample(center,dt,scale);sample(l,dt,scale);sample(r,dt,scale)
    }
    const w=gain(settings.gain)
    torso(a,n,h,w);torso(b,n,h,w)
    if(dt>0)sample(pivot,dt,basis(head))
    trim(n,h,gain(settings.tasselGain))
    if(dt>0){lastDt=dt;fresh=false}
  }
  function reset(){fresh=true;update(0)}
  // No edits to the source clip. Remove all tracks for these four joints only.
  function clipForLive(clip){
    const keep=clip.tracks.filter(t=>{
      const name=T.PropertyBinding.parseTrackName(t.name).nodeName
      return !controls.some(b=>name===b.name||name===b.uuid)
    })
    const live=new T.AnimationClip(clip.name,clip.duration,keep,clip.blendMode)
    return live
  }
  return {update,reset,clipForLive,settings}
}
