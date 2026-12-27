# 딥시크짱 3D 모델

[최종본 비교 · 직접 조작](../compare/README.md)

[`characters/deepseek`](../../characters/deepseek)의 등신대 디자인 시트(`sheet-illustration.png`)를 3D로 만든 딥시크짱입니다. 키는 1.66m입니다. 통짜 메시가 아니라 얼굴, 머리카락, 옷 겹, 꼬리를 부위마다 따로 만들어 입혔고, 치마 안쪽과 꼬리가 지나는 구멍까지 실제 형상으로 있습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·영상 | [`deepseek.glb`](deepseek.glb) | 594,324 삼각형, 메시 40개, 뼈 252개, 얼굴 셰이프 키 36개, 동작 16개, 텍스처 최대 4K, 92.2 MiB |
| 게임 고화질 | [`deepseek-game-high.glb`](deepseek-game-high.glb) | 269,509 삼각형, 메시 40개, 뼈 252개, 동작 16개, 텍스처 최대 4K, 75.8 MiB |
| 게임 중화질 | [`deepseek-game-mid.glb`](deepseek-game-mid.glb) | 202,577 삼각형, 메시 5개(그리기 9번), 텍스처 최대 1K. 기존 뼈 248개, 동작 15개, 20.8 MiB |
| 이전판 보기 | [`viewer.html`](viewer.html) | **Download raw file**로 내려받아 더블클릭하면 서버 없이 열리는 조작 화면, 47.4 MiB |
| 표정·흔들림 값 | [`expressions.json`](expressions.json) | 표정 12종의 키 값, 동작 길이와 반복 여부, 키를 섞는 규칙, 뼈마다의 흔들림 값 |
| 실시간 흔들림 | [`deepseek-physics.mjs`](deepseek-physics.mjs) | 캐릭터를 옮기거나 돌릴 때 머리카락·치마·꼬리가 물결치며 따라오게 하는 three.js 모듈 |

[**운동복 판 받기**](workout/README.md)　·　같은 얼굴과 뼈대에 고래 그림 반집업 셔츠, 반바지와 속바지, 양말, 러닝화를 입힌 모델입니다.

![정면, 사선, 옆과 뒤](previews/turnaround.jpg)

[딥시크 얼굴 수정 전후](previews/face-review.jpg)

## 기존 모델과 디자인 시트 비교

![디자인 시트 4면과 3D 비교](previews/vs-sheet.jpg)

![디자인 시트 얼굴과 3D 얼굴의 정면, 45도, 옆](previews/face-vs-sheet.jpg)

![디자인 시트 표정과 3D 표정 비교](previews/expressions-vs-sheet.jpg)

표정 이름은 `expressions.json`에 있습니다: `question` `gentle` `smile` `anger` `resolve` `wince` `surprise` `worry` `annoyed` `shy` `idea` `sideglance`.

## 원화풍과 사실풍

미리보기와 `viewer.html`의 원화풍은 두 단 음영, 윤곽선, 머리 광택 띠를 화면에서 입힌 것입니다. GLB에는 일반 PBR 재질이 들어 있어 다른 엔진에서 열면 사실풍으로 보입니다. 같은 느낌이 필요하면 엔진의 카툰 셰이더를 얹으세요. 뷰어에서 버튼으로 두 가지를 바꿔 볼 수 있습니다.

## 치마 안쪽과 꼬리

![겉치마, 속치마, 블루머와 꼬리 구멍](previews/skirt-layers.jpg)

- 바깥부터 앞치마, 안감이 있는 주름 겉치마, 3단 속치마(레이스 두 줄과 겹 프릴), 무릎에서 조이는 블루머, 흰 타이츠 순서입니다. `deepseek.glb`에서는 겹마다 메시가 나뉘어 있어 따로 켜고 끌 수 있습니다.
- 꼬리는 겉치마, 속치마, 블루머에 난 테 두른 구멍을 차례로 지나고, 꼬리뼈 사슬로 움직입니다.
- 옷에 가려진 살은 파일에 없습니다. 들어 있는 살은 얼굴, 목, 어깨, 손뿐입니다.

## 얼굴, 피부, 눈, 옷감

![게임용 단계 비교](previews/tiers.jpg)

- 얼굴의 비율과 눈매는 디자인 시트에서 재고, 굴곡과 음영은 3D에서 자연스럽게 보이도록 다듬었습니다. 눈 간격과 턱선은 시트와 같은 비율이고, 옆에서 보면 턱이 입술보다 뒤에 있습니다. 두 눈이 얼굴 앞면에 놓여 있어 비스듬히 봐도 반대쪽 눈이 보입니다.
- 옆머리는 볼과 턱 높이에서 앞으로 휘는 뾰족한 세 가닥이고, 속눈썹과 쌍꺼풀은 그림이 아니라 형상입니다.
- 피부는 디자인 시트에서 잰 색에 맞춘 밝은 살결이고 볼·코·손가락 마디에 옅은 붉은 기가 있습니다.
- 홍채는 위 남색에서 아래 하늘색으로 이어지고, 흰자 위쪽에 눈꺼풀 그늘이 있습니다.
- 옷감은 재질마다 짜임이 다릅니다: 남색 옷은 능직, 앞폭은 새틴, 앞치마는 면, 타이츠는 편물. 천에는 `KHR_materials_sheen`이 들어 있습니다.

![옷감과 홍채](previews/fabric.jpg)

## 동작 (30fps)

![기존 동작 15종](previews/motions.jpg)

| 클립 | 길이 | 내용 |
|---|---:|---|
| `stand` | 4.0초 | 원화 포즈로 서 있기 (반복) |
| `idle` | 4.0초 | 숨쉬기와 눈 깜박임 (반복) |
| `walk` | 1.1초 | 제자리 걷기 (반복) |
| `run` | 0.7초 | 제자리 달리기 (반복) |
| `greet` | 3.5초 | 공손한 인사 (한 번) |
| `curtsy` | 4.0초 | 치마를 살짝 들고 무릎 인사 (한 번) |
| `wave` | 2.8초 | 손 흔들기 (한 번) |
| `talk` | 2.5초 | 말하기 (반복) |
| `explain` | 3.2초 | 손짓하며 설명 (한 번) |
| `happy` | 1.6초 | 기뻐하며 꼬리 흔들기 (반복) |
| `idea` | 2.8초 | 손가락을 들며 번뜩 (한 번) |
| `glance` | 3.5초 | 곁눈질 (한 번) |
| `surprise` | 2.6초 | 놀람 (한 번) |
| `shy` | 4.0초 | 수줍음 (한 번) |
| `twirl` | 3.0초 | 한 바퀴 돌기 (한 번) |
| `squat` | 3.6초 | 스쿼트 (원본·고화질) |

![달리기](previews/run.jpg)

머리카락, 치마, 앞치마, 꼬리, 귀지느러미, 리본의 흔들림은 재질마다 다른 무게와 감쇠로 계산해 동작 안에 구워 넣었습니다. 치마 자락과 머리 다발은 이웃끼리 여유 구간이 있는 연결로 묶여 한 가닥만 튀지 않고 함께 흐릅니다. 연결 방식은 [SPCRJointDynamics](https://github.com/SPARK-inc/SPCRJointDynamics)(SPARK-inc, MIT)를 참고해 새로 짰고, 그 저장소의 코드는 들어 있지 않습니다. 캐릭터를 직접 움직일 때 생기는 흔들림은 `deepseek-physics.mjs`가 더합니다. `createDeepseekPhysics(THREE, gltf.scene, expressions.physics)`로 만들고 매 프레임 `restore()`, `mixer.update(dt)`, `update(dt)` 순서로 부르세요. 최신 원본과 고화질은 [공통 Three.js 모듈](../physics/README.md)을 사용하세요. 같은 부위에 두 물리 모듈을 동시에 적용하지 마세요.

## 얼굴 셰이프 키 36개

| 묶음 | 키 |
|---|---|
| 눈 | `blinkL` `blinkR` `joyL` `joyR`(웃는 눈) `lidDown` `lidAngry` `lidSad` `wide` `lowerUp` `irisSmall` `irisBig` |
| 시선 | `lookL` `lookR` `lookUp` `lookDown` |
| 눈썹 | `browUp` `browUpL` `browUpR` `browDown` `browSad` `browAngry` `browJoy` |
| 입(대사) | `aa` `ih` `ou` `ee` `oh` |
| 입(표정) | `smile` `grin` `frown` `pout` `smallO` `grit`(이 악물기) `laugh`(활짝 벌린 입) `shout`(크게 외침) |
| 볼 | `blush`(빗금 홍조) |

L과 R은 캐릭터 기준입니다. 키를 섞는 규칙은 `expressions.json`의 `rules`에 있습니다.

## 만든 과정

1. 디자인 시트로 ImageGen에서 4면, 몸, 머리, 옷 부위, 얼굴 4면 도면을 만들었습니다. 얼굴 옆모습은 Gemini로 뽑은 4면 도면도 함께 재서 맞췄습니다.
2. 얼굴과 눈·입, 머리카락, 귀지느러미, 옷 전부, 꼬리, 구두를 파이썬 절차 모델링으로 만들었습니다. 이번 작업에서 이미지→3D 생성기(Tripo, TRELLIS)는 쓰지 않았습니다.
3. 보이는 살(목·어깨·손)과 타이츠의 바탕 면, 사람 골격은 [클로드짱](../claude/README.md) 제작에 쓴 베이스 몸을 도면 비율로 고쳐 썼습니다. 그 베이스는 예전에 Tripo 몸 형상에 맞춰 빚은 것입니다.
4. 디자인 시트를 같은 배율로 겹쳐 얼굴, 앞머리, 색, 표정을 맞췄습니다.

## 검사

기본복과 운동복의 최신 원본·게임용 네 파일 모두 glTF 검사 오류가 0개입니다. 각 파일에 기존 얼굴 키 36개가 들어 있습니다.

### 기존 버전 검사 기록

- Khronos glTF 검사기: 세 GLB 모두 오류 0
- 동작 15종: 반복 동작의 이음새 0mm, 한 번 재생하는 동작의 처음과 끝 차이는 놀람 4.2mm, 나머지 1.5mm 이하. 바닥을 뚫는 곳 없음. 디딘 발 미끄러짐은 최대 3.0mm(달리기)
- 관절을 끝까지 꺾은 자세의 늘어남과 관통을 재고, 24가지는 그림으로도 확인
- 뷰어: 모든 버튼을 눌러 오류 0, 휴대폰 폭에서 가로 넘침 없음. Chrome에서 확인했고 Unity·Unreal 등 다른 엔진에서는 열어 보지 않았습니다

## 한계

- 아래쪽 곱슬머리는 시트 정면보다 덜 퍼져 있습니다.
- 겨드랑이 안쪽에서 소매와 조끼가 겹치고, 꼬리는 속치마 구멍 둘레와 최대 9mm 겹칩니다. 겉에서는 거의 보이지 않습니다.
- 허리를 크게 숙이거나 비틀면 뒷머리가 리본·소매와 겹치고, 무릎을 뒤로 끝까지 접으면 치마와 꼬리가 겹칩니다. 들어 있는 동작에는 이런 자세가 없습니다.
- 달리거나 걷거나 크게 돌 때 뒷머리가 소매·팔·꼬리 뿌리와 겹치는 순간이 있고, 무릎 인사에서는 손이 치마 천에 묻힙니다. 새 동작에는 구운 흔들림이 없으니 `deepseek-physics.mjs`에 맡기세요.
- `walk`와 `run`은 제자리 동작입니다.

---

# DeepSeek 3D Model (English)

A full-proportion (1.66 m) DeepSeek built from the illustration design sheet. Face, hair, every garment layer and the whale tail are separate pieces: apron, lined pleated skirt, three-tier petticoat, bloomers and tights, with the tail passing through a trimmed opening in each layer. `deepseek.glb` (578k triangles, up to 4K textures), `deepseek-game-high.glb` (269k, up to 2K) have 252 bones, 36 facial shape keys and 16 clips. The earlier mid tier retains 248 bones and 15 clips. `deepseek-physics.mjs` adds live hair, skirt and tail motion in three.js. `viewer.html` is a self-contained page: download it and open it to try the clips, the sheet's 12 expressions, layer toggles, gaze and Korean lip sync. The cel look in the previews is applied by the viewer; the GLBs carry standard PBR materials. Skin covered by clothing is not included. The model was made with procedural modelling in Python; the visible skin, tights base and human skeleton were reshaped from the base body used for Claude, which had been fitted to an earlier Tripo body.
