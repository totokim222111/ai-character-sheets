# 젬짱 치비(SD) 3D 모델

[`characters/gemhwang`](../../characters/gemhwang)의 SD 디자인 시트(`sheet-chibi.png`)를 3D로 만든 젬짱 치비입니다. 키는 0.88m입니다. 애니메이션에 쓸 수 있도록 시선, 눈, 입, 눈썹, 표정 효과를 셰이프 키로 넣었고, 시트의 표정 12가지와 기본 동작 6가지를 클립으로 넣었습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·게임 적용 | [`gemhwang-chibi.glb`](gemhwang-chibi.glb) | 372,154 삼각형, 뼈 34개, 표정 키 45개, 동작 18개, 27.7 MiB |
| 바로 보기 | [`viewer.html`](viewer.html) | 내려받아 더블클릭하면 서버 없이 열리는 조작 화면(모델 포함, 38.4 MiB) |
| 표정 조합 | [`expressions.json`](expressions.json) | 표정 12종의 키 값, 동작 길이, 모음별 입 모양, 함께 켜야 하는 키 규칙 |

![젬짱 치비 4방향](previews/turnaround.jpg)

## 표정 12종 (위: 디자인 시트, 아래: 3D)

![디자인 시트와 3D 표정 비교](previews/expressions-vs-sheet.jpg)

동작 클립 이름은 시트 순서대로 `01_smile`(미소) `02_joy`(신남) `03_smug`(시큰둥) `04_pout`(뾰로통) `05_angry`(버럭) `06_surprise`(깜짝) `07_cry`(엉엉) `08_sleepy`(하품) `09_glare`(째려봄) `10_idea`(번뜩) `11_dizzy`(어질어질) `12_content`(흐뭇)입니다. 각 클립에는 표정과 효과(눈물, 김, 화남 표시, 전구 등), 고개와 팔 동작이 함께 들어 있고 끊김 없이 반복됩니다.

## 시선 · 눈 · 입

![시선과 입 모양](previews/gaze-and-mouth.jpg)

위 줄: 정면, 오른쪽 위, 왼쪽 아래, 윙크, 반쯤 뜬 눈으로 옆보기. 아래 줄: 대사용 입 모양 아·이·우·에·오.

| 묶음 | 셰이프 키 |
|---|---|
| 시선 | `look_L`(캐릭터 왼쪽) `look_R` `look_U` `look_D`, 대각선 보정 `look_LU` `look_LD` `look_RU` `look_RD`, 반눈 보정 `look_L_half` `look_R_half` |
| 눈 | `blink_L` `blink_R` `lid_half` `lid_sleepy` `eye_wide` `iris_small` `eye_squeeze`(> <) `eye_dizzy`(빙글눈) |
| 눈썹 | `brow_up` `brow_down` `brow_sad` |
| 입(대사) | `m_A` `m_I` `m_U` `m_E` `m_O` `mouth_close` |
| 입(표정) | `m_cat`(ω) `m_flat` `m_frown` `m_pout` `m_wail` `m_wavy` `m_yawn` |
| 볼·효과 | `cheek_puff` `fx_blush` `fx_tears` `fx_burst` `fx_anger` `fx_alert` `fx_bulb` `fx_sweat` `fx_dizzy` `fx_sparkle` `fx_steam` |

키를 섞을 때 지킬 규칙(`expressions.json`의 `rules`에도 있습니다):

- 대각선으로 볼 때는 보정 키를 곱한 값으로 함께 켭니다: `look_LU = look_L × look_U` (`LD` `RU` `RD`도 같습니다).
- 반쯤 뜬 눈으로 옆을 볼 때: `look_L_half = look_L × lid_half` (`R`도 같습니다).
- `look_U`·`look_D`에는 `(1 − 감은 정도) × (1 − 0.9 × lid_half)`를 곱합니다. 눈을 감았는데 눈동자가 삐져나오지 않게 하는 규칙입니다.
- 입 모양 키의 합은 1을 넘기지 않습니다.

## 동작

![걷기, 손 흔들기, 윙크, 둘러보기, 말하기](previews/motions.jpg)

| 클립 | 길이 | 내용 |
|---|---:|---|
| `idle` | 3.0초 | 숨쉬기, 고개 기울임, 눈 깜박임 |
| `walk` | 0.8초 | 제자리 걷기 |
| `wave` | 2.2초 | 오른손 흔들기 |
| `wink` | 2.0초 | 손 들고 오른눈 윙크 |
| `look` | 4.0초 | 왼쪽·오른쪽·위를 둘러보기(눈이 먼저, 고개가 조금 늦게) |
| `talk` | 2.3초 | "안녕하세요, 젬짱이에요"에 맞춘 입 모양 |
| `01_smile` … `12_content` | 1.6~3.7초 | 위의 표정 12종 |

트윈테일과 바보털은 고개 움직임을 늦게 따라오도록 흔들림을 구워 넣었습니다. 모든 클립은 처음과 끝이 같은 자세이고, 손이 얼굴·몸을 뚫지 않도록 동작마다 손과 몸 표면 사이 거리를 재서 팔 위치를 맞췄습니다.

## 조작 화면

![조작 화면](previews/viewer.jpg)

`viewer.html`에서 표정 12종(원화와 나란히), 동작, 셰이프 키 슬라이더, 마우스 커서를 따라보는 시선, 한글 문장을 입 모양으로 바꿔 말하기를 시험할 수 있습니다.

## 파일 구성

- 메시 셋: `Body`(셰이프 키 없음), `Face`(얼굴과 눈·입, 셰이프 키 37개), `FX`(효과, 셰이프 키 9개; `fx_tears`는 두 메시에 함께 있어 이름으로는 45개). 셰이프 키가 큰 몸 메시에 붙지 않아 파일과 GPU 메모리가 덜 듭니다.
- 셰이프 키는 바뀌는 점만 저장(glTF sparse accessor)하고 법선 변화량도 들어 있습니다.
- 텍스처: 색 4096², 거칠기·AO 2048², 눈 3072×1024, 효과 팔레트.
- 효과는 머리에 붙은 보조 뼈(`fx_a`~`fx_d`)를 따라 살짝 떠다닙니다.
- Blender, three.js, Unity, Godot 등 일반 glTF 2.0 도구에서 압축 해제 없이 열립니다.

## 만든 과정

1. 치비 디자인 시트로 ImageGen에서 4방향 그림을 만들고, 로컬 TRELLIS.2로 한 덩어리 메시를 뽑았습니다.
2. 부위(머리카락, 피부, 셔츠, 치마, 타이츠, 구두) 이름을 붙이고 표면을 정리한 뒤, 리본·별 핀·단추·멜빵은 따로 모델링해 얹었습니다.
3. 눈, 속눈썹, 눈썹, 입, 표정 효과를 얼굴 곡면 위에 절차적으로 만들고, 모든 표정 모양을 같은 점의 셰이프 키로 만들었습니다.
4. UV를 다시 펴고 부위별 색을 칠한 다음, 뼈 34개와 웨이트, 동작 클립을 스크립트로 만들었습니다.
5. 표정을 하나씩 디자인 시트 칸과 나란히 놓고 대조하며 고쳤습니다.

## 한계

- 손가락 뼈가 없습니다. 브이, 엄지척, 손가락으로 가리키기는 못 하고, 시트의 `번뜩`처럼 손가락을 세우는 표정은 손만 듭니다.
- 삼각형이 37만 개라 휴대폰 게임에 쓰려면 가볍게 줄여야 합니다.
- `walk`는 제자리 걷기이고, 발바닥이 프레임에 따라 바닥에서 2~3mm 어긋납니다.

---

# Gemhwang Chibi (SD) 3D Model (English)

A 0.88 m chibi Gemhwang built from the SD design sheet, made for animation. One GLB (`gemhwang-chibi.glb`, 372k triangles, 34 bones) carries 45 shape keys for gaze (with diagonal and half-lid correctives), blinks and winks, brows, five viseme mouths plus seven expressive mouths, and floating effect parts (tears, steam, anger mark, light bulb, sparkles, dizzy swirls). It has 18 looping clips: the sheet's 12 expressions (`01_smile` … `12_content`) plus `idle`, `walk`, `wave`, `wink`, `look` and `talk`. `viewer.html` is a self-contained page: download it and open it to try expressions, clips, sliders, cursor gaze and Korean text-to-mouth lip sync. `expressions.json` lists the key weights for each expression and the rules for mixing keys. There are no finger bones yet.
