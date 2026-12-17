---
name: tripo-game-character
description: "캐릭터 원화를 ImageGen 다각도 도면과 Tripo의 얼굴 단독·헤어 통합 메시로 변환해 표정과 동작이 있는 게임용 GLB를 제작하거나 보정한다. 클로드짱 방식, Dots Polished, 원화 기반 리깅, 헤어·옷 충돌, PBR·카툰 파생판 또는 오프라인 3D 리뷰어 제작·진단 요청에 사용한다."
---

# Tripo 게임 캐릭터 제작

새 캐릭터에는 **원화 → 3D용 도면 → Tripo 두 머리 → 움직이는 공통 리그 → 동작 속 의상과 헤어 → 배포본 재검사** 순서를 적용한다. 기존 GLB를 고치거나 리뷰할 때는 필요한 단계로 바로 간다. 의상이나 표정만 고칠 때 원본을 다시 생성하지 않는다.

## 시작

1. 원화의 버전, 얼굴·옷별 우선순위, 목표 키의 측정점, 기준 캐릭터와 게임 엔진을 확인한다. 공통 체형, 관절명과 애니메이션 호환 범위를 기록한다. 사용자 지정 작업 영역과 사용 가능한 원화·모델·모션을 따른다. 이전 배포본은 보존한다.
2. 이 스킬 폴더를 기준으로 명령을 실행한다. Python 3.10+와 Pillow가 도면 준비에 필요하다. 수치 도구는 NumPy를 사용한다. Blender용 도구는 Blender 4.4의 Python에서 실행한다. 뷰어는 Node.js 22+로 빌드한다.
3. **새 캐릭터만** 새 ID로 시작한다. 아래 경로와 수치, 특징은 예시다. 프로젝트 루트가 다른 경우 절대 경로를 쓴다.

```sh
python scripts/sheets.py init characters --id iris --name "아이리스" --portrait art/close.webp --sheet art/master.png --height 1.72 --face "Almond eyes, level brows, dark green irises" --hair "Silver bob with blue underside" --outfit "Navy jacket, white boots" --asymmetry "One pin above her left ear"
```

`recipe.json`에 얼굴·헤어·옷의 특징과 입력 사본 해시가 저장된다. `parts`에 분리할 옷과 단독 헤어 등 필요한 항목만 추가하고 `python scripts/sheets.py plan characters/iris`로 프롬프트를 갱신한다. 기존 이미지와 영수증은 유지한다. 원화를 바꿀 때는 새 ID를 쓴다.

## 도면과 3D 초벌

[도면·생성 지침](references/generation.md)을 따른다. `s1_sheets/prompts/<part>/*.json`은 ImageGen용 참조 순서와 지시문이다. 별도 이미지 도구에서 실행하고 지정된 위치에 결과를 저장한다. 정면부터 확정한 다음 양측면과 후면을 만든다. 얼굴과 헤어 통합본의 카메라·눈매·비대칭 장식을 육안으로 대조한다.

```sh
python scripts/sheets.py check characters/iris head
python scripts/sheets.py check characters/iris headhair
```

`qa/*-views.json`에서 잘림, 중복, 배경과 높이를 검사한다. 방향과 닮은 정도는 따로 본다. **이 명령은 생성·과금·업로드를 하지 않는다.** 신규 Tripo 작업은 현재 `tripo-studio-mcp` 스킬, 사용자 승인 범위, 비용 안내와 공용 보관 절차를 따른다. 기존 자산이 맞으면 재사용한다.

## 리깅·실루엣·물리

[조립과 동작 검사](references/rig.md)를 따라 공통 얼굴 루프와 표정 키를 보존한다. 단독본은 얼굴의 입체 형상, 통합본은 헤어 경계와 노출된 얼굴의 검증 기준이다. 안경과 눈은 독립 파츠로 맞춘다. 의상과 체형은 같은 이름의 모프를 공유한다. 손과 발 접촉을 먼저 확정하고 머리와 치맛단을 계산한다. 좌우 바람과 고속 전환 중간 시점을 따로 재생한다.

- `scripts/face_fit.py`는 정렬한 참조와 가중치 마스크가 있을 때 표정 변위를 보존하며 얼굴 깊이를 맞춘다.
- `scripts/secondary.py`는 실제 본 궤적에서 관성 변위를 계산한다. 옷·신체 접촉 해소는 뒤에 별도로 수행한다.
- `scripts/contacts.py`는 저장본을 다시 열고 지정된 두 메시가 동작 중 겹치는지 확인한다.
- `scripts/geometry.py`는 UV 접선 계산과 안전한 스킨 루트 분리를 돕는다.
- [클로드 작업 기록](references/claude.md)에서 실제 순서와 재사용 범위를 확인한다. 캐릭터 전용 좌표와 본 이름은 새 모델에서 다시 측정한다.

## 리뷰와 전달

```sh
npm ci --prefix scripts --ignore-scripts --no-audit --no-fund
node scripts/review.mjs character.glb review-test
node scripts/review.mjs character.glb release-review --game
```

첫 명령은 최초 설치에 쓴다. 일반 빌드는 기존 모델을 점검할 때, `--game`은 이름 있는 변형 키·스킨·동작과 경고 없는 파일이 필요한 경우에 쓴다. `--replace`는 지정 폴더의 생성물 3개를 교체하므로 소스 디렉터리에 쓰지 않는다. 외부 URI나 Draco, meshopt, KTX2가 있으면 오프라인 검수용만 먼저 내장·디코딩한다.

1. `inventory.json`의 해시와 실제 파일을 확인한다. 관절·클립·키의 목록과 형식 검사만으로 품질을 승인하지 않는다.
2. `review.html`을 네트워크 없이 열어 모델 표시, 회전·확대, 얼굴, 동작, 변형 키와 PNG 저장을 확인한다. `index.html`은 같은 폴더의 완성본으로 연결한다. `.in`은 빌드용이다. GitHub에서는 `review.html`을 Download raw file로 내려받아 연다.
3. 기본 뷰어는 입력된 GLB의 재질 하나를 표시한다. PBR과 카툰을 각각 빌드해 같은 카메라에서 비교한다. 전용 런타임 제어는 모델의 본 매핑을 확인한 뒤 연결한다.
4. 움직이는 사람형 모델은 [Astra 인체 검수](../astra-review/README.md)로 최종 파일과 영상을 대조하고 자세·시점 누락 및 가려진 부위를 기록한다. 외부 영상 판독은 허용된 작업 범위에서만 수행한다.
5. 완성된 착의 GLB, 동작·권리 크레딧, 검수 범위와 남은 결함, 실제 소요·사용 비용을 기록한다. 원본·영수증·절대 개인 경로·비밀값은 배포물에서 제외한다. 사용자 요청이 있을 때만 지정된 저장소에 게시하고 원격 커밋을 확인한다.
