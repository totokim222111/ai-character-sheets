# 젬짱 운동복

운동복 원본과 게임 중화질에 스쿼트, 한 무릎 들기, 앞차기, 점프 착지의 치마 움직임을 담았습니다. [Three.js 재생 모듈](../../physics/README.md#nedo)을 함께 사용하세요.

[젬짱 3D 모델](../README.md) v5에 흰색·남색 테니스 셔츠, 주름치마와 불투명한 속바지, 양말, 러닝화를 입힌 판입니다. 만 20세 이상의 성인 캐릭터이며, 얼굴과 머리카락은 기본복 최종본을 기준으로 맞췄습니다.

![정면, 사선, 측면, 후면](previews/turnaround.jpg)

| 용도 | 파일 | 삼각형 | 용량 | 뼈 | 동작 |
|---|---|---:|---:|---:|---:|
| 편집·영상 | [gemhwang-workout.glb](gemhwang-workout.glb) | 194,228 | 56.8 MiB | 189 | 16 |
| 게임 중화질 | [gemhwang-workout-game-mid.glb](gemhwang-workout-game-mid.glb) | 113,629 | 51.4 MiB | 189 | 16 |

[비교 뷰어](../../compare/README.md)　·　[동작 목록과 SHA-256](manifest.json)

![달리기, 스쿼트, 복싱, 착지](previews/motions.jpg)

## 쓰는 법

- 단위는 미터, 위는 +Y, 정면은 +Z입니다.
- 옷은 `WorkoutTop` `skirt` `WorkoutShorts` `WorkoutSocks` `Sneakers` 메시로 나뉘어 있습니다.
- 뼈 189개와 동작 16개는 v5 PBR과 같습니다. 치마의 원래 주름과 흔들림 뼈를 유지하고 운동복에 맞춰 치맛단을 계산했습니다.
- 멜빵·체형 조절용 셰이프 키는 옷이 달라 넣지 않았습니다. 표정 키는 그대로입니다.
- 내장 동작은 `Sitting_Idle_Loop`, `UAL1_Sitting_Enter`, `UAL1_Sitting_Idle_Loop`, `UAL1_Sitting_Exit`, `GemV4_Walk_Loop`, `GemV4_Jog_Loop`, `GemV4_Sprint_Loop`, `GemV4_ExitToWalk`, `GemV4_StandBreathe_Loop`, `GemV4_Disagree_Loop`, `GemV4_PhoneTalk_Loop`, `GemV4_SpellFocus_Loop`, `squat`입니다.

## 한계

- 옷에 덮이는 부분의 살은 들어 있지 않아 옷을 벗기거나 다른 옷으로 갈아입힐 수 없습니다. 평상복은 원래 모델을 쓰세요.
- 뒷머리와 소매처럼 서로 가까운 부분은 동작에 따라 겹치는 순간이 있습니다.
- [비교 뷰어와 조작법](../../compare/README.md)에서 운동복을 선택하세요.

동작의 출처는 [젬짱 안내](../README.md)에 있습니다. [Unlicense](https://unlicense.org)로 공개합니다. 비공식 팬 캐릭터이며 어떤 회사와도 관련이 없습니다.

---

**English.** Gemhwang in a tennis polo, a pleated skirt over opaque shorts, socks and running shoes, based on the [original model](../README.md). Use `gemhwang-workout.glb` for editing and rendering (194,228 triangles) and `gemhwang-workout-game-mid.glb` for games (113,629 triangles). Skin hidden by the clothes is not included, so the outfit cannot be removed. The character is an adult (20+). Released under the Unlicense; unofficial fan work.
