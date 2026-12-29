# 딥시크 운동복 · Wave

반집업 셔츠와 블루머, 프릴 하이니삭스, 러닝화로 구성했습니다. [메이드복](../README.md)과 얼굴, 머릿결과 꼬리 색을 맞췄습니다.

| 용도 | GLB | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·렌더링 | [deepseek-workout.glb](deepseek-workout.glb) | 584,271 | 49.43 MB |
| 게임 저 · 원경 | [deepseek-workout-game-low.glb](deepseek-workout-game-low.glb) | 35,151 | 8.81 MB |
| 게임 중 · 일반 플레이 | [deepseek-workout-game-mid.glb](deepseek-workout-game-mid.glb) | 67,245 | 11.57 MB |
| 게임 고 · 근접 | [deepseek-workout-game-high.glb](deepseek-workout-game-high.glb) | 112,434 | 20.81 MB |

네 파일 모두 본 256개, 얼굴 표정 36개, 동작 16개를 담았습니다. 단위는 미터이며 위는 +Y, 정면은 +Z입니다. 각 등급을 별도 파일로 제공하므로 게임에서 화면 크기에 맞춰 선택하세요.

![왼쪽부터 게임용 저·중·고](previews/wave-cover.png)

## 움직임 확인

[비교 뷰어](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)를 내려받아 열고 딥시크 운동복을 선택하세요. 인터넷 연결이 필요합니다. **나란히**를 누르면 같은 자세에서 직전 공개본과 최신본을 비교할 수 있습니다.

게임에서는 [Three.js 모듈](../../physics/motion.mjs)의 `createMotion(THREE, root, 'deepseek')`를 연결하세요. [연동 예제](../../physics/README.md) · [파일 정보](manifest.json) · [검수 기록](../wave-checks.json)

[얼굴 비교](previews/wave-close.png) · [기존 반바지와 블루머 비교](previews/wave-hem.png) · [GNM 라이선스](../../chatjip/GNM-LICENSE.txt) · [이전판](https://github.com/totokim222111/ai-character-sheets/tree/c4a60b1cb0324c408fb25f815bc00ca499ae88e9/3d-models/deepseek/workout)
