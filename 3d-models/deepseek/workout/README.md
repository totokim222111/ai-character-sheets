# 딥시크짱 운동복

[딥시크짱 3D 모델](../README.md) 완성본에 고래 그림 반집업 셔츠, 반바지와 속바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴·머리카락·뼈대는 원래 모델과 같습니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

| 용도 | 받을 파일 | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·영상 | [`deepseek-workout.glb`](deepseek-workout.glb) | 427,921 | 83.6 MiB |
| 게임 중화질 | [`deepseek-workout-game-mid.glb`](deepseek-workout-game-mid.glb) | 262,614 | 37.9 MiB |

두 파일의 뼈(250개), 셰이프 키(36개), 동작(15개)은 같습니다. 크기와 SHA-256은 [`manifest.json`](manifest.json)에 있습니다.

![게임 중화질로 본 동작](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutShorts` `WorkoutInner` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 원래 뼈 248개, 셰이프 키 36개, 동작 15개를 모두 유지했습니다. 머리띠와 꼬리도 그대로이고, 반바지 뒤에 꼬리 구멍이 있습니다.
- `J_Sec_L_Bust1` `J_Sec_R_Bust1` 뼈 두 개를 더했습니다. 들어 있는 동작에는 이 뼈의 움직임이 없으니 상의에 작은 반동을 주고 싶을 때 엔진의 스프링으로 쓰세요.
- 동작: `stand` `idle` `walk` `run` `greet` `curtsy` `wave` `talk` `explain` `happy` `idea` `glance` `surprise` `shy` `twirl`

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- 전용 조작 화면은 없습니다. GLB를 여는 뷰어나 엔진에서 보세요.

동작의 출처는 [딥시크짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** DeepSeek in a half-zip whale-print top, shorts over liner shorts, socks and running shoes, built on the same face, hair, skeleton and clips as the [original model](../README.md). Use `deepseek-workout.glb` for editing and rendering (427,921 triangles) and `deepseek-workout-game-mid.glb` for games (262,614 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
