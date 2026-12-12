import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
export function lens(holder){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const gl=renderer.getContext()
 const canFloat=renderer.extensions.has('EXT_color_buffer_float')
 const world=new T.Scene(), camera=new T.PerspectiveCamera(22,1,.014,86)
 holder.appendChild(renderer.domElement)
 const pm=new T.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 const irradiance=pm.fromScene(room,.038)
 room.dispose();pm.dispose()
 world.environment=irradiance.texture
 world.environmentIntensity=.295
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const lightDir=new T.Vector3(-.58,.88,.74).normalize()
 const key=new T.DirectionalLight(0xffefe5,2.668)
 key.target.position.set(0,1.0,.08)
 key.position.copy(key.target.position).addScaledVector(lightDir,4)
 key.castShadow=true
 key.shadow.mapSize.setScalar(2048)
 Object.assign(key.shadow.camera,{left:-1.18,right:1.18,top:1.18,bottom:-1.18,near:1.3,far:6.45})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.0016; key.shadow.bias=-.00015
 key.shadow.radius=3.15
 const bounce=new T.DirectionalLight(0xe2ebff,.664)
 bounce.position.set(1.8,1.73,2.9)
 const edge=new T.DirectionalLight(0xffd8b6,2.66)
 edge.position.set(1,1.83,-3.)
 const white=new T.HemisphereLight(0xfff4ee,0xfbd7db,.474)
 world.add(white,key,key.target,bounce,edge)
 const floor=new T.Mesh(new T.PlaneGeometry(16,16),new T.ShadowMaterial({color:0x795363,transparent:true,depthWrite:false,opacity:.31}))
 floor.rotation.x=-Math.PI/2
 floor.receiveShadow=true
 world.add(floor)
 const hdr=new T.WebGLRenderTarget(1,1,{type:canFloat?T.HalfFloatType:T.UnsignedByteType,samples:Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),depthBuffer:true})
 const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{beauty:{value:hdr.texture},exposure:{value:.723},dark:{value:0},size:{value:new T.Vector2(1,1)}},
  vertexShader:`varying vec2 st; void main(){ st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;uniform sampler2D beauty;uniform float exposure,dark;uniform vec2 size;
   vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
   vec3 encode(vec3 x){return mix(x*12.92,1.055*pow(max(x,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,x));}
   void main(){
     vec4 p=texture2D(beauty,st);
     vec2 q=(st-vec2(.53,.54))*vec2(min(1.27,size.x/size.y),1.);
     float r=dot(q,q);
     vec3 bg=mix(vec3(.74,.681,.618),vec3(.37,.382,.48),smoothstep(.06,.9,st.y)*.82);
     bg+=vec3(.15,.125,.127)*exp(-3.9*r);
     bg=mix(bg,vec3(.019,.014,.023)+vec3(.082,.072,.094)*exp(-6.*r),dark);
     vec3 c=(p.rgb*exposure+bg*clamp(1.-p.a,0.,1.))*(1.-.16*r);
     float h=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     gl_FragColor=vec4(encode(aces(c))+(h-.5)*.003,1.);
   }`
 }))
 pass.add(screen)
 renderer.setClearColor(0,0)
 renderer.toneMapping=T.NoToneMapping
 function resize(mult=Math.min(2,window.devicePixelRatio)){
  const w=holder.clientWidth,h=holder.clientHeight
  renderer.setSize(Math.round(w*mult),Math.round(h*mult),false)
  hdr.setSize(renderer.domElement.width,renderer.domElement.height)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  screen.material.uniforms.size.value.set(hdr.width,hdr.height)
 }
 function draw(){
  renderer.setRenderTarget(hdr)
  renderer.render(world,camera)
  renderer.setRenderTarget(null)
  renderer.render(pass,ortho)
 }
 return {renderer,world,camera,floor,key,resize,draw,lightDir,bounce,edge,screen,hdr}
}
