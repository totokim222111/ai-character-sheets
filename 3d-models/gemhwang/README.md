# 젬짱 3D 모델

## 현재 권장 파일

[고해상도 PBR](original/gemhwang-pbr-final.glb)　·　[카툰](original/gemhwang-toon-final.glb)　·　[PC 게임용](game/gemhwang-game-final.glb)　·　[전후 비교와 검수 결과](../compare/README.md)

v4의 비율과 표정을 바탕으로 눈가와 옆머리, 목둘레와 멜빵을 정리했습니다. 세 파일 모두 착석 4개와 기립·이동·제스처 8개를 포함합니다. 게임용은 텍스처를 줄이고 PBR의 메시와 표정 키를 유지했습니다.

## 이전 버전

[`characters/gemhwang`](../../characters/gemhwang)의 디자인 시트를 3D로 만든 젬짱 모델입니다. 최종본의 바탕은 v4입니다. v1·v2·v3는 비교용으로 함께 둡니다.

| 판 | 폴더 | 상태 | 내용 |
|---|---|---|---|
| **v4** | `original/` | 최종본의 바탕 | v3에서 다리만 디자인 시트 비율로 가늘게 한 판 |
| v3 | `v3/` | 비교용 | v1을 바탕으로 눈 모양만 v2의 것으로 바꾼 판. 홍채는 v1의 그림을 커진 눈에 맞춰 키웠고, 귀 둘레 머리카락의 찢어진 조각을 정리했습니다 |
| v1 | `v1/` | 비교용 | Neon이 만든 원본. 실제 3D 속눈썹·쌍꺼풀·눈썹 조각이 있습니다 |
| v2 | `v2/` | 비교용 | v1에 디테일 패스를 건 판. 얼굴을 디자인 시트 그림으로 다시 칠하고 눈을 키웠으며, 머리카락 색과 셔츠·치마·스타킹·로퍼 재질을 다시 잡았습니다 |

![v1 · v2 · v3 · v4 비교](previews/v1-v2-v3-v4.jpg)

- **v4**는 v3와 얼굴·머리카락·옷이 같고 다리만 다릅니다. v3의 다리는 디자인 시트보다 발목·종아리·무릎이 15~20%, 허벅지가 약 10% 굵었습니다. 모델에 들어 있는 체형 모프(허벅지 −0.8, 종아리 −1.2)를 기본 형태에 구워 시트 비율에 3~5% 안으로 맞췄습니다(종아리 폭 118 → 104mm, 무릎 101 → 90mm, 발목 62 → 55mm, 허벅지 142 → 132mm).
- **v3**는 v1의 인상(머리카락 색, 옷, 입, 눈썹)을 그대로 두고 눈만 바꿨습니다. 눈구멍 세로가 22.8mm에서 27.6mm로 커졌고(가로는 그대로), 속눈썹·쌍꺼풀은 v1의 3D 조각 대신 v2의 그림을 씁니다. 눈 감기·웃음 같은 표정 모프도 새 눈에 맞춰 닫힙니다.
- **v2**는 전체를 다시 다듬은 판이라 v1과 인상이 다릅니다(머리카락이 옅은 금발, 속눈썹이 굵고 진함).

| 다리 비교 (위 v3, 아래 v4) |
|---|
| ![v3와 v4의 다리](previews/v3-vs-v4-legs.jpg) |

## 미리보기 (v4)

### PBR 4방향 턴어라운드
![젬짱 PBR 4방향](previews/pbr-turnaround.png)

### 카툰(Toon) 4방향 턴어라운드
![젬짱 카툰 4방향](previews/toon-turnaround.png)

### 표정 클로즈업 · 달리기 10초(실시간 헤어·치마·가슴 물리)

| 표정 4종 (PBR · Toon) | 전력 달리기 10초 (v1로 찍은 것) |
|---|---|
| ![표정 클로즈업](previews/face-closeups.png) | ![달리기 10초 WebP](previews/run-10s-mobile.webp) |

### 비교용 판의 턴어라운드

| v1 | v2 | v3 |
|---|---|---|
| ![v1 4방향](previews/v1-turnaround.jpg) | ![v2 4방향](previews/v2-turnaround.jpg) | ![v3 4방향](previews/v3-turnaround.jpg) |

## 파일

### v4 (이전 버전) — `original/`

| 파일 | 구성 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/gemhwang-pbr.glb` | 풀착장 (PBR) | 93,057 | 45.7 MiB | PBR 재질(`KHR_materials_specular`), 뼈 183개(치마 본클로스 96 · 헤어 스프링 20 · 가슴 보조본 포함), 얼굴 표정 모프 57개, 가려진 몸 조각 제거 |
| `original/gemhwang-toon.glb` | 풀착장 (카툰) | 183,892 | 37.4 MiB | 언릿 카툰 셰이딩(`KHR_materials_unlit`) + 반전 외곽선, 뼈 183개, 얼굴 표정 모프 57개, 가려진 몸 조각과 그 외곽선 제거 |
| `original/gemhwang-base.glb` | 공용 베이스 소체 (PBR) | 29,380 | 11.7 MiB | 의상 교체용 공용 베이스 바디, 뼈 183개, 모프 69개(표정 57 · 체형 12) |
| `original/gemhwang-motions.glb` | 리타겟팅 모션 7종 | — | 0.5 MiB | 같은 183본 리깅용 애니메이션 7종(`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`). 네 판이 뼈대가 같아 함께 씁니다 |

### v1 · v2 · v3 (비교용)

| 파일 | 구성 | 삼각형 | 크기 |
|---|---|---:|---:|
| `v1/gemhwang-v1-pbr.glb` | 풀착장 (PBR) | 97,861 | 44.3 MiB |
| `v1/gemhwang-v1-toon.glb` | 풀착장 (카툰) | 189,548 | 36.0 MiB |
| `v1/gemhwang-v1-base.glb` | 공용 베이스 소체 | 33,332 | 8.1 MiB |
| `v2/gemhwang-v2-pbr.glb` | 풀착장 (PBR) | 93,034 | 44.7 MiB |
| `v2/gemhwang-v2-toon.glb` | 풀착장 (카툰) | 184,230 | 40.9 MiB |
| `v2/gemhwang-v2-base.glb` | 공용 베이스 소체 | 28,948 | 13.2 MiB |
| `v3/gemhwang-v3-pbr.glb` | 풀착장 (PBR) | 93,057 | 45.7 MiB |
| `v3/gemhwang-v3-toon.glb` | 풀착장 (카툰) | 183,892 | 37.4 MiB |
| `v3/gemhwang-v3-base.glb` | 공용 베이스 소체 | 29,380 | 11.7 MiB |

- 모든 파일은 Blender, three.js 등 일반 glTF 2.0 도구에서 별도 압축 해제 없이 바로 열립니다.
- PBR·카툰 파일은 입은 옷 아래로 가려지는 몸·두피 조각을 제거해 두어 단독으로 열어도 겹침이나 뚫림이 생기지 않습니다. 의상을 바꾸거나 새로 입힐 때는 베이스 파일을 사용하세요.
- 머리카락·치마·가슴의 흔들림은 파일에 구워져 있지 않습니다. 뼈(스프링·본클로스)만 들어 있고, 흔들림은 뷰어나 게임 쪽에서 계산합니다.
- v4에도 허벅지·종아리 굵기 모프(`thick_thigh`, `thick_calf`)가 그대로 들어 있습니다. 베이스 파일에서 각각 +0.8, +1.2를 주면 v3의 다리가 됩니다.
- `run-10s-mobile.webp`는 v1을 실시간 three.js 뷰어에서 치마(96본 BoneCloth)·트윈테일/앞머리(20본 스프링)·가슴 스프링 물리를 켜고 720×1280 모바일 세로뷰로 캡처한 것입니다. 다른 판도 뼈대와 물리 설정이 같습니다. 표정 클로즈업은 v3로 찍었고 v4와 얼굴이 같습니다.

### 알려진 문제

- v4 · v3: 화난 표정에서 눈썹이 거의 보이지 않습니다. 커진 윗눈꺼풀과 겹치지 않게 눈썹이 내려오는 양을 줄였기 때문입니다.
- v4 · v3 · v1: 앞머리와 별핀 사이에 구겨진 가닥이 있고, 귀 아래로 머리카락 안쪽 면이 어둡게 보입니다. 입을 크게 벌리면 입안 조각이 거칩니다.
- v2: 앞머리의 구겨진 가닥을 새 면으로 바꿨는데, 가까이서 보면 그 자리가 주변보다 조금 어둡고 매끈합니다.

## 만든 과정

1. 디자인 시트([`characters/gemhwang`](../../characters/gemhwang))를 기준으로 부위별 다각도 원형을 생성했습니다.
2. Blender에서 공용 베이스 바디·얼굴·안구·트윈테일·셔츠·리본·멜빵·주름치마·로퍼를 조립·스컬핑·리깅·재질 정리했습니다(v1).
3. 기본 동작 7종은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 젬짱 뼈대로 리타겟팅했습니다.
4. v2는 v1의 빌드된 GLB를 다시 빌드하지 않고 제자리에서 다듬었습니다(텍스처, 재질 값, 정점 위치). 기록: [`skills_fable/.../notes/built-glb-detail-pass.md`](../skills_fable/sheet-to-3d-character/notes/built-glb-detail-pass.md).
5. v3는 v1에 v2의 눈 둘레 형상·표정 모프·속눈썹 그림만 옮겼습니다. 기록: [`skills_fable/.../notes/eye-swap-variants.md`](../skills_fable/sheet-to-3d-character/notes/eye-swap-variants.md).
6. v4는 v3의 다리 굵기를 디자인 시트의 전신 그림과 재서 맞췄습니다(체형 모프 값을 기본 형태에 굽기). 기록은 5번과 같은 문서에 있습니다.

AI 도구들과 함께 만들었습니다. 캐릭터는 성인으로 설정했습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 의상·소품의 상징과 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Gemhwang 3D model (English)

3D model release for Gemhwang ([`characters/gemhwang`](../../characters/gemhwang)) in four versions. Use the [final files](../compare/README.md) based on v4, including the desktop game build. V1, v2 and v3 are kept for comparison.

- **v4 (`original/`, previous release)**: v3 with slimmer legs. v3's legs were 15–20% thicker than the design sheet below the knee and about 10% thicker at the thigh; the model's own body morphs (`thick_thigh` −0.8, `thick_calf` −1.2) were baked into the rest shape so the leg widths match the sheet within 3–5%. Face, hair and outfit are identical to v3. The morphs are still present, so +0.8 / +1.2 on the base file restores v3's legs.
- **v3 (`v3/`)**: v1 with only the eye shape taken from v2. The eye opening is taller (22.8 → 27.6 mm, same width), lashes and the eyelid crease use v2's painted texture instead of v1's 3D lash pieces, and the iris keeps v1's artwork scaled to the larger eye. Ragged hair fragments around the ears were cleaned up.
- **v1 (`v1/`)**: Neon's original build with true 3D eyelashes, crease and eyebrows.
- **v2 (`v2/`)**: v1 with a full detail pass (face repainted from the design sheet, larger eyes, regraded hair, reworked shirt, skirt, stockings and loafer materials).

Each version has a standalone **PBR** GLB, a **Toon + outline** GLB and a **shared base body**; `original/gemhwang-motions.glb` holds **7 retargeted motions** (`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`) that work with all four, since they share the same 183-bone rig (96 skirt BoneCloth bones, 20 hair spring bones, bust secondary bones). Faces carry 57 expression morphs; the base bodies add 12 body sliders. Body pieces hidden under worn clothes are stripped from the dressed GLBs so they open cleanly in Blender, three.js, or any glTF 2.0 viewer. Hair, skirt and bust sway is not baked; the files carry the bones and the motion is computed at runtime.

Known issues: in v3 and v4 the eyebrows nearly disappear in the angry expression; v1, v3 and v4 keep a crumpled lock between the bangs and the star pin.

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company. Base motions: Quaternius Universal Animation Library (CC0).
