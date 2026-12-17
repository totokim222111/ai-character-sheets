# 6.3 Astra 공개 이후의 인체 검수 자료

조사일은 2026-12-17이다. [공식 발표](https://openai.com/index/introducing-gpt-6-3-astra/)와 [12월 11일 개발자 공지](https://community.openai.com/t/introducing-gpt-6-3-astra-with-stronger-coding-native-audio-and-video-understanding-and-persistent-mode/1429732)를 기준으로 GitHub API의 저장소 생성일이 12월 12일 이후인 자료에서 선정했다. 별 수는 당시 관심도의 참고값이며 검출 정확도와 독립 검증을 뜻하지 않는다. 실제 읽은 버전을 링크했다.

| 출처 | 생성일 UTC · 별 | 확인한 범위와 반영한 부분 |
|---|---|---|
| [MOV2RIG](https://github.com/dextune/mov2rig/blob/5cd751484904f80a7489c066270ae3d6b0cdc34f/SKILL.md) | 12-13 · 178 | 6.3 Astra로 만든 다인 동작 사례가 있다. 실제 메시에서 교차·접촉·빠른 동작을 추적하고 의심 지점과 무경보 대조 구간을 함께 재생한다. |
| [OpenVibeModel](https://github.com/Somiona/OpenVibeModel/tree/cd374107ec6432bf4ae09d47a6cc41f01a3a2ce4/skills) | 12-14 · 56 | Astra 6.3 호환 및 제작 사례를 명시한다. 메시 연결 검사와 관절 변형 검사를 분리하고 얼굴·손·의상·관절을 다른 자세에서 확인한다. |
| [Anyone3D](https://github.com/CharlieDreemur/Anyone3D/blob/3cb891e30a002d7b62c56559859a10bafbe1e032/SKILL.md) | 12-15 · 236 | 6.3 Astra와 Blender를 사용한 사례다. 기존 텍스처와 표정 기준을 지키며 여러 표정과 두 측면을 검토하고 저장본을 다시 연다. |
| [Face Scan](https://github.com/zhuyifeiabcd1/codex-face-scan-harness/blob/4e0fdbfbfd9c9329a02bc828ebacbb7373e6665b/face-scan/SKILL.md) | 12-16 · 2 | 6.3 Astra와 호스트의 `get_metadata`, `video_view`를 명시한다. 전송 허용 시 회전 MP4를 전체 범위 표본과 의심 구간으로 나눠 직접 판독한다. 보조 근거로만 썼다. |

네 자료에서 검토 절차를 선별해 구현했다. 외부 패키지나 코드, 예제 모델, 지시문을 설치하거나 실행하지 않았다. 영상 입력, 6.3 사용 사례, 호스트 영상 도구 호출 명시는 서로 구분한다. 인지도가 높고 인체 모델 검수에 특화됐으며 `video_view`까지 명시한 단일 스킬은 확인하지 못했다. 카메라 수치, 검수표, 해시 검사, 마스크 측정과 판정 조건은 이 키트의 자체 구현이다.

[실행과 판독 기준](humanoid.md)
