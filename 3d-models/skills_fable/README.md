# Fable 3D 캐릭터 제작 스킬 (`skills_fable`)

지피짱(`chatjip`) 3D 원본 모델과 젬짱(`gemhwang`) 베이스 파이프라인의 토대가 된 **Fable**의 규격화 2D→3D 캐릭터 제작 스킬 모음입니다.

**기준 절차는 지피짱 v1입니다(최종 권장).** 같은 캐릭터로 두 번 더 만들어 본 v2·v2r은 v1보다 못해 채택하지 않았습니다. 그림으로 더 예쁘게 다듬은 도면이 3D에서는 역효과(큰 눈, 넓은 어깨, 떨어지는 의상 디테일)를 냈습니다. 그 기록은 `notes/v2-v2r-trials.md`에 따로 두었습니다.

## 핵심 철학

- **도면 기준 · 결정적 파이프라인 (`S0` ~ `S7`)**: ImageGen 4뷰 도면(`S1`) → Tripo 멀티뷰 3D(`S2`) → 자동 정합 조립(`S3`) → VRoid 템플릿 감싸기(`S4`, 토폴로지·골격·57표정만 대여) → 의상·헤어 마무리(`S5`) → 단일 골격 PBR/카툰/베이스 GLB 내보내기(`S6`) → 정량·육안 QA 및 뷰어(`S7`).
- **실전 검증된 3D 난제 해결 레시피 수록**:
  - **T-포즈 소매 의상 피팅**: A-포즈 생성 시 발생하는 겨드랑이 막/팔 웨이트 누출 문제를 T-포즈 4뷰 도면 + T-바인드 역스키닝 + 겨드랑이 추종 웨이트로 해결.
  - **해석적 가슴 조형 + 부분 세분화 & 체형 슬라이더 13종**: 속옷 자국/선반을 걷어낸 흉곽 스플라인 복원 + 해석 곡면 위 세분화 + 길이(본)/굵기·가슴(모프) 런타임 슬라이더.
  - **부채 본(`arm_fan`, `leg_fan`) 변형 보정**: 만세·깊은 스쿼트에서 어깨·엉덩이·무릎 접힘선을 없애는 50%/75% 보조 본 규칙.
  - **실시간 96본 주름치마 천 물리 (`notes/cloth-design.md`)**: v0.1부터 v0.12까지 실제 젬짱 치마 계측을 거친 실시간 천 솔버 설계·시행착오 전체 기록.

## 폴더 구성

```
skills_fable/
  README.md                                이 문서
  sheet-to-3d-character/
    SKILL.md                               S0~S7 전체 규격 파이프라인 스킬 본문
    s1-prompts.md                          S1 다각도 도면 ImageGen 고정 프롬프트 규격
    notes/
      chatjip-specific-constants.md        지피짱 전용 상수·character.json 키·타 캐릭터 이식 기준
      cloth-design.md                      실시간 천 물리(주름치마) v0.1~v0.12 설계 및 계측 노트
      v2-v2r-trials.md                     채택하지 않은 두 시도(v2·v2r)의 기록과 그때 만든 보정 도구
      built-glb-detail-pass.md             빌드된 GLB를 제자리에서 다듬은 기록(젬짱 v2)
      eye-swap-variants.md                 눈 둘레만 다른 빌드의 것으로 바꾼 기록(젬짱 v3)과 체형 모프를 구운 기록(젬짱 v4)
```

## 사용 방법

Claude Code · Codex · Antigravity 등 에이전트 스킬 디렉터리에 `sheet-to-3d-character/` 폴더를 복사하거나 그대로 참조해 사용할 수 있습니다. 문서 안의 `<imagegen-cli>`, `<tripo-assets-cache>`는 로컬 환경의 이미지 생성 CLI와 Tripo 에셋 저장 경로로 치환해 쓰세요.

---

# Fable 3D Character Skill (`skills_fable`)

Production-tested deterministic **2D sheet → modular 3D game character (`S0`–`S7`)** skill developed by Fable for `chatjip` and shared as the base export architecture for `gemhwang`.

- [`sheet-to-3d-character/SKILL.md`](sheet-to-3d-character/SKILL.md) — Complete S0–S7 pipeline specification (4-view orthographic ImageGen, Tripo multiview, template wrapping, analytic bust sculpt, T-pose sleeved garment fitting, arm/leg fan bones, body sliders, motion retargeting, PBR/Toon GLB export).
- [`sheet-to-3d-character/s1-prompts.md`](sheet-to-3d-character/s1-prompts.md) — Standardized S1 orthographic turnaround prompt templates.
- [`sheet-to-3d-character/notes/chatjip-specific-constants.md`](sheet-to-3d-character/notes/chatjip-specific-constants.md) — Character-specific constants and portability checklist for new characters.
- [`sheet-to-3d-character/notes/cloth-design.md`](sheet-to-3d-character/notes/cloth-design.md) — Real-time skirt cloth solver design and v0.1–v0.12 measurement log.

Released under the [Unlicense](../../LICENSE).
