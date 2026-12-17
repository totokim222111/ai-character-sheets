# Astra Review · 인체 3D 동영상 검수

Codex, Claude Code, Antigravity 등에서 제작을 맡은 모델이 같은 3D 검수 도구를 호출할 수 있습니다. 독립 심사 모델은 `gpt-6.3-astra`로 고정합니다. 처음에는 로컬 촬영·계측만 실행합니다.

[제작자 스킬](SKILL.md) · [인체 검수표](references/humanoid.md) · [다른 에이전트에 넘길 지침](references/handoff.md) · [판독 경로와 권한](references/transports.md) · [지피짱 치비 실례](../../chatjip-chibi/qa/README.md) · [참고한 스킬](references/sources.md)

## 1. 설치

이 디렉터리 전체를 사용합니다. 숨김 폴더 `.agents`에 독립 검수자의 판정 지침이 들어 있습니다. Python 3.12, FFmpeg와 ffprobe를 준비합니다. Blender는 BLEND 촬영과 재질 마스크 렌더에 씁니다. 경로에서 찾을 수 없으면 실행 파일을 `BLENDER_EXE`에 지정합니다.

```powershell
cd 3d-models/skills_astra/astra-review
python -m venv .venv
.venv/Scripts/python -m pip install -r src/requirements.txt
.venv/Scripts/python src/reviewer.py doctor
.venv/Scripts/python tools/verify_example.py
```

macOS·Linux에서는 `.venv/bin/python`을 사용합니다. 예제 실행에는 저장소의 `3d-models/chatjip-chibi`도 필요합니다. 스킬을 다른 위치에 두었다면 `--case-dir`로 그 폴더를 지정합니다.

예제는 임시 폴더에서 실제 MCP 서버를 시작해 모델과 영상의 해시, 편집본과 재생본의 일치, 촬영한 시점과 눈의 윤곽을 대조합니다. 눈 14개 표본, 전신 8개 표본과 누락 3개, 위 시점의 하단 편차 20.5 → 8.0픽셀이 기대 결과입니다. 이 단계에서는 영상 판독을 의뢰하지 않으므로 `visual_decision=unverified`가 정상입니다.

## 2. 다른 제작 모델에 연결

| 대상 | 사용할 설정 |
|---|---|
| Claude Code, Antigravity 등 `mcpServers` 기반 호스트 | `.venv/Scripts/python tools/host_config.py --format json` |
| Codex의 TOML 설정 | `.venv/Scripts/python tools/host_config.py --format toml` |
| MCP가 없는 환경 | `.venv/Scripts/python src/reviewer.py call 도구명 요청.json` |

실제 설치 위치의 가상환경으로 명령을 실행하면 경로가 채워진 설정을 출력합니다. 해당 서버 항목만 호스트의 기존 설정에 병합합니다. 이 명령은 설정 파일을 수정하지 않습니다. 스킬을 지원하면 폴더 전체를 `astra-review`라는 이름으로 등록하거나 [제작자 지침](SKILL.md)을 읽도록 지정하세요. 검수자 지침은 서버가 읽습니다.

기본 입력은 이 폴더의 `inbox/`이고 작업 기록은 `.runtime/`입니다. 프로젝트마다 분리하려면 설정 출력 시 `--workspace`로 전용 폴더를 주고, 로컬 CLI를 실행할 때도 `ASTRA02_ROOT`를 같은 절대 경로로 맞춥니다. 깨끗한 작업 폴더를 사용하고 링크나 하드링크 대신 파일을 복사합니다. 설정을 공유하거나 저장소에 올릴 때 로컬 경로, 키, 로그인 정보와 작업 기록은 제외합니다.

## 3. 첫 검수

1. 제작 모델에 [인계 지침](references/handoff.md)을 전달합니다. 승인된 원본과 수정 범위를 정하고 재생기로 최종 파일을 다시 엽니다.
2. 무음 H.264 MP4를 `inbox`에 넣습니다. 30초·32 MiB·긴 변 1920px·1800프레임 이하로 나눕니다. 영상 회전 메타데이터와 오디오는 제거합니다.
3. `audit_humanoid_video`에 `{"candidate":"eyes.mp4","region":"eyes"}`를 전달합니다. 각도·표정 기록이 없으면 누락으로 보고합니다. [촬영 기록 생성법](references/humanoid.md)으로 GLB와 실제 시간표를 연결할 수 있습니다. `measure_eye_outline`은 분리된 눈 재질이 있을 때 사용합니다.
4. [판독 경로](references/transports.md)를 선택합니다. 호스트 영상 도구, Codex CLI의 추출 이미지, 전용 영상 API는 전송 내용과 사용 권한이 다릅니다. 검수 경로가 준비되지 않으면 로컬 증거만 정리합니다.
5. 문제 부위를 같은 각도·동작에서 재현하고 사본을 수정합니다. 수정본을 다시 열어 결함 구간과 정상 구간을 모두 재확인합니다. 시점이 빠졌거나 가려진 부위는 미확인으로 남깁니다.

## 도구별 역할

| 목적 | MCP 도구 |
|---|---|
| 환경과 권한 확인 | `doctor` |
| 고정 카메라, 상하 대각선 회전, 특정 자세 동결 | `capture_evidence`, `freeze_orbit` |
| 시점·표정·관절 누락, 눈가 꺾임과 분리된 조각 | `audit_humanoid_video`, `measure_eye_outline` |
| 검수 요청 준비와 승인된 심사, 결과 확인 및 중단 | `prepare_review`, `request_astra`, `review_status`, `cancel_review` |
| 동일 조건 전후 검증 | `compare_revision` |
| 명시적으로 허용된 Blender 회전 키 한 개 수정과 유지·복구 | `propose_patch`, `apply_patch_copy`, `resolve_patch` |

기본 모드는 `review_only`입니다. 눈가 메시·재질의 실제 수리는 제작자가 수행합니다. 자동 편집은 [별도 계약](src/edit-contract.md)의 범위에 한정됩니다. `.venv/Scripts/python -m pytest tests -q`는 로컬 테스트를 실행합니다. 모의 응답과 실제 관찰은 구분합니다.

## English quick start

Keep the entire folder, including the hidden critic instructions. Run the installation commands above with Python 3.12 and FFmpeg. Print the JSON or TOML configuration for your MCP client. Give the producing agent [SKILL.md](SKILL.md) and use a separate workspace for each project. The bundled demo exercises a real local stdio server without sending any media. The default CLI sends sampled stills only after a local grant. Direct video review requires a supported host tool or the separately authorized video adapter. Record actual returned timestamps and inspect the exported revision again.
