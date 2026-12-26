# 클로드짱 운동복

[클로드짱 3D 모델](../README.md) v9에 와인색 집업 트랙 재킷, 긴 레깅스, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴과 머리카락은 기본복 최종본을 기준으로 맞췄습니다.

상의 기장은 기본 크롭과 숏 크롭 중에서 고를 수 있습니다.

![정면, 사선, 측면, 후면](previews/turnaround.jpg)

| 용도 | 파일 | 삼각형 | 용량 | 뼈 | 동작 |
|---|---|---:|---:|---:|---:|
| 편집·영상 | [claude-workout.glb](claude-workout.glb) | 377,895 | 51.1 MiB | 261 | 18 |
| 게임 중화질 | [claude-workout-game-mid.glb](claude-workout-game-mid.glb) | 237,425 | 25.0 MiB | 261 | 18 |
| 숏 크롭 · 편집·영상 | [claude-workout-short.glb](claude-workout-short.glb) | 377,895 | 51.1 MiB | 261 | 18 |
| 숏 크롭 · 게임 중화질 | [claude-workout-short-game-mid.glb](claude-workout-short-game-mid.glb) | 237,425 | 25.0 MiB | 261 | 18 |

[비교 뷰어](../../compare/README.md)　·　[동작 목록과 SHA-256](manifest.json)

![달리기, 스쿼트, 복싱, 착지](previews/motions.jpg)

## 숏 크롭

![숏 크롭 전신](previews/short-turnaround.jpg)

![숏 크롭 동작](previews/short-motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutLeggings` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 뼈 261개와 동작은 v9와 같습니다. 책을 빼 두었기 때문에 책을 펴는 `folio` 동작만 없습니다.
- `claude-body.mjs`가 쓰는 어깨 보조 뼈(`Fan_Arm_*`)도 그대로 들어 있습니다.
- 내장 동작은 `idle`, `walk`, `run`, `sprint`, `leap`, `crouch`, `low`, `sit`, `sitdown`, `standup`, `seattalk`, `talk`, `dance`, `interact`, `cast`, `nod`, `distance`, `squat`입니다.

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- [비교 뷰어와 조작법](../../compare/README.md)에서 운동복을 선택하세요.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. 동작의 다른 출처는 [클로드짱 안내](../README.md#sources)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Claude in a wine zip-up track jacket, full-length leggings, socks and running shoes, based on the [original model](../README.md). Use `claude-workout.glb` for editing and rendering (377,895 triangles) and `claude-workout-game-mid.glb` for games (237,425 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
