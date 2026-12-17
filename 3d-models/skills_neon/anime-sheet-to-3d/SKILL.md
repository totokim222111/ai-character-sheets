---
name: anime-sheet-to-3d
description: 2D 애니메이션 캐릭터 시트(25명 이상 양산 대응)를 DAZ급 원화 정합 고해상도 전신 모듈러 베이스(손끝·발끝 10발가락·분리형 10손톱/10발톱·3D 구강 내부·겨드랑이·등근육·비복근·체형/의상 가역 압축 모프 브릿지)와 원화 1:1 페이스·C컬 실키 헤어·8종 고디테일 모듈러 의상 착탈 3D 모델(4K PBR + 카툰 듀얼 룩데브 + 16종 모션 + 63표정 + GLB/FBX/VRM/Blend)로 변환하는 V10 마스터워크 AI-하이브리드 제작 스킬.
---

# Anime Sheet → V10 Original-Matched Full-Anatomy Modular 3D Factory (`anime-sheet-to-3d` v10.0)

`ai-character-sheets` 등 25명 이상의 2D 캐릭터 시트를 **원화 밸런스 전신 해부학 성인 알몸 베이스(`Body_Base` + `Body_Toes3D` + `Body_Fingernails3D` + `Body_Toenails3D` + `Head_Base` 구강 내부) + 원화 1:1 페이스/실키 C컬 헤어/베벨 머리핀 + 8종 초정밀 모듈 의상 레이어링 + 16종 실전 게임 애니메이션 + 듀얼 PBR/카툰 룩데브**로 일관되게 양산하기 위한 V10 최종 검증 스킬이다.

---

## 1. 최종 채택 아키텍처 — V9 전신 해부학 + 가역 압축 모프 의상 레이어링

공개 AI 3D 모델(`TRELLIS.2`, `Pixal3D`, `Hunyuan3D`, `UniRig`), Blender 캐릭터 스킬(`EL4CTEO/blender-skills`, `KK-Blender-Shader-Pack`), 그리고 동시 비교 검증(`ai_sheet_3d` 아스트라 파이프라인)을 실측 교차 검증하고, **아스트라 의상·싱크로 파이프라인과 상호 보완 가능한 전신 해부학 표준 베이스 메쉬 + 의상 레이어링 인터페이스**를 확립했다.

| 레이어 | 채택 방식 | 왜 이 방식이 최적인가 (실측 검증 근거) |
| :--- | :--- | :--- |
| **1. 전신 해부학 알몸 베이스 (`Body_Base` + `Body_Toes3D` + `Body_Nails3D`)** | CC0 방수 쿼드 바디 → Catmull-Clark SubD L2 + **국소 초미세 세분화(`0.75mm`, 바스트·골반 주요 굴곡 영역, 총 ~70,785 폴리곤)** → 월드 좌표계 전신 해부학 스컬핑:<br>• **상체/겨드랑이**: 쇄골·쇄골와·흉쇄유돌근·대흉근 전액와주름·광배근 후액와주름·오목 겨드랑이·삼각근·자연스러운 바스트 라인 & 흉곽 볼륨<br>• **등근육**: 승모근·견갑골·척추기립근·척추 골·요추 비너스 보조개·둔근 하단 주름·둔열<br>• **하체**: 대퇴사두근·내측광근·슬개골·오금·비대칭 내/외측 비복근·아킬레스건·복사뼈·발바닥 아치<br>• **골반·허리선**: 매끈한 골반·서혜부 실루엣 및 의상 밀착 경계 정합<br>• **손끝·발끝**: 10개 독립 3D 발가락(`Body_Toes3D`, 2,410 verts) + 20개 곡면 반월 3D 손발톱(`Body_Nails3D`, 2,560 verts, 말단 본 100% 바인딩)<br>• **8종 체형/의상 모프**: 5종 체형 모프 + **3종 DAZ식 가역 의상 압축 모프**(`Morph_Bust_GarmentFit`, `Morph_Pelvis_GarmentFit`, `Morph_Stocking_Indent`) | 안 보이는 신체 안쪽 부위까지 완벽하게 구체화된 단일 표준 알몸 베이스 위에서 모든 의상을 자연스럽게 레이어링 가능. 밀착 의상 추출 시 `GarmentFit` 압축 모프를 평가(evaluated mesh)해 실제 원단처럼 가슴·골반을 매끄럽게 감싸고, 탈의 시 모프를 `0.0`으로 복원해 100% 무손실 해부학 디테일을 드러낸다. |
| **2. 고해상도 페이스 + 3D 구강 내부 (`Head_Base` + `Face_Lashes3D`)** | SubD L2 (**~37,896 쿼드**, 63종 셰이프키 전체 베이킹) + **네이티브 `EYE_Close` 휴식 시선 블렌드(`gaze=0.15`, 깜박임 보정)** + 원신/코이카츠 타원체 커스텀 노멀 + 4K 유기적 마블링 홍채 + 520모 깃털 눈썹 + 연속 쌍꺼풀/곡선 하단 속눈썹 + 벨벳 3D 상단 속눈썹 + **6,471-vert `FaceMouth` 3D 구강 내부 마이크로 스컬핑(개별 치아 치관·송곳니·잇몸 스캘럽·혀 정중구·구개 주름 + 2K 습윤 PBR 텍스처, 63종 표정 동기화)** | 300% 근접에서도 눈·속눈썹·입 안쪽 치아/잇몸/혀가 립싱크·대화 표정(`MTH_A/I/U/E/O`, `Chatjip_Explain`)과 완벽 연동. 구강 상단 점막 림이 치아 앞을 가로지르지 않도록 후방 오프셋으로 원천 차단. |
| **3. 다층 깃털 리본 실키 헤어 (`Hair_Base`)** | 무결점 두피 돔 + 내측 포인트 컬러(코발트 이너) 리본 + 2겹 외곽 펄-실버 초승달 리본 + 앞머리/옆머리 위습(눈 개방각 `58°~302°`) + **glTF 네이티브 RGBA 깃털 팁 텍스처** + **구형 노멀 블렌딩** | 25인 전 헤어스타일에 100% 일반화되고 glTF/Three.js에서 알파 팁 완벽 유지. |
| **4. 밀착 모듈 의상 (`Outfit_Halter`, `Shorts`, `Stockings`, `Gloves`)** | **가역 압축 모프(`use_evaluated=True`)가 적용된 70K `Body_Base`**에서 월드 위치+법선(`w, n`) 기반 정밀 추출 + 경계 스무딩 + Ease Offset + Solidify 두께 + 4K/2K 직물 PBR 맵 (`POLYINTERP_NEAREST` 웨이트 전이) | 바스트와 골반의 세밀한 굴곡 위로 밀착 홀터·반바지가 뾰족하게 들뜨거나 관통하지 않고 실제 스쿠버·트윌 원단처럼 매끄럽게 밀착. |
| **5. 아우터 & 하드서피스 장비 (`Outfit_Jacket`, `Boots`, `ThighPouch`, `Hairclip`)** | **T-Pose 기준 비원형 재단 쿼드 쉘**(`Outfit_Jacket`, 라펠 법선 정렬 3D 가슴 하네스 버클·사선 지퍼·주름 소매·3D 후드·2K 등면 6루프 로고·양팔 소매 패치·케이블) + **Torso/Arm 본-존 분리 스키닝** + **10발가락 여유 공간을 보장하는 3D 레이스업 전투 부츠** | 16종 전 모션에서 박쥐날개·겨드랑이 찢어짐 0건, 부츠 착탈 시 `Body_Toes3D` 자동 토글로 발가락 관통 0건. |
| **6. 16종 모션·관통 QA·듀얼 룩데브 & 아스트라 상호 보완 인터페이스** | Blender 4.5 Slotted-Action 안전 리타게팅(15종 Quaternius + 시그니처 포즈) + 포즈별 레이캐스트 관통 QA + **4K 세미리얼 PBR(AgX)** & **코이카츠 카툰(ShaderToRGB + glTF Toon)** 동시 출력 (`GLB PBR`, `GLB Cel`, `GLB Nude Base`, `FBX`, `VRM 0.0`, `Blend`) | 표준 VRM 휴머노이드 본(`J_Bip_*`, `J_Sec_*`) + T-Pose 원점(월드 `-Y` 정면, `Z>=0`) + 가역 `Morph_*_GarmentFit` 규약으로 `ai_sheet_3d`(아스트라) 제작 의상·헤어를 그대로 이식/호환 가능. |

---

## 2. 25+ 캐릭터 표준 실행 워크플로우 (6단계 폐루프)

### Step 0. 2D 시트 확보 및 스펙 작성 (`specs/<id>.json`)
```powershell
python pipeline/convert_character.py --list-catalog
```
`specs/chatjip.json`을 복제해 캐릭터 고유 팔레트(홍채·눈썹·헤어·이너컬러·의상), 체형 모프 값, 시선 휴식 블렌드(`gaze`), 6종 시그니처 표정을 기입한다.

### Step 1. 4K 알몸 피부·홍채·520모 깃털 눈썹·헤어 RGBA·의상 텍스처 합성
```powershell
python pipeline/convert_character.py --character <id> --stage textures
```
- `Body_Base_4K_{albedo,nml,rough}.png` (옷 그림 0% 순수 알몸 4K 피부 + 두피 컬러 일치)
- `Face_Base_4K_{albedo,nml,rough}.png`, `EyeIris_V7_4K_{albedo,nml}.png`, `FaceBrow_00_V7.png`, `FaceEyeline_00_V7.png`
- `Hair_Ribbon_4K_{silver,cobalt}_{outer,bang}_rgba.png` (glTF 네이티브 RGBA 패킹)
- `Outfit_*` 4K/2K PBR 텍스처 및 불투명 합성 로고 플레이트(`Outfit_Jacket_BackPanel_2K.png`, `Outfit_Jacket_SleevePatch_2K.png`, `Outfit_Hairclip_Face_2K.png`, `Outfit_Boot_Tongue_2K.png`)

### Step 2. 65K 알몸 베이스 바디 + 38K 페이스/3D 속눈썹 빌드
```powershell
python pipeline/convert_character.py --character <id> --stage body
```
- 반드시 **300% 눈·눈썹·속눈썹 근접 렌더(`01_nude_eyes_300pct.png`)**를 육안 검수해 속눈썹 뿌리 밀착·부유 0건·홍채 마블링·깃털 눈썹을 확인한다.

### Step 3. 다층 깃털 실키 헤어 & 머리핀 빌드
```powershell
python pipeline/convert_character.py --character <id> --stage hair
```
- 외곽 보브 리본 시작 각도를 `>= 58°`로 유지해 양쪽 눈과 3D 속눈썹이 가려지지 않도록 검증한다.

### Step 4. 8종 독립 탈착 모듈 의상 빌드
```powershell
python pipeline/convert_character.py --character <id> --stage outfits
```
- 전면·45°·측면·후면·버스트 및 **재킷 탈의 오픈백 컷(`03_halter_openback_{front,back}.png`)**을 육안 검수한다.

### Step 5. 16종 모션 리타게팅 + 포즈별 관통 QA + 듀얼 PBR/카툰 + 멀티엔진 내보내기
```powershell
python pipeline/convert_character.py --character <id> --stage export
```
- `v7_rig_and_poke_qa.json`의 관통 수치와 6대 동적 포즈(`walk`, `sprint`, `sword`, `dance`, `crouch`, `sit`), 6대 시그니처 표정, 4방향 카툰 렌더를 전부 검수한다.

### Step 6. 5종 비교 접촉 시트 + 파이썬 정량 오차 측정 + WebGL 뷰어 동기화 & 헤드리스 QA
```powershell
python pipeline/convert_character.py --character <id> --stage sheets
python pipeline/convert_character.py --character <id> --stage sync-viewer
```
- `renders/v7/SHEET_01~05.png`와 `work/v7/v7_fidelity_metrics.json`(실루엣 IoU, 종횡비 오차, 10분할 폭 오차) 확인 후 `viewer/scripts/capture.mjs`(격리 Chromium)로 콘솔 에러 0건·`glError: 0`·의상 탈착 실동작 검증.

---

## 3. 실전 검증된 치명 함정과 영구 해결 규칙 (8대 철칙)

1. **VRoid 로컬 `+Y` vs 월드 `-Y` 좌표계 반전**: `AvatarSample_A.vrm` 임포트 직후 메시 로컬은 `+Y` 정면, 월드는 `-Y` 정면이다. 모든 스컬프트·노멀 전이·의상 추출·포징은 반드시 **월드 좌표(`mw @ v.co`)** 기준으로 연산한다.
2. **오픈백 홀터 등면 판별에 `w.y <= 0.014` 단독 사용 금지**: 여성 요추 전만(lumbar lordosis) 곡선 때문에 등 중앙 척추가 `+0.014`보다 앞으로 들어가 등 한가운데 검은 점이 남는다. 반드시 **법선 병행 판별(`n.y < -0.10 or w.y <= -0.016`)**을 쓴다.
3. **NLA 트랙 음소거 및 소스 액션 이름 충돌 금지**: 리타게팅 시 `src_act.name = "__tmp_src_..."`로 **먼저** 개명해야 목적 액션에 `.001` 접미사가 붙지 않는다. glTF 내보내기 전 NLA 트랙 `tr.mute = False`로 해제해야 Three.js/Unity/Unreal에 전 16종 클립이 정상 포함된다.
4. **glTF 2.0 네이티브 머티리얼 규칙**: `ShaderNodeMix` 데칼·`ShaderToRGB`·`Math GREATER_THAN` 알파는 glTF 내보내기에서 유실된다. 모든 로고/데칼은 불투명 합성 PNG, 알파 깃털 헤어는 RGBA 패킹 PNG를 `Base Color`와 `Alpha`에 직접 연결한다.
5. **모듈 의상 GLB 내보내기 시 바디 `MASK` 해제 필수**: `Body_Base`의 `Hidden_*` 마스크를 켠 채 GLB를 내보내면 옷 아래 피부가 삭제되어 런타임 의상 탈착 시 몸에 구멍이 뚫린다. GLB/FBX 내보내기 직전 마스크를 반드시 끈다.
6. **A-Pose 복셀 아우터 LBS 역변환 한계**: 몸과 팔이 붙은 A-Pose 복셀 재킷을 T-Pose로 역변환하면 팔 들기 시 겨드랑이 박쥐날개가 생긴다. 소매가 있는 아우터는 반드시 **T-Pose 기준 비원형 재단 쿼드 쉘 + Torso/Arm 본-존 분리 스키닝**으로 제작한다.
7. **Blender UV 레이어 삭제 시 RNA 캐시 순회 금지**: `for uvl in list(me.uv_layers): me.uv_layers.remove(uvl)`는 내부 포인터 시프트로 엉뚱한 UV를 지운다. 항상 `while` 루프와 이름 재조회로 삭제한다.
8. **3D 상단 속눈썹 앵커 & 반사 제어**: `FaceEyeline` 전체에서 추출하면 쌍꺼풀 라인에 부유 삼각형이 생긴다. 상단 검은 아이라인 중앙 높이(`cz + 0.0025..0.0080`)만 필터링하고 벨벳 매트(`Roughness=0.86, Specular=0.06`)를 적용한다.

## 다른 제작 모델과 함께 검수하기

[6.3 Astra 인체 검수 스킬과 MCP](../../skills_astra/astra-review/README.md)를 연동할 수 있다. 원본과 같은 카메라·동작으로 최종 GLB를 다시 촬영하고, 눈을 뜬 옆면·상하 대각선과 관절의 최대 굽힘·복귀를 [인체 검수표](../../skills_astra/astra-review/references/humanoid.md)로 확인한다. 영상 전송은 허용된 파일과 경로에 한정하고, 누락된 자세와 실제 판독한 시각을 구분한다.
