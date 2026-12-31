# 딥시크 메이드복 · Wave

메이드복 원본과 게임용 저·중·고에 스쿼트, 한 무릎 들기, 앞차기, 점프 착지의 치마 움직임을 담았습니다. [Three.js 재생 모듈](../physics/README.md#nedo)을 함께 사용하세요.

머리카락과 꼬리, 주름치마가 움직임에 따라 반응합니다. [운동복](workout/README.md)과 얼굴, 머릿결과 꼬리 색을 맞췄습니다.

| 용도 | GLB | 삼각형 | 용량 |
|---|---|---:|---:|
| 편집·렌더링 | [deepseek.glb](deepseek.glb) | 735,567 | 86.12 MB |
| 게임 저 · 원경 | [deepseek-game-low.glb](deepseek-game-low.glb) | 40,484 | 14.62 MB |
| 게임 중 · 일반 플레이 | [deepseek-game-mid.glb](deepseek-game-mid.glb) | 71,620 | 18.22 MB |
| 게임 고 · 근접 | [deepseek-game-high.glb](deepseek-game-high.glb) | 117,199 | 28.35 MB |

네 파일 모두 본 252개, 얼굴 표정 36개, 동작 19개를 담았습니다. 단위는 미터이며 위는 +Y, 정면은 +Z입니다. 각 등급을 별도 파일로 제공하므로 게임에서 화면 크기에 맞춰 선택하세요.

![왼쪽부터 게임용 저·중·고](previews/wave-cover.png)

## 움직임 확인

[비교 뷰어](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)를 내려받아 열고 딥시크 메이드복을 선택하세요. 인터넷 연결이 필요합니다. **나란히**를 누르면 같은 자세에서 직전 공개본과 최신본을 비교할 수 있습니다.

게임에서는 [Three.js 모듈](../physics/motion.mjs)의 `createMotion(THREE, root, 'deepseek')`를 연결하세요. [연동 예제](../physics/README.md) · [파일 정보](manifest.json) · [검수 기록](wave-checks.json)

[얼굴 비교](previews/wave-close.png) · [뒷머리 비교](previews/wave-strand.png) · [표정 조합](expressions.json) · [GNM 라이선스](../chatjip/GNM-LICENSE.txt) · [이전판](https://github.com/totokim222111/ai-character-sheets/tree/c4a60b1cb0324c408fb25f815bc00ca499ae88e9/3d-models/deepseek)

이 폴더의 `viewer.html`은 이전판입니다.
