# 그록짱 3D 모델

기본복 원본 PBR과 게임 고화질에 스쿼트, 한 무릎 들기, 앞차기, 점프 착지의 치마 움직임을 담았습니다. [Three.js 재생 모듈](../physics/README.md#nedo)을 함께 사용하세요.

[최종본 비교 · 직접 조작](../compare/README.md)　·　[운동복](workout/README.md)

[`characters/grok`](../../characters/grok)의 등신대 디자인 시트(`sheet-illustration.png`)를 3D로 만든 그록짱입니다. 맨발 키는 1.72m이고 통굽 부츠를 신으면 6.6cm 높아집니다. 얼굴, 머리카락, 드레스, 재킷, 부츠를 부위마다 따로 모델링했습니다. 머리(두상, 얼굴, 머리카락)는 시트의 선을 그대로 옮기지 않았습니다. 시트를 참고해 3D 모델링용 4면 도면을 이미지 AI로 한 장 그리고, 그 치수에 맞춰 만들었습니다. 나른한 눈매와 회청색 눈동자, 옅은 미소, 살구빛 금발은 시트의 특징을 지켰습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·영상 | [`grok.glb`](grok.glb) | 1,056,065 삼각형, 메시 13개, 뼈 146개, 동작 11개, 재킷·드레스 텍스처 4K, 94.5 MiB |
| 게임 고화질 | [`grok-game-high.glb`](grok-game-high.glb) | 630,714 삼각형, 텍스처 최대 2K. 뼈·표정·동작은 같음, 36.5 MiB |
| 게임 중화질 | [`grok-game-mid.glb`](grok-game-mid.glb) | 326,645 삼각형, 텍스처 최대 1K. 기존 동작 7개, 15.4 MiB |
| 바로 보기 | [`viewer.html`](viewer.html) | **Download raw file**로 내려받아 더블클릭하면 서버 없이 열리는 조작 화면(게임 고화질 내장), 38.2 MiB |
| 피부 셰이더 | [`grok-skin.mjs`](grok-skin.mjs) | 빛이 살 속에서 번지는 느낌과 스타킹의 비침을 더하는 three.js 모듈. 뷰어와 미리보기에 쓴 것 |

[**운동복 판 받기**](workout/README.md)　·　같은 얼굴과 뼈대에 검정 하이넥 민소매, 하이웨이스트 반바지, 양말, 러닝화를 입힌 모델입니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

## 디자인 시트와 비교 (위: 시트, 아래: 3D)

![디자인 시트 4면과 3D 비교](previews/vs-sheet.jpg)

## 얼굴과 표정

![표정](previews/expressions.jpg)

`Face` 메시의 셰이프 키로 조절합니다.

| 묶음 | 키 |
|---|---|
| 표정 | `fun` `joy` `angry` `sorrow` `surprise` `blink` |
| 입(대사) | `aa` `ih` `ou` `ee` `oh` |
| 조각 | 눈, 눈썹, 입꼬리 등 18개(`blink_l` `blink_r` `eyeWide` `eyeSquint` `eyeHappy` `browWorry` …) |

눈동자는 `J_Adj_L_FaceEye`, `J_Adj_R_FaceEye` 뼈를 돌립니다. 좌우 9도, 위아래 5도 안에서 쓰세요.

## 머리카락과 옷감

![머리카락, 옷감, 부츠 확대](previews/materials.jpg)

- 드레스는 니트 코, 재킷은 빗금 능직과 실이 섞인 얼룩, 벨트와 부츠는 서로 다른 가죽 결을 씁니다. 봉제선과 스티치는 텍스처에 구웠습니다.
- 스타킹은 비친 살색을 미리 섞은 불투명 재질이라 반투명 정렬 문제가 없습니다.

![원본, 고화질, 중화질 비교](previews/tiers.jpg)

## 동작 (30fps)

![동작 7종](previews/motions.jpg)

`Idle_Loop` `Idle_Talking_Loop` `Walk_Loop` `Jog_Fwd_Loop` `Sprint_Loop` `Crouch_Idle_Loop` `Sitting_Idle_Loop`. 모두 제자리에서 반복하는 동작입니다. `Idle_Loop`은 디자인 시트의 선 자세로 직접 만들었고, 나머지의 원본은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)이며 상체와 손가락을 고쳤습니다.

머리카락과 재킷의 흔들림은 동작 안에 구워져 있어 물리 없이 재생만 해도 움직입니다. 걷기와 두 달리기는 흔들림이 매번 같아 보이지 않도록 발걸음 3주기를 한 클립으로 이었습니다.

| 부분 | 뼈 |
|---|---|
| 머리 다발 | `J_Sec_{L,R}_Tail*`, 갈래 `J_Sec_{L,R}_Tail{A,B,C}*` |
| 옆가닥, 앞머리, 리본 | `J_Sec_{L,R}_Side*`, `J_Sec_Bang{L,C,R}`, `J_Sec_{L,R}_Ribbon1` |
| 재킷 몸판·소매·후드·끈 | `J_Sec_Jacket_{R,L}{A-D}{1,2}`, `J_Sec_{L,R}_Sleeve{1,2}`, `J_Sec_Hood`, `J_Sec_{L,R}_Strap1` |

엔진의 물리로 바꿔 쓰려면 머리카락 뼈의 채널을 빼고 스프링을 거세요. 재킷 뼈는 채널을 빼면 몸을 따라가지 않으니 남겨 두어야 합니다.

## 규격

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 쉬는 자세는 A자세이고 바인드도 같은 자세입니다. 뼈 회전을 모두 0으로 두면 T자세가 됩니다. 뼈 이름은 VRM 계열(`J_Bip_*`)입니다.
- 게임용 두 파일은 `KHR_mesh_quantization`과 `EXT_texture_webp`를 씁니다.
- `Jacket`, `Belt`, `Choker`, `Stockings`, `HairAccessory`, `Boots`는 이름으로 끌 수 있습니다. 부츠를 끄면 `Body`와 `Stockings`의 `flatFoot`을 1로, `Root` 높이를 0으로 두세요.
- 드레스는 벗길 수 없습니다. 드레스에 가려진 살은 파일에 없고, 가슴에 따로 흔들리는 뼈나 모프도 넣지 않았습니다.

## 검사

- Khronos glTF 검사기: 세 GLB 모두 오류 0(경고 17: 탄젠트 자동 계산, 뒤에 쓰이지 않는 UV)
- 얼굴은 정지 자세 12방향과 표정·입 모양 조각 29개를 하나씩 찍어 확인
- 동작 7종 모두에서 옆머리가 볼에 닿지 않음(0.0mm). 머리카락 가운데 옷이나 몸에 3mm 넘게 파묻힌 점은 게임 고화질 기준 트윈테일 평균 0.03%, 옆머리 0.0%
- 게임용 두 파일은 같은 자세에서 원본 표면과 최대 5.2mm 이내
- 드레스에 가려진 살을 덜어낸 전후 36장을 픽셀로 비교해 구멍이 없음을 확인
- 뷰어: 버튼과 동작을 모두 눌러 오류 0, 휴대폰 폭에서 가로 넘침 없음. Chrome에서 확인했고 Unity·Unreal 등 다른 엔진에서는 열어 보지 않았습니다

## 한계

- 깊게 웅크리거나 앉으면 치마가 허벅지와 겹치는 자리가 있습니다(최대 30mm). 달릴 때 머리 다발 끝이 재킷과 겹치는 순간도 있습니다.
- 들어 있지 않은 새 동작에는 머리카락과 재킷의 흔들림이 없습니다. 엔진의 스프링으로 더하세요.
- 피부가 디자인 시트처럼 보이려면 `grok-skin.mjs`나 엔진의 피부 재질이 필요합니다. 기본 PBR로 열면 얼굴 그림자가 조금 더 진합니다.
- 게임용 고화질도 63만 삼각형입니다. 긴 머리카락을 가닥 형상으로 만들었기 때문이며, 여러 명을 함께 띄우거나 휴대폰에서 쓸 때는 중화질을 권합니다.

---

# Grok 3D Model (English)

A full-proportion Grok (1.72 m barefoot, +6.6 cm in platform boots) built from the illustration design sheet. The head keeps the character (languid eyes, blue-grey irises, faint smile, apricot-blonde low twin tails) but is not traced from the drawing: it was modelled to the measurements of a separate AI-drawn four-view head reference. Everything was modelled procedurally in Python, part by part; no image-to-3D generator output is included. `grok.glb` (1,056,065 triangles, up to 4K textures), `grok-game-high.glb` (630,714, up to 2K) and `grok-game-mid.glb` (326,645, up to 1K) share the same 146 bones, facial shape keys and 7 in-place looping clips with hair and jacket motion baked in. The jacket, belt, choker, stockings, hair accessories and boots can be toggled by mesh name; the dress is fixed, and skin covered by it is not included. `viewer.html` is a self-contained page: download it and open it to try the clips, expressions, gaze and outfit toggles. `grok-skin.mjs` is the optional three.js skin shader used in the viewer and previews.
