# Three.js 캐릭터 실시간 물리

## NeDO

젬 기본복·운동복, 클로드 기본복, 그록 기본복, 딥시크 메이드복의 [최종 모델 목록](../compare/final-models.json)에 등록된 원본과 게임용 등급 12개에 적용했습니다. 최신 GLB와 [motion.mjs](motion.mjs)를 함께 교체하세요. 캐시한 모델도 갱신하세요.

| 동작 | GLB 클립 | 핵심 프레임 | 길이 |
|---|---|---:|---:|
| 스쿼트 | `squat` | 108 | 3.6초 |
| 한 무릎 들기 | `knee` | 78 | 3초 |
| 앞차기 | `kick` | 66 | 2.6초 |
| 점프 착지 | `jump` | 87 | 2.7초 |

일반 GLB 플레이어에서도 네 몸 동작이 재생됩니다. 치맛단과 앞치마를 포함한 보정은 Three.js의 `createMotion`이 적용합니다. GLB의 `scene.extras.nedoSkirt`에 60 Hz로 저장한 천의 위치를 보간하고 실제 다리 위치에 맞춰 옷감을 조정합니다. 모델을 다시 내보낼 때는 이 데이터와 `NeDO_`로 시작하는 네 개의 빈 노드 및 해당 이동 트랙을 보존하세요. 별도 모델 가중치나 WebGPU는 필요 없습니다.

```js
import { createMotion } from './motion.mjs'

// GLTFLoader로 불러온 메이드복 예시
const root = gltf.scene
const mixer = new THREE.AnimationMixer(root)
const motion = createMotion(THREE, root, 'deepseek')
const action = name => mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name))
const squat = action('squat').play()

function update(dt) {
  motion.restore()
  mixer.update(dt)
  root.updateWorldMatrix(true, true)
  motion.update(dt)
}

function kick() {
  const next = action('kick').reset().play()
  next.crossFadeFrom(squat, 0.18, false)
}
```

- 다른 클립과 섞으면 믹서의 가중치로 두 자세의 결과를 보간합니다. 걷기와 달리기, WASD 조작, 외부 동작에는 기존 실시간 물리가 이어집니다. 외부 동작을 위한 NeDO 데이터는 자동 생성되지 않습니다.
- 골격에 IK를 적용한다면 믹서와 `motion.update` 사이에 적용하세요. 큰 자세 변경이나 위치 순간 이동에는 `motion.reset()`을 호출하세요. 기록과 다른 자세에서는 접촉을 별도로 확인해야 합니다.
- 기록만 끄려면 `motion.settings.nedo = false`를 설정하세요. 새 캐릭터로 교체할 때는 `motion.dispose()`를 호출하세요. 딥시크의 프릴과 앞치마는 한 물리망을 공유합니다.

[동작 검수와 파일별 측정값](nedo-checks.json) · [NeDO](https://zhoujingyu.com/nedo/) · [계산에 사용한 three-drape](https://github.com/serdarozturk/three-drape/tree/682ba9aa1f15a6a4fd73a3331c966fac496c8fb4)

네 동작을 시간 순서대로 재생하며 같은 등급의 원래 메시에서 계산한 기준 위치와 비교했습니다. 검수 중 확인한 교차 한 곳은 그록의 스쿼트 138프레임 드레스와 스타킹 사이입니다. 모든 프레임의 관통 여부를 보장하지 않습니다. 시간 측정은 스쿼트 23~200프레임에서 `motion.update()`만 대상으로 했습니다.

## 최종본 연결

딥시크 메이드복과 운동복은 `createMotion(THREE, root, "deepseek")`로 연결합니다. 모듈이 모델에 맞춰 머리카락과 꼬리의 관성을 계산하고, 메이드복에서는 치맛단도 처리합니다.

[정식 3D 모델](../compare/README.md)의 원본과 게임용 GLB를 지원합니다. 스쿼트는 12개 착장 모두에 포함됩니다. 복싱은 뷰어에서 실시간으로 생성합니다.

[비교 뷰어](../compare/README.md)와 [최종 모델 목록](../compare/final-models.json)에 맞춘 모듈은 [motion.mjs](motion.mjs)입니다. 기본복과 운동복의 `rig` 값은 같습니다. 외부 모션에 보조 동작이 없으면 생성할 때 네 번째 인자로 `{ external: true }`를 전달하세요.

```js
import { createMotion, showEquipment } from './motion.mjs'

const motion = createMotion(THREE, gltf.scene, rig)
showEquipment(gltf.scene, clip)

function update(dt) {
  motion.restore()
  mixer.update(dt)
  motion.update(dt)
}
```

`dt`는 초 단위입니다. 지피는 동작 전환 시 `showEquipment`를 다시 호출하세요. 순간 이동 시 `motion.reset()`을 호출하고, 같은 부위에 이전 물리 모듈을 중복 적용하지 마세요.

## 이전 버전

[**반동 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/rebound.html)　·　[점프와 착지 비교](../compare/rebound.mp4)　·　[수직 급정지 측정값](../compare/README.md)　·　[실시간·내장 동작 검사](../compare/rebound-checks.json)

## 쇄골 고정과 하단 반동

게임용 GLB와 `character-physics.mjs`를 함께 교체하고 모델 캐시를 갱신하세요. [모션 플레이](#직접-움직이기)에서 달리다가 점프한 뒤 착지할 때 **P**로 멈춥니다. **F**로 물리를 켜고 끄거나 **마침표**로 한 프레임씩 진행할 수 있습니다.

- 쇄골 쪽은 몸통에 고정하고, 아래쪽으로 갈수록 두 번째 보조 본의 영향이 커집니다. 좌우의 가속도와 몸통 기울기를 읽어 지지부와 하단에 따로 탄성과 감쇠를 적용합니다. 하단은 상위 본의 이동량을 빼고 남은 변위만 받습니다. 지피 자켓 ON과 클로드의 조끼는 복원 속도를 높이고 반동을 줄였습니다.
- 지피 게임용 두 벌에는 원본의 `J_Sec_L_Bust2`와 `J_Sec_R_Bust2`를 복원했습니다. 스킨에서 쓰는 고유 관절은 90개에서 92개가 됐습니다. 자켓 안감이 한 지점에서 앞으로 보이던 문제를 고치기 위해 안감 정점 11개를 최대 1.91 mm 안쪽으로 조정했습니다. 젬은 멜빵과 셔츠 밑선의 가중치가 더 넓은 구간에서 줄어듭니다.
- [반동 조정 당시](https://github.com/totokim222111/ai-character-sheets/commit/70d7c03f224209240d6464440dad88dca6960af1) 10개 GLB의 내장 동작 160개에 상체 보조 본 키를 다시 구웠습니다. 기존 표정, 팔다리, 헤어, 치마 동작 키는 유지했습니다. 실시간 모듈은 렌더 직전 보조 본의 값을 교체하고 다음 프레임에 믹서 입력을 복원합니다.
- `npm test`는 [실제 옷 표면의 변위](braking.mjs)를 30·60·120 Hz에서 검사합니다. 60 Hz의 수직 급정지 시험에서는 중단보다 하단이 2~3프레임 늦게 가장 낮아졌고, 1초 후 하단 변위는 0.01 mm 미만이었습니다. 다른 동작에서도 물리가 작동하려면 모션 믹서와 IK 이후 매 프레임 `update`를 호출하세요.

## 이전 상체 물리 측정

[**이전 상체 물리 조정 영상**](../compare/balance.mp4)　·　[모델별 비교 뷰어와 검사 방법](../compare/README.md)　·　[상의 교차 검사와 반응 측정값](../compare/balance-checks.json)

상의와 안감, 장식의 기본 곡선을 함께 바꾸고 보조 본이 몸통의 기울기와 가속도에 따라 움직이도록 조정했습니다. 바로 선 자세에는 기본 형태에 반영된 중력이 다시 작용하지 않습니다. 외부 모션에 적용할 때도 최신 GLB와 `character-physics.mjs`를 함께 사용하세요.

| 착장 | 30° 기울였을 때 | 수직 이동을 멈춘 뒤 최대 변위 | 최대 변위까지 걸린 시간 |
|---|---:|---:|---:|
| 지피 자켓 OFF | 4.43 mm | 8.82 mm | 5프레임 |
| 지피 자켓 ON | 3.36 mm | 6.57 mm | 4프레임 |
| 젬 | 3.82 mm | 7.65 mm | 5프레임 |
| 클로드 | 3.03 mm | 5.96 mm | 4프레임 |

60 Hz에서 루트를 초속 0.6 m로 20프레임 동안 내린 뒤 정지시켰습니다. 표는 왼쪽 보조 본의 기본 위치에서 잰 거리입니다. 정지 1초 뒤에는 모두 0.1 mm 미만으로 돌아왔습니다.

이전 물리 조정 당시 원본과 게임용을 합친 10개 모델에서 내장 동작 160개를 16,276개 시점에 걸쳐 검사했습니다. 별도로 실시간 이동·방향 전환·급정지·점프를 8,000프레임 검사했습니다. 지정한 상의와 인접 의상 또는 피부 사이에서 양쪽이 모두 불투명한 교차는 검출되지 않았습니다. 지피 게임용 내장 동작에서는 알파 마스크의 투명 영역에 삼각형 교차가 남습니다. 검사는 지정한 영역과 시점에 한정되며 다른 모션, 텍스처 밉 레벨, 렌더러에서는 결과가 달라질 수 있습니다.

## 직접 움직이기

[**모션 플레이 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/physics/play.html)　·　[같은 키 입력으로 네 착장 보기 · 0.5배속 영상](playcheck.mp4)

`play.html`을 저장하고 Chrome이나 Edge에서 여세요. 웹 버전은 캐릭터를 처음 고를 때 GitHub에서 게임용 모델을 받아 옵니다. 지피는 [새 고품질 파일](../chatjip/README.md#현재-권장-파일)(22~24 MiB), 젬은 [v5 고품질](../gemhwang/README.md#현재-권장-파일--v5)(17.4 MiB)을 씁니다. 손가락으로 조작하는 휴대폰과 태블릿에서는 두 캐릭터 모두 중품질(8~9 MiB)을 받습니다. 클로드는 직전 최종본(32.8 MiB)입니다. 웹 서버로 열었다면 주소 뒤에 `?quality=high`나 `?quality=medium`을 붙여 직접 고를 수 있습니다. 인터넷 없이 쓸 수 있는 단일 파일은 이 폴더에서 `npm install` 후 `npm run play:offline`으로 만듭니다. 생성된 `offline/play/play.html`만 옮기면 됩니다.

지피 자켓 ON과 OFF는 [맨손 대기·걷기·달리기](../chatjip/README.md#맨손-대기와-이동)로 시작합니다. 최신 게임용 GLB는 `createRunner(T, id, gltf)`로 바로 사용합니다. `id`는 자켓 ON이 `j`, OFF가 `n`입니다. 이전 게임용 모델에 별도의 이동 GLB를 넘기는 네 번째 인자도 지원합니다.

**지피의 시선**은 [`chatjip-life.mjs`](../chatjip/chatjip-life.mjs)가 맡습니다. 방향 키를 바꾸면 눈이 먼저 새 방향을 보고 고개와 몸이 뒤따릅니다. 멈춰 서서 0.5초쯤 지나면 앞쪽 약 70° 안에 있는 카메라를 바라보므로, 마우스로 돌려 보면 눈과 고개가 따라옵니다. 게임에서는 `runner.state.watch`에 바라볼 `Object3D`나 월드 좌표를 넣으세요. 비워 두면 정면을 봅니다.

**젬의 시선과 표정**은 [`gemhwang-life.mjs`](../gemhwang/game/gemhwang-life.mjs)가 맡습니다. 눈이 고개보다 먼저 움직이는 순서와 `runner.state.watch`의 쓰임은 지피와 같습니다. 가만히 서 있거나 걸을 때와 달릴 때, 점프할 때 표정이 조금씩 달라집니다.

창 동작은 [동작 비교](../compare/README.md)에서 선택하세요.

![클로드를 직접 조종하는 모션 플레이 화면](play.jpg)

![멈춰 서서 카메라를 바라보는 지피 자켓 OFF 새 고품질 모델](play-gaze.jpg)

| 입력 | 동작 |
|---|---|
| 1 / 2 / 3 / 4 | 지피 자켓 ON / 지피 자켓 OFF / 젬 / 클로드 |
| WASD | 카메라 기준으로 걷기. 두 키로 대각선 이동 |
| Shift + 이동 | 달리기. 이동 키를 놓으면 급정지하고 반대 키를 누르면 방향 전환 |
| Space | 제자리 또는 이동 중 점프. 공중에서는 방향 전환과 감속이 제한됨 |
| 마우스 드래그 / 휠 / 오른쪽 드래그 | 회전 / 확대·축소 / 시점 높이. 더블클릭으로 전신 복귀 |
| P / 마침표 | 일시정지·계속 / 정지 중 1프레임 전진 |
| F | 현재 자세에서 물리 효과 표시 전환 |
| H / R | 조작 화면 숨기기·표시 / 출발점과 시점으로 복귀 |

**플리츠와 머리 움직임을 확인할 때** 젬이나 클로드로 Shift와 D를 누른 뒤, 이동 중에 측면 버튼을 누르세요. 카메라를 돌려도 진행 방향은 그대로 유지됩니다. 이동 키 조합을 바꾸면 새 시점이 기준이 됩니다. 0.25배속으로 점프한 다음 착지할 때 P를 누르고, F를 눌러 같은 자세에서 차이를 확인하세요. 상체와 허리를 확대해 놓고도 카메라를 돌릴 수 있습니다.

- [이동 모듈](locomotion.mjs)이 매초 60회 캐릭터별 보폭에 맞춰 걷기와 달리기를 혼합합니다. 도약·착지, 급정지, 다리의 이중 관절 IK와 신발 밑면 접지 보정 후 [물리 모듈](character-physics.mjs)에 최종 자세, 월드 이동, 회전과 이동에 따른 상대풍을 전달합니다. 네 착장 모두 각 게임용 GLB의 내장 모션을 사용합니다.
- F는 의상, 헤어, 상체 탄성 효과를 화면에 표시할지 고릅니다. 꺼도 계산은 계속되므로 정지 상태에서 다시 켜면 같은 순간의 결과가 복원됩니다. 지피는 짧은 머리와 자켓을, 젬과 클로드는 플리츠스커트와 각자 다른 길이의 머리를 확인할 수 있습니다.
- [플레이 검사 기록](play-checks.json)에는 평지에서의 조작과 메시 교차 검사를 담았습니다. 젬 v5는 도약과 달리기에서 스타킹이 치마 허리 안쪽에 닿습니다(교차선 최대 93 mm). 여덟 방향에서 그려 본 화면에서는 치마 밖으로 비치지 않았습니다. 일부 빠른 동작 전환에서는 발이 밀릴 수 있습니다. 테스트 공간은 반경 34m의 평지이며 경사면, 계단, 장애물은 포함하지 않습니다.
- `npm test`로 모델 10개의 물리와 게임용 네 착장의 조작, 지피와 젬 v5의 고품질·중품질 6개의 조작과 시선을 검사합니다. `npm run test:refined`는 지피의 [원본·고품질·중품질](../chatjip/README.md#현재-권장-파일) 파일 6개에서 전 동작을 물리와 시선 모듈을 함께 켜고 검사합니다. `npm run play`는 배포용 `play.html`을 다시 만듭니다.

## 실시간 물리 비교

[**실시간 비교 뷰어 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/physics/index.html)　·　[비교 영상](physics.mp4)　·　[게임 모듈](character-physics.mjs)　·　[초기 물리 검사 수치](checks.json)

[지피 자켓 ON·OFF, 젬, 클로드의 GLB](../compare/README.md)에 공통으로 사용합니다. 비교 뷰어는 지피의 새 원본과 고품질, 젬 v5의 원본·카툰·고품질 파일을 불러옵니다. 아래 그림은 젬 v5가 나오기 전에 찍었습니다. GLB에는 내장 모션의 키프레임이 들어 있습니다. 게임에서 외부 모션과 IK에 실시간으로 반응하려면 아래 모듈을 렌더 루프에 연결하세요.

![젬이 같은 외부 조깅 동작을 재생하는 화면. 왼쪽은 물리 OFF, 오른쪽은 실시간 물리입니다.](example.jpg)

## 바로 확인하기

`index.html`을 내려받아 Chrome 또는 Edge로 열면 모델과 예제 모션을 GitHub에서 불러옵니다.

1. **외부 · 조깅**과 **외부 · 전력 질주**에는 원래 치마, 머리카락, 상체 탄성 동작이 없습니다. 왼쪽은 신체 모션만 재생하고 오른쪽은 같은 자세에 물리를 적용합니다. 내장 모션을 고르면 왼쪽은 원래 키프레임을 재생합니다.
2. **직접 조작**에서 좌우 무릎을 번갈아 올리고 몸을 돌리거나 점프하세요. 몸을 멈췄을 때 밑단과 머리 끝이 잦아드는 과정을 볼 수 있습니다. 플리츠 또는 자켓, 헤어, 상체 탄성은 따로 끌 수 있습니다.
3. **모션 열기**로 같은 골격을 가진 GLB를 기기에서 열 수 있습니다. 파일은 업로드하지 않습니다. 모션에는 `J_Bip_C_Hips`와 다리 관절의 회전이 있어야 합니다. 다른 본 이름, 축, 계층을 사용하는 모션은 먼저 이 캐릭터의 골격에 맞추세요. 무기 동작이 없는 외부 모션에서는 뷰어가 지피의 창을 숨깁니다.

## 게임에 연결하기

Three.js 0.187.0에서 검사했습니다. 게임에는 [character-physics.mjs](character-physics.mjs)와 기존 GLB가 필요합니다. 새 시뮬레이션을 캐릭터 인스턴스마다 하나씩 만들고 **첫 모션을 재생하기 전 기본 자세**에서 초기화하세요. 로더 설정은 [뷰어 소스](viewer.js)를 참고하세요. 지피 게임용은 Meshopt와 KTX2 디코더가 필요합니다.

```js
import * as THREE from 'three'
import { createCharacterPhysics } from './character-physics.mjs'

export function createActor(gltf) {
  const root = gltf.scene
  const mixer = new THREE.AnimationMixer(root)
  const physics = createCharacterPhysics(THREE, root)
  const wind = new THREE.Vector3()

  return {
    root, mixer, physics, wind,
    frame(dt, applyIK) {
      physics.restore()
      mixer.update(dt)
      applyIK?.(root)
      physics.update(dt, wind)
    },
    dispose() {
      physics.dispose()
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
    }
  }
}
```

`dt`는 초 단위입니다. 매 프레임 `actor.frame(dt, applyIK)`를 호출한 다음 장면을 렌더링하세요. 월드 이동과 회전도 물리를 계산하기 전에 적용합니다. 상위 그룹을 포함해 양의 균일 배율을 사용하세요.

- `restore()`는 직전 프레임에서 물리가 변경한 값만 되돌립니다. 믹서 평가와 IK 후 `update()`가 현재 자세를 읽고 담당 본과 주름 가중치를 교체합니다. 클립 혼합도 같은 순서입니다. 기존 `createClaudeRig` 등 같은 본을 쓰는 별도 스프링과 동시에 사용하지 마세요.
- 캐릭터를 순간이동하거나 재생 위치를 바꿀 때는 `physics.reset()` 후 새 자세를 평가하세요. 큰 위치 변화와 0.125초를 넘는 프레임 간격은 자동으로 초기화합니다.
- `physics.settings.hair`, `.skirt`, `.bust`, `.jacket`으로 기능을 전환합니다. 해당 기능을 끄면 그 부위에 믹서의 원래 값이 남습니다. `hairGain`, `bustGain`, `hemGain`은 관성 반응 배율이고 기본은 1입니다. `clearance`는 허벅지 충돌 반경에 더하는 미터 단위 값입니다. `actor.wind.set(4, 0, -1)`처럼 월드 방향과 세기를 줍니다.
- 게임에서 자체적으로 무릎·팔꿈치 보조 본을 제어한다면 `physics.settings.jointFallback = false`로 자동 보완을 끌 수 있습니다.

### 다른 동작 불러오기

이미 캐릭터에 맞춰진 클립은 기존 믹서로 재생하면 됩니다. [body-motion.mjs](body-motion.mjs)는 같은 `J_Bip` 계열의 다른 캐릭터에서 골반 이동과 관절 회전을 가져오는 선택 기능입니다. 두 모델 모두 기본 자세에서 호출합니다. 예제는 저장소의 [지피 v2r 달리기](../motions/dots-verified/chatjip-v2r-run.glb)를 사용합니다.

```js
import { bodyMotion } from './body-motion.mjs'

const actor = createActor(gltf)
const source = await loader.loadAsync('chatjip-v2r-run.glb')
const clip = bodyMotion(THREE, source.animations[0], source.scene, actor.root)
actor.mixer.clipAction(clip).play()
```

## 물리 범위와 검증

- 젬과 클로드는 허벅지 두 개의 방향과 굵기에 맞춰 둘레 24구간, 높이 4단의 치마 본을 이동하고 회전합니다. 인접 구간의 장력과 감쇠, 골반 가속도, 중력과 바람을 계산하고 네 영역의 플리츠 모프를 구동합니다.
- 허벅지, 무릎, 팔꿈치의 보조 본은 외부 모션에 키가 없을 때 관절 회전을 나눠 받습니다. 젬 v5에 있는 위팔 보조 본(`J_Adj_*_UpperArmFan33/67`)도 같은 방식으로 계산합니다. 젬 v5는 `node test-gemhwang-v5.mjs`로 따로 검사합니다.
- 지피의 단발과 자켓, 젬의 양 갈래와 앞머리, 클로드의 긴 머리와 얼굴 옆 가닥에는 서로 다른 복원 속도를 사용합니다. 긴 가닥은 몸통과 팔을 근사한 충돌체를 사용합니다. 상체 탄성은 몸통의 여러 지점에서 가속도를 구해 의상과 연결된 보조 본에 전달합니다.
- 초기 실시간 물리 버전의 WebGL 뷰어에서 모델 10개의 내장 모션 160개와 외부 모션 3개씩을 각각 세 시점에서 확인했습니다. [검사 JSON](checks.json)의 `contacts`는 클로드·젬 게임용 내장 동작 전부와 외부 조깅·전력질주를 약 60Hz로 표본화한 결과입니다. 4,478개 시점에서 치마와 스타킹·속안감의 삼각형 교차선은 검출되지 않았습니다. 루프 끝 중복 프레임은 제외했습니다.
- `bodyTests`는 30·60·120Hz 순서로 수집한 외부 조깅의 왼쪽 상체 보조 본 이동량 RMS(mm)입니다. `timing`은 로컬 Node.js에서 캐릭터 1명의 `update()` 호출을 잰 시간입니다. 믹서, GPU 렌더링과 실기기 성능은 포함하지 않습니다.
- 본과 단순화한 충돌체를 사용하는 실시간 근사입니다. 천의 모든 삼각형 사이의 충돌, 머리카락끼리의 충돌, 주변 지형·가구·무기, 모든 체형과 임의의 고난도 자세까지 보장하지 않습니다. 원본의 일부 겉감·안감 및 소매·조끼 겹침도 남을 수 있습니다.

## 다시 실행하기

전체 모델 저장소를 받은 후 이 폴더에서 `npm install`, `npm test`, `npm run build`를 실행하면 수치 회귀 검사와 HTML 빌드가 가능합니다. 테스트는 텍스처를 생략한 실제 모델과 외부 모션으로 별도 본 입력, 30·60·120Hz, 감쇠, 순간이동, 원래 포즈 복구를 검사합니다. 브라우저와 삼각형 교차 수치는 별도 검수 기록입니다. `npm run offline`은 `offline/physics.html`과 함께 사용할 `offline/data/`를 생성합니다.

[공용 모션 출처](../motions/dots-verified/README.md) · [Three.js와 meshoptimizer](../compare/MIT.txt) · [KTX](../compare/KTX-LICENSES.txt) · [Basis Universal](../compare/APACHE-2.0.txt)
