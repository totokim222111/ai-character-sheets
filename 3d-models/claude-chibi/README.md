# 클로드짱 치비(SD) 3D 모델

[`characters/claude`](../../characters/claude)의 SD 디자인 시트(`sheet-chibi.png`)를 3D로 만든 클로드짱 치비입니다. 키는 0.92m입니다. 애니메이션에 쓸 수 있도록 시선, 눈, 입, 표정 효과를 셰이프 키로 넣었고, 손가락 뼈를 넣어 브이·가리키기·엄지척 같은 손 모양을 만들 수 있습니다. 시트의 표정 12가지와 기본 동작 8가지, 손 모양 8가지를 클립으로 넣었습니다. 안경은 따로 떨어진 메시라 벗길 수 있습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·영상 | [`claude-chibi.glb`](claude-chibi.glb) | 527,905 삼각형, 뼈 63개(손가락 20개 포함), 셰이프 키 45개, 동작 28개, 40.7MB |
| 게임 적용 | [`claude-chibi-game.glb`](claude-chibi-game.glb) | 195,067 삼각형. 몸을 줄이고 텍스처를 절반 크기로. 얼굴 부품·손·키·동작은 같음, 23.4MB |
| 바로 보기 | [`viewer.html`](viewer.html) | 내려받아 더블클릭하면 서버 없이 열리는 조작 화면(모델·원화 포함, 55.7MB) |
| 표정 조합 | [`expressions.json`](expressions.json) | 표정 12종의 키 값, 동작 길이와 반복 여부, 손 모양 목록, 키를 섞는 규칙 |

![클로드짱 치비 4방향](previews/turnaround.jpg)

## 표정 12종 (위: 디자인 시트, 아래: 3D)

![디자인 시트와 3D 표정 비교](previews/expressions-vs-sheet.jpg)

동작 클립 이름은 시트 순서대로 `01_analysis`(분석) `02_delight`(기쁨) `03_proud`(뿌듯) `04_pout`(삐침) `05_angry`(버럭) `06_shock`(깜짝) `07_tears`(울먹) `08_sleepy`(꾸벅) `09_suspicious`(의심) `10_idea`(번뜩) `11_embarrassed`(부끄) `12_lecture`(설명)입니다. 각 클립에는 표정, 효과(눈물, 김, 화남 표시, 전구 등), 고개·팔·손가락 동작이 함께 들어 있고 끊김 없이 반복됩니다. 시트에서 안경을 벗은 표정은 클립 안에서도 안경이 사라지고, `01_analysis`에서는 태블릿을 듭니다.

## 시선 · 눈 · 입

![시선과 입 모양](previews/gaze-and-mouth.jpg)

위 줄: 정면, 오른쪽 위, 왼쪽 아래, 윙크, 반쯤 뜬 눈으로 옆보기. 아래 줄: 대사용 입 모양 아·이·우·에·오.

| 묶음 | 셰이프 키 |
|---|---|
| 시선 | `look_L`(캐릭터 왼쪽) `look_R` `look_U` `look_D`, 대각선 보정 `look_LU` `look_LD` `look_RU` `look_RD` |
| 눈 | `blink_L` `blink_R` `happy_L` `happy_R`(^^ 눈) `lid_half` `eye_wide` `iris_small` `eye_angry` `eye_sad` |
| 눈썹 | `brow_up` `brow_down` `brow_sad` |
| 입(대사) | `m_A` `m_I` `m_U` `m_E` `m_O` `mouth_close` |
| 입(표정) | `m_open` `m_grin` `m_shout` `m_wail` `m_pout` `m_frown`. 입 키가 모두 0이면 작은 ∧ 입입니다 |
| 볼·효과 | `cheek_puff` `fx_blush` `fx_tears` `fx_steam` `fx_anger` `fx_alert` `fx_bubble` `fx_bulb` `fx_burst` `fx_sparkle` `fx_flutter` |
| 소품 | `glasses_off`(1이면 안경을 벗음) `fx_tablet`(1이면 태블릿이 나타남) |

키를 섞을 때 지킬 규칙(`expressions.json`의 `rules`에도 있습니다):

- 대각선으로 볼 때는 보정 키를 곱한 값으로 함께 켭니다: `look_LU = look_L × look_U` (`LD` `RU` `RD`도 같습니다).
- `look_U`·`look_D`에는 `(1 − 감은 정도) × (1 − 0.9 × lid_half)`를, `lid_half`·`eye_wide`·`iris_small`에는 `(1 − 감은 정도)`를 곱합니다. 눈을 감았는데 눈동자가 삐져나오지 않게 하는 규칙입니다.
- 입 모양 키의 합은 1을 넘기지 않습니다.
- 효과 키는 0이면 한 점으로 접혀 보이지 않고, 1이면 켜집니다.

## 동작과 손 모양

![동작과 손 모양](previews/motions.jpg)

| 클립 | 길이 | 내용 |
|---|---:|---|
| `idle` | 4.0초 | 숨쉬기, 고개 기울임, 눈 깜박임 (반복) |
| `walk` | 1.0초 | 제자리 걷기 (반복) |
| `wave` | 2.5초 | 오른손 흔들기 (한 번) |
| `cheer` | 2.4초 | 두 주먹 들고 신나게 (한 번) |
| `wink` | 2.0초 | 브이 하며 윙크 (한 번) |
| `look` | 4.0초 | 둘러보기 (반복) |
| `talk` | 2.3초 | 대사 입 모양 예시 (반복) |
| `confident` | 2.7초 | 손가락을 들고 눈을 감았다 뜨는 자신만만 (한 번) |
| `01_analysis` … `12_lecture` | 1.6~3.7초 | 위의 표정 12종 (반복) |
| `hand_relax` `hand_fist` `hand_paw` `hand_point` `hand_vsign` `hand_thumbsup` `hand_hold` `hand_open` | 1프레임 | 손 모양. 다른 동작 위에 섞을 때는 손가락 뼈(`thumb` `index` `middle` `ring` `pinky`) 채널만 가져다 씁니다 |

## 조작 화면

![조작 화면](previews/viewer.jpg)

`viewer.html`에서 표정 12종(원화와 나란히), 동작, 손 모양, 안경 쓰기·벗기, 셰이프 키 슬라이더, 마우스 커서를 따라보는 시선, 한글 문장을 입 모양으로 바꿔 말하기를 시험할 수 있습니다.

## 파일 구성

- 메시 다섯: `Body`(몸·옷·머리카락·리본, 볼 키 `cheek_puff`), `FaceParts`(속눈썹·눈꺼풀·흰자·눈동자·입·효과, 셰이프 키 42개), `Hands`(손가락 뼈를 따르는 손), `Glasses`(키 `glasses_off`), `Tablet`(키 `fx_tablet`).
- 뒷머리와 옆·뒤 리본에도 뼈가 있어 동작에 맞춰 흔들립니다.
- 셰이프 키는 바뀌는 점만 저장(glTF sparse accessor)하고 법선 변화량도 들어 있습니다.
- 일반 glTF 2.0 파일이라 압축 해제 확장이 필요 없습니다. 블렌더(EEVEE)와 three.js에서 확인했고, Unity·Godot 등 다른 도구에서는 열어 보지 않았습니다.
- 얼굴을 크게 잡을 때는 눈 재질(`Eyelid` `EyeWhite` `Iris`)의 그림자 드리우기를 끄고, 눈꺼풀(`Eyelid`)은 그림자를 받게 둡니다. 눈꺼풀이 그림자를 받지 않으면 앞머리 그림자가 눈 위에서 끊겨 보입니다.

## 만든 과정

1. 치비 디자인 시트로 ImageGen에서 4방향 그림을 만들고, 로컬 TRELLIS.2로 3D 메시를 뽑았습니다.
2. 머리카락, 피부, 옷, 리본을 나누고 표면을 정리한 뒤, UV를 다시 펴고 부위별 색을 칠했습니다.
3. 눈, 속눈썹, 눈썹, 입, 표정 효과를 얼굴 곡면 위에 절차적으로 만들고, 모든 표정 모양을 같은 점의 셰이프 키로 만들었습니다. 안경과 태블릿은 별도 메시로 만들었습니다.
4. 손을 새로 만들어 손가락 뼈 20개를 넣고, 뼈 63개와 웨이트, 동작 클립을 스크립트로 만들었습니다.
5. 표정을 디자인 시트 칸과 나란히 놓고 대조했습니다. 웨이트 합, 반복 이음새(0mm), 발과 바닥 사이(0.7mm 이내)는 스크립트로 검사했습니다.

## 한계

- 앞머리가 시트처럼 잘게 갈라지지 않고 굵은 가닥 몇 개로 되어 있습니다. 옆에서 보면 귀 뒤쪽 머리 한 가닥이 결이 적어 뭉툭해 보입니다.
- `05_angry` `06_shock` `12_lecture`의 입과 `07_tears`의 눈물은 시트보다 작고, `11_embarrassed`의 홍조는 시트보다 옅습니다.
- `03_proud`에서 안쪽 손 엄지가 조끼에 약 1.4cm, `confident`에서 손가락 끝이 옆머리에 약 4mm 겹칩니다. `03_proud`의 겹침은 앞쪽 손과 소매에 가려집니다.
- `walk`는 제자리 걷기입니다.

---

# Claude Chibi (SD) 3D Model (English)

A 0.92 m chibi Claude built from the SD design sheet, made for animation. `claude-chibi.glb` (528k triangles, 63 bones including 20 finger bones) carries 45 shape keys for gaze (with diagonal correctives), blinks, ^^ eyes, half lids, brows, six viseme mouths plus six expressive mouths, cheek puff, ten pop-in effect parts, and two props: `glasses_off` removes the glasses and `fx_tablet` brings up a tablet. It has 28 clips: the sheet's 12 expressions (`01_analysis` … `12_lecture`), `idle`, `walk`, `wave`, `cheer`, `wink`, `look`, `talk`, `confident`, and eight single-frame hand poses (take only the finger-bone channels when layering them). `claude-chibi-game.glb` is a lighter build (195k triangles, half-size textures) with the same face, hands, keys and clips. `viewer.html` is a self-contained page: download it and open it to try expressions, clips, hand poses, glasses on/off, sliders, cursor gaze and Korean text-to-mouth lip sync. `expressions.json` lists the key weights for each expression and the rules for mixing keys.
