# 클로드짱 운동복

[클로드짱 3D 모델](../README.md) v9에 와인색 집업 트랙 재킷, 긴 레깅스, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴·머리카락·뼈대는 원래 모델과 같습니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

| 용도 | 받을 파일 | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·영상 | [`claude-workout.glb`](claude-workout.glb) | 369,015 | 47.6 MiB |
| 게임 중화질 | [`claude-workout-game-mid.glb`](claude-workout-game-mid.glb) | 176,977 | 18.4 MiB |

두 파일의 뼈(261개), 셰이프 키(29개), 동작(17개)은 같습니다. 크기와 SHA-256은 [`manifest.json`](manifest.json)에 있습니다.

![게임 중화질로 본 동작](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutLeggings` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 뼈 261개와 동작은 v9와 같습니다. 책을 빼 두었기 때문에 책을 펴는 `folio` 동작만 없습니다.
- `claude-body.mjs`가 쓰는 어깨 보조 뼈(`Fan_Arm_*`)도 그대로 들어 있습니다.
- 동작: `idle` `walk` `run` `sprint` `leap` `crouch` `low` `sit` `sitdown` `standup` `seattalk` `talk` `dance` `interact` `cast` `nod` `distance`

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- 전용 조작 화면은 없습니다. GLB를 여는 뷰어나 엔진에서 보세요.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. 동작의 다른 출처는 [클로드짱 안내](../README.md#sources)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Claude in a wine zip-up track jacket, full-length leggings, socks and running shoes, built on the same face, hair, skeleton and clips as the [original model](../README.md). Use `claude-workout.glb` for editing and rendering (369,015 triangles) and `claude-workout-game-mid.glb` for games (176,977 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
