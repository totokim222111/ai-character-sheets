# 클로드짱 · Claude

기본복 원본 PBR과 게임 고화질에 스쿼트, 한 무릎 들기, 앞차기, 점프 착지의 치마 움직임을 담았습니다. [Three.js 재생 모듈](../physics/README.md#nedo)을 함께 사용하세요.

[최종본 비교 · 직접 조작](../compare/README.md)　·　[운동복 두 기장](workout/README.md)

## 현재 권장 파일 · v9

[3D 뷰어 다운로드](viewer_v9.html)　·　[게임용 고품질](game/claude-game-high_v9.glb)　·　[게임용 중품질](game/claude-game-mid_v9.glb)　·　[고해상도 PBR](original/claude-pbr_v9.glb)　·　[목록](manifest_v9.json)

[**운동복 판 받기**](workout/README.md)　·　같은 얼굴과 뼈대에 와인색 집업 트랙 재킷, 긴 레깅스, 양말, 러닝화를 입힌 모델입니다.

![앞, 사선, 옆, 뒤](previews/v9/pbr-turnaround.jpg)

v9는 v6의 몸과 옷, 동작 18개를 바탕으로 얼굴을 3D에 맞게 다시 잡고, 머리카락이 얼굴과 만나는 경계를 다듬고, 목선을 길게 고친 판입니다. 중간 판인 v7과 v8은 따로 올리지 않았습니다.

| 파일 | 쓰는 곳 | 삼각형 | 텍스처 | 용량 |
|---|---|---:|---|---:|
| [고품질](game/claude-game-high_v9.glb) | PC 게임의 주인공, 대화 장면 | 155,338 | 최대 4K | 63.2 MiB |
| [중품질](game/claude-game-mid_v9.glb) | 여러 명이 나오는 장면, 웹게임, 중간 거리 | 71,500 | 최대 1K | 15.9 MiB |
| [PBR](original/claude-pbr_v9.glb) | 근접 촬영과 편집 | 342,226 | 최대 4K | 77.3 MiB |

PBR과 고품질에는 치마 동작 네 가지를 포함해 동작이 22개입니다. 세 파일은 관절 261개와 기존 동작 18개를 공유하므로 코드와 동작을 바꾸지 않고 갈아 끼울 수 있습니다. v6를 쓰던 코드에도 파일 이름만 바꾸면 됩니다. 다만 머리뼈와 긴 머리의 뿌리 뼈가 v6보다 12mm 높으므로, 동작은 이전 판에서 옮겨 오지 말고 v9 파일에 든 것을 쓰세요. 중품질에는 체형 키(`waistIn`, `hipWidth` 등)가 없습니다. PBR과 고품질의 재질 조각은 41개입니다.

![PBR, 고품질, 중품질](previews/v9/tiers.jpg)

`viewer_v9.html`은 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 중품질 모델이 들어 있어 서버와 인터넷 연결이 필요 없습니다.

### v6에서 달라진 점

![v6와 v9의 얼굴과 목](previews/v9/face-v6-v9.jpg)

- **얼굴**: 원화의 선을 그대로 그려 넣는 대신, 코와 입술과 쌍꺼풀을 굴곡과 번지는 색으로 만들었습니다. 홍채를 키우고 색을 진하게 했습니다. 나른한 눈매와 뾰족한 턱은 그대로입니다.
- **머리 경계**: 이마의 갈라진 틈에 잔머리를 심고, 귀를 덮던 찢어진 조각을 걷어 내고, 뒷목의 이음새를 가닥으로 덮었습니다. 팔을 뻗거나 춤출 때 옆 가닥이 계단처럼 꺾이던 것도 매끈하게 고쳤습니다.
- **목선**: 목을 12mm 늘리고, 어깨 위로 떠 있던 목깃과 조끼 어깨를 최대 18mm 낮췄습니다. 턱 밑에 옅은 그늘을 넣어 턱선이 또렷합니다.

![v8과 v9의 목과 목깃](previews/v9/neck-v8-v9.jpg)

![이마, 귀, 뒷머리의 경계](previews/v9/hairline-v7-v8.jpg)

![팔과 고개를 크게 움직인 자세](previews/v9/poses-v8-v9.jpg)

![표정 12개와 웃음의 세기](previews/v9/moods.jpg)

![눈 감기](previews/v9/blink.jpg)

![얼굴 네 방향](previews/v9/portrait.jpg)

![동작 1](previews/v9/motions-1.jpg)

![동작 2](previews/v9/motions-2.jpg)

### 게임에 붙이기

동작만 재생할 때는 GLB 하나면 됩니다. 보조 관절, 팔 보정, 머리의 흔들림이 동작 안에 들어 있습니다. 시선, 표정, IK, 실시간 물리를 쓸 때만 아래 모듈을 더합니다. 모듈은 v6와 같습니다.

| 모듈 | 하는 일 |
|---|---|
| [claude-face.mjs](game/claude-face.mjs) | 시선, 고개 따라가기, 깜박임, 표정, 입 모양 |
| [claude-body.mjs](game/claude-body.mjs) | IK나 다른 동작으로 팔을 움직일 때 어깨 관절과 옷 보정을 다시 계산 |
| [character-physics.mjs](../physics/character-physics.mjs) | 머리와 치마의 실시간 물리 |

```js
import { createFace } from './game/claude-face.mjs'
import { createBody } from './game/claude-body.mjs'
import { createCharacterPhysics } from '../physics/character-physics.mjs'

const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const face = createFace(THREE, root)
const body = createBody(THREE, root)
const physics = createCharacterPhysics(THREE, root, { bust: false })

// 코와 입 안쪽이 볼에 딱딱한 그림자를 떨어뜨리지 않게 합니다
root.traverse(o => { if (o.isMesh && /^Face(Mouth)?$/.test(o.material.name)) o.castShadow = false })

mixer.clipAction(gltf.animations.find(a => a.name === 'idle')).play()
face.lookAt(camera)                     // Object3D, 월드 좌표 Vector3, null
face.setMood('smile', { amount: 0.8 })  // null이면 동작의 표정으로 돌아갑니다

function update(dt) {
  physics.restore(); body.restore(); face.restore()
  mixer.update(dt)
  // IK는 여기서
  face.update(dt); body.update(); physics.update(dt)
}
```

- 표정 이름은 `neutral`, `smile`, `laugh`, `scold`, `stern`, `wince`, `surprise`, `worry`, `annoyed`, `shy`, `sleepy`, `explain`입니다. `face.speak({ aa: 0.6 })`로 입 모양을 얹습니다.
- 동작에 없는 팔 들기를 IK로 만들면 `body.settings.clavicle = 1`로 쇄골이 따라 올라가게 합니다. 내장 동작은 0으로 둡니다.
- 고품질과 중품질을 거리로 바꿀 때는 두 모델을 같은 시간으로 재생합니다.

### v9 검수 결과

세 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다.

| 항목 | v6 | v9 |
|---|---:|---:|
| 흰자가 눈동자를 덮는 칸 (시선과 눈꺼풀 17가지, 0.4mm 격자) | 0 | 0 |
| 감은 눈에서 눈알이 비치는 칸 | 최대 3 | 최대 3 |
| 위 속눈썹이 피부에 묻힌 넓이 (표정 조합과 중간값 26가지) | 0% | 0% |
| 옆 가닥 → 조끼 (점 / 깊이) | 2 / 4.1mm | 0 |
| 옆 가닥 → 소매, 몸, 손 | 0 | 0 |
| 뒷머리 → 소매 (점 / 깊이) | 8 / 9.6mm | 9 / 15.6mm |

관통은 고품질 파일의 동작 18개에서 몇 시점을 뽑아 3mm 넘게 들어간 점을 센 값이라 모든 프레임을 보장하지 않습니다. 전체 값은 [qa/v9.json](qa/v9.json)에 있습니다.

알려진 한계:

- 크게 뛰거나 전력으로 달릴 때 뒷머리 몇 가닥이 소매에 닿습니다. 뛰는 동작의 한 순간은 v6보다 깊게 닿습니다.
- 웅크릴 때 오른쪽 뒷목에 작은 가닥 끝이 보입니다.
- 피부에 옅은 온기를 내는 발광값이 있습니다. 어두운 장면에서 얼굴이 떠 보이면 `emissiveFactor`를 낮추거나 0으로 바꾸세요.
- 카툰판은 v9로 만들지 않았습니다. 카툰은 [이전 최종본](original/claude-toon-final.glb)을 쓰세요.

## v6 제작 기록

[3D 뷰어 다운로드](viewer_v6.html)　·　[게임용 고품질](game/claude-game-high_v6.glb)　·　[게임용 중품질](game/claude-game-mid_v6.glb)　·　[고해상도 PBR](original/claude-pbr_v6.glb)　·　[목록](manifest_v6.json)

![앞, 사선, 옆, 뒤](previews/v6/pbr-turnaround.jpg)

v6는 v5의 뼈대와 동작 18개를 그대로 두고, 얼굴 채색과 머릿결, 옷감, 머리의 움직임을 원화에 가깝게 다시 손본 판입니다.

| 파일 | 쓰는 곳 | 삼각형 | 텍스처 | 용량 |
|---|---|---:|---|---:|
| [고품질](game/claude-game-high_v6.glb) | PC 게임의 주인공, 대화 장면 | 138,515 | 최대 2K | 32.0 MiB |
| [중품질](game/claude-game-mid_v6.glb) | 여러 명이 나오는 장면, 웹게임, 중간 거리 | 67,348 | 최대 1K | 15.4 MiB |
| [PBR](original/claude-pbr_v6.glb) | 근접 촬영과 편집 | 315,118 | 최대 4K | 66.0 MiB |

PBR과 고품질에는 스쿼트가 추가되어 동작이 19개입니다. 세 파일은 관절 261개와 기존 동작 18개를 공유하므로 코드와 동작을 바꾸지 않고 갈아 끼울 수 있습니다. v5를 쓰던 코드에도 파일 이름만 바꾸면 됩니다. 중품질에는 체형 키(`waistIn`, `hipWidth` 등)가 없습니다. PBR과 고품질의 재질 조각은 41개입니다.

![PBR, 고품질, 중품질](previews/v6/tiers.jpg)

`viewer_v6.html`은 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 중품질 모델이 들어 있어 서버와 인터넷 연결이 필요 없습니다.

### v5에서 달라진 점

![원화, v5, v6](previews/v6/art-v5-v6.jpg)

- **얼굴**: 볼과 코 밑에 지던 회색 그늘을 맑은 살색으로 바꾸고, 눈 밑으로 퍼지는 홍조를 넣었습니다. 코는 원화처럼 콧날의 빛, 옆의 가는 그림자, 코밑 선으로 그렸습니다. 입은 원화의 비율에 맞춰 폭을 10% 줄이고 입술 색을 더했습니다. 홍채 아래쪽도 밝혔습니다. 나른한 눈매와 뾰족한 턱은 그대로입니다.
- **머리**: 울퉁불퉁하던 표면 대신 가닥이 흐르는 방향을 따라 가는 결을 새로 그리고, 원화의 끊어진 윤기 띠를 넣었습니다. 찢겨 보이던 이마선을 펴고, 왼눈을 가리던 앞머리 끝을 콧등 쪽으로 옮겼습니다.
- **리본과 별**: 얼룩과 번진 가장자리를 정리했습니다.
- **옷감**: 타이를 리본과 같은 자주색 무광 천으로 바꾸고, 치마에 촘촘한 능직 결을 넣고, 소매의 잔주름을 줄였습니다. 달릴 때 치마 옆에 어두운 마름모 자국이 비치던 문제도 고쳤습니다.
- **치마 안쪽**: 스타킹 위에 무늬 없는 어두운 속바지(`Shorts`)를 입혔습니다. v5의 속옷 층(`Lining`)은 v6에 없습니다.
- **머리의 움직임**: 동작마다 물리를 계산해 긴 머리 36마디의 흔들림을 다시 구웠습니다. 가만히 서 있을 때도 끝이 천천히 흔들리고, 달리거나 뛸 때는 몸보다 조금 늦게 따라옵니다.
- **상체**: 가슴 쪽 보조 뼈는 모든 동작에서 고정했습니다. 옷은 몸통과 함께만 움직입니다.

![v5와 v6의 얼굴](previews/v6/face-before-after.jpg)

![v5와 v6의 머리](previews/v6/hair-before-after.jpg)

![표정 12개와 웃음의 세기](previews/v6/moods.jpg)

![눈 감기](previews/v6/blink.jpg)

![얼굴 네 방향](previews/v6/portrait.jpg)

![동작 1](previews/v6/motions-1.jpg)

![동작 2](previews/v6/motions-2.jpg)

### 게임에 붙이기

동작만 재생할 때는 GLB 하나면 됩니다. 보조 관절, 팔 보정, 머리의 흔들림이 동작 안에 들어 있습니다. 시선, 표정, IK, 실시간 물리를 쓸 때만 아래 모듈을 더합니다. 모듈은 v5와 같습니다.

| 모듈 | 하는 일 |
|---|---|
| [claude-face.mjs](game/claude-face.mjs) | 시선, 고개 따라가기, 깜박임, 표정, 입 모양 |
| [claude-body.mjs](game/claude-body.mjs) | IK나 다른 동작으로 팔을 움직일 때 어깨 관절과 옷 보정을 다시 계산 |
| [character-physics.mjs](../physics/character-physics.mjs) | 머리와 치마의 실시간 물리 |

```js
import { createFace } from './game/claude-face.mjs'
import { createBody } from './game/claude-body.mjs'
import { createCharacterPhysics } from '../physics/character-physics.mjs'

const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const face = createFace(THREE, root)
const body = createBody(THREE, root)
const physics = createCharacterPhysics(THREE, root, { bust: false })

// 코와 입 안쪽이 볼에 딱딱한 그림자를 떨어뜨리지 않게 합니다
root.traverse(o => { if (o.isMesh && /^Face(Mouth)?$/.test(o.material.name)) o.castShadow = false })

mixer.clipAction(gltf.animations.find(a => a.name === 'idle')).play()
face.lookAt(camera)                     // Object3D, 월드 좌표 Vector3, null
face.setMood('smile', { amount: 0.8 })  // null이면 동작의 표정으로 돌아갑니다

function update(dt) {
  physics.restore(); body.restore(); face.restore()
  mixer.update(dt)
  // IK는 여기서
  face.update(dt); body.update(); physics.update(dt)
}
```

- 표정 이름은 `neutral`, `smile`, `laugh`, `scold`, `stern`, `wince`, `surprise`, `worry`, `annoyed`, `shy`, `sleepy`, `explain`입니다. `face.speak({ aa: 0.6 })`로 입 모양을 얹습니다.
- 동작에 없는 팔 들기를 IK로 만들면 `body.settings.clavicle = 1`로 쇄골이 따라 올라가게 합니다. 내장 동작은 0으로 둡니다.
- 고품질과 중품질을 거리로 바꿀 때는 두 모델을 같은 시간으로 재생합니다.

### v6 검수 결과

세 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다.

| 항목 | v5 | v6 |
|---|---:|---:|
| 흰자가 눈동자를 덮는 칸 (시선과 눈꺼풀 17가지, 0.4mm 격자) | 0 | 0 |
| 감은 눈에서 눈알이 비치는 칸 | 최대 2 | 최대 3 |
| 위 속눈썹이 피부에 묻힌 넓이 (표정 조합과 중간값 26가지) | 0% | 0% |
| 옆 가닥 → 조끼 (점 / 깊이) | 0 | 2 / 4.1mm |
| 옆 가닥 → 소매, 몸, 손 | 0 | 0 |
| 뒷머리 → 소매 (점 / 깊이) | 6 / 14.1mm | 8 / 9.6mm |

관통은 고품질 파일의 동작 18개에서 몇 시점을 뽑아 3mm 넘게 들어간 점을 센 값이라 모든 프레임을 보장하지 않습니다. 전체 값은 [qa/v6.json](qa/v6.json)에 있습니다.

알려진 한계:

- 앉았다 일어나거나 크게 뛸 때 뒷머리 몇 가닥이 소매에 닿습니다.
- 어깨 높이에서 윗머리와 뒷머리 가닥이 만나는 경계가 옆에서 가까이 보면 보입니다.
- PBR과 게임 고품질의 피부 발광값은 `[0.225, 0.146, 0.137]`입니다. 어두운 장면에서 얼굴이 떠 보이면 `emissiveFactor`를 낮추거나 0으로 바꾸세요.
- 카툰판은 v6로 만들지 않았습니다. 카툰은 [이전 최종본](original/claude-toon-final.glb)을 쓰세요.

## v5 제작 기록

[3D 뷰어 다운로드](viewer_v5.html)　·　[게임용 고품질](game/claude-game-high_v5.glb)　·　[게임용 중품질](game/claude-game-mid_v5.glb)　·　[고해상도 PBR](original/claude-pbr_v5.glb)　·　[목록](manifest_v5.json)

![앞, 사선, 옆, 뒤](previews/v5/pbr-turnaround.jpg)

v5는 v4의 뼈대, 동작 18개, 몸과 옷의 형태를 그대로 두고 얼굴, 머리, 색을 원화에 가깝게 다듬은 판입니다.

| 파일 | 쓰는 곳 | 삼각형 | 텍스처 | 용량 |
|---|---|---:|---|---:|
| [고품질](game/claude-game-high_v5.glb) | PC 게임의 주인공, 대화 장면 | 138,292 | 최대 2K | 32.6 MiB |
| [중품질](game/claude-game-mid_v5.glb) | 여러 명이 나오는 장면, 웹게임, 중간 거리 | 67,106 | 최대 1K | 15.5 MiB |
| [PBR](original/claude-pbr_v5.glb) | 근접 촬영과 편집 | 314,895 | 최대 4K | 72.4 MiB |

PBR과 고품질에는 스쿼트가 추가되어 동작이 19개입니다. 세 파일은 관절 261개와 기존 동작 18개를 공유하므로 코드와 동작을 바꾸지 않고 갈아 끼울 수 있습니다. v4를 쓰던 코드에도 파일 이름만 바꾸면 됩니다. 중품질에는 체형 키(`waistIn`, `hipWidth` 등)가 없습니다. 재질 조각은 모두 38개입니다. 중품질도 드로우콜은 줄지 않으므로 한 화면에 많이 세울 때는 이 점을 감안하세요.

![PBR, 고품질, 중품질](previews/v5/tiers.jpg)

`viewer_v5.html`은 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 중품질 모델이 들어 있어 서버와 인터넷 연결이 필요 없습니다. 시선이 카메라나 마우스를 따라가게 하고, 표정 12개와 팔 들기, 실시간 물리를 직접 조절할 수 있습니다.

### v4에서 달라진 점

![원화, v4, v5](previews/v5/art-v4-v5.jpg)

- **얼굴**: 눈꺼풀이 눈동자 위를 덮는 나른한 눈매는 그대로 두고 눈꼬리를 조금 올리고 볼을 갸름하게 했습니다. 입꼬리에는 옅은 미소를 넣었습니다. 눈동자에는 원화처럼 아래로 밝아지는 띠와 세로 동공을 새로 그렸습니다.
- **머리**: 끝으로 갈수록 살구색으로 물듭니다. 얼굴 옆의 길고 두꺼운 가닥은 가벼운 물결 가닥으로 바꾸고, 뿌리가 머리카락 속에서 나오게 했습니다.
- **색**: 피부를 따뜻하게 하고, 리본, 타이, 치마 주름, 스타킹을 원화의 자줏빛 쪽으로 맞췄습니다.
- **속눈썹**: 눈을 감는 도중 속눈썹이 가늘어져 끊겨 보이던 문제와, 표정이 겹칠 때 피부에 묻히던 문제를 고쳤습니다.
- **흰자**: 정면에서 흰자가 눈동자 가장자리를 조금 덮던 곳을 없앴습니다.

![v4와 v5의 얼굴](previews/v5/face-before-after.jpg)

![표정 12개와 웃음의 세기](previews/v5/moods.jpg)

![눈 감기](previews/v5/blink.jpg)

![얼굴 네 방향](previews/v5/portrait.jpg)

![동작 1](previews/v5/motions-1.jpg)

![동작 2](previews/v5/motions-2.jpg)

### 게임에 붙이기

동작만 재생할 때는 GLB 하나면 됩니다. 보조 관절과 팔 보정이 동작 안에 들어 있습니다. 시선, 표정, IK, 실시간 물리를 쓸 때만 아래 모듈을 더합니다.

| 모듈 | 하는 일 |
|---|---|
| [claude-face.mjs](game/claude-face.mjs) | 시선, 고개 따라가기, 깜박임, 표정, 입 모양 |
| [claude-body.mjs](game/claude-body.mjs) | IK나 다른 동작으로 팔을 움직일 때 어깨 관절과 옷 보정을 다시 계산 |
| [character-physics.mjs](../physics/character-physics.mjs) | 머리, 치마, 가슴의 실시간 물리 |

```js
import { createFace } from './game/claude-face.mjs'
import { createBody } from './game/claude-body.mjs'
import { createCharacterPhysics } from '../physics/character-physics.mjs'

const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const face = createFace(THREE, root)
const body = createBody(THREE, root)
const physics = createCharacterPhysics(THREE, root)

mixer.clipAction(gltf.animations.find(a => a.name === 'idle')).play()
face.lookAt(camera)                     // Object3D, 월드 좌표 Vector3, null
face.setMood('smile', { amount: 0.8 })  // null이면 동작의 표정으로 돌아갑니다

function update(dt) {
  physics.restore(); body.restore(); face.restore()
  mixer.update(dt)
  // IK는 여기서
  face.update(dt); body.update(); physics.update(dt)
}
```

- 표정 이름은 `neutral`, `smile`, `laugh`, `scold`, `stern`, `wince`, `surprise`, `worry`, `annoyed`, `shy`, `sleepy`, `explain`입니다. `face.speak({ aa: 0.6 })`로 입 모양을 얹습니다.
- 동작에 없는 팔 들기를 IK로 만들면 `body.settings.clavicle = 1`로 쇄골이 따라 올라가게 합니다. 내장 동작은 0으로 둡니다.
- 고품질과 중품질을 거리로 바꿀 때는 두 모델을 같은 시간으로 재생합니다.
- [claude-runtime.js](game/claude-runtime.js)는 위아래 시선만 고친 이전 모듈입니다. 같은 눈과 머리카락을 움직이므로 새 모듈과 함께 쓰지 않습니다.

### v5 검수 결과

세 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다.

| 항목 | v4 | v5 |
|---|---:|---:|
| 흰자가 눈동자를 덮는 칸 (시선과 눈꺼풀 17가지, 0.4mm 격자) | 최대 34 | 0 |
| 감은 눈에서 눈알이 비치는 칸 | 최대 19 | 최대 2 |
| 위 속눈썹이 피부에 묻힌 넓이 (표정 조합과 중간값 26가지) | 최대 5.5% | 0% |
| 옆 가닥이 조끼, 소매, 몸, 손에 3mm 넘게 들어간 점 | 0 | 0 |
| 뒷머리 → 소매 (전력 질주) | 6 / 14.1mm | 6 / 14.1mm |

v4의 눈 층 값은 PBR, 나머지 v4 값은 고품질 파일에서 쟀습니다. 관통은 고품질 파일의 동작 18개에서 몇 시점을 뽑아 잰 값이라 모든 프레임을 보장하지 않습니다. 몸과 옷은 v4와 같으므로 그 밖의 부위는 다시 재지 않았습니다. 전체 값은 [qa/v5.json](qa/v5.json)에 있습니다.

알려진 한계:

- 전력 질주에서 뒷머리 몇 가닥이 팔꿈치 뒤 소매에 닿습니다. 아래 v4의 나머지 한계도 그대로입니다.
- 피부에 옅은 온기를 내는 발광값(`[0.08, 0.05, 0.042]`)이 들어 있습니다. 아주 어두운 장면에서 얼굴이 떠 보이면 `emissiveFactor`를 0으로 바꾸세요.
- 카툰판은 v5로 만들지 않았습니다. 카툰은 [이전 최종본](original/claude-toon-final.glb)을 쓰세요.

## v4 제작 기록

[3D 뷰어 다운로드](viewer_v4.html)　·　[게임용 고품질](game/claude-game-high_v4.glb)　·　[게임용 중품질](game/claude-game-mid_v4.glb)　·　[고해상도 PBR](original/claude-pbr_v4.glb)　·　[목록](manifest_v4.json)

v4는 그 전 최종본(`-final`)의 얼굴, 머리, 옷 디자인과 동작 18개를 그대로 두고 움직일 때의 마감을 고친 판입니다. 팔을 들 때의 어깨와 겨드랑이, 걷기와 전력 질주의 팔 흔들림, 가슴 움직임, 옷과 몸 사이의 틈, 시선과 표정을 다뤘습니다. v5도 이 움직임을 그대로 씁니다.

### `-final`에서 달라진 점

![팔을 드는 자세 비교](previews/v4/arms-before-after.jpg)

- **어깨와 겨드랑이**: 소매가 몸통과 한 덩어리로 붙어 있어 팔을 들면 진동 둘레가 찢어진 듯 벌어지고 어깨가 꺼졌습니다. 소매를 둘레를 따라 새로 짜고, 진동 둘레와 위팔 사이에 휘는 보조 관절을 한쪽에 세 개씩 넣었습니다. 원본 소매의 주름과 색은 옮겨 담았습니다.
- **팔 흔들림**: 걷기의 오른팔은 뒤쪽에서만 움직였고, 전력 질주는 두 팔이 거의 흔들리지 않았습니다. 두 동작 모두 반대쪽 다리에 맞춰 앞뒤로 흔들리게 고쳤습니다. 달리기는 이미 자연스러워 각도를 그대로 뒀습니다. 팔을 드는 동작에서는 쇄골도 함께 올라갑니다.
- **가슴과 조끼**: 팔을 올리거나 앞뒤로 뻗으면 가슴과 등판이 함께 당겨집니다. 달릴 때 좌우가 똑같이 튀던 움직임에는 디딘 발에 따른 차이를 조금 넣었습니다.
- **시선**: 이전 보조 모듈은 위를 보라고 하면 눈동자가 아래로 갔습니다. 이를 고치고, 눈이 먼저 움직인 다음 고개가 따라오는 새 모듈을 더했습니다.
- **표정**: 캐릭터 시트의 표정 12개를 키 조합으로 만들었습니다. 웃는 눈과 깜박임이 겹칠 때 눈꺼풀이 지나치게 감기던 문제도 막았습니다.

![걷기, 달리기, 전력 질주 비교](previews/v4/gait-before-after.jpg)

![시선 방향과 따라오는 순서](previews/v4/gaze.jpg)

위 두 줄은 바라보는 방향이고, 아랫줄은 목표가 옆으로 45도 튄 뒤 1초 동안의 모습입니다.

![표정 12개와 웃음의 세기](previews/v4/moods.jpg)

![얼굴 네 방향](previews/v4/portrait.jpg)

![동작 18개](previews/v4/motions.jpg)

### v4 검수 결과

세 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다. 아래 칸은 **3mm 넘게 들어간 점의 수 / 가장 깊은 값**입니다.

| 부위 | 직전 최종본 | v4 고품질 | v4 중품질 |
|---|---:|---:|---:|
| 조끼 → 몸통 | 185 / 22.9mm | 11 / 4.1mm | 3 / 8.9mm |
| 몸통 → 조끼 | 284 / 22.2mm | 326 / 25.8mm | 127 / 25.3mm |
| 소매 → 조끼 | 2 / 9.0mm | 18 / 18.0mm | 6 / 14.7mm |
| 뒷머리 → 소매 | 0 | 6 / 14.1mm | 0 |
| 뒷머리 → 조끼 | 2 / 6.3mm | 2 / 6.3mm | 0 |
| 손, 커프스, 치마, 다리 | 0 | 0 | 0 |

| 위팔이 흔들리는 범위 (뒤 − / 앞 +) | 직전 왼팔 | 직전 오른팔 | v4 왼팔 | v4 오른팔 |
|---|---:|---:|---:|---:|
| 걷기 | −19° ~ 10° | −23° ~ −7° | −14° ~ 21° | −14° ~ 18° |
| 달리기 | −39° ~ 36° | −41° ~ 28° | −39° ~ 36° | −41° ~ 28° |
| 전력 질주 | −16° ~ 14° | −27° ~ −14° | −34° ~ 41° | −36° ~ 33° |

동작마다 10개 시점(`distance`는 30개)에서 정점을 셋에 하나씩 뽑아 잰 값이라 모든 프레임을 보장하지 않습니다. 점의 수는 정점 밀도에 따라 달라지므로 중품질과 고품질의 수를 바로 견주지 마세요. 전체 값은 [qa/v4.json](qa/v4.json)에 있습니다.

알려진 한계:

- 조끼 안쪽의 블라우스가 조끼를 넘는 지점(몸통 → 조끼)은 줄지 않았습니다.
- 앉아서 대화할 때 겨드랑이에 접힌 소매가 조끼 안쪽으로 들어갑니다. 전력 질주에서는 뒷머리 몇 가닥이 팔꿈치 뒤에 닿습니다.
- 카툰판은 v4로 다시 만들지 않았습니다. 카툰은 [직전 최종본](original/claude-toon-final.glb)을 쓰세요.
- 실제 게임 엔진과 기기에서의 프레임 속도는 재지 않았습니다.

### 이전 최종본(`-final`)

[고해상도 PBR](original/claude-pbr-final.glb)　·　[카툰](original/claude-toon-final.glb)　·　[PC 게임용](game/claude-game-final.glb)　·　[전후 비교와 검수 결과](../compare/README.md)

[플레이 화면](../physics/README.md)과 비교 화면은 아직 이 파일로 움직입니다.

## v3 제작 기록

아래 뷰어와 수치는 v3 기준입니다. 새로 시작한다면 위의 v5를 쓰세요. 이전 판(Dots Polished)은 비교용으로 [`v2/`](v2/README.md)에 그대로 두었습니다.

[3D 뷰어 다운로드](review.html)　 [게임용 GLB](game/claude-game_v3.glb)　 [고해상도 PBR](original/claude-pbr_v3.glb)　 [카툰 GLB](original/claude-toon_v3.glb)　 [동작과 본 목록](manifest.json)

![앞, 사선, 옆, 뒤](previews/pbr-turnaround.jpg)

GitHub에서는 `review.html`을 열고 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 게임용 모델이 파일 안에 들어 있어 서버나 인터넷 연결이 필요 없습니다. 동작을 고르고 재생 막대를 움직이거나, 표정·체형 키를 하나씩 볼 수 있습니다. 바람 조절과 PBR·카툰 전환은 [v2 뷰어](v2/review.html)에만 있습니다.

| 파일 | 용도 | 삼각형 | 용량 |
|---|---|---:|---:|
| [Game](game/claude-game_v3.glb) | PC 게임과 WebGL | 132,521 | 31.2 MiB |
| [PBR](original/claude-pbr_v3.glb) | 근접 촬영과 편집. 머리와 블라우스 텍스처 4K | 285,652 | 71.3 MiB |
| [Toon](original/claude-toon_v3.glb) | 명암을 구워 넣은 카툰판과 외곽선. `KHR_materials_unlit` 지원 뷰어 권장 | 525,926 | 59.8 MiB |

정면은 +Z, 위는 +Y, 1단위는 1m입니다. 신발 밑창에서 머리끝까지 178.8cm입니다. 세 파일 모두 옷을 입은 모델이며, 옷에 가려지는 몸은 들어 있지 않습니다.

## v2에서 달라진 점

![v2와 v3 비교](previews/v2-vs-v3.jpg)

- **머리**: 정수리, 앞머리, 땋은 머리와 리본을 새로 만들었습니다. 여러 방향 그림을 Tripo에 넣어 얻은 형상입니다. 등으로 내려오는 컬과 얼굴 옆 긴 가닥은 v2의 형태와 움직임을 그대로 쓰고 색과 뿌리만 새 머리에 맞췄습니다. 색은 설정화의 은은한 분홍빛 은백입니다.
- **눈과 얼굴**: 눈알과 눈꺼풀 사이의 틈을 메우고 속눈썹, 눈썹, 안경 위치를 다시 맞췄습니다. 위나 아래를 볼 때 눈꺼풀이 함께 움직이는 `lookUp`, `lookDown` 키를 더했습니다.
- **옷**: 부풀어 있던 소매와 허리를 줄였습니다. 조끼 원단, 접힌 깃, 소매 끝단에 결을 넣었습니다.
- **그대로인 것**: 관절 253개, 동작 18개의 이름과 길이, 체형 키, 이동 궤적은 v2와 같습니다.

![얼굴 네 방향](previews/portrait.jpg)

![표정](previews/expressions.jpg)

## 동작 재생

세 파일에 같은 뼈대와 동작 18개, 얼굴 키 29개가 들어 있습니다.

| 분류 | 클립 이름 |
|---|---|
| 인물 연기 | `folio` 책을 안고 · `idle` 대기 · `talk` 대화 · `nod` 끄덕임 · `interact` 손 내밀기 |
| 이동 | `walk` 걷기 · `run` 달리기 · `sprint` 전력 질주 · `leap` 달리며 점프 · `distance` 가속과 감속 |
| 낮은 자세 | `crouch` 몸 낮추기 · `low` 낮게 걷기 |
| 의자 | `sitdown` 앉기 · `sit` 앉은 대기 · `seattalk` 앉은 대화 · `standup` 일어서기 |
| 기타 | `dance` 춤 · `cast` 마법 대기 |

![동작](previews/motions.jpg)

- 반복 여부와 길이는 `animations[].extras`에 있습니다. 의자 좌면은 높이 약 0.51m, 중심 Z는 약 −0.28m입니다. 의자 메시는 들어 있지 않습니다.
- 기본은 제자리 동작입니다. 이동이 필요하면 [paths.json](game/paths.json)의 `run`, `leap`, `distance` 좌표를 재생 시간 × fps로 보간해 캐릭터 부모에 한 번만 더합니다. 점프 높이는 본에 이미 들어 있습니다.
- `Folio`는 `folio` 동작에서만 크기가 1이 되는 책입니다. 엔진이 크기 0 트랙을 지우면 동작 이름에 맞춰 직접 켜고 끕니다.
- 체형은 [manifest.json](manifest.json)의 `bodyKeys`에 있는 같은 이름의 키를 모든 메시에서 함께 조절합니다. `waistIn`과 `waistOut`은 한 번에 하나만 씁니다.
- 얼굴을 크게 잡을 때는 안경과 속눈썹의 그림자를 끕니다(`castShadow = false`). 얇은 테의 그림자가 볼에 얼룩처럼 번집니다.
- 카툰판에서 `Ink`로 시작하는 재질은 외곽선 전용입니다. 물리 표면과 그림자에서 제외합니다.

![카툰판](previews/toon-turnaround.jpg)

![카툰 얼굴](previews/toon-portrait.jpg)

## 메시 구성

머리는 `hair` 메시 하나에 재질 세 개로 나뉩니다. 정수리·앞머리·땋은 머리·리본 고리는 `hair PBR`, 뒷머리 컬과 긴 옆가닥은 `Hair strands`, 리본 끈은 `Ribbon silk`입니다. v2의 `Hair lining` 메시와 `extras.rearCurls` 정보는 없어졌습니다. 머리 본 이름(`Sway_Hair_*`)은 같으니 엔진에서 끝 본까지 유지하세요.

[Three.js 보조 모듈](game/claude-runtime.js)은 바람, 시선, 표정 조작을 더합니다. 쓰는 법은 v2와 같고, v3에서는 시선에 맞춰 눈꺼풀도 움직입니다. v3 GLB에는 이 폴더의 모듈을 쓰세요. `gazeY`의 위아래가 뒤집혀 있던 문제는 v4와 함께 고쳤습니다. 양수가 위입니다.

```js
import { createClaudeRig } from './game/claude-runtime.js'

const rig = createClaudeRig(THREE, gltf.scene)
const mixer = new THREE.AnimationMixer(gltf.scene)
mixer.clipAction(gltf.animations.find(a => a.name === 'folio')).play()

function update(dt) {
  rig.restore()
  mixer.update(dt) // seconds
  rig.apply(dt, { wind: 0.35, glasses: true, expression: 'auto' })
}
```

## 검수 기록

세 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다.

동작 18개에서 서로 파고드는 깊이를 v2와 v3에 같은 방법으로 쟀습니다. 칸의 값은 **3mm 넘게 들어간 점의 수 / 가장 깊은 값**입니다. 점의 수는 동작마다 가장 나쁜 순간을 더한 것입니다.

| 부위 | PBR v2 | PBR v3 | 게임용 v2 | 게임용 v3 | 변화 |
|---|---:|---:|---:|---:|---|
| 조끼 → 몸통 | 426 / 26.0mm | 125 / 14.0mm | 207 / 26.6mm | 123 / 13.1mm | 줄었음 |
| 소매 → 조끼 | 49 / 34.3mm | 22 / 28.1mm | 18 / 23.4mm | 7 / 27.1mm | 점은 줄었고, 게임용의 최대 깊이는 늘었음 |
| 뒷머리 → 조끼 | 0 | 5 / 13.0mm | 0 | 3 / 7.5mm | 늘었음 |
| 앞머리 → 얼굴 | 0 | 4 / 4.6mm | 0 | 3 / 3.4mm | 늘었음 |

나머지 12쌍(손, 치마, 다리, 옆가닥 등)은 네 파일 모두 0입니다. 동작별 값은 [qa/motion.json](qa/motion.json)에 있습니다. 동작마다 14개 시점(`distance`는 42개)에서 정점을 셋에 하나씩 뽑아 잰 값이라 모든 프레임을 보장하지 않습니다. v2 폴더의 삼각형 교차 검사와는 방법이 달라 숫자를 서로 비교할 수 없습니다. 바람을 더한 상태와 체형을 바꾼 상태는 v3에서 따로 재지 않았습니다.

알려진 흠:

- 리본 높이에서 윗머리와 뒷머리 컬이 만나는 경계가 아주 가까이에서는 보입니다.
- 팔을 앞으로 뻗으면 소매 밑에 작은 톱니가 보입니다.

## Sources

Use v9: [high](game/claude-game-high_v9.glb), [mid](game/claude-game-mid_v9.glb) or [PBR](original/claude-pbr_v9.glb). It reshapes the face for 3D, finishes the hairline around the forehead, ears and nape, and gives the character a longer neck with a lower collar and shoulder line, on the same body, outfit and clip names as v6. The head and long-hair root joints sit 12 mm higher than in v6, so use the clips inside the v9 files. v6 repaints the face and hair closer to the original art, rebakes the hair motion, cleans up the cloth and puts plain opaque shorts under the skirt, on the same rig and clip names as v5. v5 keeps the rig, clips and outfit of v4 and retouches the face, hair and colours toward the original art. v4 keeps the design and clips of [the final edition based on v3](../compare/README.md) and rebuilds the sleeves and shoulders, arm swing, gaze and expressions. The earlier v2 (Dots Polished) is kept in [`v2/`](v2/README.md) for comparison. The dressed character uses the Claude v1 facial reference and v2 wardrobe. v3 replaces the crown, fringe, braids and ribbons, reseats the eyes, lashes and glasses, adds `lookUp` / `lookDown` lid shapes, and slims the sleeves and waist. The skeleton, 18 embedded animations and body shape keys are carried over from v2.

Motion sources include original acting, [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) and [Carnegie Mellon Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). Individual clip sources are listed in the manifest. Only retargeted character animation is included.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
