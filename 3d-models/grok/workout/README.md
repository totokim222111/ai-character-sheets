# 그록짱 운동복

[그록짱 3D 모델](../README.md) 완성본에 검정 하이넥 민소매, 하이웨이스트 반바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴과 머리카락은 기본복 최종본을 기준으로 맞췄습니다.

![정면, 사선, 측면, 후면](previews/turnaround.jpg)

| 용도 | 파일 | 삼각형 | 용량 | 뼈 | 동작 |
|---|---|---:|---:|---:|---:|
| 편집·영상 | [grok-workout.glb](grok-workout.glb) | 739,002 | 63.8 MiB | 150 | 8 |
| 게임 중화질 | [grok-workout-game-mid.glb](grok-workout-game-mid.glb) | 466,384 | 32.2 MiB | 150 | 8 |

[비교 뷰어](../../compare/README.md)　·　[동작 목록과 SHA-256](manifest.json)

![달리기, 스쿼트, 복싱, 착지](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutShorts` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 원래 뼈 146개, 동작 8개, 얼굴 셰이프 키를 모두 유지했습니다. 통굽 부츠 대신 러닝화를 신어 바닥 높이가 6.6cm에서 3.4cm로 낮아졌습니다.
- 상체 보조 뼈 4개의 움직임이 내장 동작에 포함됩니다.
- 중화질 파일은 `EXT_texture_webp`와 `KHR_mesh_quantization`을 지원하는 엔진이 필요합니다.
- 내장 동작은 `Idle_Loop`, `Walk_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop`, `Crouch_Idle_Loop`, `Sitting_Idle_Loop`, `Idle_Talking_Loop`, `squat`입니다.

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- [비교 뷰어와 조작법](../../compare/README.md)에서 운동복을 선택하세요.

동작의 출처는 [그록짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Grok in a high-neck sleeveless top, high-waist shorts, socks and running shoes, based on the [original model](../README.md). Use `grok-workout.glb` for editing and rendering (739,002 triangles) and `grok-workout-game-mid.glb` for games (466,384 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
