# 그록짱 치비(SD) 3D 모델

[`characters/grok`](../../characters/grok)의 SD 디자인 시트(`sheet-chibi.png`)를 3D로 만든 그록짱 치비입니다. 키는 0.92m입니다. 애니메이션에 쓸 수 있도록 시선, 눈, 입, 표정 효과를 셰이프 키로 넣었고, 손가락 뼈를 넣어 브이·엄지척·가리키기 같은 손 모양을 만들 수 있습니다. 시트의 표정 12가지와 기본 동작 7가지, 손 모양 7가지를 클립으로 넣었습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·영상 | [`grok-chibi.glb`](grok-chibi.glb) | 347,532 삼각형, 뼈 54개(손가락 20개 포함), 표정 키 43개, 동작 26개, 29.4 MiB |
| 게임 적용 | [`grok-chibi-game.glb`](grok-chibi-game.glb) | 136,663 삼각형. 몸을 줄이고 텍스처를 절반 크기로. 얼굴 부품·손·키·동작은 같음, 17.8 MiB |
| 바로 보기 | [`viewer.html`](viewer.html) | 내려받아 더블클릭하면 서버 없이 열리는 조작 화면(모델·원화 포함, 40.2 MiB) |
| 표정 조합 | [`expressions.json`](expressions.json) | 표정 12종의 키 값, 동작 길이와 반복 여부, 손 모양 목록, 키를 섞는 규칙 |

![그록짱 치비 4방향](previews/turnaround.jpg)

## 표정 12종 (위: 디자인 시트, 아래: 3D)

![디자인 시트와 3D 표정 비교](previews/expressions-vs-sheet.jpg)

동작 클립 이름은 시트 순서대로 `01_smile`(미소) `02_joy`(신남) `03_smug`(의기양양) `04_pout`(뾰로통) `05_angry`(버럭) `06_surprise`(깜짝) `07_cry`(엉엉) `08_sleepy`(졸림) `09_glare`(시큰둥) `10_idea`(번뜩) `11_flustered`(부끄부끄) `12_content`(엄지척)입니다. 각 클립에는 표정, 효과(눈물, 김, 화남 표시, 전구 등), 고개·팔·손가락 동작이 함께 들어 있고 끊김 없이 반복됩니다.

## 시선 · 눈 · 입

![시선과 입 모양](previews/gaze-and-mouth.jpg)

위 줄: 정면, 오른쪽 위, 왼쪽 아래, 윙크, 반쯤 뜬 눈으로 옆보기. 아래 줄: 대사용 입 모양 아·이·우·에·오.

| 묶음 | 셰이프 키 |
|---|---|
| 시선 | `look_L`(캐릭터 왼쪽) `look_R` `look_U` `look_D`, 대각선 보정 `look_LU` `look_LD` `look_RU` `look_RD` |
| 눈 | `blink_L` `blink_R` `happy_L` `happy_R`(^^ 눈) `lid_half` `eye_wide` `iris_small` `eye_angry` `eye_sad` |
| 눈썹 | `brow_up` `brow_down` `brow_sad`(시트처럼 대부분 앞머리에 가려집니다) |
| 입(대사) | `m_A` `m_I` `m_U` `m_E` `m_O` `mouth_close` |
| 입(표정) | `m_open` `m_grin` `m_shout` `m_wail` `m_pout` `m_frown`. 입 키가 모두 0이면 ω 입입니다 |
| 볼·효과 | `cheek_puff` `fx_blush` `fx_tears` `fx_steam` `fx_anger` `fx_alert` `fx_bubble` `fx_bulb` `fx_burst` `fx_sparkle` `fx_flutter` |

키를 섞을 때 지킬 규칙(`expressions.json`의 `rules`에도 있습니다):

- 대각선으로 볼 때는 보정 키를 곱한 값으로 함께 켭니다: `look_LU = look_L × look_U` (`LD` `RU` `RD`도 같습니다).
- `look_U`·`look_D`에는 `(1 − 감은 정도) × (1 − 0.9 × lid_half)`를, `lid_half`·`eye_wide`·`iris_small`에는 `(1 − 감은 정도)`를 곱합니다. 눈을 감았는데 눈동자가 삐져나오지 않게 하는 규칙입니다.
- 입 모양 키의 합은 1을 넘기지 않습니다.
- 효과 키는 0이면 한 점으로 접혀 보이지 않고, 1이면 켜집니다.

## 동작과 손 모양

![동작과 손 모양](previews/motions.jpg)

위 줄: `walk` `wave` `cheer` `wink` `look` `talk`. 아래 줄: 손가락 뼈로 만든 손 모양(브이, 가리키기, 엄지척, 주먹, 편 손, 살짝 쥔 손).

| 클립 | 길이 | 내용 |
|---|---:|---|
| `idle` | 4.0초 | 숨쉬기, 고개 기울임, 눈 깜박임 (반복) |
| `walk` | 1.0초 | 제자리 걷기 (반복) |
| `wave` | 2.5초 | 오른손 흔들기 (한 번) |
| `cheer` | 2.4초 | 두 주먹 들고 신나게 (한 번) |
| `wink` | 2.0초 | 브이 하며 윙크 (한 번) |
| `look` | 4.0초 | 왼쪽·오른쪽·위를 둘러보기, 눈이 먼저 가고 고개가 조금 늦게 (반복) |
| `talk` | 2.3초 | 대사 입 모양 예시 (반복) |
| `01_smile` … `12_content` | 1.6~3.7초 | 위의 표정 12종 (반복) |
| `hand_relax` `hand_fist` `hand_paw` `hand_point` `hand_vsign` `hand_thumbsup` `hand_open` | 1프레임 | 손 모양. 손가락 뼈 채널만 들어 있어 다른 동작 위에 섞어 씁니다 |

모든 반복 클립은 처음과 끝이 같은 자세이고, 손이 얼굴·몸을 뚫지 않도록 동작마다 손과 몸 표면 사이 거리를 재서 팔 위치를 맞췄습니다.

## 조작 화면

![조작 화면](previews/viewer.jpg)

`viewer.html`에서 표정 12종(원화와 나란히), 동작, 손 모양, 셰이프 키 슬라이더, 마우스 커서를 따라보는 시선, 한글 문장을 입 모양으로 바꿔 말하기를 시험할 수 있습니다.

## 파일 구성

- 메시 셋: `Body`(몸·옷·머리카락, 볼 키 `cheek_puff`), `FaceParts`(속눈썹·눈꺼풀·흰자·눈동자·입·효과, 셰이프 키 42개), `Hands`(손가락 뼈를 따르는 손). 셰이프 키가 큰 몸 메시에 거의 붙지 않아 파일과 GPU 메모리가 덜 듭니다.
- 눈동자는 흰자 위에 떠 있는 판이라 시선 키로 움직입니다. 흰자 밖으로 나가는 부분은 눈동자 중심에서 뻗은 방향으로 테두리에 붙습니다.
- 셰이프 키는 바뀌는 점만 저장(glTF sparse accessor)하고 법선 변화량도 들어 있습니다.
- Blender, three.js, Unity, Godot 등 일반 glTF 2.0 도구에서 압축 해제 없이 열립니다. 얼굴을 크게 잡을 때는 `FaceParts`의 그림자 드리우기를 끄는 것이 좋습니다.

## 만든 과정

1. 치비 디자인 시트로 ImageGen에서 4방향 그림을 만들고, 로컬 TRELLIS.2로 한 덩어리 메시를 뽑았습니다.
2. 색 영역으로 머리카락, 피부, 옷을 나누고 표면을 정리한 뒤, UV를 다시 펴고 부위별 색을 칠했습니다.
3. 눈, 속눈썹, 눈썹, 입, 표정 효과를 얼굴 곡면 위에 절차적으로 만들고, 모든 표정 모양을 같은 점의 셰이프 키로 만들었습니다.
4. 손은 거리장(SDF)으로 새로 만들어 손가락 뼈 20개를 넣고, 뼈 54개와 웨이트, 동작 클립을 스크립트로 만들었습니다.
5. 표정을 하나씩 디자인 시트 칸과 나란히 놓고 대조하며 고쳤고, 키를 0.5 같은 중간 값으로 켠 모습도 three.js에서 확인했습니다.

## 한계

- `wave`와 `10_idea`에서 손등이 뒤쪽 옆머리 가닥에 약 1cm 겹칩니다. 손이 머리카락 앞에 있어 앞과 옆에서는 보이지 않습니다.
- 눈썹은 시트처럼 앞머리에 대부분 가려져 눈썹 키의 효과가 작게 보입니다.
- `walk`는 제자리 걷기입니다.

---

# Grok Chibi (SD) 3D Model (English)

A 0.92 m chibi Grok built from the SD design sheet, made for animation. `grok-chibi.glb` (347k triangles, 54 bones including 20 finger bones) carries 43 shape keys for gaze (with diagonal correctives), blinks, ^^ eyes, half lids, brows, six viseme mouths plus six expressive mouths, cheek puff, and ten pop-in effect parts (blush, tears, steam, anger mark, alert, bubble, light bulb, burst, sparkles, flutter). It has 26 clips: the sheet's 12 expressions (`01_smile` … `12_content`), `idle`, `walk`, `wave`, `cheer`, `wink`, `look`, `talk`, and seven single-frame hand poses (`hand_fist`, `hand_point`, `hand_vsign`, `hand_thumbsup` …) that only drive finger bones, for layering. `grok-chibi-game.glb` is a lighter build (137k triangles, half-size textures) with the same face, hands, keys and clips. `viewer.html` is a self-contained page: download it and open it to try expressions, clips, hand poses, sliders, cursor gaze and Korean text-to-mouth lip sync. `expressions.json` lists the key weights for each expression and the rules for mixing keys.
