import * as T from 'three'
import { radius } from './locomotion.mjs'

const V = (...v) => new T.Vector3(...v)
const quad = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}'
const film = `
 varying vec2 v; uniform sampler2D tex;
 void main(){
  vec3 c=max(texture2D(tex,v).rgb,vec3(0.));
  vec2 off=v-.5;
  c*=1.-.20*dot(off,off);
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(c+(grain-.5)*.003,1.);
 }`
const noise = `
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.3);
 return fract((h.x+h.y)*h.z);
}
float n(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}`
function plaza(scene) {
  const floor = new T.MeshStandardMaterial({ roughness: 0.84 })
  floor.customProgramCacheKey = () => 'terrace'
  floor.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 terrace;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n terrace=position.xy;')
    shader.fragmentShader =
      'varying vec2 terrace;\n' +
      noise +
      `
 float ink(float d,float width){
  float aa=max(.0005,fwidth(d)*.54);
  return 1.-smoothstep(width-aa,width+aa,abs(d));
 }
 ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 vec2 p=terrace;
 float r=length(p), ang=atan(p.y,p.x);
 vec2 st=p/1.5+.5; st.x+=mod(floor(st.y),2.)*.5;
 vec2 seam=abs(fract(st+.5)-.5);
 float tile=min(1.,ink(seam.x,.00175)+ink(seam.y,.00175));
 float stone=.946+.043*hash(floor(st))+.04*n(p*2.3)+.023*n(p*49.);
 vec3 slab=vec3(.656,.736,.827)*stone;
 vec3 line=vec3(.134,.273,.409), accent=vec3(.92,.695,.37);
 vec3 color=slab*(1.-.28*tile);
 float stripe=ink(r-1.95,.021)+ink(r-2.05,.006);
 stripe+=ink(r-1.825,.052)*ink(fract(ang*15.27888+.5)-.5,.084);
 float major=ink(r-1.765,.115)*ink(fract(ang*1.27324+.5)-.5,.014);
 float ring=ink(fract(r/5.+.5)-.5,.003);
 stripe+=ring*(.18+.54*step(.35,fract(ang*30.558)));
 float edge=ink(r-34.,.064)+ink(r-33.78,.015);
 color=mix(color,line,clamp(stripe+major+edge,0.,1.));
 color=mix(color,accent,ink(r-1.99,.051)*ink(fract(ang*1.27324+.5)-.5,.013));
 color=mix(color,vec3(.255,.414,.485),smoothstep(34.15,34.19,r));
 color+=vec3(.4)*(ink(r-35.,.028)+ink(r-36.,.028));
 diffuseColor.rgb=color;
 `,
      )
  }
  const ground = new T.Mesh(new T.CircleGeometry(radius + 3, 192), floor)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
}
function coast(scene) {
  let seed = 113
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const sky = new T.Mesh(
    new T.SphereGeometry(240, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        noise +
        `
 varying vec3 ray;
 void main(){
 vec3 v=normalize(ray);
 vec3 c=mix(vec3(1.26,1.66,2.1),vec3(.125,.49,1.02),smoothstep(-.03,.32,v.y));
 c=mix(c,vec3(.06,.25,.71),smoothstep(.4,.95,v.y));
 vec2 uv=v.xz/(max(.01,v.y)+.042)*1.32+9.2;
 float a=n(uv)+n(uv*2.)*.48+n(uv*4.)*.26+n(uv*8.)*.13+n(uv*16.)*.068;
 float cloud=smoothstep(.03,.18,v.y)*smoothstep(.97,1.42,a);
 c=mix(c,vec3(2.75,2.53,2.43),cloud*.92);
 c+=pow(max(0.,dot(v,normalize(vec3(-.5,.8,.45)))),12.)*vec3(1.,.93,.81);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  sky.renderOrder = -5
  scene.add(sky)
  const batches = new Map()
  const box = new T.BoxGeometry(),
    leaf = new T.IcosahedronGeometry(1, 1)
  const cone = new T.CylinderGeometry(0.38, 0.58, 1, 9)
  const temp = new T.Object3D()
  function prop(shape, x, y, z, w, h, d, rot, c) {
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(0, rot, 0)
    temp.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape).push([temp.matrix.clone(), new T.Color(c)])
  }
  const pi = Math.PI
  // A low, open balustrade, pale piers and planted groups beyond the track.
  for (let i = 0; i < 144; i++) {
    const a = (2 * pi * i) / 144,
      s = Math.sin(a),
      c = Math.cos(a)
    function at(shape, r, y, w, h, d, color, t = 0) {
      prop(shape, s * r + c * t, y, c * r - s * t, w, h, d, a, color)
    }
    at(box, 36.55, 0.185, 1.62, 0.37, 0.32, 0xdce1dc)
    at(box, 36.55, 1.02, 1.61, 0.061, 0.089, 0x537482)
    at(box, 36.55, 0.69, 0.043, 0.68, 0.043, 0x6e8694)
    if (i % 12 === 0) {
      at(box, 36.73, 0.662, 0.47, 1.324, 0.48, 0xf6f2e8)
      at(box, 36.73, 1.32, 0.52, 0.072, 0.52, 0x938166)
    }
    if (i % 18 < 5) {
      at(box, 37.3, 0.46, 1.75, 0.92, 1.22, 0xebeadf)
      for (let j = 0; j < 5; j++)
        at(
          leaf,
          37.16,
          1.03 + rand() * 0.17,
          0.44 + rand() * 0.23,
          0.31 + rand() * 0.35,
          0.5,
          rand() > 0.45 ? 0x749865 : 0x9caa62,
          rand() * 1.6 - 0.8,
        )
      if (i % 2 === 0) {
        const h = 3.25 + rand() * 2.05
        at(cone, 37.5, h / 2, 0.32, h, 0.32, 0x725b46)
        for (let j = 0; j < 16; j++) {
          const t = rand() * 2.9 - 1.45,
            top = rand() * 0.95 - 0.37 * t * t
          at(
            leaf,
            37.4 + rand() * 1.22 - 0.56,
            h + top,
            0.84 + rand() * 0.35,
            0.85 + rand() * 0.44,
            0.98,
            top < 0.04 ? 0x456f60 : top < 0.55 ? 0x72a26e : 0xabbd72,
            t,
          )
        }
      }
    }
  }
  for (let i = 0; i < 245; i++) {
    const a = (2 * pi * i) / 245,
      s = Math.sin(a),
      c = Math.cos(a)
    const peak = 15 + 6 * Math.sin(5 * a) + 3 * Math.sin(9 * a + 2) + 2 * Math.sin(18 * a) + rand() * 3
    prop(leaf, s * 149, -10, c * 149, 25, peak + 12, 27, a, 0x668baf)
    prop(leaf, s * 113, -9, c * 113, 18, peak * 0.75 + 6, 16, a, 0x6c98ad)
    if (Math.cos(a * 4.0) > 0.05) continue
    const r = 75 + rand() * 21,
      w = 2.7 + rand() * 4,
      d = 3 + rand() * 3,
      h = 5 + rand() ** 2 * 13
    const building = (y, height, w1, d1, color) => prop(box, r * s, y, r * c, w1, height, d1, a + 0.25, color)
    building(h / 2 - 3, h, w, d, rand() > 0.54 ? 0xacc1cd : 0xf1ece1)
    building(h - 2.6, 0.85, w * 0.56, d * 0.64, 0xd6d9d8)
    for (let j = 1; j < h; j += 1.31) building(h - 3 - j, 0.49, w + 0.04, d + 0.04, 0x7999aa)
  }
  const mat = new T.MeshLambertMaterial({ flatShading: true })
  for (const [geometry, items] of batches) {
    const inst = new T.InstancedMesh(geometry, mat, items.length)
    items.forEach(([m, c], i) => {
      inst.setMatrixAt(i, m)
      inst.setColorAt(i, c)
    })
    scene.add(inst)
  }
  return sky
}

function shadow(scene, w, d) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { weight: { value: 1 } },
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;uniform float weight;void main(){vec2 p=v-.5;gl_FragColor=vec4(.042,.039,.072,exp(-dot(p,p)*21.)*weight);}',
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  scene.add(mesh)
  return mesh
}
export function createStage(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false })
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  renderer.toneMapping = T.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const rt = new T.WebGLRenderTarget(2, 2, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    samples: 4,
  })
  const output = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  output.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { tex: { value: rt.texture } },
        vertexShader: quad,
        fragmentShader: film,
      }),
    ),
  )
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.035, 310)
  scene.fog = new T.FogExp2(new T.Color(0.84, 1.23, 1.68), 0.0098)
  const sun = new T.DirectionalLight(0xfff2e1, 1.79),
    fill = new T.DirectionalLight(0xfff8f4, 0.76),
    rim = new T.DirectionalLight(0xfff8ed, 0.72)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 1, far: 15 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.0045
  sun.shadow.radius = 3.2
  scene.add(sun, sun.target, fill, rim, new T.HemisphereLight(0xf3f7ff, 0xffebe4, 0.78))
  const sky = coast(scene)
  plaza(scene)
  const body = shadow(scene, 1.35, 0.89),
    feet = [shadow(scene, 0.44, 0.6), shadow(scene, 0.44, 0.6)]
  const sunDir = V(-3.3, 5.55, 3.24),
    temp = V(),
    aim = V()
  let w, h, dpr
  function size() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      scale = Math.min(devicePixelRatio, 2)
    if (width === w && height === h && scale === dpr) return
    w = Math.max(width, 1)
    h = Math.max(height, 1)
    dpr = scale
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    rt.setSize(Math.floor(w * dpr), Math.floor(h * dpr))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function frame(r, view) {
    size()
    const { position, soleHeights, yaw, height } = r.state
    const { angle, pitch, level } = view
    aim.copy(position)
    aim.y = level + height * view.lift
    const dist = view.dist * Math.max(1, 0.555 / camera.aspect)
    const tilt = Math.max(pitch, Math.asin(T.MathUtils.clamp((0.12 - aim.y) / dist, -1, 1)))
    const x = Math.sin(angle),
      z = Math.cos(angle)
    camera.position
      .set(x * Math.cos(tilt), Math.sin(tilt), z * Math.cos(tilt))
      .multiplyScalar(dist)
      .add(aim)
    // Clip foreground rails and trees when orbiting from outside the terrace.
    const near = Math.max(0.035, dist - Math.max(1.9, radius - Math.hypot(position.x, position.z) + 1.9))
    if (camera.near !== near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    camera.lookAt(aim)
    sky.position.copy(camera.position)
    sun.target.position.copy(position).setY(0.9)
    sun.position.copy(sun.target.position).add(sunDir)
    fill.position.set(x + z * 0.32, 0.07, z - x * 0.32)
    rim.position.set(-x - z * 0.65, 0.85, -z + x * 0.65)
    body.position.copy(position).setY(0.001)
    body.rotation.order = 'YXZ'
    body.rotation.y = yaw
    body.material.uniforms.weight.value = 0.21 - 0.17 * height
    feet.forEach((m, i) => {
      r.legs[i].foot.getWorldPosition(temp)
      m.position.copy(temp).setY(0.002)
      m.position.x += Math.sin(yaw) * 0.057
      m.position.z += Math.cos(yaw) * 0.057
      m.rotation.order = 'YXZ'
      m.rotation.y = yaw
      m.material.uniforms.weight.value = 0.63 * Math.exp(-Math.max(0, soleHeights[i]) * 18)
    })
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(output, flat)
  }
  return {
    renderer,
    scene,
    camera,
    frame,
    async warm(r, view) {
      size()
      await renderer.compileAsync(scene, camera)
      frame(r, view)
      const pixel = new Uint8Array(4),
        gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    },
  }
}
