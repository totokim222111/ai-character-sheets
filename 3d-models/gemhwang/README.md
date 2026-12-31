# 젬짱 3D 모델

기본복 원본 PBR과 게임 고화질에 스쿼트, 한 무릎 들기, 앞차기, 점프 착지의 치마 움직임을 담았습니다. [Three.js 재생 모듈](../physics/README.md#nedo)을 함께 사용하세요.

[최종본 비교 · 직접 조작](../compare/README.md)　·　[운동복](workout/README.md)

## 현재 권장 파일 · v5

[3D 뷰어 다운로드](viewer_v5.html)　·　[게임용 고품질](game/gemhwang-game-high_v5.glb)　·　[게임용 중품질](game/gemhwang-game-mid_v5.glb)　·　[고해상도 PBR](original/gemhwang-pbr_v5.glb)　·　[카툰](original/gemhwang-toon_v5.glb)　·　[목록](manifest_v5.json)

[**운동복 판 받기**](workout/README.md)　·　같은 얼굴과 뼈대에 흰색·남색 테니스 셔츠, 주름치마와 불투명한 속바지, 양말, 러닝화를 입힌 모델입니다.

![PBR과 카툰 네 방향](previews/v5/turnaround.jpg)

v5는 [v4 기반 최종본](#직전-최종본)의 얼굴, 머리, 옷 디자인과 동작 12개를 바탕으로 움직일 때의 마감을 고친 판입니다. 달리기의 팔, 겨드랑이, 가슴 크기 조절, 옷과 몸 사이의 틈, 시선과 표정을 다뤘습니다.

| 파일 | 쓰는 곳 | 삼각형 | 드로우콜 | 텍스처 | 용량 |
|---|---|---:|---:|---|---:|
| [고품질](game/gemhwang-game-high_v5.glb) | PC 게임의 주인공, 대화 장면 | 81,891 | 17 | 최대 4K, 28장 | 51.0 MiB |
| [중품질](game/gemhwang-game-mid_v5.glb) | 여러 명이 나오는 장면, 중간 거리 | 45,921 | 4 | 최대 2K, 6장으로 합침 | 8.3 MiB |
| [중품질 웹](game/gemhwang-game-mid-web_v5.glb) | 웹게임. 중품질을 meshopt와 WebP로 압축 | 45,921 | 4 | 중품질과 같음 | 3.6 MiB |
| [PBR](original/gemhwang-pbr_v5.glb) | 근접 촬영과 편집 | 91,447 | 17 | 최대 4K | 52.3 MiB |
| [카툰](original/gemhwang-toon_v5.glb) | 언릿 색과 외곽선 | 179,680 | 26 | 최대 4K | 30.4 MiB |

PBR과 고품질에는 치마 동작 네 가지를 포함해 동작이 16개입니다. 다섯 파일은 관절 189개와 기존 동작 12개를 공유하므로 코드와 동작을 바꾸지 않고 갈아 끼울 수 있습니다. 중품질 두 파일에는 팔다리 길이와 굵기를 바꾸는 체형 키(`len_*`, `thick_*`)와 잘 쓰지 않는 얼굴 세부 키가 없습니다. 표정 11개, 깜박임, 입 모양, 가슴 크기 키는 모든 파일에 있습니다.

![원본과 게임용 비교](previews/v5/tiers.jpg)

[비교 뷰어](../compare/README.md#최초-수정-전과-마감-비교)에서 직전 최종본과 v5를 같은 동작으로 나란히 볼 수 있고, [WASD 플레이](../physics/README.md#직접-움직이기)에서 v5를 직접 움직일 수 있습니다.

`viewer_v5.html`은 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 중품질 웹 모델이 들어 있어 서버와 인터넷 연결이 필요 없습니다. 동작, 시선, 표정, 팔 들기, 가슴 크기, 물리와 바람을 직접 조절할 수 있습니다.

### 직전 최종본에서 달라진 점

![마감 전과 후](previews/v5/finish.jpg)

- **2026-12-23 마감**: 기본 원화에서 색을 재서 맞췄습니다. 주황에 가깝던 머리를 밝은 금발로, 다홍이던 머리 끝을 분홍으로, 보랏빛이 돌던 치마를 남색으로 바꿨습니다. 홍채 위쪽을 덮던 검은 부분을 걷어 동공이 또렷하게 보입니다. 머리 가닥과 윤기, 소매와 등의 주름, 치마의 능직 결을 그려 넣고, 목 뒤에 뚫려 있던 구멍과 귀 둘레의 끊긴 헤어라인을 메웠습니다. 열두 동작에서 양 갈래와 앞머리, 옆머리가 몸을 따라 흔들립니다. 관절, 모프와 동작 이름은 그대로입니다.

![v4, 피부 보정 전, 보정 후](previews/v5/skin.jpg)

- **피부**: 한 톤으로 밝고 매끈해 도자기처럼 보이던 살에 혈색을 되돌렸습니다. 볼, 코끝, 귀, 입술, 손가락 마디에 붉은기를 넣고, 턱 밑의 회색 그늘을 따뜻한 살색으로 바꿨습니다. 가까이서 보이는 모공, 잔결, 손마디 주름과 이마, 코, 입술의 옅은 윤기도 더했습니다. 중품질 얼굴에는 모공 없이 색과 윤기 차이만 들어 있습니다.

![달리기 비교](previews/v5/motion.jpg)

- **달리기 팔**: 조깅과 질주에서 두 팔이 옆으로 벌어진 채 몸 뒤쪽에서만 움직였습니다. 팔을 몸 옆으로 붙이고, 반대쪽 다리에 맞춰 앞뒤로 흔들리게 고쳤습니다. 서 있을 때와 걸을 때의 벌어진 팔도 조금 내렸습니다.
- **겨드랑이와 어깨**: 팔을 들면 진동 둘레가 접히며 뾰족하게 튀었습니다. 셔츠의 웨이트를 다시 풀고 위팔에 휘는 보조 관절을 한쪽에 두 개씩 넣었습니다.
- **앉은 자세**: 앉기, 앉은 대기, 일어서기와 서서 하는 동작 네 개에는 허벅지와 무릎 보조 관절의 키가 빠져 있었습니다. 앉으면 스타킹 뒤쪽이 골반에 붙은 채 꺾였습니다. 일어나 걷기는 무릎 보조 관절이 다리와 최대 32° 어긋나 있었습니다. 열두 동작의 키를 모두 새로 굽고 허벅지 뒤의 턱을 폈습니다.
- **허리와 옷 틈**: 치마 허리띠가 셔츠에서 떠 있던 간격을 평균 16 mm 줄이고, 치마 옆선을 디자인 시트처럼 곧은 A라인으로 폈습니다. 멜빵, 집게, 단추, 소매 끝은 깨끗한 메시로 다시 만들었습니다.
- **가슴 크기 키**: `bust_large`와 `bust_small`을 0에서 1까지 움직여도 멜빵과 단추가 셔츠 위에 얹혀 따라갑니다.
- **시선**: 눈이 먼저 움직이고 약 0.2초 뒤에 고개가 따라옵니다. 아래를 보면 눈꺼풀도 함께 내려갑니다.
- **표정**: 눈웃음, 깜박임, 눈썹, '오' 입 모양을 다시 풀었습니다. 화난 표정에서 눈썹이 사라지던 문제도 고쳤습니다. 얼굴 세부 키의 이름이 `target_5`처럼 깨져 있던 것을 `browAngry`, `eyeJoy`, `mouthFun` 같은 원래 이름으로 되돌렸습니다.
- **머리와 신발**: 정수리 구멍과 별핀 옆의 구겨진 가닥, 목 앞에 비치던 조각을 정리했습니다. 오른쪽 로퍼의 각진 음영도 왼쪽처럼 매끈하게 맞췄습니다.

![팔을 드는 자세 비교](previews/v5/armpit.jpg)

![시선이 따라오는 순서](previews/v5/gaze.jpg)

![표정 11개와 말하는 입](previews/v5/expressions.jpg)

### 게임에 붙이기

동작만 재생할 때는 GLB 하나면 됩니다. 보조 관절의 움직임이 동작 안에 들어 있습니다. 시선, 표정, IK, 실시간 물리를 쓸 때만 아래 모듈을 더합니다.

| 모듈 | 하는 일 |
|---|---|
| [gemhwang-life.mjs](game/gemhwang-life.mjs) | 시선, 고개 따라가기, 깜박임, 표정, 입 모양, 보조 관절, 팔과 치마 사이 여유 |
| [character-physics.mjs](../physics/character-physics.mjs) | 머리, 치마, 가슴의 실시간 물리 |

```js
import { createCharacterLife } from './game/gemhwang-life.mjs'
import { createCharacterPhysics } from '../physics/character-physics.mjs'

const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const life = createCharacterLife(THREE, root)
const physics = createCharacterPhysics(THREE, root)

mixer.clipAction(gltf.animations.find(a => a.name === 'GemV4_Walk_Loop')).play()
life.lookAt(camera)               // Object3D, 월드 좌표 Vector3, null
life.setExpression('smile', 0.8)

function update(dt) {
  life.restore(); physics.restore()
  mixer.update(dt)
  // IK는 여기서
  life.update(dt); physics.update(dt)
}
```

- 표정 이름은 `neutral`, `smile`, `laugh`, `gentle`, `wink`, `proud`, `aside`, `thinking`, `surprised`, `angry`, `sad`입니다. `life.say({ aa: 0.6 })`로 입 모양을 얹습니다.
- 중품질 웹 파일은 `MeshoptDecoder`를 넣은 `GLTFLoader`로 엽니다. 나머지는 디코더 없이 열립니다.
- 동작 이름은 `GemV4_`로 시작하는 기존 이름 그대로입니다. [이동 예제](../physics/README.md#직접-움직이기)의 `locomotion.mjs`에 모델만 바꿔 넣을 수 있습니다.
- 고품질과 중품질을 거리로 바꿀 때는 두 모델을 같은 시간으로 재생합니다.

### 검수 결과

다섯 GLB 모두 Khronos glTF Validator 오류 0개, 경고 0개입니다.

| 위팔이 흔들리는 범위 (뒤 − / 앞 +) | 직전 왼팔 | 직전 오른팔 | v5 두 팔 |
|---|---:|---:|---:|
| 걷기 | −16° ~ 12° | −24° ~ 2° | −21° ~ 13° |
| 조깅 | −22° ~ 15° | −40° ~ −9° | −37° ~ 15° |
| 질주 | −22° ~ 15° | −40° ~ −8° | −39° ~ 33° |

| 위팔이 옆으로 벌어진 각도 | 직전 왼팔 | 직전 오른팔 | v5 왼팔 | v5 오른팔 |
|---|---:|---:|---:|---:|
| 걷기 | 23° ~ 32° | 17° ~ 21° | 14° ~ 23° | 14° ~ 21° |
| 조깅 | 38° ~ 47° | 34° ~ 42° | 14° ~ 22° | 14° ~ 22° |
| 질주 | 25° ~ 47° | 27° ~ 43° | 14° ~ 21° | 13° ~ 21° |

[`test-gemhwang-v5.mjs`](../physics/test-gemhwang-v5.mjs)는 다섯 파일을 모두 열어 관절과 동작이 같은지, 시선이 30·60·120 Hz에서 같은지, 표정 값이 0~1을 지키는지, 보조 관절의 각도가 맞는지, 이동 예제에서 걷기부터 착지까지 값이 튀지 않는지 확인합니다. 결과는 [qa/v5-runtime.json](qa/v5-runtime.json)에 있습니다. `physics` 폴더에서 `npm install` 다음 `node test-gemhwang-v5.mjs`로 다시 돌릴 수 있습니다.

알려진 한계:

- 전력 질주에서 왼쪽 소매가 옆구리에 닿는 순간이 있습니다(약 1 mm).
- 달리기와 도약에서 스타킹이 치마 허리 안쪽에 닿습니다. WASD 플레이의 조작 순서를 여덟 방향에서 그려 본 화면에서는 치마 밖으로 비치지 않았습니다.
- 손과 치마의 여유는 손과 다리가 스치는 걷기에서 가장 좁아 약 9 mm입니다. 다른 동작을 붙이면 `life.settings.armMin`으로 팔을 더 벌릴 수 있습니다.
- 공용 베이스 소체와 별도 모션 파일은 v5로 다시 만들지 않았습니다.
- 실제 게임 엔진과 기기에서의 프레임 속도는 재지 않았습니다.

## 직전 최종본

[고해상도 PBR](original/gemhwang-pbr-final.glb)　·　[카툰](original/gemhwang-toon-final.glb)　·　[PC 게임용](game/gemhwang-game-final.glb)　·　[전후 비교와 검수 결과](../compare/README.md)

v4의 비율과 표정을 바탕으로 눈가와 옆머리, 목둘레와 멜빵을 정리했습니다. 세 파일 모두 착석 4개와 기립·이동·제스처 8개를 포함합니다. 게임용은 텍스처를 줄이고 PBR의 메시와 표정 키를 유지했습니다.

## 이전 버전

[`characters/gemhwang`](../../characters/gemhwang)의 디자인 시트를 3D로 만든 젬짱 모델입니다. 직전 최종본의 바탕은 v4입니다. v1·v2·v3는 비교용으로 함께 둡니다.

| 판 | 폴더 | 상태 | 내용 |
|---|---|---|---|
| **v4** | `original/` | 직전 최종본의 바탕 | v3에서 다리만 디자인 시트 비율로 가늘게 한 판 |
| v3 | `v3/` | 비교용 | v1을 바탕으로 눈 모양만 v2의 것으로 바꾼 판. 홍채는 v1의 그림을 커진 눈에 맞춰 키웠고, 귀 둘레 머리카락의 찢어진 조각을 정리했습니다 |
| v1 | `v1/` | 비교용 | Neon이 만든 원본. 실제 3D 속눈썹·쌍꺼풀·눈썹 조각이 있습니다 |
| v2 | `v2/` | 비교용 | v1에 디테일 패스를 건 판. 얼굴을 디자인 시트 그림으로 다시 칠하고 눈을 키웠으며, 머리카락 색과 셔츠·치마·스타킹·로퍼 재질을 다시 잡았습니다 |

![v1 · v2 · v3 · v4 비교](previews/v1-v2-v3-v4.jpg)

- **v4**는 v3와 얼굴·머리카락·옷이 같고 다리만 다릅니다. v3의 다리는 디자인 시트보다 발목·종아리·무릎이 15~20%, 허벅지가 약 10% 굵었습니다. 모델에 들어 있는 체형 모프(허벅지 −0.8, 종아리 −1.2)를 기본 형태에 구워 시트 비율에 3~5% 안으로 맞췄습니다(종아리 폭 118 → 104mm, 무릎 101 → 90mm, 발목 62 → 55mm, 허벅지 142 → 132mm).
- **v3**는 v1의 인상(머리카락 색, 옷, 입, 눈썹)을 그대로 두고 눈만 바꿨습니다. 눈구멍 세로가 22.8mm에서 27.6mm로 커졌고(가로는 그대로), 속눈썹·쌍꺼풀은 v1의 3D 조각 대신 v2의 그림을 씁니다. 눈 감기·웃음 같은 표정 모프도 새 눈에 맞춰 닫힙니다.
- **v2**는 전체를 다시 다듬은 판이라 v1과 인상이 다릅니다(머리카락이 옅은 금발, 속눈썹이 굵고 진함).

| 다리 비교 (위 v3, 아래 v4) |
|---|
| ![v3와 v4의 다리](previews/v3-vs-v4-legs.jpg) |

## 미리보기 (v4)

### PBR 4방향 턴어라운드
![젬짱 PBR 4방향](previews/pbr-turnaround.png)

### 카툰(Toon) 4방향 턴어라운드
![젬짱 카툰 4방향](previews/toon-turnaround.png)

### 표정 클로즈업 · 달리기 10초(실시간 헤어·치마·가슴 물리)

| 표정 4종 (PBR · Toon) | 전력 달리기 10초 (v1로 찍은 것) |
|---|---|
| ![표정 클로즈업](previews/face-closeups.png) | ![달리기 10초 WebP](previews/run-10s-mobile.webp) |

### 비교용 판의 턴어라운드

| v1 | v2 | v3 |
|---|---|---|
| ![v1 4방향](previews/v1-turnaround.jpg) | ![v2 4방향](previews/v2-turnaround.jpg) | ![v3 4방향](previews/v3-turnaround.jpg) |

## 파일

### v4 (이전 버전) — `original/`

| 파일 | 구성 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/gemhwang-pbr.glb` | 풀착장 (PBR) | 93,057 | 45.7 MiB | PBR 재질(`KHR_materials_specular`), 뼈 183개(치마 본클로스 96 · 헤어 스프링 20 · 가슴 보조본 포함), 얼굴 표정 모프 57개, 가려진 몸 조각 제거 |
| `original/gemhwang-toon.glb` | 풀착장 (카툰) | 183,892 | 37.4 MiB | 언릿 카툰 셰이딩(`KHR_materials_unlit`) + 반전 외곽선, 뼈 183개, 얼굴 표정 모프 57개, 가려진 몸 조각과 그 외곽선 제거 |
| `original/gemhwang-base.glb` | 공용 베이스 소체 (PBR) | 29,380 | 11.7 MiB | 의상 교체용 공용 베이스 바디, 뼈 183개, 모프 69개(표정 57 · 체형 12) |
| `original/gemhwang-motions.glb` | 리타겟팅 모션 7종 | — | 0.5 MiB | 같은 183본 리깅용 애니메이션 7종(`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`). 네 판이 뼈대가 같아 함께 씁니다 |

### v1 · v2 · v3 (비교용)

| 파일 | 구성 | 삼각형 | 크기 |
|---|---|---:|---:|
| `v1/gemhwang-v1-pbr.glb` | 풀착장 (PBR) | 97,861 | 44.3 MiB |
| `v1/gemhwang-v1-toon.glb` | 풀착장 (카툰) | 189,548 | 36.0 MiB |
| `v1/gemhwang-v1-base.glb` | 공용 베이스 소체 | 33,332 | 8.1 MiB |
| `v2/gemhwang-v2-pbr.glb` | 풀착장 (PBR) | 93,034 | 44.7 MiB |
| `v2/gemhwang-v2-toon.glb` | 풀착장 (카툰) | 184,230 | 40.9 MiB |
| `v2/gemhwang-v2-base.glb` | 공용 베이스 소체 | 28,948 | 13.2 MiB |
| `v3/gemhwang-v3-pbr.glb` | 풀착장 (PBR) | 93,057 | 45.7 MiB |
| `v3/gemhwang-v3-toon.glb` | 풀착장 (카툰) | 183,892 | 37.4 MiB |
| `v3/gemhwang-v3-base.glb` | 공용 베이스 소체 | 29,380 | 11.7 MiB |

- 모든 파일은 Blender, three.js 등 일반 glTF 2.0 도구에서 별도 압축 해제 없이 바로 열립니다.
- PBR·카툰 파일은 입은 옷 아래로 가려지는 몸·두피 조각을 제거해 두어 단독으로 열어도 겹침이나 뚫림이 생기지 않습니다. 의상을 바꾸거나 새로 입힐 때는 베이스 파일을 사용하세요.
- 머리카락·치마·가슴의 흔들림은 파일에 구워져 있지 않습니다. 뼈(스프링·본클로스)만 들어 있고, 흔들림은 뷰어나 게임 쪽에서 계산합니다.
- v4에도 허벅지·종아리 굵기 모프(`thick_thigh`, `thick_calf`)가 그대로 들어 있습니다. 베이스 파일에서 각각 +0.8, +1.2를 주면 v3의 다리가 됩니다.
- `run-10s-mobile.webp`는 v1을 실시간 three.js 뷰어에서 치마(96본 BoneCloth)·트윈테일/앞머리(20본 스프링)·가슴 스프링 물리를 켜고 720×1280 모바일 세로뷰로 캡처한 것입니다. 다른 판도 뼈대와 물리 설정이 같습니다. 표정 클로즈업은 v3로 찍었고 v4와 얼굴이 같습니다.

### 알려진 문제

- v4 · v3: 화난 표정에서 눈썹이 거의 보이지 않습니다. 커진 윗눈꺼풀과 겹치지 않게 눈썹이 내려오는 양을 줄였기 때문입니다.
- v4 · v3 · v1: 앞머리와 별핀 사이에 구겨진 가닥이 있고, 귀 아래로 머리카락 안쪽 면이 어둡게 보입니다. 입을 크게 벌리면 입안 조각이 거칩니다.
- v2: 앞머리의 구겨진 가닥을 새 면으로 바꿨는데, 가까이서 보면 그 자리가 주변보다 조금 어둡고 매끈합니다.

## 만든 과정

1. 디자인 시트([`characters/gemhwang`](../../characters/gemhwang))를 기준으로 부위별 다각도 원형을 생성했습니다.
2. Blender에서 공용 베이스 바디·얼굴·안구·트윈테일·셔츠·리본·멜빵·주름치마·로퍼를 조립·스컬핑·리깅·재질 정리했습니다(v1).
3. 기본 동작 7종은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 젬짱 뼈대로 리타겟팅했습니다.
4. v2는 v1의 빌드된 GLB를 다시 빌드하지 않고 제자리에서 다듬었습니다(텍스처, 재질 값, 정점 위치). 기록: [`skills_fable/.../notes/built-glb-detail-pass.md`](../skills_fable/sheet-to-3d-character/notes/built-glb-detail-pass.md).
5. v3는 v1에 v2의 눈 둘레 형상·표정 모프·속눈썹 그림만 옮겼습니다. 기록: [`skills_fable/.../notes/eye-swap-variants.md`](../skills_fable/sheet-to-3d-character/notes/eye-swap-variants.md).
6. v4는 v3의 다리 굵기를 디자인 시트의 전신 그림과 재서 맞췄습니다(체형 모프 값을 기본 형태에 굽기). 기록은 5번과 같은 문서에 있습니다.

AI 도구들과 함께 만들었습니다. 캐릭터는 성인으로 설정했습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 의상·소품의 상징과 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Gemhwang 3D model (English)

3D model release for Gemhwang ([`characters/gemhwang`](../../characters/gemhwang)) in five versions. The [previous final files](../compare/README.md) based on v4 are still here, and v1, v2 and v3 are kept for comparison.

**Recommended: v5.** It keeps the design and the 12 clips of the v4-based final release and fixes how the model moves. Files: [high game build](game/gemhwang-game-high_v5.glb) (81,891 triangles, 17 draw calls, 47.7 MiB), [mid game build](game/gemhwang-game-mid_v5.glb) (45,921 triangles, 4 draw calls, 8.3 MiB), a [meshopt/WebP copy of the mid build](game/gemhwang-game-mid-web_v5.glb) (3.6 MiB), [PBR](original/gemhwang-pbr_v5.glb), [toon + outline](original/gemhwang-toon_v5.glb) and an [offline viewer](viewer_v5.html). All five share the same 189 joints and 12 common clip names (PBR and high also include squat), so they are interchangeable. The [comparison viewer](../compare/README.md) shows v5 next to the previous final release, and the [WASD demo](../physics/README.md) loads v5.

- **Finish pass, 2026-12-23**: colours are matched to the main illustration (lighter blond hair with pink ends, navy skirt), and the dark area over the upper iris is gone so the pupils read clearly. Hair strands and sheen, sleeve and back folds and a skirt twill are painted in, and the hole at the back of the neck and the broken hairline around the ears are closed. The twin tails, fringe and side locks now sway in all 12 clips. Joints, morphs and clip names are unchanged.
- **Skin**: the flat, pale, porcelain-like skin has its colour back, with redness on the cheeks, nose tip, ears, lips and knuckles and warm instead of grey shading under the chin. Fine pores, knuckle creases and a slight sheen on the forehead, nose and lips show up close. The mid build carries the colour and sheen but not the pores.
- **Arms**: jog and sprint used to hold both arms out to the side and swing them only behind the body. They now swing forward and back against the opposite leg, 13–22° from the torso instead of 25–47°.
- **Armpits and sitting**: re-solved shirt weights with two bending helper joints per upper arm. Seven clips had no keys for the thigh and knee helpers, which folded the stockings when seated; the stand-up-and-walk clip had knee helpers up to 32° off. All 12 clips are re-baked.
- **Clothing gaps**: the waistband sits on the shirt, the skirt falls in a straight A-line like the design sheet, and suspenders, clips, buttons and cuffs are rebuilt meshes that follow `bust_large` / `bust_small`.
- **Gaze and face**: [`gemhwang-life.mjs`](game/gemhwang-life.mjs) moves the eyes first and the head about 0.2 s later, with blinking, lip shapes and 11 expressions. The face shape keys have their proper names back (`browAngry`, `eyeJoy`, …) instead of `target_5` and so on.

All five files pass the Khronos glTF Validator with 0 errors and 0 warnings. The base body and the separate motion file were not rebuilt for v5. While running and jumping, the stockings touch the inner side of the skirt below the waistband; in renders from eight directions this did not show through the skirt.

Earlier versions:

- **v4 (`original/`, previous release)**: v3 with slimmer legs. v3's legs were 15–20% thicker than the design sheet below the knee and about 10% thicker at the thigh; the model's own body morphs (`thick_thigh` −0.8, `thick_calf` −1.2) were baked into the rest shape so the leg widths match the sheet within 3–5%. Face, hair and outfit are identical to v3. The morphs are still present, so +0.8 / +1.2 on the base file restores v3's legs.
- **v3 (`v3/`)**: v1 with only the eye shape taken from v2. The eye opening is taller (22.8 → 27.6 mm, same width), lashes and the eyelid crease use v2's painted texture instead of v1's 3D lash pieces, and the iris keeps v1's artwork scaled to the larger eye. Ragged hair fragments around the ears were cleaned up.
- **v1 (`v1/`)**: Neon's original build with true 3D eyelashes, crease and eyebrows.
- **v2 (`v2/`)**: v1 with a full detail pass (face repainted from the design sheet, larger eyes, regraded hair, reworked shirt, skirt, stockings and loafer materials).

Each earlier version has a standalone **PBR** GLB, a **Toon + outline** GLB and a **shared base body**; `original/gemhwang-motions.glb` holds **7 retargeted motions** (`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`) that work with all four, since they share the same 183-bone rig (96 skirt BoneCloth bones, 20 hair spring bones, bust secondary bones). Faces carry 57 expression morphs; the base bodies add 12 body sliders. Body pieces hidden under worn clothes are stripped from the dressed GLBs so they open cleanly in Blender, three.js, or any glTF 2.0 viewer. Hair, skirt and bust sway is not baked; the files carry the bones and the motion is computed at runtime.

Known issues in the earlier versions: in v3 and v4 the eyebrows nearly disappear in the angry expression; v1, v3 and v4 keep a crumpled lock between the bangs and the star pin.

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company. Base motions: Quaternius Universal Animation Library (CC0).
