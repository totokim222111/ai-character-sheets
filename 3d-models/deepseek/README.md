# 딥시크 메이드복 · Tide 9

딥시크 메이드복의 **정식 3D 모델**입니다. [운동복](workout/README.md)은 별도 버전입니다.

| 용도 | 파일 | 삼각형 |
|---|---|---:|
| 편집·렌더링 | [원본 GLB](deepseek.glb) | 735,567 |
| PC 게임 | [게임용 GLB](deepseek-game-high.glb) | 457,738 |

두 모델 모두 본 252개, 얼굴 표정 키 36개, 스쿼트를 포함한 동작 16개가 있습니다. 단위는 m이고 위는 +Y, 정면은 +Z입니다.

![Tide 9 앞·사선·옆·뒤](previews/turnaround-tide9.png)

## 움직임 확인

[비교 뷰어](https://github.com/totokim222111/ai-character-sheets/raw/refs/heads/main/3d-models/compare/final.html)를 내려받아 열고 딥시크 기본복을 선택하세요. 모델을 불러올 때 인터넷 연결이 필요합니다. [파일 목록과 SHA-256](../compare/final-models.json) · [검수 기록](tide9-checks.json)

게임에서는 [Three.js 모듈](../physics/motion.mjs)의 `createMotion(THREE, root, 'deepseek')`를 사용합니다. 매 프레임 `restore()`를 호출한 다음 애니메이션과 캐릭터 이동을 적용하고 `update(dt, wind)`를 호출하세요. [연동 예제](../physics/README.md)

![뒷머리 비교. 왼쪽은 직전 시안, 오른쪽은 Tide 9](previews/hair-tide9.png)

머리카락의 관성, 옷자락과 꼬리의 실시간 반응은 게임에서 계산합니다. GLB 단독으로는 내장 동작과 기본 보정이 재생됩니다. 검수 결과는 시험한 동작과 자세 범위에 해당합니다.

## 이전 자료

[중화질 모델](deepseek-game-mid.glb)과 [오프라인 뷰어](viewer.html)는 이전판입니다. [표정 조합](expressions.json) · [이전판 설명서](https://github.com/totokim222111/ai-character-sheets/blob/c415bb12c1a4bfbdc16365cffc7690f87b664782/3d-models/deepseek/README.md) · [GNM 라이선스](../chatjip/GNM-LICENSE.txt)
