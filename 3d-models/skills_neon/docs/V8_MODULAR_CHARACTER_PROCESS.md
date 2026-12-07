# 지피짱 (`chatjip`) 3D 캐릭터 제작 전 과정 기록서 (V1 → S5 → V6 → V7 → V8 최종)

작성일: 2026-12-02  
프로젝트: `<neon-project-root>`  
목적: 다른 25명 이상 캐릭터(`gemhwang`, `claude`, `grok`, `deepseek` 등)를 동일한 **하이엔드 애니/세미리얼급 미형 외형 + 알몸 기준 모듈러 의상 착탈 + 16종 풀 리깅** 품질로 재현하기 위한 전체 시행착오·원인 분석·해결 레시피 기록.

---

## 1. 진화 단계별 시행착오와 결정적 돌파구

| 세대 | 접근 방식 | 성과 | 발견된 치명 한계 & 다음 세대 개선점 |
| :--- | :--- | :--- | :--- |
| **S1 ~ S5.2** | VRoid `AvatarSample_A` 카디건 리페인트 + 절차적 원뿔 헤어 + 15종 리타게팅 | 103본 리깅, 63 표정, 15종 모션 파이프라인 확립 | 저해상도 바디(12K)·납작한 교복 카디건·순둥이 얼굴·원뿔형 헤어 → 알몸 기준 의상 착탈 불가 및 미연시급 미감 미달 |
| **V6 (AI-3D 단독 벤치마크)** | 로컬 ComfyUI **TRELLIS.2** (BF16 O-Voxel, 259만 바디 / 897만 헤어) & **Pixal3D** 직접 생성 | 2D 원화의 부푼 아우터 볼륨 실루엣 확인 | 통짜 유착 메쉬(알몸/의상 분리 불가), 얼굴 붕괴, 버텍스 컬러 얼룩, 리깅·표정 불가. `WELD(ALL)` 시 얇은 O-Voxel 헤어가 은박지처럼 구겨짐 |
| **V7.1 ~ V7.3 (알몸 기준 고해상도 모듈러)** | **65K SubD2 알몸 베이스** + **38K SubD2 헤드(63 셰이프키 베이킹)** + **다층 깃털 펄-실버 리본 헤어** + **8종 독립 탈착 의상** + **300% 벤치마크 눈·520모 깃털 눈썹·벨벳 3D 속눈썹** | 알몸 베이스·오픈백 홀터·반바지·허벅지 파우치·300% 눈·깃털 실키 헤어 품질 비약적 도약 | 1) A-Pose TRELLIS 복셀 재킷을 LBS 역변환하니 T-Pose/팔 들기에서 겨드랑이 박쥐날개(bat-wing) 발생 및 표면 뭉침<br>2) 기본 시선이 다소 놀란 듯 둥글고 가슴 하네스 버클·신발끈 디테일 부족<br>3) NLA 트랙 음소거·소스 액션명 충돌로 6종 포즈 미렌더 |
| **V8 최종 (아스트라 싱크로 통합 하이브리드)** | V7.3의 65K 알몸·300% 눈/눈썹·실키 다층 헤어를 100% 유지하면서 `ai_sheet_3d`(아스트라) 강점을 결합:<br>- 네이티브 `EYE_Close` 휴식 시선 블렌드(`0.30`, 깜박임 보정)<br>- **T-Pose 비원형 재단 쿼드 테크 재킷** + 3D 가슴 하네스 버클 + 사선 지퍼 포켓 + 주름 소매 + **Torso/Arm 본-존 분리 스키닝**<br>- **3D 레이스업 청키 전투 부츠** + **반투명 스모키 밴드 스타킹**<br>- 16종 모션 언뮤트·원명 리타게팅 & 포즈별 관통 자동 QA | **외형 싱크로 + 미연시급 알몸/오픈백 + 300% 눈/눈썹 + 실키 헤어 + 16종 무결점 모션 + 실시간 WebGL 의상 탈착 뷰어 모두 동시 달성** | 신체 내부(손끝·발끝·구강·겨드랑이·등근육·하체 근육·바스트·골반 굴곡) 초정밀 구체화 필요 |
| **V9 최종 (전신 해부학 성인 베이스 + 가역 압축 의상 레이어링)** | 아스트라 파이프라인과 확실히 차별화·상호 보완할 수 있도록 **전신 해부학 성인 베이스 메쉬** 완성:<br>- **국소 0.75mm 세분화(70,785 폴리곤)** 후 바스트 볼륨, 쇄골·흉쇄유돌근·겨드랑이 전/후 액와주름 & 오목부, 등근육(승모근·견갑골·척추기립근·척추 골·비너스 보조개·둔열), 하체(대퇴사두근·내측광근·슬개골·오금·비대칭 비복근·아킬레스건·복사뼈·발바닥 아치), 매끈한 골반·허리 라인 실측 UV 정합 스컬핑<br>- **10개 독립 3D 발가락(`Body_Toes3D`) + 20개 반월 3D 손발톱(`Body_Nails3D`)**<br>- **6,471-vert `FaceMouth` 3D 구강 내부(개별 치아·송곳니·잇몸 스캘럽·혀 정중구·구개 주름 + 2K 습윤 PBR)** + 상단 점막 림 간섭 레이캐스트 제거<br>- **DAZ식 가역 의상 압축 모프 브릿지**(`Morph_Bust_GarmentFit`, `Morph_Pelvis_GarmentFit`, `Morph_Stocking_Indent`)로 밀착 의상 착용 시 매끄러운 원단 브릿지·관통 0건, 탈의 시 100% 해부학 복원 | **안 보이는 신체 안쪽까지 완벽 구현된 표준 성인 알몸 베이스 + 자동 압축 연동 의상 착탈 완성 (`SHEET_06_V9_FULL_ANATOMY_MACROS.png` 매크로 6뷰 검증)** | 원화 대비 관자놀이 틈·작은 머리핀·납작한 후드·도넛 소매·쇼츠 중앙 가랑이 쐐기·`Crouch`/`Sit` 부츠 파이핑/발끝 돌출 고도화 필요 |
| **V10 마스터워크 (원화 1:1 체형·얼굴·헤어·8종 의상·텍스처 룩데브 완결)** | V9 전신 해부학을 100% 보존하면서 **원화(`master-illustration-v03.png`) 4면 1:1 정합** 및 S1→S2→S3 3차 반복 육안 마감 수행:<br>- **알몸 밸런스 & 0mm UV 정합**: 원화 비율에 맞춘 탄력 있는 D컵 티어드롭 바스트 + 바스트 4K UV 0mm 정중앙 정렬, 풍만한 허벅지 절대영역, 날씬한 목(이음새 0mm 밀착), 분리형 **`Body_Fingernails3D`(10) / `Body_Toenails3D`(10)**<br>- **얼굴 & 헤어 1:1 일치**: 관자놀이 빈틈·눈썹 옆 세로 파란 띠 완전 제거, 풍성한 C컬 펄-라벤더 실버 보브(천사링 스페큘러 + 턱·목덜미 코발트 이너), **2.1배 베벨 건메탈 삼각 머리핀** 3/4 정면 각도 장착, 부드러운 볼 혈색·또렷한 로즈-코랄 입술<br>- **8종 의상 초정밀 디테일 & 0mm 부츠 포즈**: 중력으로 자연스럽게 접힌 3D 스트릿 후드(칼라 튜브 테이퍼링), 대각선 립스톱 주름 소매, 허리 리브 스티치, 양끝 커넥터 그로밋 포함 U루프 블루 케이블, 무광 새틴 기하학 다이아몬드 패널 홀터(`Coat=0.03` + 목 버클 + 등 하단 키홀), 깔끔한 수평 쇼츠 밑단 + 은색 벨트 키퍼, 다단 허벅지 홀스터, **16세그먼트 곡선 부츠 파이핑 + 6치형 톱니 플랫폼 밑창 + 부츠 착용 시 발가락·발톱 자동 숨김**, 반장갑 블루 너클 바 | **실루엣 `mean_iou` `0.6558 → 0.6741` (+1.83%p) 상승, 전면 종횡비 오차 `4.28%`, `Crouch`/`Sit` 발끝·파이핑 관통 0mm, WebGL 54.6 FPS / 콘솔 오류 0건 달성!** | 25+ 캐릭터 양산 최종 골드 표준(V10.0) 확정 |

---

## 1-B. 아스트라(`ai_sheet_3d`) 파이프라인과의 상호 보완 규격

- **공통 좌표 및 스켈레톤 규약**: T-Pose 기준, 월드 `-Y` 정면, `+X` 캐릭터 좌측, `Z >= 0` 지면 접지, 표준 VRM 휴머노이드 본(`J_Bip_C_*`, `J_Bip_{L,R}_*`, `J_Sec_{L,R}_Bust1/2`) 유지.
- **의상 이식·레이어링 규칙**:
  1. 외부(아스트라 등) 제작 의상을 본 V9 해부학 베이스(`chatjip_nude_base.glb` / `01_nude_base_and_head.blend`)에 입힐 때는 먼저 `Morph_Bust_GarmentFit = 1.0`, `Morph_Pelvis_GarmentFit = 1.0`을 활성화한 평가 메시를 기준으로 피팅·웨이트 전이한다.
  2. 런타임 뷰어·게임 엔진에서는 상의/하의/스타킹/부츠 착탈 상태에 맞춰 위 3종 모프와 `Body_Toes3D` 가시성을 자동 토글해 관통 없이 알몸↔착의 전환을 완결한다.

---

## 2. 파이프라인 파일 구조 및 단계별 역할

| 순서 | 스크립트 | 입력 | 핵심 산출물 |
| :---: | :--- | :--- | :--- |
| **01** | `pipeline/v7/01_generate_v7_textures_4k.py` | `specs/<id>.json`, `work/base_uv_textures/` | 4K 순수 알몸 피부(`Body_Base_4K_*`), 4K 페이스 피부, 4K 마블링 사파이어 홍채, 520모 깃털 눈썹, 연속 쌍꺼풀+하단 속눈썹, 4K 스타킹/홀터/반바지/재킷 립스톱 + 2K glTF 네이티브 불투명 로고 플레이트(`Outfit_Jacket_BackPanel_2K.png`, `Outfit_Jacket_SleevePatch_2K.png`, `Outfit_Hairclip_Face_2K.png`, `Outfit_Boot_Tongue_2K.png`) |
| **01b** | `pipeline/v7/03a_generate_hair_ribbon_textures_4k.py` | 파라미터(펄-실버/코발트) | 2K 이방성 헤어 노멀/천사링 러프니스 + glTF 네이티브 패킹 RGBA 깃털 시트(`Hair_Ribbon_4K_*_rgba.png`) |
| **02** | `pipeline/v7/02_build_highres_nude_body_and_head.py` | `assets/base_meshes/AvatarSample_A.vrm` + Step 01 | `work/v7/01_nude_base_and_head.blend` — 65,712쿼드 알몸 `Body_Base`(6 체형 모프) + 37,896쿼드 `Head_Base`(63 표정 + `EYE_Close` 0.30 Deadpan 블렌드 + 타원체 커스텀 노멀) + `Face_Lashes3D`(63 표정 동기화) + 300% 눈/눈썹 검수 렌더 |
| **03** | `pipeline/v7/03_build_silky_anime_hair.py` | `01_nude_base_and_head.blend` + Step 01b | `work/v7/02_nude_with_hair.blend` — 5레이어 다층 깃털 실키 보브(`Hair_Base`, 눈 개방각 `58°~302°`, 구형 노멀 블렌딩) + 3D 삼각 로고 머리핀(`Outfit_Hairclip`) |
| **04** | `pipeline/v7/04_build_modular_outfits.py` | `02_nude_with_hair.blend` + Step 01 | `work/v7/03_modular_dressed_master.blend` — 8종 독립 탈착 의상(`Outfit_Jacket`, `Outfit_Halter`, `Outfit_Shorts`, `Outfit_ShortsBelt`, `Outfit_Stockings`, `Outfit_Boots`, `Outfit_Gloves`, `Outfit_ThighPouch`, + 선택형 `Outfit_ModestyBase`) + 전면/45°/측면/후면/버스트/오픈백 렌더 |
| **05** | `pipeline/v7/05_rig_retarget_and_qa.py` | `03_modular_dressed_master.blend` + Quaternius UAL1/UAL2 | 16종 모션 리타게팅, 포즈별 레이캐스트 관통 QA(`v7_rig_and_poke_qa.json`), 6포즈/6표정/5카툰 렌더, 6종 멀티엔진 내보내기(`exports/chatjip/`) |
| **06** | `pipeline/v7/06_build_v7_contact_sheets_and_fidelity.py` | `renders/v7/*` + `work/crops/*` | 5종 종합 비교 접촉 시트(`SHEET_01~05.png`) + 정량 실루엣 오차 지표(`work/v7/v7_fidelity_metrics.json`) |

---

## 3. 새 캐릭터(`gemhwang`, `claude`, `grok`, `deepseek` 등) 확장 체크리스트

1. `specs/chatjip.json`을 `specs/<id>.json`으로 복제해 **홍채·눈썹·헤어·이너컬러·체형 모프 계수·휴식 시선(`gaze`)**을 입력한다.
   - 예: 젬짱(`gemhwang`)은 `gaze = 0.08`(활달한 큰 눈), 금발 양갈래 리본 레이어 + 붉은 끝 포인트 + `Morph_Slender = 0.25`.
   - 예: 그록짱(`grok`)은 `gaze = 0.32`(원숙한 날카로운 눈매), `Morph_Bust_Plus = 0.45`, `Morph_Hips_Thighs_Plus = 0.35`, 검정 X 머리핀.
   - 예: 클로드짱(`claude`)은 `gaze = 0.24`, 안경 강체 모듈 + 잿빛 갈색 긴 머리 리본 + 보라 리본.
2. **의상 탈착 무결성 검증**: `03_halter_openback_back.png`처럼 겉옷을 끄고 등·겨드랑이·가랑이 관통과 구멍 0건을 반드시 육안 확인한다.
3. **300% 눈·속눈썹 검수**: `01_nude_eyes_300pct.png`에서 속눈썹 뿌리 부유 0건, 홍채 반사 백화 0건, 깃털 눈썹 선명도를 확인한다.
4. **6종 동적 포즈 관통 QA**: `Walk`, `Sprint`, `Sword`, `Dance`, `Crouch`, `Sit` 렌더와 `v7_rig_and_poke_qa.json`을 교차 확인한다.
5. **WebGL 뷰어 실동작 검증**: `viewer/scripts/capture.mjs` (격리 Chromium)로 콘솔 에러 0건, `glError: 0`, 의상 탈착(전체/재킷 탈의/알몸 베이스) 정상 동작을 확인한다.
