# 딥시크 메이드복 · Wave

메이드복 정식 3D 모델입니다. [운동복](workout/README.md)과 얼굴, 머릿결과 꼬리 색을 맞췄습니다. 허리 리본과 치맛단에 맞춰 뒷머리의 곡선을 조정했습니다.

| 용도 | 모델 | 삼각형 |
|---|---|---:|
| 편집·렌더링 | [원본 GLB](deepseek.glb) | 735,567 |
| PC 게임 | [게임용 GLB](deepseek-game-high.glb) | 468,381 |

두 파일 모두 본 252개, 얼굴 표정 36개, 동작 16개를 담았습니다. 단위는 미터이며 위는 +Y, 정면은 +Z입니다.

![왼쪽은 직전 작업본, 오른쪽은 Wave](previews/wave-cover.png)

## 움직임 확인

[비교 뷰어](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)를 내려받아 열고 딥시크 기본복을 선택하세요. 모델을 불러올 때 인터넷 연결이 필요합니다. **나란히**를 누르면 직전 공개본과 비교할 수 있습니다.

게임에서는 [Three.js 모듈](../physics/motion.mjs)의 `createMotion(THREE, root, 'deepseek')`를 연결하세요. GLB에는 내장 동작이 들어 있고 이동에 따른 관성과 접촉은 게임에서 계산합니다. [연동 예제](../physics/README.md) · [검수 기록](wave-checks.json)

[얼굴 비교](previews/wave-close.png) · [뒷머리 비교](previews/wave-strand.png) · [GNM 라이선스](../chatjip/GNM-LICENSE.txt) · [이전판 Tide 9](https://github.com/totokim222111/ai-character-sheets/tree/30e673c76f0915f2c4f3ed80d054ae2b0d8d80ff/3d-models/deepseek) · [표정 조합](expressions.json)

이 폴더의 `deepseek-game-mid.glb`와 `viewer.html`은 이전판입니다.
