# Neon 3D 캐릭터 제작 · 폴리싱 스킬 (`skills_neon`)

젬짱(`gemhwang`) 3D 모델 고도화와 멀티 캐릭터 모듈러 3D 팩토리 연구 과정에서 **Neon**이 정리·검증한 3D 캐릭터 제작 및 Booth/VRChat급 스튜디오 폴리싱 스킬 모음입니다.

## 세대별 구성

| 스킬 / 문서 | 세대 | 핵심 역할 |
| :--- | :---: | :--- |
| [`booth-3d-character-polish/SKILL.md`](booth-3d-character-polish/SKILL.md) | **Gen 2 (현행 주력)** | Fable `S0~S7` 파이프라인 위에 얹는 **VRChat Booth / 고급 VRoid급 스튜디오 폴리싱 스킬**: 실제 3D C-컬 속눈썹·9가닥 입체 가닥·언더 속눈썹·3D 쌍꺼풀·레이캐스트 밀착 3D 눈썹·2층 오목 보석 눈+3D 패럴랙스 별 하이라이트·58표정 구강 클램프, 티어드롭 바스트+록스텝 중력 물리, 96본 치마·7체인 헤어 콜라이더 보정, 심리스 스타킹, 머리 고정 체형 비율 스케일링, 여성화 Idle/Walk 포즈, 격리 Chromium Three.js 매크로 QA. |
| [`anime-sheet-to-3d/SKILL.md`](anime-sheet-to-3d/SKILL.md) | **Gen 1 (V7~V10)** | 25+ 캐릭터 양산을 목표로 구축한 **고해상도 SubD2 모듈러 알몸 베이스 + 가역 의상 압축 모프 + 다층 깃털 리본 헤어 + 8종 탈착 의상 + 16종 모션** 6단계 팩토리 스킬 및 8대 철칙. |
| [`docs/V8_MODULAR_CHARACTER_PROCESS.md`](docs/V8_MODULAR_CHARACTER_PROCESS.md) | 기록서 | V1→V10 세대별 시행착오·돌파구·25+ 캐릭터 확장 체크리스트. |
| [`docs/AI_3D_RESEARCH_BENCHMARK.md`](docs/AI_3D_RESEARCH_BENCHMARK.md) | 벤치마크 | TRELLIS.2, Hunyuan3D, UniRig, `blender-skills`, 코이카츠/원신 룩데브 비교 분석서. |

## 폴더 구성

```
skills_neon/
  README.md                                이 문서
  booth-3d-character-polish/
    SKILL.md                               Neon v2 — Booth/VRChat급 3D 얼굴·물리·비율·QA 폴리싱 스킬
  anime-sheet-to-3d/
    SKILL.md                               Neon Gen 1 — V10 고해상도 모듈러 3D 캐릭터 팩토리 스킬
  docs/
    AI_3D_RESEARCH_BENCHMARK.md            AI 3D 생성·리깅·Blender 스킬 벤치마크 비교
    V8_MODULAR_CHARACTER_PROCESS.md        V1~V10 진화 과정 및 실패·해결 레시피
```

## Fable 스킬과의 관계

- [`../skills_fable/`](../skills_fable/README.md)가 **2D 시트 → 4뷰 도면 → Tripo 멀티뷰 → 템플릿 감싸기 → PBR/카툰/베이스 GLB 내보내기(`S0~S7`)**의 결정적 뼈대를 담당합니다.
- `skills_neon/`의 **`booth-3d-character-polish`**는 그 산출물 위에서 **실제 3D 속눈썹·눈썹·2층 보석 눈, 바스트·헤어·치마 실시간 물리 마감, 비율·여성화 포즈, 라이브 뷰어 매크로 QA**까지 한 단계 끌어올리는 상호 보완 레이어입니다.

---

# Neon 3D Character & Booth Polish Skills (`skills_neon`)

Neon's 3D character production and Booth/VRChat-grade polish skills:

- [`booth-3d-character-polish/SKILL.md`](booth-3d-character-polish/SKILL.md) — Production-verified studio polish layer built for `gemhwang` v2: true sculpted 3D C-curl eyelashes + individual lash spikes + delicate outer lower lashes + 3D double-eyelid crease + per-morph raycast-snapped 3D eyebrows + concave jewel iris & floating 3D parallax star catchlights + 58-key mouth cavity clamp, teardrop bust + lockstep gravity spring physics, 96-bone pleated skirt & 7-chain hair collider tuning, seamless welded-normal stockings, decoupled body/head proportion scaling, feminine Idle/Walk pose retargeting, and isolated Playwright WebGL macro QA.
- [`anime-sheet-to-3d/SKILL.md`](anime-sheet-to-3d/SKILL.md) — Gen 1 modular SubD2 character factory skill & 8 hard-won Blender/glTF rules.
- [`docs/`](docs/) — AI 3D benchmark (`AI_3D_RESEARCH_BENCHMARK.md`) and V1–V10 process log (`V8_MODULAR_CHARACTER_PROCESS.md`).

Released under the [Unlicense](../../LICENSE).
