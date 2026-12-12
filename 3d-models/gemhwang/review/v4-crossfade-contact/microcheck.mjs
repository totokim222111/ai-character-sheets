/**
 * Independent geometric check for the three highlighted contact poses.
 * Evaluates rigged vertices, not an image or bone-distance proxy.
 * Only transversal intersections count; callers must not infer signed
 * distances or coplanar contact from zero crossings.
 */
export function createCrossCheck(T,scene) {
  const hand=scene.getObjectByName('Body__exposed'), cloth=scene.getObjectByName('skirt');
  if(!hand?.isSkinnedMesh||!cloth?.isSkinnedMesh)throw Error('Wrong mesh layout');
  const V=T.Vector3;
  function getHull(mesh) {
    const index=mesh.geometry.index.array;
    const v=Array.from({length:mesh.geometry.attributes.position.count},
      (_,i)=>mesh.getVertexPosition(i,new V()).applyMatrix4(mesh.matrixWorld));
    let faces=[];
    for(let i=0;i<index.length;i+=3){
      const a=v[index[i]],b=v[index[i+1]],c=v[index[i+2]];
      faces.push({
        a,b,c,box:new T.Box3().expandByPoint(a).expandByPoint(b).expandByPoint(c),
        ab:new V().subVectors(b,a),ac:new V().subVectors(c,a)
      });
    }
    return faces;
  }
  const dir=new V(),h=new V(),r=new V(),s=new V();
  function pierces(a,b,t){
    dir.subVectors(b,a);
    h.crossVectors(dir,t.ac);
    const d=t.ab.dot(h);
    if(Math.abs(d)<1e-16)return false;
    s.subVectors(a,t.a);
    const u=s.dot(h)/d;
    if(u<=0||u>=1)return false;
    r.crossVectors(s,t.ab);
    const v=dir.dot(r)/d;
    if(v<=0||u+v>=1)return false;
    const w=t.ac.dot(r)/d;
    return w>0 && w<1;
  }
  const hits=(a,t)=>pierces(a.a,a.b,t)||pierces(a.b,a.c,t)||pierces(a.c,a.a,t);
  return ()=>{
    scene.updateMatrixWorld(true);
    const a=getHull(hand),b=getHull(cloth);
    const box=new T.Box3();for(const x of b)box.union(x.box);
    let n=0;
    for(const x of a) {
      if(!x.box.intersectsBox(box))continue;
      for(const y of b) if(x.box.intersectsBox(y.box)&&(hits(x,y)||hits(y,x)))n++;
    }
    return n;
  };
}
