# 지피짱 치비(SD) 3D 모델

**v3.1 Astra Orbit을 자켓 착용 PBR의 최종본으로 확정했습니다.** 눈을 뜬 옆얼굴과 위쪽 시점에서 흰자가 각지던 부분, 깜박일 때의 눈꺼풀과 속눈썹 간격을 다듬었습니다.

| 용도 | 받을 파일 | 내용 |
|---|---|---|
| 편집·게임 적용 | [최종 자켓 GLB](final/chatjip-chibi-jacket_v3.1-astra.glb) | 371,451 삼각형, 본 65개, 표정 키 15개, 애니메이션 없음 |
| 바로 재생 | [모션 포함 GLB](final/chatjip-chibi-review_v3.1-astra.glb) | 같은 메시와 리그, 기본 동작 7개와 `Chatjip_Face_Review` |
| 검수 | [눈가 영상](qa/orbit-eyes.mp4) · [전신 영상](qa/orbit-body.mp4) | 왼쪽 A가 최종본, 오른쪽 B가 직전 눈가 수정본 |

[수정 범위와 남은 결함](qa/README.md) · [파일 해시와 클립 목록](manifest.json) · [6.3 Astra 검수 스킬과 MCP](../skills_astra/astra-review/README.md)

![지피짱 치비 최종본과 직전 수정본을 위에서 비교](previews/astra-top.png)

## 기존 v3.1 자료

`original/`의 원본과 Dots Polished 사본은 보존했습니다. 자켓을 벗은 버전, 카툰, 의상 교체용 베이스에는 이번 눈가 수정을 적용하지 않았습니다.

[`characters/chatjip`](../../characters/chatjip)의 SD(치비) 디자인 시트(`sheet-chibi.png`)를 2.5등신 3D로 만든 지피짱 치비(v3.1)입니다. PBR 원본(자켓 입음·벗음), 카툰+외곽선 원본, 의상 교체용 베이스 소체, 그리고 치비 뼈대에 맞춰 리타겟한 기본 동작 7종이 들어 있습니다.

![지피짱 치비 앞·옆·뒤](previews/original-turnaround.png)

## 원본 파일

| 파일 | 구성 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/chatjip-chibi-jacket.glb` | 자켓 입음 (PBR) | 371,630 | 44.8 MiB | PBR 재질, 뼈 65개(헤어 보조본 6개 포함), 모프 15개(표정·립싱크·시선 4방향), 애니메이션 없음 |
| `original/chatjip-chibi-no-jacket.glb` | 자켓 벗음 (PBR) | 306,047 | 39.5 MiB | 위와 같음 (자켓만 가리던 어깨·팔 피부 포함) |
| `original/chatjip-chibi-toon.glb` | 자켓 입음 (카툰) | 731,993 | 69.6 MiB | 언릿 카툰 셰이딩 + 반전 외곽선, 뼈 65개, 모프 15개 |
| `original/chatjip-chibi-base.glb` | 공용 베이스 소체 (PBR) | 155,674 | 15.6 MiB | 의상 교체용 베이스 바디 + 민머리 두상(`Face`), 뼈 65개, 모프 15개 |
| `original/chatjip-chibi-motions.glb` | 기본 동작 7종 | — | 1.3 MiB | `idle`, `walk`, `jog`, `sprint`, `crouch`, `sit`, `talk` (65본 리깅 애니메이션 전용) |

- 모든 파일은 Blender, three.js, Unity, Godot 등 일반 glTF 2.0 도구에서 압축 해제 없이 바로 열립니다.
- 착장 파일(PBR·카툰)은 입은 옷이 가리는 내부 피부 조각과 민머리 베이스(`Face`)를 제거해 겹침을 줄였습니다. 큰 동작의 의상 접촉은 엔진에서 별도로 확인하세요.
- 모프 15개: `neutral`, `blink`, `joy`, `angry`, `sorrow`, `fun`, `aa`, `ih`, `ou`, `ee`, `oh`, `lookLeft`, `lookRight`, `lookUp`, `lookDown`.
- 시선 이동 시 틈이 생기지 않도록 완만한 곡면 공막(`R=0.24 m`)과 눈둘레 밀착 마감을 적용했습니다.

## 만든 과정

1. 치비 디자인 시트(`sheet-chibi.png`)를 기준으로 부위별(헤어 일체형 두상·자켓·홀터·쇼츠·부츠·파우치) 멀티뷰 레퍼런스를 생성했습니다.
2. 부위별 3D 원형은 Tripo Studio와 로컬 TRELLIS.2로 생성하고, Blender에서 조립·스컬핑·눈매/곡면 공막 마감·리깅(65본 + 헤어 보조본 6본)·모프 15종을 구성했습니다.
3. 기본 동작 7종은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 치비 2.5등신 뼈대에 맞춰 리타겟했습니다.

AI 도구들과 함께 만들었습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 옷의 로고와 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Chatjip Chibi (SD) 3D model (English)

**The final jacket PBR is v3.1 Astra Orbit.** Download the [editable GLB](final/chatjip-chibi-jacket_v3.1-astra.glb) or the [same mesh with eight clips](final/chatjip-chibi-review_v3.1-astra.glb). The [eye comparison](qa/orbit-eyes.mp4) shows the final model on the left and the previous eye retouch on the right. The other outfits, toon and base variants remain unchanged.

A 2.5-head chibi 3D model of the SD sheet in [`characters/chatjip`](../../characters/chatjip) (`sheet-chibi.png`, v3.1), including PBR builds with and without the jacket, a Toon + inverted-hull outline build, a base body for outfit swapping, and 7 retargeted base motions (`idle`, `walk`, `jog`, `sprint`, `crouch`, `sit`, `talk`). All GLBs open directly in standard glTF 2.0 tools, share a 65-bone rig (including 6 secondary hair bones) with 15 blendshapes (expressions, lip-sync, and 4-way eye gaze), and exclude body pieces hidden under worn clothing.

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company; logos and trademarks belong to their owners. Base motions: Quaternius Universal Animation Library (CC0). Parts were generated with Tripo Studio and TRELLIS.2, then assembled, sculpted, and rigged in Blender with AI assistance.
