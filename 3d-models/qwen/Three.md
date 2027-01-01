# Three.js에서 퀜 20의 새로운 동작 연결

[모듈](qwen-secondary.mjs) · [동작 검수](validation.json)

저장된 GLB의 동작은 추가 코드 없이 재생된다. 별도 모션에서 상체와 모자 술을 실시간으로 계산할 때 아래 순서를 쓴다. 모델을 로드한 뒤 같은 Three.js 인스턴스와 GLTFLoader의 결과인 gltf를 전달한다. 단위는 미터와 초, 위쪽은 +Y, 스케일은 균등으로 둔다.

```js
import * as THREE from 'three'
import { createQwenResponse } from './qwen-secondary.mjs'

const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const fx = createQwenResponse(THREE, root, { gain: 1, tasselGain: 1 })
const liveClips = gltf.animations.map(clip => fx.clipForLive(clip))
const jump = liveClips.find(clip => clip.name === 'jump')
mixer.clipAction(jump).play()
fx.reset()

function animate(deltaSeconds) {
  mixer.update(deltaSeconds)
  // Apply character movement and turns before this update.
  fx.update(deltaSeconds)
  renderer.render(scene, camera)
}
```

- 임의의 동작도 퀜 뼈대에 맞춰 변환한 뒤 같은 방식으로 처리한다. 애니메이션 전환 시 함께 재생하는 클립 모두에 한 번씩 clipForLive를 적용한다. 원본의 키는 보존되고 L_Satin, R_Satin, GoldCord, SilkFringe의 트랙만 새 클립에서 제외된다.
- 순간이동이나 시간 이동 직후 fx.reset()을 호출한다. 코드는 큰 위치 변화와 0.1초를 넘는 중단도 감지한다. fx.settings.gain과 fx.settings.tasselGain은 0~1이다. 기존 클립의 키를 그대로 보고 싶을 때는 원본을 재생하고 fx.update를 호출하지 않는다.
- 30·60·120fps의 합성 이동과 회전, 원본과 게임용 세 등급에 포함된 7개 동작 및 소품 원본의 8개 동작에서 확인했다. 실시간 방식은 현재와 이전 입력만 참조해 미리 계산한 클립과 위상이 다를 수 있다. Node에서 모듈을 단독으로 검사했다. GPU 렌더 시간은 이 검사에 포함하지 않았다.
- 이 모듈은 상체와 모자 술만 처리한다. 임의의 새 동작에서 머리카락·치마·소매는 별도의 NeDO 계산과 접촉 검사가 필요하다. 3D 비교 뷰어에는 검수한 원본 키를 사용했다.
