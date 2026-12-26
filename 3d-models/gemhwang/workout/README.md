# 젬짱 운동복

[젬짱 3D 모델](../README.md) v5에 흰색·남색 테니스 셔츠, 주름치마와 불투명한 속바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴·머리카락·뼈대는 원래 모델과 같습니다.

![앞, 45도, 옆, 뒤](previews/turnaround.jpg)

| 용도 | 받을 파일 | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·영상 | [`gemhwang-workout.glb`](gemhwang-workout.glb) | 187,631 | 50.6 MiB |
| 게임 중화질 | [`gemhwang-workout-game-mid.glb`](gemhwang-workout-game-mid.glb) | 179,399 | 19.1 MiB |

두 파일의 뼈(189개), 셰이프 키(57개), 동작(12개)은 같습니다. 크기와 SHA-256은 [`manifest.json`](manifest.json)에 있습니다.

![게임 중화질로 본 동작](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `skirt` `WorkoutShorts` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 뼈 189개와 동작 12개는 v5와 같습니다. 치마는 원래 주름과 흔들림 뼈를 그대로 쓰고 허리 위치와 색만 바꿨습니다.
- 멜빵·체형 조절용 셰이프 키는 옷이 달라 넣지 않았습니다. 표정 키는 그대로입니다.
- 동작: `Sitting_Idle_Loop` `UAL1_Sitting_Enter` `UAL1_Sitting_Idle_Loop` `UAL1_Sitting_Exit` `GemV4_Walk_Loop` `GemV4_Jog_Loop` `GemV4_Sprint_Loop` `GemV4_ExitToWalk` `GemV4_StandBreathe_Loop` `GemV4_Disagree_Loop` `GemV4_PhoneTalk_Loop` `GemV4_SpellFocus_Loop`

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- 전용 조작 화면은 없습니다. GLB를 여는 뷰어나 엔진에서 보세요.

동작의 출처는 [젬짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Gemhwang in a tennis polo, a pleated skirt over opaque shorts, socks and running shoes, built on the same face, hair, skeleton and clips as the [original model](../README.md). Use `gemhwang-workout.glb` for editing and rendering (187,631 triangles) and `gemhwang-workout-game-mid.glb` for games (179,399 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
