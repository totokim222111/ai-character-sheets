# 3D 모델 & 제작 스킬 모음

모든 캐릭터는 만 20세 이상의 성인입니다. 원본과 게임용 모델, 치비(SD) 모델에 같은 연령 설정을 적용합니다.

[**퀜 · 매화 20**](qwen/README.md) · [원본과 게임용 고·중·저](qwen/Levels.png) · [오프라인 뷰어 받기](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/qwen/Qwen-20.html)

[**3D 비교 뷰어 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)　·　[모델 목록과 SHA-256](compare/final-models.json)　·　[Three.js 연동](physics/README.md)

젬 기본복과 운동복, 클로드와 그록 기본복, 딥시크 메이드복에는 [NeDO 치마 동작 4종](physics/README.md#nedo)을 담았습니다. 게임에서는 해당 GLB와 최신 [motion.mjs](physics/motion.mjs)를 함께 사용하세요.

젬·클로드의 기본복과 운동복, 지피 운동복, 딥시크 기본복과 운동복은 [Google GNM](https://github.com/google/GNM)의 체형을 바탕으로 상체와 의상을 캐릭터별로 편집했습니다. [GNM 라이선스](chatjip/GNM-LICENSE.txt)

지피·젬·클로드·그록·딥시크의 기본복과 운동복 12종을 원본과 게임용으로 제공합니다. 지피는 자켓 ON·OFF와 운동복, 클로드는 기본복과 두 기장의 운동복을 고를 수 있습니다.

[![5인 12착장](compare/previews/full.jpg)](compare/README.md)

## 이전 뷰어

[**WASD로 직접 플레이하기 · HTML 다운로드**](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/physics/play.html)　·　[조작법과 오프라인 실행](physics/README.md#직접-움직이기)　·　[네 착장 동시 재생](physics/playcheck.mp4)

[**Three.js 실시간 물리와 게임 연결 예제**](physics/README.md)　·　[외부 모션 비교 영상](physics/physics.mp4)

[**지피·젬·클로드 최종본 받기**](compare/README.md)　·　[동작 비교](compare/motion.html)　·　[마감 비교](compare/index.html)　·　[파일·동작 목록](compare/manifest.json)

지피는 [원본·고품질·중품질](chatjip/README.md#현재-권장-파일), 클로드는 [v9](claude/README.md), 젬은 [v5](gemhwang/README.md)가 최신입니다. 자켓을 입은 지피와 벗은 지피를 따로 제공합니다. 위의 이전 뷰어에는 과거 모델이 포함되어 있습니다.

[![네 착장의 게임 동작과 얼굴](compare/cast.jpg)](compare/README.md)

캐릭터별 3D 모델(`qwen`, `chatjip`, `chatjip-chibi`, `chatjip-chibi-v4`, `gemhwang`, `gemhwang-chibi`, `deepseek`, `deepseek-chibi`, `grok`, `grok-chibi`, `claude`, `claude-chibi`)과 제작에 사용한 AI 에이전트 3D 스킬(`skills_astra`, `skills_fable`, `skills_neon`)을 함께 정리했습니다. 이 폴더 아래의 모델과 스킬 문서는 [Unlicense](https://unlicense.org)로 공개합니다.

## 캐릭터별 3D 모델

| 캐릭터 | 폴더 | 상태 | 포함 파일 |
|---|---|---|---|
| **퀜짱** (`qwen`) | [파일](qwen/README.md) | **매화 20** | [기본 원본](qwen/Qwen-20.glb), 소품 원본, 게임용 3등급, NeDO 동작과 표정 18개 |
| **지피짱** (`chatjip`) | [파일](chatjip/README.md) | **v1 기반 최종본** | 자켓 ON·OFF 각각 원본 PBR 4동작, 게임용 고품질 36동작, 중품질·경량 35동작, [운동복](chatjip/workout/README.md), [시선·표정 모듈](chatjip/chatjip-life.mjs) |
| **지피짱 치비** (`chatjip-chibi`) | [`chatjip-chibi/`](chatjip-chibi/README.md) | **v3.1 Astra Orbit 최종본** | [자켓 PBR](chatjip-chibi/final/chatjip-chibi-jacket_v3.1-astra.glb), [모션 8개 포함](chatjip-chibi/final/chatjip-chibi-review_v3.1-astra.glb), [비교 영상](chatjip-chibi/qa/README.md), 원본과 다른 착장 |
| **지피짱 치비 v4** (`chatjip-chibi-v4`) | [`chatjip-chibi-v4/`](chatjip-chibi-v4/README.md) | **애니메이션용 완성본** (v3.1과 다른 SD 모델) | [PBR GLB](chatjip-chibi-v4/chatjip-chibi-v4.glb)(시선·눈·입·효과 셰이프 키 47개, 시트 표정 12종 포함 동작 18개), [조작 화면](chatjip-chibi-v4/viewer.html) |
| **클로드짱** (`claude`) | [파일](claude/README.md) | **v9** | [게임용 고품질](claude/game/claude-game-high_v9.glb), [게임용 중품질](claude/game/claude-game-mid_v9.glb), [PBR](claude/original/claude-pbr_v9.glb). PBR·고품질 19동작, 중품질 18동작. [조작 화면](claude/viewer_v9.html). 카툰은 v3 기반 최종본 [운동복](claude/workout/README.md) |
| **젬짱** (`gemhwang`) | [파일](gemhwang/README.md) | **v5** (권장. 직전 최종본도 제공) | [게임용 고품질](gemhwang/game/gemhwang-game-high_v5.glb), [게임용 중품질](gemhwang/game/gemhwang-game-mid_v5.glb), [PBR](gemhwang/original/gemhwang-pbr_v5.glb), [카툰](gemhwang/original/gemhwang-toon_v5.glb). PBR·고품질 13동작, 나머지 12동작. [조작 화면](gemhwang/viewer_v5.html) [운동복](gemhwang/workout/README.md) |
| **딥시크짱** (`deepseek`) | [메이드복](deepseek/README.md) · [블루머 운동복](deepseek/workout/README.md) | **Wave 정식** | 두 착장 모두 편집용 원본과 게임용 저·중·고를 제공합니다. [메이드복 중급](deepseek/deepseek-game-mid.glb) · [운동복 중급](deepseek/workout/deepseek-workout-game-mid.glb) |
| **그록짱** (`grok`) | [파일](grok/README.md) | **완성본** | [게임용 고화질](grok/grok-game-high.glb), [게임용 중화질](grok/grok-game-mid.glb), [PBR](grok/grok.glb). 각각 뼈 146개, 얼굴 셰이프 키 29개. PBR·고화질 8동작, 중화질 7동작. 머리카락·재킷 흔들림을 동작에 구워 넣음. [조작 화면](grok/viewer.html) [운동복](grok/workout/README.md) |
| **젬짱 치비** (`gemhwang-chibi`) | [`gemhwang-chibi/`](gemhwang-chibi/README.md) | **애니메이션용 완성본** | [PBR GLB](gemhwang-chibi/gemhwang-chibi.glb)(시선·눈·입·효과 셰이프 키 45개, 시트 표정 12종 포함 동작 18개), [조작 화면](gemhwang-chibi/viewer.html) |
| **딥시크짱 치비** (`deepseek-chibi`) | [`deepseek-chibi/`](deepseek-chibi/README.md) | **완성본** | [PBR GLB](deepseek-chibi/deepseek-chibi.glb)(뼈 42개, 동작 3개, 눈 깜박임·입 다물기 키), 치마 구멍으로 빼낸 고래 꼬리 |
| **그록짱 치비** (`grok-chibi`) | [`grok-chibi/`](grok-chibi/README.md) | **애니메이션용 완성본** | [PBR GLB](grok-chibi/grok-chibi.glb)(손가락 뼈 20개, 셰이프 키 43개, 시트 표정 12종·손 모양 7종 포함 동작 26개), [게임용 GLB](grok-chibi/grok-chibi-game.glb), [조작 화면](grok-chibi/viewer.html) |
| **클로드짱 치비** (`claude-chibi`) | [`claude-chibi/`](claude-chibi/README.md) | **애니메이션용 완성본** | [PBR GLB](claude-chibi/claude-chibi.glb)(손가락 뼈 20개, 셰이프 키 45개, 시트 표정 12종·손 모양 8종 포함 동작 28개, 벗길 수 있는 안경), [게임용 GLB](claude-chibi/claude-chibi-game.glb), [조작 화면](claude-chibi/viewer.html) |

| 지피짱 (`chatjip`) | 지피짱 치비 (`chatjip-chibi`) | 젬짱 (`gemhwang`) | 클로드짱 (`claude`) | 딥시크짱 (`deepseek`) | 그록짱 (`grok`) |
|---|---|---|---|---|---|
| [![지피짱 3D](chatjip/previews/original-turnaround.png)](chatjip/README.md) | [![지피짱 치비 3D](chatjip-chibi/previews/original-turnaround.png)](chatjip-chibi/README.md) | [![젬짱 3D](gemhwang/previews/v5/turnaround.jpg)](gemhwang/README.md) | [![클로드짱 3D](claude/previews/v9/pbr-turnaround.jpg)](claude/README.md) | [![딥시크짱 3D](deepseek/previews/wave-cover.png)](deepseek/README.md) | [![그록짱 3D](grok/previews/turnaround.jpg)](grok/README.md) |

## 3D 제작 스킬

| 구분 | 폴더 | 핵심 내용 |
|---|---|---|
| **6.3 Astra 검수** | [astra-review](skills_astra/astra-review/README.md) | 동영상·메시 검수 MCP, 얼굴·관절 검수표, Codex·Claude·Antigravity 연결과 실습 |
| **Astra 스킬** | [`skills_astra/`](skills_astra/README.md) | 클로드짱 제작 방식. 얼굴 단독·헤어 통합 Tripo 입력, 표정 보존, 옷과 머리의 관성·충돌 검사, 오프라인 리뷰어 (`tripo-game-character`) |
| **Fable 스킬** | [`skills_fable/`](skills_fable/README.md) | ImageGen 4뷰 도면 → Tripo 멀티뷰 → VRoid 템플릿 감싸기(`S0~S7`) → T-포즈 겉옷 피팅·해석적 가슴 조형·체형 슬라이더·부채 본·실시간 치마 천 물리 규격 파이프라인 (`sheet-to-3d-character`) |
| **Neon 스킬** | [`skills_neon/`](skills_neon/README.md) | VRChat Booth급 실제 3D 속눈썹·쌍꺼풀·눈썹·2층 보석 눈·구강 클램프·바스트/헤어/치마 실시간 물리·비율·여성화 포즈·라이브 매크로 QA (`booth-3d-character-polish`) + Gen 1 모듈러 팩토리(`anime-sheet-to-3d`) 및 리서치 문서 |

## 폴더 구성

```
3d-models/
  README.md                 이 문서
  compare/                  최종본 목록, HTML 비교 뷰어 및 검수 결과
  chatjip/                  지피짱 3D 모델
    original/               고품질 원본 GLB (자켓 입음/벗음)
    game/                   게임용 GLB 고품질·중품질·경량 (meshopt + KTX2)
    chatjip-life.mjs        시선·눈 깜빡임·표정 모듈
    previews/               턴어라운드 미리보기
    v2/ · v2r/              실험판 GLB (비교용. 권장은 v1)
  chatjip-chibi/            지피짱 치비(SD) 3D 모델 (v3.1)
    original/               고품질 원본 GLB (자켓 입음/벗음 PBR · 카툰 · 베이스 · 모션 7종)
    previews/               자켓 입음/벗음 턴어라운드 미리보기
  chatjip-chibi-v4/         지피짱 치비(SD) v4 애니메이션용 3D 모델 (GLB · 조작 화면 · 표정 조합 · 미리보기)
  claude/                   클로드짱 3D 모델
    original/               v4 PBR, v3 및 최종본 · 고해상도 PBR · 카툰+외곽선
    game/                   v4 게임용 고품질 · 중품질, v3 및 최종본, 이동 궤적, 시선 · 표정 · 어깨 제어 모듈
    previews/ · qa/         전신·얼굴·동작 렌더와 관통 검사 결과
    workout/                운동복 판 (원본 · 게임 중화질)
    v2/                     비교용 v2: Dots Polished (PBR · 카툰 · 게임용 · 전용 뷰어)
  gemhwang/                 젬짱 3D 모델
    original/               v5, v4 및 최종본 · 고품질 원본 GLB (PBR · 카툰 · 공용 베이스 · 모션 7종)
    game/                   v5 게임용 고품질 · 중품질 · 웹 압축, 시선 · 표정 모듈, 직전 PC 게임용 GLB
    v1/                     비교용 v1: Neon이 만든 원본 (PBR · 카툰 · 공용 베이스)
    v2/                     비교용 v2: v1에 디테일 패스를 건 판 (PBR · 카툰 · 공용 베이스)
    v3/                     비교용 v3: v1에 v2의 눈 모양만 옮긴 판 (PBR · 카툰 · 공용 베이스)
    workout/                운동복 판 (원본 · 게임 중화질)
    previews/               턴어라운드 · 표정 클로즈업 · 판 비교 · 달리기 10초 WebP
  gemhwang-chibi/           젬짱 치비(SD) 애니메이션용 3D 모델 (GLB · 조작 화면 · 표정 조합 · 미리보기)
  deepseek/                 딥시크짱 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합 · 미리보기)
    workout/                운동복 판 (원본 · 게임 중화질)
  deepseek-chibi/           딥시크짱 치비(SD) 3D 모델 (GLB · 미리보기)
  grok/                     그록짱 3D 모델 (원본·게임용 GLB · 조작 화면 · 피부 셰이더 · 미리보기)
    workout/                운동복 판 (원본 · 게임 중화질)
  grok-chibi/               그록짱 치비(SD) 애니메이션용 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합 · 미리보기)
  claude-chibi/             클로드짱 치비(SD) 애니메이션용 3D 모델 (원본·게임용 GLB · 조작 화면 · 표정 조합 · 미리보기)
  skills_astra/             클로드짱 제작 스킬, 인체 영상 검수 스킬과 MCP
  skills_fable/             Fable 2D→3D 규격 파이프라인 스킬 (S0~S7 · 도면 프롬프트 · 천 물리 설계)
  skills_neon/              Neon 3D 폴리싱 & 모듈러 팩토리 스킬 (Booth 3D 얼굴/속눈썹 · 물리 · QA · 벤치마크)
```

---

# 3D Models & Production Skills (English)

[Final models, synchronized HTML comparison and QA](compare/README.md). The latest revisions are the [refined original, high and medium builds](chatjip/README.md) for Chatjip, [v5](gemhwang/README.md) for Gemhwang and [v9](claude/README.md) for Claude. The compare viewer and WASD demo load the refined Chatjip files and Gemhwang v5, and the older `-final.glb` file for Claude.

Character 3D models and the AI agent 3D production skills used to build and polish them under `3d-models/`:

- [`chatjip/`](chatjip/README.md) — Chatjip original GLBs (jacket on/off) and high, medium and light game GLBs (meshopt + KTX2, 3 unarmed and 32 spear actions), plus a gaze and expression module. The final files use the v1 design. Experimental `v2/` and `v2r/` builds are included for comparison only.
- [`chatjip-chibi/`](chatjip-chibi/README.md) — [Final v3.1 Astra Orbit jacket](chatjip-chibi/final/chatjip-chibi-jacket_v3.1-astra.glb), [animated copy](chatjip-chibi/final/chatjip-chibi-review_v3.1-astra.glb), and legacy variants including PBR (jacket on/off), Toon (+ inverted-hull outline), base body, and 7 retargeted CC0 motions (65 bones incl. 6 secondary hair bones, 15 blendshapes).
- [`chatjip-chibi-v4/`](chatjip-chibi-v4/README.md) — Chatjip chibi v4, a separate SD model built for animation: one PBR GLB with 47 shape keys (gaze with correctives, blinks, lid shapes, brows, visemes, expressive mouths, effect parts) and 18 looping clips including the sheet's 12 expressions, plus a self-contained viewer with gaze and Korean lip sync.
- [`claude/`](claude/README.md) — Claude **v9** in high (148k) and mid (72k) game builds plus PBR: face reshaped for 3D, finished hairline, longer neck with a lower collar, and v6's cloth and hair motion on top of v4's rebuilt sleeves and shoulders that hold up when the arms are raised, corrected arm swing, gaze that leads the head, and 12 expressions, on the same 18 animations and 29 facial shape keys. v6, v5, v4 and the v3-based final revision (including the cel build) stay available. The previous Dots Polished edition is kept in `v2/`. [Motion credits and QA](claude/README.md#sources).
- [`gemhwang/`](gemhwang/README.md) — Gemhwang **v5** in high (81,891 triangles) and mid (45,921, 4 draw calls) game builds plus PBR and toon: arms that swing correctly when running, armpits that hold up when raised, gaze that leads the head, 11 expressions and closed clothing gaps, on 12 common clips, plus a squat in the high and PBR builds. Earlier versions stay available: the final release that builds on v4 (`original/`: v3 with legs slimmed to the design sheet's proportions), with v1 (Neon's original), v2 (detail pass) and v3 (v1 with v2's eye shape) kept for comparison. Each has standalone PBR, Toon (+ inverted-hull outline) and a shared base body, plus 7 retargeted CC0 motions and turnaround/expression/comparison previews.
- [`gemhwang-chibi/`](gemhwang-chibi/README.md) — Gemhwang chibi built for animation: one PBR GLB with 45 shape keys (gaze with correctives, blinks, brows, visemes, expressive mouths, effect parts) and 18 looping clips including the sheet's 12 expressions, plus a self-contained viewer with cursor gaze and Korean lip sync.
- [`deepseek/`](deepseek/README.md) — DeepSeek Wave. The [maid](deepseek/README.md) and [athletic](deepseek/workout/README.md) outfits each include a master and three game models with 36 expressions and 16 animations.
- [`grok/`](grok/README.md) — Grok at full proportions: PBR (1.05M triangles) and game GLBs in high (628k) and mid (327k) quality with 146 bones, 29 facial shape keys and 7 looping clips with baked hair and jacket motion. Modelled procedurally part by part, with a self-contained viewer.
- [`deepseek-chibi/`](deepseek-chibi/README.md) — DeepSeek chibi: one PBR GLB (42 bones, 3 looping clips — idle, walk, wave — and blink / mouth-close shape keys) with a short whale tail that comes out through a tail hole in the back of the skirt.
- [`grok-chibi/`](grok-chibi/README.md) — Grok chibi built for animation: 20 finger bones with seven hand poses (V sign, thumbs-up, pointing …), 43 shape keys (gaze with correctives, ^^ eyes, brows, visemes, expressive mouths, effect parts) and 26 clips including the sheet's 12 expressions, a lighter game build, and a self-contained viewer.
- [`claude-chibi/`](claude-chibi/README.md) — Claude chibi built for animation: 20 finger bones with eight hand poses, 45 shape keys (gaze with correctives, ^^ eyes, brows, visemes, expressive mouths, effect parts, removable glasses, pop-in tablet) and 28 clips including the sheet's 12 expressions, a lighter game build, and a self-contained viewer.
- [`skills_astra/`](skills_astra/README.md) — [Astra 6.3 video review and MCP](skills_astra/astra-review/README.md), plus Claude's dual-head workflow with multiview preflight, masked face fitting, motion guides, collision checks and an offline GLB review builder.
- [`skills_fable/`](skills_fable/README.md) — Fable's deterministic `S0`–`S7` `sheet-to-3d-character` pipeline skill, S1 turnaround prompt specs, constants, and real-time skirt cloth physics design log.
- [`skills_neon/`](skills_neon/README.md) — Neon's `booth-3d-character-polish` skill (true 3D curled eyelashes, double-eyelid crease, raycast-snapped 3D eyebrows, concave jewel iris & 3D parallax catchlights, lockstep bust/skirt/hair spring physics, proportion scaling, feminine pose retargeting, live WebGL macro QA), plus Gen 1 `anime-sheet-to-3d` skill and benchmark research docs.

All models and skill documents in this directory are released under the [Unlicense](https://unlicense.org).

[이전 마감 작업 기록](polish-review/README.md)

[공용 모션과 재생 방법](motions/dots-verified/README.md)
