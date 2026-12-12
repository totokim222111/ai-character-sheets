export function createGaitPipeline(skirtFactory,hairFactory){
 let active=null,dirty=true;
 function reset(){
  active?.hair?.reset();
  active?.skirt?.reset();
  dirty=true;
 }
 function dispose(){
  reset();active?.hair?.dispose();active=null;
 }
 function bind(T,root,{path,version,approved}){
  dispose();
  if(path!=='gemhwang/original/gemhwang-toon'||version!=='next'||!approved)return false;
  const skirt=skirtFactory?.(T,root);
  const hair=hairFactory?.(T,root);
  if(skirt?.compatible===false||hair?.enabled===false||!hair||!skirt){hair?.dispose();return false;}
  active={skirt,hair};
  return !!skirt&&!!hair;
 }
 function sample(action, dt,{running=false,seek=false,speed=1}={}){
  if(!active||(!dirty&&!seek&&!running))return;
  active.skirt?.update(action?.getClip());
  active.hair?.update(action,dt,{running,seek:dirty||seek,speed});
  dirty=false;
 }
 return {bind,reset,sample,dispose};
}
