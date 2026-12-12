/**
 * Optional two-action extension for Gem v4 Toon. Does not install a second
 * guard: wrap createGemV4SkirtGuard once; give update(gaitClip, blendWeight)
 * the target action's normalized weight during fades. With no blend argument
 * this runs the ordinary gait guard, unchanged. See README for tested scope.
 */
const rad=Math.PI/180, sat=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{ x=sat(x);return x*x*(3-2*x); };
const sq=x=>x*x;

export function createGemV4BlendGuard(T,root,createGemV4SkirtGuard){
  const base=createGemV4SkirtGuard(T,root);
  const fallback={...base,pressureSupported:false};
  if(!base.compatible)return fallback;
  let hand,skirt;
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    if(o.name==='Body__exposed__outline')hand=o;
    if(o.name==='skirt__outline')skirt=o;
  });
  if(!hand||!skirt||hand.skeleton!==skirt.skeleton||
     hand.geometry.attributes.position.count!==2365||
     skirt.geometry.attributes.position.count!==9230)return fallback;
  const sk=skirt.skeleton,bones=sk.bones,inv=sk.boneInverses;
  if(bones.length!==183||bones[1].name!=='J_Bip_C_Hips')return fallback;
  const frames=bones.map(()=>new T.Matrix4()),skin=bones.map(()=>new T.Matrix4());
  const hp=frames[1].copy(inv[1]).invert();
  const parent=bones.map(b=>bones.indexOf(b.parent));
  const tmp=new T.Matrix4(),world=new T.Matrix4(),local=new T.Matrix4();
  const q=new T.Quaternion(),axis=new T.Vector3(),direction=new T.Vector3();
  const pivot=new T.Vector3(),shift=new T.Vector3(),sc=new T.Vector3();
  const invHip=new T.Quaternion().setFromRotationMatrix(hp).normalize().invert();
  const chains=Array.from({length:24},(_,i)=>{
    const j=87+4*i,m=tmp.copy(inv[j]).invert().elements;
    return {j,theta:Math.atan2(m[12],m[14])/rad};
  });
  // In a canonical hip frame the answer is invariant to model placement,
  // character yaw and camera. All queries below are in millimetres.
  function skinRange(start,end){
    for(let j=start;j<end;j++){
      const b=bones[j];
      tmp.compose(b.position,b.quaternion,b.scale);
      frames[j].multiplyMatrices(frames[parent[j]],tmp);
      skin[j].multiplyMatrices(frames[j],inv[j]);
    }
  }
  // Read unmodified bind positions once. Weld only coincident samples for
  // distance estimation; do not touch any buffer or the actual mesh.
  function samples(mesh,selectHand){
    const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
    const pts=[],seen=new Set();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(selectHand&&Math.abs(x)<.54)continue;
      const key=x+'|'+y+'|'+z;
      if(seen.has(key))continue;
      seen.add(key);
      const joints=[j.getX(i),j.getY(i),j.getZ(i),j.getW(i)];
      const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      const spans=[];
      for(let m=0;m<4;m++)if(weights[m]>0)spans.push({a:skin[joints[m]].elements,w:weights[m]});
      pts.push({x,y,z,spans});
    }
    return pts;
  }
  const fingers=samples(hand,true),cloth=samples(skirt,false);
  function createBuffer(n){
    return {n:0,r:new Float64Array(n),a:new Float64Array(n),y:new Float64Array(n),
      p:new Float64Array(n)};
  }
  const h=[createBuffer(fingers.length),createBuffer(fingers.length)];
  const s=[createBuffer(cloth.length),createBuffer(cloth.length)];
  function project(points,buff,handPass){
    buff[0].n=buff[1].n=0;
    for(let i=0;i<points.length;i++){
      const {x,y,z,spans}=points[i];
      let xx=0,yy=0,zz=0;
      for(let k=0;k<spans.length;k++){
        const {a,w}=spans[k];
        xx+=w*(a[0]*x+a[4]*y+a[8]*z+a[12]);
        yy+=w*(a[1]*x+a[5]*y+a[9]*z+a[13]);
        zz+=w*(a[2]*x+a[6]*y+a[10]*z+a[14]);
      }
      xx*=1000;yy*=1000;zz*=1000;
      const d=buff[xx>0?0:1];xx=Math.abs(xx);
      if(handPass){
        if(xx<=54||yy<=812||yy>=1072||Math.abs(zz)>=224)continue;
      }else if(xx<=80||yy<=803||yy>=1070)continue;
      const r=Math.sqrt(xx*xx+zz*zz);
      const a=Math.atan2(xx,zz);
      if(handPass){
        const gap=r-153-.34*Math.max(0,1044-yy);
        if(r>=238||a<=.55||a>=2.15||gap>=55||gap<=-52)continue;
      }
      const k=d.n++;
      d.r[k]=r;d.a[k]=a*192;d.y[k]=yy;
    }
  }
  // Put projected cloth samples in 28 mm bins. The exact 56 mm
  // neighbourhood now takes at most 25 bins per fingertip sample.
  // Reuse the scratch arrays for both sides. The existing filters bound
  // a to [0,192*pi] and y to (803,1072), leaving padding on the grid.
  const width=28, nbins=24*18;
  const order=[];
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++)order.push({row,col,r2:row*row+col*col});
  order.sort((lhs,rhs)=>lhs.r2-rhs.r2);
  const maxC=new Float64Array(nbins),end=new Int32Array(nbins),key=new Int32Array(cloth.length);
  const ar=new Float64Array(cloth.length),rr=new Float64Array(cloth.length),yr=new Float64Array(cloth.length);
  function indexCloth(c){
    end.fill(0);maxC.fill(-Infinity);
    for(let v=0;v<c.n;v++){
      const id=Math.floor(c.a[v]/width)+24*Math.floor((c.y[v]-700)/width);
      key[v]=id;end[id]++;maxC[id]=Math.max(maxC[id],c.r[v]+.32*c.y[v]);
    }
    for(let i=1;i<nbins;i++)end[i]+=end[i-1];
    for(let v=0;v<c.n;v++){
      const k=--end[key[v]];
      ar[k]=c.a[v];rr[k]=c.r[v];yr[k]=c.y[v];
    }
  }
  function press(p,c,sign,blend){
    if(!p.n||!c.n)return;
    indexCloth(c);
    let highest=-Infinity;
    // The pull at each bin is bounded above by its greatest radius plus
    // height term, minus the least possible tangent-distance penalty.
    // This discards irrelevant points without changing the exact contact.
    // The local tangent offset is used instead of testing the nearest
    // vertex in Euclidean space: fingers can pass between the pleats.
    for(let u=0;u<p.n;u++){
      const a=p.a[u],y=p.y[u],r=p.r[u];
      let best=-Infinity;
      const xCell=Math.floor(a/width),yCell=Math.floor((y-700)/width);
      const id=xCell+24*yCell;
      const dx=a-(xCell+.5)*width,dy0=y-700-(yCell+.5)*width,base=r+.32*y;
      for(let m=0;m<25;m++){
        const {row,col}=order[m], bin=id+24*row+col;
        const bound=maxC[bin]-base;
        if(bound<=best-1e-9)continue;
        const ba=Math.max(0,Math.abs(dx-width*col)-width*.5);
        const by=Math.max(0,Math.abs(dy0-width*row)-width*.5);
        if(bound-(ba*ba+by*by)*(1.3/56.25)<=best-1e-9)continue;
        const last=end[bin+1];
        for(let v=end[bin];v<last;v++){
          const da=ar[v]-a;
          if(Math.abs(da)>56)continue;
          const dy=yr[v]-y;
          if(Math.abs(dy)>56)continue;
          const d=rr[v]-r+.32*dy-(da*da+dy*dy)*(1.3/56.25);
          if(d>best)best=d;
        }
      }
      p.p[u]=best;highest=Math.max(highest,best);
    }
    if(highest<=-3.6*blend)return;
    let weight=0,a=0,y=0;
    for(let u=0;u<p.n;u++){
      const w=sq(Math.max(p.p[u]-highest+6,0));
      weight+=w;a+=p.a[u]*w;y+=p.y[u]*w;
    }
    y/=weight;
    const center=sign*(a/(192*rad*weight)+.5);
    const angle=center*.98*rad+sign*.02*Math.PI*.5;
    // Suppress false side impacts as hands pass over the top edge:
    // the radial projection is ill-defined above the waist.
    const waist=smooth((1054-y)/32);
    if(waist===0)return;
    const amount=Math.min(highest+3.6*blend,28)*1.075*waist;
    const root=.80*smooth((y-940)/60),tilt=.57*smooth((955-y)/65);
    direction.set(Math.sin(angle),0,Math.cos(angle));
    axis.set(direction.z,0,-direction.x);
    pivot.copy(direction).multiplyScalar(.203);pivot.y=.990;
    // The cloth at the lateral hip is already close to the thigh. Ramp
    // down only the strongest inward pressure at the two side seams.
    const deep=.11*smooth((amount-19)/11);
    for(const {j,theta} of chains){
      const side=smooth((Math.abs(theta)-60)/30);
      const d=amount*Math.exp(-sq((theta-center)/25))*(1-deep*side);
      if(d<1e-5)continue;
      const b=bones[j],child=bones[j+1];
      q.setFromAxisAngle(axis,Math.min(.145,d*tilt/Math.max(48,990-y)));
      shift.copy(pivot).applyQuaternion(q).negate().add(pivot)
          .addScaledVector(direction,-.001*d*(1-tilt));
      world.makeRotationFromQuaternion(q).setPosition(shift).multiply(frames[j+1]);
      shift.copy(direction).multiplyScalar(-.001*root*d).applyQuaternion(invHip);
      b.position.add(shift);
      tmp.compose(b.position,b.quaternion,b.scale);
      local.multiplyMatrices(hp,tmp).invert().multiply(world);
      local.decompose(child.position,child.quaternion,sc);child.quaternion.normalize();
    }
  }
  function update(clip,targetWeight=0){
    if(!base.update(clip))return false;
    if(!(targetWeight>0&&targetWeight<1))return true;
    // Fade to the unmodified single-clip pose at both endpoints.
    const blend=smooth(12*Math.min(targetWeight,1-targetWeight));
    skinRange(2,71);project(fingers,h,true);
    if(h[0].n+h[1].n===0)return true;
    skinRange(87,183);project(cloth,s,false);
    press(h[0],s[0],1,blend);press(h[1],s[1],-1,blend);
    return true;
  }
  return {compatible:true,pressureSupported:true,update,reset:base.reset};
}
