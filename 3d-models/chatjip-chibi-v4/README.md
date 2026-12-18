# 지피짱 치비 v4 (SD) 3D 모델

[`characters/chatjip`](../../characters/chatjip)의 SD 디자인 시트(`sheet-chibi.png`)를 3D로 만든 지피짱 치비입니다. 키는 0.88m입니다. 애니메이션에 쓸 수 있게 시선, 눈, 눈썹, 입, 표정 효과를 셰이프 키로 넣었고, 시트의 표정 12가지와 기본 동작 6가지를 클립으로 넣었습니다.

옆 폴더 [`chatjip-chibi/`](../chatjip-chibi/README.md)의 2.5등신 v3.1과는 다른 모델입니다. 이 폴더의 v4는 시트 그림체에 맞춰 머리를 더 크게 잡은 SD 체형이고, 눈과 입을 얼굴 위에 따로 얹은 조각으로 만들었습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·게임 적용 | [`chatjip-chibi-v4.glb`](chatjip-chibi-v4.glb) | 411,228 삼각형, 뼈 32개, 표정 키 47개, 동작 18개, 26.9 MiB |
| 바로 보기 | [`viewer.html`](viewer.html) | 내려받아 더블클릭하면 서버 없이 열리는 조작 화면(모델 포함, 37.3 MiB) |
| 표정 조합 | [`expressions.json`](expressions.json) | 표정 12종의 키 값, 동작 길이, 모음별 입 모양, 키를 섞는 규칙 |

![지피짱 치비 v4 4방향](previews/turnaround.jpg)

## 표정 12종 (위: 디자인 시트, 아래: 3D)

![디자인 시트와 3D 표정 비교](previews/expressions-vs-sheet.jpg)

동작 클립 이름은 시트 순서대로 `01_deadpan`(무표정) `02_delight`(신남) `03_smug`(의기양양) `04_pout`(뾰로통) `05_angry`(버럭) `06_shock`(깜짝) `07_tears`(엉엉) `08_sleepy`(졸림) `09_suspicious`(의심) `10_idea`(번뜩) `11_embarrassed`(부끄러움) `12_apology`(꾸벅 사과)입니다. 각 클립에는 표정, 효과(반짝임, 화남 표시, 눈물, 물음표, 전구 등), 고개와 팔 동작이 함께 들어 있고 끊김 없이 반복됩니다.

## 눈 · 시선

![눈 모양과 시선](previews/eyes.jpg)

위 줄: 기본, 눈 감기, 반쯤 뜬 눈, 화난 눈. 아래 줄: 처진 눈, 크게 뜬 눈과 작은 눈동자, 옆보기, 대각선 위 보기.

| 묶음 | 셰이프 키 |
|---|---|
| 시선 | `look_L`(캐릭터 왼쪽) `look_R` `look_U` `look_D`, 대각선 보정 `look_LU` `look_LD` `look_RU` `look_RD`, 반눈 보정 `look_L_half` `look_R_half` |
| 눈 | `blink_L` `blink_R` `eye_happy`(웃는 눈) `lid_half` `lid_angry` `lid_sad` `eye_wide` `iris_small` |
| 눈썹 | `brow_up` `brow_down` `brow_sad` |
| 입(대사) | `m_A` `m_I` `m_U` `m_E` `m_O` `mouth_close` |
| 입(표정) | `m_D`(크게 웃음) `m_cat`(ω) `m_pout` `m_wail` `m_wavy` `m_flat` `m_frown` `m_wobble` |
| 볼·효과 | `cheek_puff` `fx_blush` `fx_tears` `fx_burst` `fx_anger` `fx_alert` `fx_bulb` `fx_sweat` `fx_sparkle` `fx_steam` `fx_question` `fx_bubble` |

키를 섞을 때 지킬 규칙(`expressions.json`의 `rules`에도 있습니다):

- 대각선으로 볼 때는 보정 키를 곱한 값으로 함께 켭니다: `look_LU = look_L × look_U` (`LD` `RU` `RD`도 같습니다).
- 반쯤 뜬 눈으로 옆을 볼 때: `look_L_half = look_L × lid_half` (`R`도 같습니다).
- `look_U`·`look_D`에는 `(1 − 감은 정도) × (1 − 0.9 × lid_half)`를 곱합니다. 눈을 감았는데 눈동자가 삐져나오지 않게 하는 규칙입니다.
- 입 모양 키의 합은 1을 넘기지 않습니다.
- 같은 눈에 `eye_happy`와 `blink`를 함께 켜지 않습니다.

## 동작

![손 흔들기와 걷기](previews/motions.jpg)

| 클립 | 길이 | 내용 |
|---|---:|---|
| `idle` | 3.0초 | 숨쉬기, 고개 기울임, 눈 깜박임 |
| `walk` | 0.8초 | 제자리 걷기 |
| `wave` | 2.2초 | 오른손 흔들기 |
| `wink` | 2.0초 | 손 들고 윙크 |
| `look` | 4.0초 | 왼쪽·오른쪽·위를 둘러보기(눈이 먼저, 고개가 조금 늦게) |
| `talk` | 2.3초 | "지피짱이에요"에 맞춘 입 모양 |
| `01_deadpan` … `12_apology` | 1.6~3.7초 | 위의 표정 12종 |

옆머리와 뒷머리 다섯 갈래는 고개 움직임을 늦게 따라오도록 흔들림을 구워 넣었습니다. 모든 클립은 처음과 끝이 같은 자세입니다.

## 파일 구성

- 메시 셋: `Body`(셰이프 키 없음), `Face`(얼굴과 눈·입, 셰이프 키 38개), `FX`(효과, 셰이프 키 10개; `fx_blush`는 두 메시에 함께 있어 이름으로는 47개).
- 눈(흰자·눈동자·속눈썹·쌍꺼풀·눈썹)과 입은 얼굴 텍스처에서 떼어 낸 따로 된 조각입니다. 볼 홍조만 피부 텍스처에 남겼습니다.
- 뼈: `root` `hips` `spine` `chest` `neck` `head`, 어깨·위팔·아래팔·손(좌우), 허벅지·정강이·발(좌우), 머리카락 5갈래 × 2마디, 효과용 `fx_a` `fx_b`.
- 셰이프 키는 바뀌는 점만 저장(glTF sparse accessor)합니다.
- Blender, three.js, Unity, Godot 등 일반 glTF 2.0 도구에서 압축 해제 없이 열립니다.

## 만든 과정

1. 치비 디자인 시트로 ImageGen에서 4방향 그림을 만들고, 로컬 TRELLIS.2로 한 덩어리 메시를 뽑았습니다.
2. 부위 이름을 붙이고 표면을 정리한 뒤 UV를 다시 펴고 부위별 색을 칠했습니다.
3. 눈, 속눈썹, 눈썹, 입, 표정 효과를 얼굴 곡면 위에 절차적으로 만들고, 모든 표정 모양을 같은 점의 셰이프 키로 만들었습니다.
4. 뼈 32개와 웨이트, 동작 클립을 스크립트로 만들었습니다.
5. 표정을 하나씩 디자인 시트 칸과 나란히 놓고 대조하며 고쳤습니다.

## 한계

- 손가락 뼈가 없습니다. 시트의 엄지척·손가락질은 주먹 자세로 대신했습니다.
- 삼각형이 41만 개라 휴대폰 게임에 쓰려면 가볍게 줄여야 합니다.
- 동작 클립 전체를 프레임마다 관통 검사하지는 않았습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 캐릭터의 원작자는 미상이며, 원작자가 요청하면 그 요청을 따르겠습니다. 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다.

---

# Chatjip Chibi v4 (SD) 3D Model (English)

A 0.88 m chibi Chatjip built from the SD design sheet, made for animation. It is a different model from the 2.5-head v3.1 in [`chatjip-chibi/`](../chatjip-chibi/README.md). One GLB (`chatjip-chibi-v4.glb`, 411k triangles, 32 bones) carries 47 shape keys for gaze (with diagonal and half-lid correctives), blinks, lid shapes, brows, five viseme mouths plus eight expressive mouths, and floating effect parts (burst, anger mark, alert, light bulb, sweat, sparkles, steam, question mark, bubble, blush, tears). It has 18 looping clips: the sheet's 12 expressions (`01_deadpan` … `12_apology`) plus `idle`, `walk`, `wave`, `wink`, `look` and `talk`. `viewer.html` is a self-contained page: download it and open it to try expressions, clips, sliders, gaze and Korean text-to-mouth lip sync. `expressions.json` lists the key weights for each expression and the rules for mixing keys. There are no finger bones yet.
