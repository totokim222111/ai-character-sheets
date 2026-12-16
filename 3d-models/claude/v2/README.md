# 클로드짱 v2 · Claude (Dots Polished)

> 비교용으로 보존한 이전 판입니다. 최신본은 [v3](../README.md)입니다.

[3D 뷰어 다운로드](review.html)　 [15초 동작 비교 영상](previews/claude-15s.mp4)　 [뒷머리 동작 비교](previews/claude-hair-motion.mp4)　 [제작 스킬](../../skills_astra/README.md)

GitHub에서는 `review.html`을 열고 **Download raw file**로 저장한 뒤 Chrome 또는 Edge에서 엽니다. 모델, 재질과 코드가 파일 하나에 들어 있어 로컬 서버나 인터넷 연결이 필요 없습니다. WebGL 2를 사용합니다.

- 드래그로 위아래와 좌우를 돌리고, 휠이나 두 손가락으로 확대합니다. 좌하단에서 정면 복귀, 자동 회전, PNG 저장을 할 수 있습니다.
- **동작**에서 클립을 바꾸고 재생 막대를 움직입니다. **표정**에서는 연기와 수동 표정 중 하나를 고를 수 있습니다. **체형**에서는 옷과 함께 변형합니다.
- 같은 자세에서 PBR과 카툰을 전환할 수 있습니다. 뷰어와 비교 영상은 게임용 메시를 사용합니다. 카툰 선은 근접 촬영을 위해 헤어 부분을 얇게 조정했습니다. 고해상도 GLB는 아래에 따로 있습니다.
- 데스크톱 환경을 기준으로 제작했습니다. 좁은 화면에서는 하단 조작 영역을 위아래로 스크롤할 수 있습니다.

[게임용 GLB](game/claude-game_dots_polished.glb)　 [고해상도 PBR](original/claude-pbr_dots_polished.glb)　 [카툰 GLB](original/claude-toon_dots_polished.glb)　 [동작과 본 목록](manifest.json)

![클로드짱 정면과 옆모습](previews/claude-portrait.png)

v1 원화의 얼굴과 가느다란 금테 안경, v2의 긴 분홍빛 머리와 의상을 조합했습니다. 가벼운 장식 일부는 단순화했습니다. 얼굴 단독과 얼굴·머리 통합 모델은 각각 원화에서 만든 네 방향 이미지를 Tripo에 넣어 얻었습니다. 통합본의 얼굴 윤곽과 색을 움직이는 얼굴에 옮겼고, 홍채와 각막, 속눈썹, 눈썹과 입 안은 분리했습니다.

| 파일 | 용도 | 삼각형 | 용량 |
|---|---|---:|---:|
| [Game](game/claude-game_dots_polished.glb) | PC 게임과 WebGL. 얼굴과 치마, 다리의 변형 표면 유지 | 131,302 | 29.7 MiB |
| [PBR](original/claude-pbr_dots_polished.glb) | 근접 촬영과 편집. 4K 헤어·의상 텍스처 | 274,622 | 66.6 MiB |
| [Toon](original/claude-toon_dots_polished.glb) | 정점 색상 명암과 스킨에 붙는 외곽선. KHR_materials_unlit 지원 뷰어 권장 | 504,084 | 48.3 MiB |

정면은 +Z, 위는 +Y, 1단위는 1m입니다. 기준 자세의 신발 밑창에서 머리카락까지 178.78cm입니다. 지피짱 v1 자켓 마감본보다 5.00cm 큽니다. 카툰판의 선 두께는 측정에서 제외했습니다. 세 파일 모두 착의 모델이며 옷 속 전신 소체는 들어 있지 않습니다.

![앞, 사선, 옆, 뒤](previews/pbr-turnaround.png)

## 동작 재생

세 파일에 같은 스켈레톤과 동작 18개, 얼굴 키 27개가 들어 있습니다. 별도 모션 파일이나 네트워크 연결 없이 재생합니다. 먼저 `folio`로 책을 든 모습을, `distance`로 15초간의 달리기와 도약, 착지, 감속을 볼 수 있습니다.

| 분류 | 클립 이름 |
|---|---|
| 인물 연기 | `folio` 책을 안고 · `idle` 대기 · `talk` 대화 · `nod` 끄덕임 · `interact` 손 내밀기 |
| 이동 | `walk` 걷기 · `run` 달리기 · `sprint` 전력 질주 · `leap` 달리며 점프 · `distance` 가속과 감속 |
| 낮은 자세 | `crouch` 몸 낮추기 · `low` 낮게 걷기 |
| 의자 | `sitdown` 앉기 · `sit` 앉은 대기 · `seattalk` 앉은 대화 · `standup` 일어서기 |
| 기타 | `dance` 춤 · `cast` 마법 대기 |

- 재생기는 `animations[].extras.loop`와 길이 정보를 사용할 수 있습니다. 의자 좌면은 높이 약 0.51m, 중심 Z는 약 −0.28m입니다. 의자 메시가 필요한 경우 장면에 배치합니다.
- 기본은 제자리 모션입니다. 이동이 필요하면 [paths.json](game/paths.json)의 `run`, `leap`, `distance`에 대해 재생 시간 × fps로 인접 xyz를 선형 보간하고 캐릭터 부모의 로컬 이동에 한 번만 더합니다. `distance`의 전진 거리는 35.013m입니다. 점프 높이는 본에 이미 반영돼 있습니다.
- `Folio`는 허리 본에 붙는 책입니다. `folio`에서만 scale이 1로 열립니다. 엔진이 0 스케일 트랙을 제거하면 동작 이름에 맞춰 직접 표시합니다. 안경은 `glasses` 그룹에서 끌 수 있습니다.
- `Face`의 감정 5종, 눈 감기 3종, 발음 5종, 눈썹·눈매 8종, 입 6종을 편집할 수 있습니다. 시선은 `J_Adj_L_FaceEye`와 `J_Adj_R_FaceEye`입니다. 애니메이션의 표정 곡선과 직접 조작이 겹칠 때는 믹서 평가 뒤에 적용합니다.
- 체형은 [manifest.json](manifest.json)의 `bodyKeys`를 따라 같은 이름의 키를 모든 해당 메시에서 동시에 조절합니다. 반대 방향인 `waistIn`과 `waistOut`은 한 번에 하나만 사용합니다.
- 카툰은 베이크한 명암을 유지합니다. `Ink`로 시작하는 재질은 뒤집은 외곽선 전용이므로 물리용 표면과 그림자 캐스터에서 제외합니다.

![카툰판](previews/toon-turnaround.png)

## 동작과 물리의 범위

뒷머리는 뒤통수에서 옷깃과 등으로 이어지도록 곡선과 본 가중치를 조정했습니다. 팔꿈치가 뒤로 올라올 때 소매 근처의 가닥은 움직임을 줄이고, 끝부분은 바람에 따라 더 움직입니다. 아래는 목 뒤를 보정하기 전과 후의 같은 자세입니다.

![왼쪽은 이전판, 오른쪽은 현재판](previews/nape.png)

[뒷머리 비교 영상](previews/claude-hair-motion.mp4)의 왼쪽은 일곱 묶음으로 나눈 이전판, 오른쪽은 이번 판입니다. 원래 보이던 웨이브의 골과 굽이를 따라 21개의 큰 컬과 20개의 안쪽 컬·잔가닥을 만들었습니다. 뿌리와 위쪽 움직임은 공유하고, 아래로 갈수록 각 묶음의 움직임이 달라집니다. 주변 잔가닥은 해당 컬의 움직임을 따릅니다. 각 컬 사이의 겹침은 허용합니다.

게임용 파일의 `Hair lining` 노드에 있는 `extras.rearCurls`에는 각 가닥의 이름, 정점 범위와 끝을 구동하는 관절 이름이 있습니다. `Sway_Hair_*_3`, `Sway_Hair_*_4`, `Sway_Hair_*_end`는 각각 웨이브의 끝부분을 구동합니다. 엔진 임포트 때 끝 본을 유지하세요.

`Lining`은 옆폭이 좁고 다리 둘레가 사선으로 올라가는 살구색 실크 팬티입니다. 스타킹을 통해 보이는 부분은 기존 갈색 스타킹의 색과 실크의 색을 선형 공간에서 합성했습니다. 봉제선의 대비와 광택도 낮췄습니다. PBR·게임용은 실크와 겉감의 거칠기를 따로 저장합니다. [같은 조명의 원단 비교](previews/silk.png)는 왼쪽부터 실크 단독, 이전 합성, 수정 합성 순서입니다. 의상을 교체할 때는 `Lining`과 함께 `stockings`의 두 번째 재질도 교체합니다. 안쪽 메시만 숨기면 겉면의 무늬는 남습니다.

253개 관절에 팔·손가락, 안구, 치마 24열 × 4단, 조끼 밑단, 머리 가닥과 리본·귀걸이가 포함됩니다. 기본 18개 동작에는 미리 계산한 관성과 충돌 보정이 본 키로 들어 있습니다. 기본 체형에서 검수한 동작입니다. 다른 캐릭터의 하체 키만 덮어쓰거나 큰 체형 변경을 적용하면 옷과 머리의 접촉을 다시 계산해야 합니다.

[Three.js 보조 모듈](game/claude-runtime.js)은 게임용 GLB를 불러온 뒤 돌풍과 시선·표정 조작을 더합니다. 바람은 −1에서 1까지이며 0이면 기본 애니메이션을 유지합니다. 팔과 손, 다리와 몸통 주변의 움직임을 제한하고 크게 숙일 때는 바람을 줄입니다. 임의의 새 모션에 전신 천 시뮬레이션을 자동으로 붙이지는 않습니다.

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

- 각 GLB의 Khronos glTF Validator 오류 0개, 경고 0개. [형식·정점·본·채널 요약](manifest.json)에 해시와 수치를 기록했습니다.
- [PBR](qa/pbr.json)과 [게임용](qa/game.json) 각각 18클립의 2,210개 키 시점 및 그 사이를 포함해 4,402개 자세를 검사했습니다. 속옷과 스타킹을 포함한 지정된 분리 표면 쌍에서 삼각형 교차 검출 0건입니다. 눈을 완전히 감았을 때 정면 투영에서 남은 홍채 픽셀은 0입니다.
- 턴어라운드와 동작 예시는 게임용 모델을 리뷰어에서 촬영했습니다. 편집용 고해상도판과 토폴로지 및 외곽선 두께가 다릅니다.
- 카툰은 선을 그리는 겉껍질을 제외한 40개 표면의 정점 위치, 인덱스, 웨이트와 변형 키, 본 및 애니메이션 샘플이 PBR과 동일함을 확인했습니다.
- [게임용 바람 검사](qa/wind.json)는 실제 Three.js 믹서 뒤에 보조 모듈을 적용해 좌우 강풍 각 2,210개 시점을 검사했습니다. 선택한 표면 쌍의 교차 검출 0건입니다. 검사는 이음새, 모든 자기 교차, 임의의 보간·체형·혼합 동작 전체를 포함하지 않습니다.
- [책을 든 모습](previews/folio.png) · [표정 근접](previews/portrait.png) · [동작 예시](previews/pbr-motion.png) · [카툰 얼굴](previews/toon-portrait.png)

## Sources

The dressed character uses the Claude v1 facial reference and v2 wardrobe. All three GLBs share the same 18 embedded animations. Start with the desktop game build, or use the full PBR and cel editions for close-ups.

Motion sources include original acting, [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) and [Carnegie Mellon Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). Individual clip sources are listed in the manifest. Only retargeted character animation is included.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
