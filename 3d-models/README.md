# 3D 모델 모음

캐릭터별 3D 모델을 캐릭터 ID 폴더(`chatjip`, `gemhwang`)로 나누어 정리했습니다. 이 폴더 아래의 모델은 [Unlicense](https://unlicense.org)로 공개합니다.

## 캐릭터별 폴더

| 캐릭터 | 폴더 | 상태 | 포함 파일 |
|---|---|---|---|
| **지피짱** (`chatjip`) | [`chatjip/`](chatjip/README.md) | 원본·게임용 완성 | 원본 PBR 2종(자켓 입음/벗음), 휴대폰 웹게임용 2종(동작 32개 포함) |
| **젬짱** (`gemhwang`) | [`gemhwang/`](gemhwang/README.md) | 원본·모션 정리(작업 중) | 원본 PBR, 카툰+외곽선, 공용 베이스 소체, 리타겟팅 모션 7종 |

| 지피짱 (`chatjip`) | 젬짱 (`gemhwang`) |
|---|---|
| [![지피짱 3D](chatjip/previews/original-turnaround.png)](chatjip/README.md) | [![젬짱 3D](gemhwang/previews/pbr-turnaround.png)](gemhwang/README.md) |

## 폴더 구성

```
3d-models/
  README.md                 이 문서
  chatjip/                  지피짱 3D 모델
    original/               고품질 원본 GLB (자켓 입음/벗음)
    game/                   휴대폰 웹게임용 경량 GLB (meshopt + KTX2)
    previews/               턴어라운드 미리보기
  gemhwang/                 젬짱 3D 모델
    original/               고품질 원본 GLB (PBR · 카툰 · 공용 베이스 · 모션 7종)
    previews/               턴어라운드 · 표정 클로즈업 · 달리기 10초 WebP
```

---

# 3D Models (English)

Character 3D models are organized into per-character folders under `3d-models/`:

- [`chatjip/`](chatjip/README.md) — Chatjip high-quality original GLBs (jacket on/off) and mobile-optimized game GLBs (meshopt + KTX2, 32 animations).
- [`gemhwang/`](gemhwang/README.md) — Gemhwang work-in-progress release organized with standalone PBR, Toon (+ inverted-hull outline), shared base body, 7 retargeted CC0 motions, and turnaround/motion previews.

All models in this directory are released under the [Unlicense](https://unlicense.org).
