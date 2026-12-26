# AI 캐릭터 시트

AI 서비스를 애니메이션풍으로 의인화한 캐릭터 25명의 디자인 시트 모음입니다. **전원 만 20세 이상의 성인입니다.** 원래 브라우저 SRPG [슈퍼 AI 대전](https://github.com/totokim222111/super-ai-wars)을 만들면서 그린 것인데, 다른 게임에서도 가져다 쓸 수 있게 따로 정리했습니다.

현재 경로의 이미지와 캐릭터 설정은 만화풍으로 다시 그린 v2 기준입니다. 게임용 초상화와 표정뿐 아니라 각 `character.json`의 성격, 외형 요약, 대표 멘트, 목소리 가이드도 v2 외형에 맞춰 개정했습니다. 개정 전 이미지와 설정은 [원본 커밋](https://github.com/totokim222111/ai-character-sheets/tree/24f4b556e2d60c6a94a64052304325ca33bc5231)과 `v1` 태그에 있습니다.

![전체 캐릭터](overview.jpg)

[v2 시트 모아보기](manga/README.md)

## 캐릭터

| 구분 | id | 이름 | 모티프 |
|---|---|---|---|
| 기본 캐스트 | `chatjip` | 지피짱 | ChatGPT |
| 기본 캐스트 | `gemhwang` | 젬짱 | Gemini |
| 기본 캐스트 | `claude` | 클로드짱 | Claude |
| 기본 캐스트 | `sonnet` | 소네트짱 | Claude Sonnet |
| 기본 캐스트 | `exaone` | 엑사원짱 | EXAONE |
| 기본 캐스트 | `deepseek` | 딥시크짱 | DeepSeek |
| 기본 캐스트 | `qwen` | 퀜짱 | Qwen |
| 기본 캐스트 | `grok` | 그록짱 | Grok |
| 라이벌·보스 | `glm` | GLM짱 | GLM |
| 라이벌·보스 | `kimi` | 키미짱 | Kimi |
| 라이벌·보스 | `minimax` | 미니맥스짱 | MiniMax |
| 라이벌·보스 | `muse` | 뮤즈짱 | Meta |
| 라이벌·보스 | `llama` | 라마짱 | Llama |
| 라이벌·보스 | `copilot` | 코파일럿짱 | Copilot |
| 라이벌·보스 | `mistral` | 미스트랄짱 | Mistral AI |
| 라이벌·보스 | `doubao` | 도우바오짱 | Doubao |
| 라이벌·보스 | `hyperclova-x` | 하이퍼클로바X짱 | HyperCLOVA X |
| 라이벌·보스 | `siri` | 시리짱 | Siri |
| 라이벌·보스 | `perplexity` | 퍼플렉시티짱 | Perplexity |
| 라이벌·보스 | `midjourney` | 미드저니짱 | Midjourney |
| 라이벌·보스 | `stable-diffusion` | 스테이블 디퓨전짱 | Stable Diffusion |
| 라이벌·보스 | `devin` | 데빈짱 | Devin |
| 라이벌·보스 | `clippy` | 클리피짱 | Office Clippy |
| 라이벌·보스 | `mythos` | 미토스짱 | Claude Mythos |
| 최종 존재 | `deus-ex-pico` | 데우스 엑스 피코 | 미정렬 초지능 (형태 3개) |

구분과 역할은 슈퍼 AI 대전에서의 것입니다. 다른 게임에서는 마음대로 바꿔 쓰시면 됩니다.

## 캐릭터 설정과 음성 연기

모든 캐릭터의 설정 연령은 만 20세 이상입니다. 치비(SD)는 같은 성인 캐릭터의 비율을 단순화한 표현입니다. 의상, 모드, 표현 방식이나 형태가 바뀌어도 설정 연령은 같습니다.

각 `character.json`의 `voice`와 `personality.speechStyle`을 참고해 음역과 말의 빠르기, 말투를 맞춥니다. **음성을 생성할 때만** 모델 특성상 목소리가 의도보다 나이 들어 들리면 설정 연령보다 어리게 들리도록 연기를 요청할 수 있습니다. 이 조정은 생성 음성의 연기 지시에만 적용하며 인물의 설정 연령과 외형은 그대로 유지합니다.

## 3D 모델 & 제작 스킬

[`3d-models/`](3d-models/README.md) 폴더에 캐릭터별 3D 모델과 제작에 사용한 AI 에이전트 스킬을 정리했습니다. 모델과 제작 스킬의 이용 조건은 Unlicense입니다.

[5인 12착장의 원본과 게임용 모델](3d-models/compare/README.md)을 [3D 비교 뷰어](https://github.com/totokim222111/ai-character-sheets/releases/download/cast-3d-20261226.2/final.html)에서 돌려 보고 직접 움직일 수 있습니다.

- [**지피짱**](3d-models/chatjip/README.md) 자켓 착용·미착용 각각 고해상도 원본과 모바일 게임용 파일을 제공합니다. v1 기반 최종본에 게임 동작 32개를 담았습니다.
- **지피짱 치비** ([`3d-models/chatjip-chibi`](3d-models/chatjip-chibi/README.md)): [v3.1 Astra Orbit 최종 자켓 PBR](3d-models/chatjip-chibi/final/chatjip-chibi-jacket_v3.1-astra.glb) · [모션 8개 포함](3d-models/chatjip-chibi/final/chatjip-chibi-review_v3.1-astra.glb) · [눈가 전후 검수](3d-models/chatjip-chibi/qa/README.md)
- **지피짱 치비 v4** ([`3d-models/chatjip-chibi-v4`](3d-models/chatjip-chibi-v4/README.md)): 애니메이션용 SD 모델(위 v3.1과 다른 모델). 시선·눈·입·표정 효과 셰이프 키 47개, 시트 표정 12종을 포함한 동작 18개, 서버 없이 열리는 [조작 화면](3d-models/chatjip-chibi-v4/viewer.html).
- [**젬짱**](3d-models/gemhwang/README.md) **v5**의 PBR·카툰과 게임용 고품질·중품질에 동작 12개를 담았습니다. 서버 없이 열리는 [조작 화면](3d-models/gemhwang/viewer_v5.html)이 있고, 직전 최종본과 이전 버전도 유지했습니다.
- [**클로드짱**](3d-models/claude/README.md) **v9**의 PBR과 게임용 고품질·중품질에 동작 18개와 표정 12개를 담았습니다. 서버 없이 열리는 [조작 화면](3d-models/claude/viewer_v9.html)이 있고, 카툰판과 이전 버전도 유지했습니다.
- [**딥시크짱**](3d-models/deepseek/README.md) PBR 원본과 게임용 고화질에 스쿼트를 포함한 동작 16개, 시트 표정 12종, 얼굴 키 36개를 담았습니다. 기존 중화질에는 동작 15개가 들어 있습니다. 겉치마·속치마·블루머와 꼬리 구멍까지 겹마다 따로 만들었고, 서버 없이 열리는 [이전 조작 화면](3d-models/deepseek/viewer.html)이 있습니다.
- [**그록짱**](3d-models/grok/README.md) PBR 원본과 게임용 고화질·중화질 파일에 동작 7개와 얼굴 셰이프 키 29개를 담았습니다. 머리카락과 재킷의 흔들림을 동작에 구워 넣었고, 서버 없이 열리는 [조작 화면](3d-models/grok/viewer.html)이 있습니다.
- **운동복**　[지피짱](3d-models/chatjip/workout/README.md) · [클로드짱](3d-models/claude/workout/README.md) · [젬짱](3d-models/gemhwang/workout/README.md) · [딥시크짱](3d-models/deepseek/workout/README.md) · [그록짱](3d-models/grok/workout/README.md)의 같은 얼굴과 뼈대에 운동복을 입힌 판입니다. 편집용 원본과 게임용 파일을 함께 제공합니다.
- **젬짱 치비** ([`3d-models/gemhwang-chibi`](3d-models/gemhwang-chibi/README.md)): 애니메이션용 SD 모델. 시선·눈·입·표정 효과 셰이프 키 45개, 시트 표정 12종을 포함한 동작 18개, 서버 없이 열리는 [조작 화면](3d-models/gemhwang-chibi/viewer.html).
- **그록짱 치비** ([`3d-models/grok-chibi`](3d-models/grok-chibi/README.md)): 애니메이션용 SD 모델. 손가락 뼈 20개와 손 모양 7가지(브이·엄지척·가리키기 등), 시선·눈·입·표정 효과 셰이프 키 43개, 시트 표정 12종을 포함한 동작 26개, 게임용 경량판, 서버 없이 열리는 [조작 화면](3d-models/grok-chibi/viewer.html).
- **클로드짱 치비** ([`3d-models/claude-chibi`](3d-models/claude-chibi/README.md)): 애니메이션용 SD 모델. 손가락 뼈 20개와 손 모양 8가지, 벗길 수 있는 안경, 시선·눈·입·표정 효과 셰이프 키 45개, 시트 표정 12종을 포함한 동작 28개, 게임용 경량판, 서버 없이 열리는 [조작 화면](3d-models/claude-chibi/viewer.html).
- **[6.3 Astra 인체 검수 스킬과 MCP](3d-models/skills_astra/astra-review/README.md)** — 여러 제작 모델에서 사용 가능한 영상 검수 지침, 눈 윤곽과 관절 자세 검사, 지피짱 실행 예제
- **Fable 3D 스킬** ([`3d-models/skills_fable`](3d-models/skills_fable/README.md)): 4뷰 도면 → Tripo 멀티뷰 → 템플릿 감싸기(`S0~S7`) · T-포즈 겉옷 · 체형 슬라이더 · 실시간 천 물리 설계 스킬.
- **Neon 3D 스킬** ([`3d-models/skills_neon`](3d-models/skills_neon/README.md)): Booth/VRChat급 실제 3D 속눈썹·눈썹·2층 보석 눈 · 바스트/헤어/치마 물리 · 비율·여성화 포즈 · 매크로 QA 폴리싱 스킬 및 모듈러 3D 리서치.

| 지피짱 (`3d-models/chatjip`) | 지피짱 치비 (`3d-models/chatjip-chibi`) | 젬짱 (`3d-models/gemhwang`) |
|---|---|---|
| [![지피짱 3D](3d-models/chatjip/previews/original-turnaround.png)](3d-models/chatjip/README.md) | [![지피짱 치비 3D](3d-models/chatjip-chibi/previews/original-turnaround.png)](3d-models/chatjip-chibi/README.md) | [![젬짱 3D](3d-models/gemhwang/previews/v5/turnaround.jpg)](3d-models/gemhwang/README.md) |

## 폴더 구성

```
characters/<id>/
  sheet-illustration.png        마스터 일러스트 시트 (정면·45도·옆·뒤, 표정, 소품)
  sheet-illustration-front.png  정면 위주 변형 (있는 캐릭터만)
  sheet-chibi.png               SD(치비) 시트 (있는 캐릭터만)
  sheet-modes.png               모드·형태 시트 (있는 캐릭터만)
  sheet-master.png              마스터 시트: 4방향 전신, 표정, 소품 (라이벌·보스, 최종 존재)
  game/                         게임에서 실제로 쓴 그림
    <id>.webp                   대화용 상반신 (1024×1536, 투명 배경)
    <id>-moods.webp             표정 시트 (투명 배경)
  prompts/                      v1 시트 제작 시 사용한 요청문을 성인 설정에 맞게 정리한 버전 (있는 캐릭터만)
  character.json                이름, v2 성격·외형 요약, 음역과 말투, 대표 멘트, 파일 목록
3d-models/                      3D 모델 & 제작 스킬 모음 (Unlicense)
  chatjip/                      지피짱 3D 모델 (원본·게임용, 자켓 입음/벗음)
  chatjip-chibi/                지피짱 치비(SD) v3.1 Astra Orbit 최종본·원본·모션·검수 자료
  chatjip-chibi-v4/             지피짱 치비(SD) v4 애니메이션용 (GLB · 조작 화면 · 표정 조합 · 미리보기)
  gemhwang/                     젬짱 3D 모델 (v5 원본·게임용 GLB · 조작 화면 · 이전 버전)
  deepseek/                     딥시크짱 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합)
  grok/                         그록짱 3D 모델 (원본·게임용 GLB · 조작 화면)
  grok-chibi/                   그록짱 치비(SD) 애니메이션용 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합)
  claude-chibi/                 클로드짱 치비(SD) 애니메이션용 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합)
  skills_astra/                 Astra 제작 및 6.3 동영상 검수 스킬·MCP
  skills_fable/                 Fable 2D→3D 규격 파이프라인 스킬 (sheet-to-3d-character)
  skills_neon/                  Neon 3D 폴리싱 & 모듈러 팩토리 스킬 (booth-3d-character-polish · anime-sheet-to-3d)
index.json                      전체 목록
overview.jpg                    위의 전체 그림
```

- **표정 시트**: 4열 × 3줄 격자이고 한 칸은 656×645입니다. 왼쪽 위부터 오른쪽으로 기본, 미소, 웃음, 공격, 진지, 당황, 충격, 슬픔, 분노, 부끄러움 순서이고, 그 뒤 칸은 캐릭터마다 다른 고유 표정입니다. 정확한 순서는 각 `character.json`의 `expressionSheet.order`에 있습니다.
- **같은 그림체로 새 그림 그리기**: `sheet-illustration.png`(없으면 `sheet-master.png`)를 참조 그림으로 붙이고, `prompts/`의 요청문을 같이 쓰면 됩니다.
- **데우스 엑스 피코**: 사람 모양이 아니라 대화 그림이 정사각형 초상입니다. 형태별로 초상 3장과 표정 시트 3장이 `game/`에 있습니다.
- **퀜짱**: 모드 3개(악의 축, 얀데레, 메가데레)의 상반신이 `game/`에 따로 있습니다.

## 쓰는 조건

[LICENSE](LICENSE)에 적은 대로, 제가 권리를 가진 그림과 글은 누구나 어떤 용도로든 조건 없이 쓰셔도 됩니다. 출처를 적지 않아도 됩니다.

다만 이 캐릭터들은 실제 AI 서비스를 모티프로 한 비공식 팬 창작입니다. 서비스 이름, 회사 로고와 상표는 제가 사용을 허락할 수 있는 것이 아니고, 해당 회사와 관계나 후원도 없습니다. 상업적으로 쓰실 때는 이름과 상표 쪽을 직접 확인해 주세요.
