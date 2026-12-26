# 그록짱 운동복

[그록짱 3D 모델](../README.md) 완성본에 검정 하이넥 민소매, 하이웨이스트 반바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴·머리카락·뼈대는 원래 모델과 같습니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

| 용도 | 받을 파일 | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·영상 | [`grok-workout.glb`](grok-workout.glb) | 733,434 | 59.5 MiB |
| 게임 중화질 | [`grok-workout-game-mid.glb`](grok-workout-game-mid.glb) | 407,966 | 23.7 MiB |

두 파일의 뼈(148개), 셰이프 키(29개), 동작(7개)은 같습니다. 크기와 SHA-256은 [`manifest.json`](manifest.json)에 있습니다.

![게임 중화질로 본 동작](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutShorts` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 원래 뼈 146개, 동작 7개, 얼굴 셰이프 키를 모두 유지했습니다. 통굽 부츠 대신 러닝화를 신어 바닥 높이가 6.6cm에서 3.4cm로 낮아졌습니다.
- `J_Sec_L_Bust1` `J_Sec_R_Bust1` 뼈 두 개를 더했습니다. 들어 있는 동작에는 이 뼈의 움직임이 없으니 상의에 작은 반동을 주고 싶을 때 엔진의 스프링으로 쓰세요.
- 중화질 파일은 `EXT_texture_webp`와 `KHR_mesh_quantization`을 지원하는 엔진이 필요합니다.
- 동작: `Idle_Loop` `Walk_Loop` `Jog_Fwd_Loop` `Sprint_Loop` `Crouch_Idle_Loop` `Sitting_Idle_Loop` `Idle_Talking_Loop`

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- 전용 조작 화면은 없습니다. GLB를 여는 뷰어나 엔진에서 보세요.

동작의 출처는 [그록짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Grok in a high-neck sleeveless top, high-waist shorts, socks and running shoes, built on the same face, hair, skeleton and clips as the [original model](../README.md). Use `grok-workout.glb` for editing and rendering (733,434 triangles) and `grok-workout-game-mid.glb` for games (407,966 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
