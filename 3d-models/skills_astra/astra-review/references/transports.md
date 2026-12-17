# 6.3 Astra 판독 경로

제작 모델과 검수자를 분리할 수 있다. 승인된 경로에서만 외부 전송을 실행한다. `doctor`는 환경을 점검하며 실제 모델 가용성을 증명하지 않는다.

| 경로 | 실제 입력 | 근거 |
|---|---|---|
| 로컬 MCP | GLB·BLEND, MP4, 마스크 | SHA-256, PTS, 추출 샘플, 누락과 좌표. 모델 호출 0회 |
| 영상 도구가 연결된 6.3 Astra 호스트 | 허용된 검수 MP4 | `get_metadata`로 받은 참조를 재사용해 `video_view`에 요청한 시간과 실제 반환한 시각. 별도 관찰 기록 |
| `transport=cli` | 설명과 최대 12장의 PNG | Codex CLI에서 `gpt-6.3-astra`로 전달한 이미지와 검수자가 인용한 근거 ID |
| `transport=video_api` | 작업에 등록한 MP4와 선택한 참조 이미지 | 별도 유료 경로. `video_read` 호출의 실제 프레임 반환과 인용 기록을 대조 |

## 호스트 영상 도구를 사용할 때

지피짱 검수에 사용한 방법이다. 다른 제작 모델은 영상과 `.mp4.audit.json`, 해당 모델 해시, 목표·보호 조건을 갖춘 작업을 준비한다. 검수 영상만 전송하도록 허용받았으면 GLB·원화·로컬 설정을 첨부하지 않는다. 판독 기능이 있는 6.3 Astra 세션에서 MP4를 열고 실제 시각과 관찰을 돌려준다. 결과를 원래 제작 모델의 같은 작업에 연결한다. MCP 서버가 호스트의 대화 기능을 자동으로 상속하지는 않는다.

## MCP를 통한 독립 심사

1. `doctor`와 `prepare_review`를 호출한다. 기본값은 `review_only`와 `cli`다. `candidate`는 전용 작업 폴더의 `inbox` 아래 파일명이다. `human_region`은 촬영 기록이 있는 인체 검수에서 사용한다.

```json
{
  "candidate": "eyes.mp4",
  "goal": "눈을 뜬 위쪽과 양 측면에서 흰자 윤곽과 홍채 간섭을 확인한다.",
  "preserve": ["원래 눈매", "깜박임 범위"],
  "kind": "face",
  "human_region": "eyes",
  "character_style": "anime",
  "mode": "review_only",
  "transport": "cli"
}
```

2. `job_id`와 `request.hashes`, `estimate_tokens`, `video_upload_bytes`를 확인한다. `prepared`는 준비 상태다. CLI는 지원하는 Codex 버전과 ChatGPT 로그인이 필요하다. 격리 검사에서 차단되면 `blocked`를 확인한다. 기존 계정 설정을 변경하거나 자격 증명을 복사하지 않는다.
3. 작업자가 전송 대상과 횟수, 토큰·시간 한도를 승인한 경우에만 서버와 같은 `ASTRA02_ROOT`에서 실행한다. 아래는 CLI 한 번을 허용하는 예시다. 실제 예산과 예상 사용량을 먼저 대조한다. 허가 명령은 MCP 도구로 노출하지 않는다. 사용량 표의 크레딧 추정은 동봉된 날짜별 단가를 사용하는 참고값이다. 실제 청구는 별도로 확인한다.

```powershell
.venv/Scripts/python src/reviewer.py permit JOB_ID --mode review_only --calls 1 --tokens 50000 --timeout 300 --allow-model-service
```

4. 제작 모델은 `request_astra({"job_id":"JOB_ID"})`를 한 번 호출한 뒤 `review_status`를 조회한다. CLI만 쓰면 `src/reviewer.py request JOB_ID`와 `src/reviewer.py status JOB_ID`를 사용한다. `uncertain`이면 중복 전송하지 않고 처리 여부부터 확인한다. 남은 허용량은 `src/reviewer.py revoke JOB_ID`로 회수한다.
5. `human_region` 지정 시 필요한 장면을 모두 실제로 인용하지 않으면 `accept_sample`을 거부한다. 눈의 14개 대표 장면은 CLI 한 번의 표본 수보다 많다. CLI를 결함 진단에 사용하고 전체 확인에는 허용된 영상 판독 경로를 쓴다. `unverified`인 구간을 통과 처리하지 않는다.

## 영상 API를 별도로 승인한 환경

`src/native_video.py`는 독립된 선택 기능이다. API 계정의 실제 모델·기능 지원과 비용은 실행 환경에서 확인한다. 공개 예제는 이 경로를 모의 응답으로만 검증했다.

- `prepare_review`에 `transport=video_api`를 지정하고 `review_only`로 제한한다. 전송 대상에 원화가 포함되는지 확인한다.
- 호스트가 비밀 관리 기능으로 전용 `ASTRA02_VIDEO_API_KEY`를 주입하고 해당 작업에 한해 `ASTRA02_ALLOW_VIDEO_UPLOAD=1`을 설정한다. 서버와 허가 CLI에 같은 전용 작업 폴더와 설정을 적용한다. 토큰을 명령행·호스트 설정 예시·프로젝트 파일에 적지 않는다.
- 위 허가 명령에 `--allow-video-upload --max-upload-bytes 승인한바이트수`를 추가한다. 영상은 업로드되고 종료 시 삭제를 시도한다. 삭제 응답과 반환된 관찰 시각을 확인한다.
- 유료 API와 Codex 로그인은 별도로 관리한다. 사용 불가 또는 한도 초과 시 자동으로 다른 경로를 호출하지 않는다.
