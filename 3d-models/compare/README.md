# 3D 모델 비교

딥시크 [메이드복](../deepseek/README.md)과 [운동복](../deepseek/workout/README.md)의 정식 3D 모델은 Wave입니다. 아래 단체 사진은 이전 버전입니다.

[**3D 비교 뷰어 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)　·　[모델 목록과 SHA-256](final-models.json)　·　[Three.js 연동](../physics/README.md)

지피·젬·클로드·그록·딥시크의 기본복과 운동복 12종을 원본과 게임용으로 제공합니다. 지피는 자켓 ON·OFF와 운동복, 클로드는 기본복과 두 기장의 운동복을 고를 수 있습니다.

![5인 12착장](previews/full.jpg)

[사선](previews/angle.jpg)　·　[측면](previews/side.jpg)　·　[후면](previews/back.jpg)

HTML을 내려받아 열면 인터넷으로 선택한 모델을 불러옵니다. **나란히**를 누르면 왼쪽에 직전 공개본, 오른쪽에 최신본이 표시됩니다. 지피 운동복은 직전 운동복과, 클로드 숏 크롭은 이전 기본 크롭과 비교합니다. 딥시크는 **얼굴 위에서**와 **얼굴 아래에서**로 볼과 턱선을 확인할 수 있습니다. [얼굴 비교 사진](../deepseek/previews/wave-close.png)

**직접 조작**에서 WASD로 이동하고 Shift로 달립니다. 키를 놓으면 급정지하고 Space로 점프합니다. 드래그로 시점을 돌리고 휠로 확대합니다. P로 멈추고 화살표로 한 프레임씩 확인합니다.

## 이전 비교 자료

[**반동 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/rebound.html)　·　[WASD로 직접 움직이기](../physics/README.md#직접-움직이기)　·　[점프와 착지 영상 · 0.25배속](rebound.mp4)　·　[모델별 측정값](rebound-checks.json)

**지피 최신판**(원본·고품질·중품질)은 [이전 최종본과 나란히 보는 HTML](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/index.html)에서 비교하세요. [사용법](#같은-시점으로-비교하기)　·　[달라진 점](../chatjip/README.md#이전-최종본에서-달라진-점)

**지피 자켓 ON·OFF**의 [기본 대기와 이동](../chatjip/README.md#맨손-대기와-이동)은 맨손입니다. 게임용 비교 화면에서 동작 목록의 **창 전투**를 열면 기존 32개 동작을 고를 수 있습니다. 맨손 동작이 없던 이전 게임용 모델에는 같은 팔·다리 동작을 옮겨 왼쪽에 표시합니다. 두 모델의 내장 동작을 그대로 비교하는 창 전투와 구분해 보세요.

**반동 비교**를 열면 [직전본 b8c2b18](https://github.com/totokim222111/ai-character-sheets/commit/b8c2b18f4e01e9217ab9fc3a53d1dc1e3de556ae)과 수정본이 같은 속도로 내려오다 멈춥니다. 카메라는 몸통을 따라갑니다. **스페이스**로 멈추고 **← →**로 한 프레임씩 움직여 보세요. 0.33초에 몸통이 멈추고 0.43~0.45초에 하단이 가장 낮아집니다. 0.60~0.62초에는 하단이 위로 되돌아옵니다.

화면 위 숫자는 상의 앞면을 세 높이에서 잰 평균 수직 이동량입니다. 음수는 아래, 양수는 위입니다. 지피 게임용 자켓 ON은 겉감과 안감을 포함한 여러 겹의 평균입니다. 표는 60 Hz에서 몸통을 초속 0.6 m로 20프레임 내린 뒤 멈춘 결과입니다. 쇄골에 가까운 상단은 네 착장 모두 0.01 mm 미만으로 움직였습니다.

| 게임용 | 중단 최저점 | 하단 최저점 | 정지 후 하단 최저점까지 | 하단 반동 |
|---|---:|---:|---:|---:|
| 지피 자켓 OFF | −2.29 mm | −8.91 mm | 7프레임 | +2.64 mm |
| 지피 자켓 ON | −1.86 mm | −4.74 mm | 6프레임 | +1.05 mm |
| 젬 | −2.04 mm | −7.75 mm | 7프레임 | +2.00 mm |
| 클로드 | −1.57 mm | −6.11 mm | 6프레임 | +1.22 mm |

뷰어는 각 버전의 물리를 불러와 수직 급정지 동작을 계산합니다. 다른 동작을 선택하면 각 GLB의 내장 키를 재생합니다. **영상**은 게임에서 네 착장이 같은 입력으로 걷고 달리고 착지하는 장면입니다. 하단의 수치는 매 프레임 같은 자세에서 상체 보조 본만 기본 위치로 돌렸을 때와의 차이입니다. 착지와 제동이 이어지므로 수직 급정지보다 진폭이 큽니다.

[반동 수정 당시](https://github.com/totokim222111/ai-character-sheets/commit/70d7c03f224209240d6464440dad88dca6960af1) 실시간 이동 8,000프레임과 내장 동작 160개의 16,276개 시점에서 상의와 지정된 이웃 면을 검사했습니다. 검사한 쌍에서 두 면이 모두 불투명한 교차는 검출되지 않았습니다. 지피 게임용의 마스크로 가려지는 영역과 자켓의 안감·겉감 사이에는 겹치는 삼각형이 남습니다. 젬은 숙인 자세를 옆에서 보면 양쪽 멜빵이 겹쳐 두꺼워 보일 수 있습니다. 검사한 영역과 자세, 알파 표본 조건은 [검사 기록](rebound-checks.json)에 있습니다.

오프라인 비교판은 `b8c2b18`의 최종 GLB 10개와 당시의 `physics/character-physics.mjs`를 원래 파일명으로 한 폴더에 모아 만듭니다. 의존성 설치 후 `compare/src`에서 `node build.mjs --offline --rebound-from ./previous --dest ./offline-rebound`를 실행하세요. 결과물인 `rebound.html`과 `data/`를 함께 보관하세요. 전체 웹 빌드는 Git에서 기준 버전의 물리 모듈을 읽습니다. 커밋 기록이 없으면 `node build.mjs --previous-physics ./previous/character-physics.mjs`를 사용하세요.

## 기본 실루엣 비교

[**실루엣 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/contour.html)　·　[게임에서 본 차이 · 0.5배속](contour.mp4)　·　[측면과 단색 렌더](contour.jpg)　·　[모델별 검사 기록](contour-checks.json)

[실루엣 수정 전 8c564f8](https://github.com/totokim222111/ai-character-sheets/commit/8c564f87b5151478c28639c8a194a723251e4b45)과 현재 모델을 같은 카메라와 시간으로 비교합니다. 지피 자켓 OFF의 맨손 대기 자세로 열립니다. **측면**에서 목 아래부터 허리까지 선을 따라가 보세요. **클레이**를 켜면 색과 원단 무늬가 빠지고 알파 마스크의 재단선은 남습니다. **차이 강조**는 화면에 나타난 색과 음영 차이도 함께 표시합니다.

| 게임용 모델 | 상의 단면 높이 | 위쪽 앞면의 변화 | 가장 돌출된 지점의 전후 변화 |
|---|---:|---:|---:|
| 지피 자켓 OFF | 1,325 mm | −16.8 mm | +5.7 mm |
| 지피 자켓 ON 안쪽 상의 | 1,325 mm | −18.1 mm | +3.9 mm |
| 젬 셔츠 | 1,320 mm | −21.4 mm | +6.3 mm |
| 클로드 조끼 | 1,415 mm | −18.6 mm | +7.7 mm |

기본 자세에서 몸통 중심으로부터 좌우 42~88 mm 구간의 상의를 수평으로 잘라 가장 앞쪽의 Z 좌표를 비교했습니다. 마지막 열은 표에 적힌 높이에서 22~105 mm 아래를 1 mm 간격으로 살펴 찾은 최대 Z의 변화입니다. 음수는 몸통 쪽, 양수는 앞쪽입니다. 수치는 원본 좌표계에서 잰 옷의 위치 변화입니다.

실루엣을 검토할 때 [You + All의 긴소매 상의 착용 사진](https://youandallfashion.com/products/black-top-long-sleeve-side-ruched-supersoft-cjc2006-84jb-1)과 [Athletic Grace의 측면 렌더](https://www.turbosquid.com/3d-models/athletic-grace-3d-model-2183408)를 참고했습니다. 기존 캐릭터의 메시, 배색, 표정과 리그를 사용했습니다.

이 절의 영상과 단면 측정은 실루엣을 수정하던 당시의 기록입니다. HTML에서는 각 버전의 GLB에 저장된 동작을 재생합니다. 지피 게임용에는 비교를 위한 맨손 대기·걷기·달리기를 더했습니다. 실시간 물리가 적용된 움직임은 영상과 [WASD 플레이](../physics/README.md#직접-움직이기)에서 확인하세요.

오프라인 비교판을 만들려면 `8c564f8`의 최종 GLB 10개를 원래 파일명으로 한 폴더에 모으세요. 의존성 설치 후 `compare/src`에서 `node build.mjs --offline --contour-from ./previous --dest ./offline-contour`를 실행합니다. `previous`는 이전 GLB를 모은 폴더입니다. `contour.html`과 같은 빌드의 `data/`를 함께 옮기세요.

## 이전 상체 조정

[**상체 수정 전후 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/balance.html)　·　[게임에서 본 전후 차이 · 0.5배속](balance.mp4)　·　[사선과 측면](balance.jpg)　·　[검사 기록](balance-checks.json)

이전 비교 화면은 지피 자켓 OFF·ON, 젬, 클로드의 [기준 버전](https://github.com/totokim222111/ai-character-sheets/commit/0f4ec1deecde9b8163f0d5c279c5f96de52676bf)과 현재 파일을 나란히 보여 줍니다. HTML을 저장하고 브라우저에서 열면 지피 자켓 OFF의 상체가 먼저 나옵니다. **측면**으로 돌려 윗선과 밑선을 비교한 뒤 **차이 강조**로 바뀐 곳을 확인할 수 있습니다.

이 화면은 두 GLB에 저장된 동작을 같은 시각에 재생합니다. 이 절의 영상과 측정값은 `0f4ec1d`에서 `8c564f8`로 바뀌었을 때의 기록입니다. 영상은 같은 입력으로 각 버전의 Three.js 실시간 물리를 구동한 결과입니다. 직접 이동하려면 [모션 플레이](../physics/README.md#직접-움직이기)를 여세요.

오프라인판을 만들려면 직전 버전의 최종 GLB 10개를 파일명 그대로 한 폴더에 모으세요. 의존성을 설치한 뒤 이 폴더의 `src`에서 `node build.mjs --offline --balance-from ./previous --dest ./offline-balance`를 실행합니다. `previous`는 이전 파일을 모은 폴더이며 결과물은 `balance.html`과 `data/`입니다. 다른 비교판과는 별도 폴더에 보관하세요.

[**Three.js 실시간 물리와 게임 연결 예제**](../physics/README.md)　·　[외부 모션 비교 영상](../physics/physics.mp4)

[**동작 비교 HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/motion.html)　·　[달리기 비교 영상](motion.mp4)　·　[동작 검사 수치](motion-checks.json)

[**지피 상의 수정 전후 비교 HTML**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/fit.html)　·　[같은 각도에서 본 차이와 검수 결과](../chatjip/README.md#지피-상의-수정-전후)

지피 전용 비교 화면은 기존 플레이 버전 `9cc7799`와 현재 버전을 불러옵니다. 게임용에는 맨손 대기·걷기·달리기를 같은 조건으로 재생하는 항목 세 개를 더했습니다. 기존 32개 동작도 선택할 수 있습니다.

## 플리츠와 상체 움직임

세 캐릭터 동작 비교 화면의 왼쪽은 [직전본 6c1dfa2](https://github.com/totokim222111/ai-character-sheets/tree/6c1dfa28e2a16fabac75a98dee96f16e6e98c632/3d-models)이고 오른쪽은 이번 수정본입니다. HTML을 저장해 열면 두 모델을 GitHub에서 내려받습니다. 로컬 웹 서버로 열 경우에도 왼쪽 파일은 고정된 커밋에서 읽습니다. 아래 마감 비교 화면은 최초 수정 전 버전과 이번 수정본을 보여 줍니다.

![젬의 무릎이 올라갈 때 양옆으로 떨어지는 플리츠](pleats.jpg)

- **허리·치마**에서 젬의 달리기 0.23초 전후를 보세요. 한쪽 무릎이 올라갈 때 앞판 일부가 허벅지를 따라가고 반대쪽 주름은 아래로 처집니다. 클로드 달리기는 0.32초 전후가 좋습니다. 방향키로 1/60초씩 이동할 수 있습니다.
- **상체**에서 지피의 자켓 ON과 OFF를 바꿔 보면 착지 후 복원 속도와 회전 차이를 확인할 수 있습니다. **차이 강조**는 같은 카메라에서 렌더링한 두 프레임의 밝기와 색 차이를 표시합니다. 조명과 가려짐도 포함됩니다.
- 네 착장 모두 몸통 가속도에 반응하는 이동과 회전을 GLB에 기록했습니다. 젬과 클로드는 주름 네 영역의 모프와 보조 본을 함께 재생하세요. 앉기와 저자세에서는 기존 피복 동작을 유지합니다. GLB 단독 재생에서는 이 동작을 사용합니다. 외부 모션에는 [실시간 모듈](../physics/README.md)을 연결하세요.

### 이번 동작 검사

당시 10개 GLB에 포함된 160개 동작을 각각 다섯 시점에서 WebGL로 재생했습니다. 비정상 본 행렬과 glTF Validator 오류는 없었습니다. 지피 게임용의 기존 경고는 자켓 ON 16개, OFF 18개입니다.

- 젬과 클로드의 걷기·달리기·전력질주에서 초당 60회와 끝 지점을 검사했습니다. PBR과 게임용의 치마 대 스타킹·속안감 교차선은 모두 0이었습니다. 두께가 있는 치마 자체의 겉면과 안쪽에 남은 겹침과는 별도입니다.
- 같은 세 동작의 PBR에서 치마 내부의 비인접 삼각형 교차선 길이를 합산했습니다. 클로드는 약 80%, 젬은 약 99% 줄었습니다. 클로드 소매·블라우스와 조끼의 교차, 치마 자체의 일부 겹침은 남아 있습니다. 이 수치는 화면에서 보이는 관통 횟수나 깊이가 아닙니다.
- 검사 JSON의 `estimatedSideViewPixels`는 정지 자세 차이를 제외한 옆모습의 정점 변위입니다. 2.04m를 608픽셀로 환산했고 `p95`는 전체 정점·시점의 95백분위입니다. 실제 화면 픽셀을 센 값과는 다릅니다. 게임 엔진과 실기기, 임의의 모션 혼합은 확인하지 않았습니다.

## 최초 수정 전과 마감 비교

[**HTML 비교 뷰어 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/index.html)　·　[파일과 동작 목록](manifest.json)　·　[지피·젬 최신판 목록](latest.json)　·　[검사 수치](checks.json)　·　[다각도 얼굴 사진](orbit.jpg)

이 뷰어에서 지피와 젬은 직전 최종본(`*-final.glb`)과 최신판을 비교합니다. 최신판은 지피의 [새 원본·고품질·중품질](../chatjip/README.md#현재-권장-파일)과 젬의 [v5](../gemhwang/README.md#현재-권장-파일--v5)입니다. 클로드는 최초 수정 전 파일과 아래 표의 파일을 비교합니다.

아래 그림은 왼쪽부터 지피 자켓 ON, 지피 자켓 OFF, 젬, 클로드이며, 지피와 젬도 직전 최종본일 때 찍은 것입니다. 젬과 클로드의 이전 파일은 [수정 전 커밋](https://github.com/totokim222111/ai-character-sheets/tree/febeb19483348a3f64fced1895178ce7cf343bbd/3d-models)과 같은 경로에 그대로 있습니다.

![네 착장의 상반신과 이동 동작](cast.jpg)

| 모델 | 편집·근접 촬영용 원본 | 게임용 | 게임용 삼각형 | 내장 동작 |
|---|---|---|---:|---|
| **지피 자켓 ON 최신판** | [PBR](../chatjip/original/chatjip-jacket-refined.glb) | [고품질 24.0 MiB](../chatjip/game/chatjip-game-jacket-high.glb) · [중품질 9.0 MiB](../chatjip/game/chatjip-game-jacket-medium.glb) | 86,059 / 54,350 | 원본 3개, 게임 35개 |
| **지피 자켓 OFF 최신판** | [PBR](../chatjip/original/chatjip-no-jacket-refined.glb) | [고품질 29.2 MiB](../chatjip/game/chatjip-game-no-jacket-high.glb) · [이전 중품질 8.1 MiB](../chatjip/game/chatjip-game-no-jacket-medium.glb) | 76,436 / 47,419 | 원본 4개, 고품질 36개 |
| 지피 자켓 ON 직전 최종본 | [PBR](../chatjip/original/chatjip-jacket-final.glb) | [모바일 3.23 MiB](../chatjip/game/chatjip-game-jacket-final.glb) | 25,933 | 원본 3개, 게임 35개 |
| 지피 자켓 OFF 직전 최종본 | [PBR](../chatjip/original/chatjip-no-jacket-final.glb) | [모바일 3.05 MiB](../chatjip/game/chatjip-game-no-jacket-final.glb) | 31,445 | 원본 3개, 게임 35개 |
| **젬 최신판 (v5)** | [PBR](../gemhwang/original/gemhwang-pbr_v5.glb) · [카툰](../gemhwang/original/gemhwang-toon_v5.glb) | [고품질 47.7 MiB](../gemhwang/game/gemhwang-game-high_v5.glb) · [중품질 8.3 MiB](../gemhwang/game/gemhwang-game-mid_v5.glb) | 81,891 / 45,921 | 원본·고품질 13개 |
| 젬 직전 최종본 | [PBR](../gemhwang/original/gemhwang-pbr-final.glb) · [카툰](../gemhwang/original/gemhwang-toon-final.glb) | [PC 30.05 MiB](../gemhwang/game/gemhwang-game-final.glb) | 93,663 | 각 12개 |
| 클로드 | [PBR](../claude/original/claude-pbr-final.glb) · [카툰](../claude/original/claude-toon-final.glb) | [PC 32.84 MiB](../claude/game/claude-game-final.glb) | 132,521 | 각 18개 |

## 같은 시점으로 비교하기

[뷰어 파일](index.html)을 **Download raw file**로 저장하고 Chrome이나 Edge에서 엽니다. 모델은 선택할 때 GitHub에서 불러옵니다. 전체 저장소가 있다면 루트에서 `python -m http.server 8000 --bind 127.0.0.1`을 실행하고 [로컬 뷰어](http://127.0.0.1:8000/3d-models/compare/)를 열면 로컬 GLB를 사용합니다.

![동기화 비교 화면](viewer.jpg)

- 두 모델은 같은 카메라, 조명, 재생 시간을 공유합니다. 왼쪽이 이전판, 오른쪽이 수정본입니다. 세로 화면에서는 위아래로 배치합니다.
- 지피와 젬은 오른쪽 위 **모델**에서 고해상도 PBR, 게임용 고품질, 게임용 중품질을 고릅니다. 젬에는 카툰도 있습니다. 젬 게임용의 비교 기준은 두 품질 모두 직전 게임용입니다. **달리기**를 **왼쪽 사선**으로 보면 팔 각도와 겨드랑이의 차이가 잘 보입니다. 표정 목록에서 **새 표정**이라고 적힌 항목은 이전 파일에 없어 오른쪽만 바뀝니다.
- 드래그로 회전하고 휠이나 두 손가락으로 확대합니다. 우클릭 드래그로 중심을 옮기고 더블클릭으로 시점을 초기화합니다.
- **눈 → 왼쪽 사선 → 눈 감기**로 놓고 강도를 천천히 올리면 앞머리, 속눈썹, 흰자의 경계를 볼 수 있습니다. **클레이**로 바꾸면 면의 굴곡을 확인할 수 있습니다.
- **게임용 → 지피 → light3**에서 재생 속도를 0.25배로 바꾸고 0.20초 근처를 보세요. 시간 막대로 비교하거나 캔버스를 누른 뒤 좌우 방향키로 1/60초씩 옮길 수 있습니다. 젬은 전력 질주와 앉기, 클로드는 달리기와 주문 동작에서 머리카락과 치맛단을 비교하기 좋습니다.
- 클로드 게임용은 원본과 같은 메시에서 텍스처의 해상도를 조정했습니다.

## 얼굴과 실루엣

각 쌍의 왼쪽은 이전판, 오른쪽은 수정본입니다. 원래 얼굴의 비율과 색을 유지하면서 시선을 가리는 머리 끝과 눈을 감을 때 맞물리는 가장자리를 조정했습니다.

![네 착장의 사선 얼굴 비교](portrait.jpg)

- **지피**는 앞머리 끝을 나눠 푸른 홍채의 윗부분을 드러냈습니다. 눈꺼풀과 입꼬리의 곡선을 부드럽게 하고 두 착장에 맞춰 단발 끝의 움직임을 나눴습니다.
- **젬**은 눈의 윗선을 조금 열고 눈썹과 앞머리의 간격을 조정했습니다. 양 갈래 머리의 아래쪽이 셔츠에 접근하면 살짝 바깥으로 흐르도록 했습니다.
- **클로드**는 안경 너머로 눈매가 읽히도록 홍채·하이라이트와 앞머리를 정리했습니다. 눈을 감을 때 윗눈꺼풀 밖으로 나오던 흰자를 안으로 넣고, 블라우스와 조끼의 겨드랑이 접점을 다듬었습니다.

## 움직임과 게임 적용

![지피의 일어나기, 창 공격과 팔 들기 전후](movement.jpg)

- 팔꿈치에 보조 관절 두 개를 추가해 위팔과 아래팔 사이의 굽힘과 비틀림을 나눴습니다. 기존 본 이름을 유지했습니다. 지피의 다리에는 동작에서 누락된 보정 본의 회전을 보완했습니다.
- 몸통 가속도에 따라 상체와 의상이 함께 움직입니다. 가슴의 2차 움직임은 양쪽의 공통 이동을 크게 두고 옷에 따라 진폭을 제한했습니다. 단발, 양 갈래 머리, 장발의 끝부분은 반응 속도와 감쇠를 달리했습니다. 지피의 자켓 앞단은 허벅지가 올라올 때 함께 들립니다.
- 젬과 클로드의 플리츠는 둘레 24구간에서 높이별로 따로 움직입니다. 보행 시 허벅지와의 간격을 반영하고 밑단에 지연과 감쇠를 적용했습니다. 앉기와 낮은 자세에는 기존 다리 회피 동작을 유지했습니다.
- 이 보정은 **내장 클립의 키프레임**으로 재생됩니다. 외부 모션이나 다른 체형, 게임 내 IK와 모션 혼합에서는 각 엔진의 충돌 설정을 확인하세요. [실시간 모듈](../physics/README.md)은 자체 계산을 사용하는 본의 저장된 보정을 매 프레임 교체합니다. 다른 스프링 모듈과 중복 적용하지 마세요.
- 지피의 두 모바일 파일은 Meshopt와 KTX2를 사용합니다. 뷰어에는 디코더가 들어 있습니다. 젬·클로드 게임용은 PC를 기준으로 했고 카툰 원본은 외곽선 메시가 추가됩니다.

### 지피의 창 궤적

두 착장의 기존 창 동작 32개 중 22개에서 팔을 조정했습니다. 13개의 양손 공격에서 창대와 양손을 함께 이동하고 5개 동작에서 추가로 창 위치를 조정했습니다. **창끝을 따라가는 공격 판정이나 고정된 타격 범위가 있다면 궤적을 다시 맞춰 주세요.** `tipFront`와 `tipBack` 노드를 유지했습니다. 가장 큰 손목 위치 보정은 `heavy2_2`의 약 46.4cm입니다. 별도 게임 프로젝트나 배포본은 변경하지 않았습니다.

| 구분 | 검사 전 | 수정 후 |
|---|---:|---:|
| `getUp` 오른쪽 위팔의 가장 큰 회전 변화량 · 1/60초 | 164.075° | 15.440° |
| 같은 동작의 오른쪽 아래팔 | 133.449° | 34.114° |
| 수정한 팔의 가장 큰 국소 회전 변화량 · 위팔과 아래팔 | 175.541° | 85.464° |
| 창대가 머리·몸통 검사 구체에 들어간 시점 · 착장별 1,375개 | 582 | 0 |

초당 60개 시점에 양 끝을 포함해 검사했습니다. 창의 중심에서 앞뒤 1.3m인 선분과 머리·목·몸통·골반에 둔 일곱 구체 사이의 최단 거리를 사용했습니다. 반지름은 순서대로 145, 95, 149, 160, 131, 120, 147mm입니다. 13개 공격에서 창에 대한 양 손목의 상대 위치 차이는 최대 0.001mm 미만입니다. 빠른 공격의 손목 회전, 창날의 실제 두께와 손가락, 프레임 사이의 접촉은 이 검사에 포함되지 않습니다.

## 직전본 6c1dfa2의 메시 검수 기록과 한계

[부위별 전체 값](checks.json)의 `contactSegments`는 접촉한 삼각형 쌍의 교차 선분 길이를 합한 값입니다. 동작별 시작부터 끝까지 등간격 7개 시점을 검사합니다. 의도한 봉제선과 의상 안쪽의 겹침도 집계됩니다. 감소율은 화면에서 보이는 관통 횟수나 깊이와 다릅니다.

| 기준 | 표본 | 부위 | 교차선 길이 합계의 변화 |
|---|---:|---|---:|
| 지피 ON | 245 | 자켓 밑단과 반바지 | 87.87% 감소 |
| 지피 ON | 245 | 자켓 밑단과 허벅지 | 38.36% 감소 |
| 지피 OFF | 245 | 몸통과 홀터넥 | 18.88% 감소 |
| 젬 | 84 | 머리카락과 셔츠 | 53.37% 감소 |
| 젬 | 84 | 목과 셔츠 | 78.62% 감소 |
| 클로드 원본 | 126 | 소매와 조끼 | 31.63% 감소 |
| 클로드 게임용 | 126 | 소매와 조끼 | 29.23% 감소 |

- 지피는 고해상도 파일에 공용 3개와 **변경 전** 게임 모션 32개를 같은 기준으로 적용했습니다. 모바일 파일 자체의 창·관절 검사는 위의 별도 수치입니다. 젬은 PBR, 클로드는 PBR과 게임용을 각각 검사했습니다. 이 표는 선택한 부위에 한정됩니다.
- 젬과 클로드는 검사한 구간에서 치마와 스타킹·안감의 교차선이 전후 모두 0이었습니다. 지피 ON의 홀터넥과 자켓은 106.8mm에서 107.3mm로 소폭 증가했습니다. 젬의 멜빵과 셔츠에서 5개, 클로드의 소매와 조끼에서 원본 2개·게임용 7개의 새 접촉 시점이 생겼습니다. 다른 시점에 감소한 길이까지 합치면 이 두 부위의 교차선 총길이는 줄었습니다.
- 10개 GLB 모두 Khronos glTF Validator 오류 0건입니다. 지피 게임용은 KTX2 인식, 탄젠트 생성, 스킨 노드 배치 등으로 ON 16개, OFF 18개의 경고가 남았습니다. 압축 해제 후 원본 버퍼와 대조하고 WebGL에서 재생했습니다.
- Blender의 별도 게임용 검사에는 면적이 0인 UV, 겹친 면, 젬의 머리카락 미세 퇴화면과 분리된 눈 장식 등이 남아 있습니다. 가져오기 과정의 본 표시용 Icosphere도 포함됩니다. 해당 프로필은 네 착장 모두 미통과입니다. `blenderGameProfile`에 전후 건수를 기록했습니다.
- 최초 마감 비교 당시 뷰어는 10개 파일의 총 160개 클립을 각각 다섯 시점에서 검사했습니다. 지피 모바일 파일은 추가로 각 1,375개 시점에서 뼈 행렬의 유효성을 확인했습니다. Blender에서 고해상도 네 착장을 다시 열어 렌더했습니다. 실제 게임 엔진과 실기기에서의 성능 및 임의의 자세는 검증 범위 밖입니다.

## 소스와 이용 조건

[목록](manifest.json)의 J와 N은 지피 자켓 ON과 OFF, G와 C는 젬과 클로드입니다. 소문자는 게임용이고 T와 U는 젬과 클로드 카툰입니다. 비교 뷰어, [실시간 물리 비교](../physics/README.md#실시간-물리-비교), [WASD 플레이](../physics/README.md#직접-움직이기)는 지피의 J·N·j·n과 젬의 G·T·g를 [최신판 목록](latest.json)의 파일로 바꿔 읽습니다. 반동·실루엣·상체·동작·상의 비교 화면은 당시 기록이므로 원래 목록을 씁니다. 파일별 SHA-256, 기준 파일, 크기, 삼각형 수, 동작 이름을 함께 기록했습니다.

[뷰어 소스](src/)에서 `npm install` 후 `npm run build`로 HTML을 다시 만들 수 있습니다. 전체 GLB가 있는 저장소에서 `npm run offline`을 실행하면 `src/offline`에 HTML과 `data` 폴더가 생깁니다. 두 항목을 함께 옮기면 인터넷 없이 열립니다.

모델은 저장소의 [Unlicense](https://unlicense.org)를 따릅니다. [공용 모션 출처](../motions/dots-verified/Quaternius-CC0.txt)와 [클로드 모션 출처](../claude/README.md#sources)를 유지했습니다. 뷰어의 [Three.js와 meshoptimizer](MIT.txt), [ktx-parse와 zstddec](KTX-LICENSES.txt), [Basis Universal](APACHE-2.0.txt)에는 각각의 라이선스가 적용됩니다.

### 지피 전용 오프라인 비교 파일

커밋 `9cc7799`의 `chatjip/original`과 `chatjip/game`에서 파일명이 `-final.glb`로 끝나는 지피 모델 네 개를 한 폴더에 모으세요. 빌드 의존성을 설치한 뒤 `3d-models/compare/src`에서 다음 명령을 실행합니다. `compare.html`과 `data` 폴더를 함께 보관하세요.

```sh
node build.mjs --offline --fit-from ./previous --dest ./offline-fit
```
