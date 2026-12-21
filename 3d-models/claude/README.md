# 클로드짱 · Claude

## 현재 권장 파일

[고해상도 PBR](original/claude-pbr-final.glb)　·　[카툰](original/claude-toon-final.glb)　·　[PC 게임용](game/claude-game-final.glb)　·　[전후 비교와 검수 결과](../compare/README.md)

v3의 안경과 머리 장식, 18개 동작과 표정 키를 유지했습니다. 눈을 감을 때 드러나는 흰자, 소매와 조끼의 접점, 긴 머리와 치맛단이 멈출 때의 움직임을 다듬었습니다.

## v3 제작 기록

아래 뷰어와 수치는 v3 기준입니다. 이전 판(Dots Polished)은 비교용으로 [`v2/`](v2/README.md)에 그대로 두었습니다.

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

[Three.js 보조 모듈](game/claude-runtime.js)은 바람, 시선, 표정 조작을 더합니다. 쓰는 법은 v2와 같고, v3에서는 시선에 맞춰 눈꺼풀도 움직입니다. v3 GLB에는 이 폴더의 모듈을 쓰세요.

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

Use [the final edition based on v3](../compare/README.md). The earlier v2 (Dots Polished) is kept in [`v2/`](v2/README.md) for comparison. The dressed character uses the Claude v1 facial reference and v2 wardrobe. v3 replaces the crown, fringe, braids and ribbons, reseats the eyes, lashes and glasses, adds `lookUp` / `lookDown` lid shapes, and slims the sleeves and waist. The skeleton, 18 embedded animations and body shape keys are carried over from v2.

Motion sources include original acting, [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) and [Carnegie Mellon Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). Individual clip sources are listed in the manifest. Only retargeted character animation is included.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
