# 딥시크짱 운동복

[딥시크짱 3D 모델](../README.md) 완성본에 고래 그림 반집업 셔츠, 반바지와 속바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴과 머리카락은 기본복 최종본을 기준으로 맞췄습니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

| 용도 | 받을 파일 | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·영상 | [`deepseek-workout.glb`](deepseek-workout.glb) | 427,921 | 76.1 MiB |
| 게임 중화질 | [`deepseek-workout-game-mid.glb`](deepseek-workout-game-mid.glb) | 276,622 | 35.5 MiB |

두 파일 모두 뼈 256개, 얼굴 키 36개, 스쿼트를 포함한 동작 16개가 있습니다. 크기와 SHA-256은 [`manifest.json`](manifest.json)에 있습니다.

![달리기, 스쿼트, 복싱, 착지](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `WorkoutShorts` `WorkoutInner` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 머리띠와 꼬리도 그대로이고, 반바지 뒤에 꼬리 구멍이 있습니다.
- 상체 보조 뼈 4개의 움직임이 내장 동작에 포함됩니다.
- 내장 동작　`stand` `idle` `walk` `run` `greet` `curtsy` `wave` `talk` `explain` `happy` `idea` `glance` `surprise` `shy` `twirl` `squat`

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- [비교 뷰어와 조작법](../../compare/README.md)에서 운동복을 선택하세요.

동작의 출처는 [딥시크짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** DeepSeek in a half-zip whale-print top, shorts over liner shorts, socks and running shoes, based on the [original model](../README.md). Use `deepseek-workout.glb` for editing and rendering (427,921 triangles) and `deepseek-workout-game-mid.glb` for games (276,622 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
