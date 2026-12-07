# 젬짱 3D 모델

[`characters/gemhwang`](../../characters/gemhwang)의 디자인 시트를 3D로 제작 중인 젬짱 모델 정리본입니다. 현재 고품질 **원본 PBR**, **카툰(언릿+외곽선)**, 의상 교체용 **공용 베이스 소체**, 그리고 **리타겟팅 모션 7종**을 포함합니다.

## 미리보기

### PBR 4방향 턴어라운드
![젬짱 PBR 4방향](previews/pbr-turnaround.png)

### 카툰(Toon) 4방향 턴어라운드
![젬짱 카툰 4방향](previews/toon-turnaround.png)

### 표정 클로즈업 · 달리기 10초(실시간 헤어·치마·가슴 물리)

| 표정 4종 (PBR · Toon) | 전력 달리기 10초 (정면 5초 + 360° 회전 5초) |
|---|---|
| ![표정 클로즈업](previews/face-closeups.png) | ![달리기 10초 WebP](previews/run-10s-mobile.webp) |

## 파일

| 파일 | 구성 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/gemhwang-pbr.glb` | 풀착장 (PBR) | 89,739 | 29.7 MB | PBR 재질(`KHR_materials_specular`), 뼈 183개(치마 본클로스 96 · 헤어 스프링 20 · 가슴 보조본 포함), 모프 69개(표정 57 · 체형 12), 가려진 몸 조각 제거 |
| `original/gemhwang-toon.glb` | 풀착장 (카툰) | 176,886 | 28.5 MB | 언릿 카툰 셰이딩(`KHR_materials_unlit`) + 반전 외곽선, 뼈 183개, 모프 69개, 가려진 몸 조각 제거 |
| `original/gemhwang-base.glb` | 공용 베이스 소체 (PBR) | 29,750 | 7.1 MB | 의상 교체용 공용 베이스 바디(자연스러운 상체 조형), 뼈 183개, 모프 69개 |
| `original/gemhwang-motions.glb` | 리타겟팅 모션 7종 | — | 0.5 MB | 같은 183본 리깅용 애니메이션 7종(`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`) |

- 모든 파일은 Blender, three.js 등 일반 glTF 2.0 도구에서 별도 압축 해제 없이 바로 열립니다.
- `gemhwang-pbr.glb`와 `gemhwang-toon.glb`는 입은 옷 아래로 가려지는 몸·두피 조각을 제거해 두어 단독으로 열어도 겹침이나 뚫림이 생기지 않습니다. 의상을 바꾸거나 새로 입힐 때는 `gemhwang-base.glb`를 사용하세요.
- `run-10s-mobile.webp`는 실시간 three.js 뷰어에서 치마(96본 BoneCloth)·트윈테일/앞머리(20본 스프링)·가슴 스프링 물리를 켜고 720×1280 모바일 세로뷰로 캡처한 미리보기입니다.

## 만든 과정

1. 디자인 시트([`characters/gemhwang`](../../characters/gemhwang))를 기준으로 부위별 다각도 원형을 생성했습니다.
2. Blender에서 공용 베이스 바디·얼굴·안구·트윈테일·셔츠·리본·멜빵·주름치마·로퍼를 조립·스컬핑·리깅·재질 정리했습니다.
3. 기본 동작 7종은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 젬짱 뼈대로 리타겟팅했습니다.

AI 도구들과 함께 만들었습니다. 캐릭터는 성인으로 설정했습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 의상·소품의 상징과 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Gemhwang 3D model (English)

A work-in-progress 3D model release for Gemhwang ([`characters/gemhwang`](../../characters/gemhwang)), organized into standalone **PBR** (`89,739` tris), **Toon + outline** (`176,886` tris), a clean **shared base body** (`29,750` tris, for custom outfit swapping), and **7 retargeted motions** (`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Sit`, `Talk`). All models share a 183-bone rig (including 96 skirt BoneCloth bones, 20 anime hair spring bones, and bust secondary bones) and 69 morph targets (57 facial expressions + 12 body sliders). Occluded body pieces under worn clothes are stripped from the dressed GLBs so they open cleanly in Blender, three.js, or any glTF 2.0 viewer.

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company. Base motions: Quaternius Universal Animation Library (CC0).
