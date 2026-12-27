# 지피짱 3D 모델

[최종본 비교 · 직접 조작](../compare/README.md)　·　[운동복](workout/README.md)

## 현재 권장 파일

| 등급 | 자켓 ON | 자켓 OFF | 삼각형 ON / OFF | 텍스처 | 동작 |
|---|---|---|---|---|---|
| **원본** 렌더링·편집용 | [PBR, 45.2 MiB](original/chatjip-jacket-refined.glb) | [PBR, 33.2 MiB](original/chatjip-no-jacket-refined.glb) | 143,072 / 93,998 | 부위별, 최대 4096 | 4개 |
| **고품질** PC·콘솔 게임용 | [게임용, 30.5 MiB](game/chatjip-game-jacket-high.glb) | [게임용, 29.2 MiB](game/chatjip-game-no-jacket-high.glb) | 86,059 / 76,436 | 4096 아틀라스, OFF 상의 별도 | 36개 |
| **중품질** 이전판 | [게임용, 9.0 MiB](game/chatjip-game-jacket-medium.glb) | [게임용, 8.1 MiB](game/chatjip-game-no-jacket-medium.glb) | 54,350 / 47,419 | 2048 한 장 | 35개 |

자켓 OFF 원본과 고품질 게임용은 [Google GNM](https://github.com/google/GNM)의 상체 메시를 체형에 맞게 편집해 의상과 리그를 다시 연결했습니다. [GNM 라이선스](GNM-LICENSE.txt)　·　[최신 비교 뷰어](../compare/README.md)

삼각형 수에는 게임용 두 등급의 창과 물약병(1,444개)이 들어 있습니다. 더 가벼운 파일이 필요하면 [이전 최종본](#이전-최종본)의 게임용(3 MiB대)을 쓰세요.

![원본, 고품질, 중품질 비교](refined-tiers.jpg)

### 이전판 작업 기록

![같은 동작 시점, 카메라, 조명으로 비교한 수정 전과 후](refined-before-after.jpg)

- **어깨와 겨드랑이**: 어깨 보조 본 4개를 더하고 가중치를 다시 계산했습니다. 팔을 들거나 뒤로 저을 때 겨드랑이와 가슴 옆 피부가 찢기듯 접히지 않습니다. 자켓 소매 밑도 여러 자세에서 펴지도록 고쳤습니다.
- **달리기와 걷기**: 위팔이 몸에서 벌어지는 각도를 평균으로 달리기 40°에서 31°, 걷기 31°에서 17°로 줄였습니다. 팔꿈치가 옆으로 뜨지 않고 앞뒤로 흔들립니다.
- **옷과 몸 사이**: 상의 가장자리가 가슴 크기 조절과 흔들림을 피부와 똑같이 따라갑니다. 반바지 위로 살이나 상의가 뚫고 나온 면적은 이전의 6%(자켓 ON), 14%(자켓 OFF)로 줄었습니다. 자켓 옆선의 검은 금과 장갑의 흰 얼룩도 없앴습니다.
- **눈과 표정**: 아래의 시선 모듈을 더하고 표정 10종과 홍조, 눈 깜빡임, 입 모양을 다시 만들었습니다. 동작마다 어울리는 표정과 눈 깜빡임도 넣었습니다.

관통 면적은 바닥에 눕거나 구르는 동작 4개를 뺀 31개 동작을 4방향에서 렌더링해, 옷보다 0.6mm 이상 앞에 나온 안쪽 면의 픽셀 비율로 쟀습니다. 이전 최종본의 원본 메시와 이번 원본 메시를 같은 조건으로 비교한 값입니다. 옷 가장자리처럼 원래 피부가 이어지는 자리도 세므로 0이 되지는 않습니다. 물리와 시선을 함께 켠 재생 검사는 [`physics/test-refined.mjs`](../physics/test-refined.mjs)로 다시 실행할 수 있습니다.

[**이전 최종본과 나란히 보는 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/index.html)　·　[**WASD로 직접 움직이기 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/physics/play.html)　·　[조작법](../physics/README.md#직접-움직이기)

### 시선과 표정

![시선 목표를 옮겼을 때의 눈과 고개, 그리고 표정](refined-gaze.jpg)

[`chatjip-life.mjs`](chatjip-life.mjs)를 연결하면 눈이 먼저 목표를 보고 목과 고개가 뒤따릅니다. 목표를 주지 않으면 가는 방향을 봅니다. 눈 깜빡임, 표정 전환, 말할 때의 입 모양도 맡습니다. 위 세 등급에서 모두 동작하고 three.js 0.187.0에서 검사했습니다.

```js
import * as THREE from 'three'
import { createChatjipLife } from './chatjip-life.mjs'
import { createCharacterPhysics } from '../physics/character-physics.mjs'

// 불러온 직후, 첫 동작을 재생하기 전에 만듭니다.
const life = createChatjipLife(THREE, gltf.scene)
const physics = createCharacterPhysics(THREE, gltf.scene)

function frame(dt) {
  physics.restore()
  life.restore()
  mixer.update(dt)
  life.update(dt, { target })   // target은 월드 좌표나 Object3D. 빼면 진행 방향을 봅니다.
  physics.update(dt)
}

life.setMood('joy')              // 'neutral'로 되돌립니다.
```

- 표정 이름: `joy` `fun` `angry` `sorrow` `surprised` `think` `shy` `effort` `pain` `talk` `blush`
- 말하기: `life.update(dt, { speech: 0.8 })`처럼 0에서 1 사이의 음량을 넘깁니다.
- 어깨 보조 본은 내장 동작에 이미 구워져 있습니다. 외부 동작이나 IK를 쓸 때는 이 모듈이 대신 계산하므로 반드시 연결하세요.
- 체형 슬라이더는 고품질에 7개(`bust_small` `bust_large` `thick_thigh` `thick_calf` `thick_arm` `thick_waist` `thick_hips`), 중품질에 가슴 크기 2개가 있습니다. 원본에는 이 7개와 길이 슬라이더 5개(`len_*`)가 있습니다.
- 이전 원본에서 `target_5`처럼 번호로만 보이던 얼굴 셰이프 키에 `surprised`, `brow_joy` 같은 이름을 붙였습니다.
- 게임용은 `MeshoptDecoder`와 `KTX2Loader`가 필요합니다. 동작 이름은 이전 게임용과 같습니다.

## 이전 최종본

| 착장 | 고해상도 원본 · 3동작 | 모바일 게임용 · 35동작 |
|---|---|---|
| 자켓 ON | [PBR](original/chatjip-jacket-final.glb) | [게임용](game/chatjip-game-jacket-final.glb) |
| 자켓 OFF | [PBR](original/chatjip-no-jacket-final.glb) | [게임용](game/chatjip-game-no-jacket-final.glb) |

[비교 뷰어](../compare/README.md#같은-시점으로-비교하기)의 왼쪽(이전)에 나오는 파일입니다. 아래 두 절의 그림과 검사 기록도 이 파일에서 만들었습니다.

## 맨손 대기와 이동

![맨손 대기. 자켓 OFF 정면과 후면, 자켓 ON 사선](stance.png)

자켓 ON과 OFF 모두 양팔을 내리고 한쪽 다리에 체중을 실어 섭니다. 2.5초 동안 가볍게 호흡하고 발은 제자리에 둡니다. 자켓을 입으면 오른팔을 조금 앞으로 옮겨 소매가 옷자락에 걸리지 않게 했습니다.

| 동작 | 게임용 클립 | 고해상도 원본 클립 |
|---|---|---|
| 맨손 대기 | `idle` | `ChatjipV1_Idle_Loop` |
| 맨손 걷기 | `walk` | `ChatjipV1_Walk_Loop` |
| 맨손 달리기 | `run` | `ChatjipV1_Run_Loop` |
| 창 대기와 걷기 | `spear_idle`, `spear_walk` | 없음 |

게임용의 첫 세 동작은 맨손입니다. **기존에 창을 든 `idle`과 `walk`를 사용한 게임은 `spear_idle`과 `spear_walk`로 호출 이름을 바꾸세요.** 나머지 창 동작 30개의 이름과 기존 32개 동작의 관절·창 궤적은 유지했습니다. 번호로 동작을 찾는 코드는 앞에 세 동작이 추가됐으므로 이름으로 선택하는 편이 안전합니다. 소품은 로드 시 숨겨져 있고, 창 동작을 재생하면 창이 나타납니다. 물약병은 `drink`에서만 보입니다.

[비교 뷰어](../compare/README.md)에서 **대기 · 맨손**과 **창 · 대기**를 바꿔 볼 수 있습니다. [WASD 플레이](../physics/README.md#직접-움직이기)는 맨손으로 이동합니다.

[검사 기록](stance-checks.json)에서 네 파일의 기본 대기를 60 Hz로 각각 150프레임 검사했습니다. 손·소매 끝과 허리·허벅지 주변의 지정된 삼각형 사이에서 교차가 검출되지 않았습니다. 검사는 해당 대기 동작과 지정 부위에 한정됩니다.

## 지피 상의 수정 전후

[**지피 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/fit.html)　·　[WASD 플레이](../physics/README.md)　·　[검사 범위와 결과](fit-checks.json)

![같은 자세와 조명에서 본 게임용 자켓 OFF. 왼쪽은 수정 전, 오른쪽은 수정 후](fit.jpg)

상의 양옆이 겨드랑이 아래에서 꺾이던 부분을 펴고, 팔을 들어 올릴 때 원단과 안쪽 면이 함께 따라가도록 조정했습니다. 얼굴과 의상 무늬, 본 계층, 애니메이션 트랙은 유지했습니다.

비교 파일을 저장해 Chrome이나 Edge에서 열면 왼쪽에 [직전 플레이 버전](https://github.com/totokim222111/ai-character-sheets/tree/9cc7799752c63444a8ac029b1b072d2aa5d5221a/3d-models/chatjip), 오른쪽에 현재 모델이 표시됩니다. 웹 버전은 GitHub에서 모델을 받아 옵니다. 자켓 OFF의 맨손 대기 자세로 시작합니다. 드래그로 회전하고 휠로 확대하세요. **클레이**를 누르면 재질을 걷어 내고 곡면을 볼 수 있습니다. 실시간 물리와 점프는 WASD 플레이에서 확인하세요.

- 자켓 ON과 OFF의 고해상도 원본 및 게임용을 각각 800프레임씩 검사했습니다. 걷기, 달리기, 급정지, 방향 전환, 점프와 착지 중 검사한 상의와 주변 면 사이에서 교차가 검출되지 않았습니다.
- 내장 동작은 60Hz로 검사했습니다. 게임용에는 투명하게 잘라 낸 천의 삼각형이 다른 면에 닿는 구간이 있습니다. 두 표면에 모두 불투명도가 0.5 이상인 교차 지점은 표본에서 검출되지 않았습니다. 외부 동작을 추가하거나 알파 처리 방식을 바꾸면 해당 조건에서 다시 확인하세요.

[이전 최종본과 나란히 보기 · 검수 결과](../compare/README.md)

v1의 인상을 유지하면서 눈매, 앞머리, 팔꿈치, 옷의 경계와 움직임을 다듬었습니다. 게임용은 13개 공격과 5개 추가 동작에서 창의 궤적을 조정했습니다. 창을 별도의 공격 판정에 연결할 때 [동작별 변경값](../compare/checks.json)을 확인하세요. 아래에는 이전 파일의 사양과 제작 기록이 이어집니다.

## 이전 버전

지피짱의 v1 디자인을 3D로 만든 모델입니다. 자켓을 입은 버전과 벗은 버전이 있고, 각각 **원본**(고품질)과 **게임용**(휴대폰 웹게임에 맞게 줄인 것)이 있습니다. 게임용은 웹 액션 게임 [gp-sample-game](https://github.com/totokim222111/gp-sample-game)([플레이](https://testlancegame.pages.dev))에서 사용하는 경량 규격입니다. 이 브랜치의 수정본은 웹게임 배포본을 변경하지 않습니다.

아래는 [v2 디자인 시트](../../characters/chatjip/sheet-illustration.png)의 외형을 적용한 일러스트입니다. 실제 3D 렌더는 [v1 미리보기](https://github.com/totokim222111/ai-character-sheets/tree/24f4b556e2d60c6a94a64052304325ca33bc5231/3d-models/chatjip/previews)에서 볼 수 있습니다.

| 원본 포즈 일러스트 | 게임용 포즈 일러스트 |
|---|---|
| ![원본 앞·옆·뒤](previews/original-turnaround.png) | ![게임용 앞·옆·뒤](previews/game-turnaround.png) |

## 디자인 비교

| 버전 | 폴더 | 상태 |
|---|---|---|
| **v1** | [`original/`](original), [`game/`](game) | 최종본에 사용한 디자인 |
| v2 | [`v2/`](v2) | 실험판(권장하지 않음). v2 디자인 시트로 처음부터 다시 만든 모델 |
| v2r | [`v2r/`](v2r) | 실험판(권장하지 않음). v2의 몸·얼굴에 머리카락과 의상만 다시 생성한 모델 |

- **v1**이 가장 예쁘고, 체형과 얼굴이 가장 잘 어울립니다.
- **v2**는 그림(디자인 시트)은 더 예쁘지만 3D로 만들면 눈이 너무 크고 어깨가 넓게 나오고 의상 디테일이 떨어졌습니다. 그림으로 예쁜 것과 3D로 예쁜 것이 달랐습니다.
- **v2r**은 v2 모델을 찍은 그림을 이미지 생성 모델에 넣어 도면을 다시 그리고, 그 도면으로 머리카락·자켓·반바지·부츠·파우치만 다시 생성한 것입니다. 의상 디테일은 올랐지만 얼굴과 체형은 v2와 같습니다.
- 만든 절차와 시행착오는 [Fable 3D 스킬](../skills_fable/README.md)에 있습니다. 스킬의 기준 절차도 v1입니다.

실험판의 실제 3D 렌더입니다.

| v1(왼쪽)과 v2 | v1(왼쪽)과 v2r |
|---|---|
| ![v1과 v2](previews/v1-vs-v2.jpg) | ![v1과 v2r](previews/v1-vs-v2r.jpg) |

| v2: 자켓 입음(앞·옆·뒤), 자켓 벗음 | v2r: 자켓 입음(앞·옆·뒤), 자켓 벗음 |
|---|---|
| ![v2](previews/v2-turnaround.jpg) | ![v2r](previews/v2r-turnaround.jpg) |

## 이전 파일

| 파일 | 옷 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/chatjip-jacket.glb` | 자켓 입음 | 111,723 | 39.9 MiB | PBR 재질, 뼈 84개(스킨), 모프 최대 57개(얼굴 표정·체형 슬라이더), 애니메이션 없음 |
| `original/chatjip-no-jacket.glb` | 자켓 벗음 | 92,763 | 30.0 MiB | 위와 같음 |
| `game/chatjip-game-jacket.glb` | 자켓 입음 | 25,933 | 2.1 MiB | 창·물약병 포함, 뼈 83개, 동작 32개(대기·이동·공격·피격 등) |
| `game/chatjip-game-no-jacket.glb` | 자켓 벗음 | 31,445 | 2.0 MiB | 위와 같음 |
| `v2/chatjip-v2-jacket.glb` | 자켓 입음 | 138,849 | 43.1 MiB | **실험판.** PBR 재질, 뼈 112개(머리카락·자켓·케이블 흔들림 뼈 포함), 모프 최대 57개, 애니메이션 없음. 망사와 스타킹은 실제로 비칩니다(알파 블렌드) |
| `v2/chatjip-v2-no-jacket.glb` | 자켓 벗음 | 118,987 | 34.0 MiB | 위와 같음 |
| `v2r/chatjip-v2r-jacket.glb` | 자켓 입음 | 147,018 | 53.9 MiB | **실험판.** PBR 재질, 뼈 67개, 모프 최대 57개, 애니메이션 없음. 망사와 스타킹은 실제로 비칩니다(알파 블렌드) |
| `v2r/chatjip-v2r-no-jacket.glb` | 자켓 벗음 | 127,290 | 43.4 MiB | 위와 같음 |

- **원본**은 Blender, three.js 등 일반 glTF 도구에서 바로 열립니다(`KHR_materials_specular`만 씀).
- **게임용**은 `EXT_meshopt_compression`, `KHR_mesh_quantization`, `KHR_texture_basisu`(KTX2)로 압축했습니다. three.js에서는 `MeshoptDecoder`와 `KTX2Loader`를 붙여 읽습니다. Blender로 열려면 먼저 [gltf-transform](https://gltf-transform.dev) 등으로 압축을 풀어 주세요.
- 옷차림은 원본 모델의 규칙을 따랐습니다. 입은 옷이 가리는 몸 조각은 파일에 넣지 않았습니다(자켓을 벗으면 자켓만 가리던 팔·어깨 피부가 들어갑니다). 실험판 v2·v2r도 같습니다. 비치는 망사와 스타킹 아래의 몸은 보여야 하므로 들어 있습니다.

## 만든 과정

1. 디자인 시트를 바탕으로 이미지 생성 모델로 부위별 다각도 그림을 뽑았습니다.
2. 부위별 3D 원형은 Tripo Studio(유료 플랜)의 멀티뷰 생성과 로컬 TRELLIS.2로 만들었습니다.
3. Blender에서 조립·스컬핑·리깅·재질 정리를 해 원본을 만들었습니다.
4. 게임용은 원본을 휴대폰 예산에 맞게 줄이고 텍스처를 한 장으로 합쳤습니다. 일반 동작은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 이 뼈대로 옮겼고, 창 공격 동작은 게임 쪽에서 만들었습니다.

AI 도구들과 함께 만들었습니다. 캐릭터는 성인으로 설정했습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 옷의 로고와 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Chatjip 3D model (English)

A 3D model based on the v1 Chatjip design, with and without the jacket, as a high-quality **original** and a mobile-optimised **game** build (the asset format used by [gp-sample-game](https://github.com/totokim222111/gp-sample-game); the deployed build is unchanged). The turnaround illustrations use the v2 character design. Original files open directly in glTF tools; the game files use meshopt + KTX2 compression and start with unarmed idle, walk and run. The 32 spear actions remain available. Use `spear_idle` and `spear_walk` for the old armed poses. Body pieces hidden under worn clothing are not included in any file.

**Current files.** `original/*-refined.glb` (source quality, 4 clips), `game/*-high.glb` (PC and console, about 74–86k triangles, 4096 atlas) and `game/*-medium.glb` (mobile and crowds, about 47–54k triangles, 2048 atlas). The game files carry the same 35 clips as before. This release reworks the shoulders and armpits, arm swing, clothing gaps, expressions and blinking. Add [`chatjip-life.mjs`](chatjip-life.mjs) for eyes that lead and a head that follows; call `physics.restore`, `life.restore`, `mixer.update`, `life.update`, `physics.update` in that order. The [comparison viewer](../compare/README.md) and the [WASD demo](../physics/README.md) load these files; the comparison uses the preceding release.

**Versions.** All of these builds are based on v1. The older files are retained for comparison. `v2/` and `v2r/` are experimental builds kept for comparison and are not recommended. v2 was rebuilt from the v2 design sheet: the drawing is prettier, but in 3D the eyes came out too large, the shoulders too wide and the outfit less detailed. v2r keeps v2's body and face and regenerates only the hair and the outfit. Both follow the same rule as v1: body pieces hidden under worn clothing are not included (the sheer mesh and stockings are alpha-blended, so the body under them is).

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company; logos and trademarks belong to their owners. Base motions: Quaternius Universal Animation Library (CC0). Parts were generated with Tripo Studio (paid plan) and TRELLIS.2, then assembled, sculpted and rigged in Blender with AI assistance.
