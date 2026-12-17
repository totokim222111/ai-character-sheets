# Astra 3D 제작과 동영상 검수

[**astra-review · 6.3 인체 검수 스킬과 MCP**](astra-review/README.md) · [제작 모델용 인계 지침](astra-review/references/handoff.md) · [지피짱 치비 전후 비교](../chatjip-chibi/qa/README.md)

이미 만든 모델은 검수 스킬에서 바로 시작할 수 있습니다. 눈·얼굴·전신·손의 동작을 촬영하고 같은 각도에서 수정 전후를 확인합니다. 제작 도구나 에이전트가 달라도 같은 판정 항목을 사용할 수 있습니다.

## 클로드짱 방식으로 게임용 캐릭터 만들기

[**tripo-game-character**](tripo-game-character/SKILL.md)　 [클로드 실작업 기록](tripo-game-character/references/claude.md)　 [모델·리뷰어](../claude/README.md)

이 스킬은 원화에서 얼굴과 옷의 기준을 분리하고, ImageGen 도면과 Tripo 얼굴 단독·헤어 통합 모델을 공통 리그에 맞추는 과정을 안내합니다. 다음 캐릭터에는 원화와 이름, 목표 키, 눈·헤어·착장의 특징만 바꿔 시작하세요.

## 설치와 호출

1. `tripo-game-character` 폴더 전체를 에이전트의 사용자 스킬 폴더에 복사합니다. Codex에서는 `$CODEX_HOME/skills/tripo-game-character/SKILL.md`가 되도록 놓습니다. 사용 중인 에이전트가 새 스킬을 읽는지 확인합니다.
2. 아래처럼 요청합니다. 캐릭터 원화와 기준 시트를 첨부하거나 프로젝트의 해당 경로를 알려 주세요.

> $tripo-game-character 방식으로 이 캐릭터를 만들어줘. 얼굴은 초상화, 헤어와 옷은 마스터 시트 기준이야. 신발을 포함해 172cm로 맞추고 달리기와 앉기에서 머리·옷 충돌을 검사해줘. 게임용, PBR, 카툰과 오프라인 리뷰를 남겨줘.

## 직접 실행할 수 있는 도구

| 파일 | 동작 |
|---|---|
| [sheets.py](tripo-game-character/scripts/sheets.py) | 작업 폴더, 원화 해시, 파트별 정면·좌·후·우 프롬프트 생성, 실제 입력 PNG 검사 |
| [face_fit.py](tripo-game-character/scripts/face_fit.py) | Blender에서 가중치 마스크로 표정 변위를 유지하며 피부의 깊이 보정 |
| [secondary.py](tripo-game-character/scripts/secondary.py) | 모션 가이드의 가속도에 따라 가닥과 치맛단의 지연 변위 계산 |
| [geometry.py](tripo-game-character/scripts/geometry.py) | UV 접선 보정, 조건에 맞는 스킨 루트 정리 |
| [contacts.py](tripo-game-character/scripts/contacts.py) | Blender에서 선택한 메시 쌍의 프레임·중간 시점 교차 검사 |
| [review.mjs](tripo-game-character/scripts/review.mjs) | glTF 검증, 동작과 변형 키 목록, 모델을 내장한 단일 HTML 생성 |

도면 준비와 뷰어 제작에는 생성 크레딧이 들지 않습니다. 새 이미지를 만들 때는 ImageGen, 새 3D 초벌을 만들 때는 사용 가능한 Tripo Studio 계정과 권한이 필요합니다. 공통 템플릿과 모션은 별도로 선택합니다. 얼굴의 대응점 설정, 파츠 경계, 실제 본 매핑과 최종 시각 검수는 제작자가 진행합니다.

캐릭터 배포본과 달리 범용 리뷰어는 선택한 GLB를 그대로 표시합니다. 제작 도구를 설치할 필요 없이 `review.html` 하나만 내려받아 WebGL 2 브라우저에서 열 수 있습니다. 클로드 전용 리뷰어에는 체형 연동, PBR·카툰 전환, 바람과 안경 제어가 추가됩니다.

- [카메라와 Tripo 입력](tripo-game-character/references/generation.md)
- [리깅·충돌·검수 순서](tripo-game-character/references/rig.md)
- 공통 템플릿과 도면은 [Fable](../skills_fable/README.md), 세부 폴리싱은 [Neon](../skills_neon/README.md)에서도 확인할 수 있습니다.

원본 이미지, 유료 원시 스캔, 계정 정보나 프로젝트 전용 작업 폴더는 이 스킬에 포함되지 않습니다. 외부 패키지와 제공받은 자산에는 각각의 라이선스가 적용됩니다.
