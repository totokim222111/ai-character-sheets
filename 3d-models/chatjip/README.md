# 지피짱 3D 모델

지피짱의 v1 디자인을 3D로 만든 모델입니다. 자켓을 입은 버전과 벗은 버전이 있고, 각각 **원본**(고품질)과 **게임용**(휴대폰 웹게임에 맞게 줄인 것)이 있습니다. 게임용은 웹 액션 게임 [gp-sample-game](https://github.com/totokim222111/gp-sample-game)([플레이](https://testlancegame.pages.dev))에서 실제로 쓰는 파일입니다.

아래는 [v2 디자인 시트](../../characters/chatjip/sheet-illustration.png)의 외형을 적용한 일러스트입니다. 실제 3D 렌더는 [v1 미리보기](https://github.com/totokim222111/ai-character-sheets/tree/24f4b556e2d60c6a94a64052304325ca33bc5231/3d-models/chatjip/previews)에서 볼 수 있습니다.

| 원본 포즈 일러스트 | 게임용 포즈 일러스트 |
|---|---|
| ![원본 앞·옆·뒤](previews/original-turnaround.png) | ![게임용 앞·옆·뒤](previews/game-turnaround.png) |

## 파일

| 파일 | 옷 | 삼각형 | 크기 | 내용 |
|---|---|---:|---:|---|
| `original/chatjip-jacket.glb` | 자켓 입음 | 111,145 | 39.5 MB | PBR 재질, 뼈 84개(스킨), 모프 최대 57개(얼굴 표정·체형 슬라이더), 애니메이션 없음 |
| `original/chatjip-no-jacket.glb` | 자켓 벗음 | 87,571 | 29.4 MB | 위와 같음 |
| `game/chatjip-game-jacket.glb` | 자켓 입음 | 23,863 | 2.2 MB | 창·물약병 포함, 뼈 83개, 동작 32개(대기·이동·공격·피격 등) |
| `game/chatjip-game-no-jacket.glb` | 자켓 벗음 | 29,345 | 2.1 MB | 위와 같음 |

- **원본**은 Blender, three.js 등 일반 glTF 도구에서 바로 열립니다(`KHR_materials_specular`만 씀).
- **게임용**은 `EXT_meshopt_compression`, `KHR_mesh_quantization`, `KHR_texture_basisu`(KTX2)로 압축했습니다. three.js에서는 `MeshoptDecoder`와 `KTX2Loader`를 붙여 읽습니다. Blender로 열려면 먼저 [gltf-transform](https://gltf-transform.dev) 등으로 압축을 풀어 주세요.
- 옷차림은 원본 모델의 규칙을 따랐습니다. 입은 옷이 가리는 몸 조각은 파일에 넣지 않았습니다(자켓을 벗으면 자켓만 가리던 팔·어깨 피부가 들어갑니다).

## 만든 과정

1. 디자인 시트를 바탕으로 이미지 생성 모델로 부위별 다각도 그림을 뽑았습니다.
2. 부위별 3D 원형은 Tripo Studio(유료 플랜)의 멀티뷰 생성과 로컬 TRELLIS.2로 만들었습니다.
3. Blender에서 조립·스컬핑·리깅·재질 정리를 해 원본을 만들었습니다.
4. 게임용은 원본을 휴대폰 예산에 맞게 줄이고 텍스처를 한 장으로 합쳤습니다. 일반 동작은 [Quaternius Universal Animation Library](https://quaternius.com)(CC0)를 이 뼈대로 옮겼고, 창 공격 동작은 게임 쪽에서 만들었습니다.

AI 도구들과 함께 만들었습니다. 캐릭터는 성인으로 설정했습니다.

## 이용 조건

이 폴더의 모델은 [Unlicense](https://unlicense.org)로 공개합니다. 누구나 어떤 용도로든 조건 없이 쓰고, 고치고, 다시 배포하고, 팔 수 있습니다.

- 캐릭터의 원작자는 미상입니다. 원작자가 요청하면 그 요청을 따르겠습니다.
- 비공식 팬 캐릭터이며, 모티프가 된 서비스·회사와 관계나 후원이 없습니다. 옷의 로고와 상표는 그 주인의 것이고, 이 문서가 사용을 허락하는 것이 아닙니다.
- 동작 원본(Quaternius)은 CC0입니다.

---

# Chatjip 3D model (English)

A 3D model based on the v1 Chatjip design, with and without the jacket, as a high-quality **original** and a mobile-optimised **game** build (used in [gp-sample-game](https://github.com/totokim222111/gp-sample-game)). The turnaround illustrations use the v2 character design. Original files open directly in glTF tools; game files use meshopt + KTX2 compression and include 32 animations, a spear and a flask. Body pieces hidden under worn clothing are not included in any file.

Released under the [Unlicense](https://unlicense.org). The original character author is unknown; we will follow any request from the original author. Unofficial fan character, not affiliated with or endorsed by any company; logos and trademarks belong to their owners. Base motions: Quaternius Universal Animation Library (CC0). Parts were generated with Tripo Studio (paid plan) and TRELLIS.2, then assembled, sculpted and rigged in Blender with AI assistance.
