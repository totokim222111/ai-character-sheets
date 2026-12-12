# 젬짱 Toon v4 | 두 동작 전환 중 손끝과 치마

한 동작을 재생하다 바로 다른 동작으로 바꾸는 뷰어에는 기존 `gem-v4-gait-guard.mjs`가 충분합니다. 게임이 걷기·조깅·질주·대기 중 **서로 다른 두 동작을 섞어** 바꿀 때만 이 선택 모듈을 켭니다. 파일을 GLB 옆에 두기만 하면 적용되는 기능은 아닙니다.

- **기본**: 허벅지 위치에 맞춰 주름을 들어 올립니다.
- **추가**: 손과 치마 윤곽 사이의 거리, 접촉 방향과 높이를 골반 기준으로 계산합니다. 손에 가까운 주름만 살짝 뒤로 눌러, 뻗거나 쥔 손이 천에 묻히는 현상을 줄입니다. 손이 허리 위로 지나가면 압력을 줄이고, 옆선이 허벅지에 밀착될 때는 눌리는 양을 제한합니다.
- 바꾸는 값은 기존 치마 본 `J_Sec_Skirt_00_1`부터 `J_Sec_Skirt_23_2`까지 24개 줄기의 첫 두 링크 위치·회전입니다. 손·팔·머리·다리 본, 얼굴, 메시, 텍스처, 모프와 모션, GLB의 저장 내용은 그 상태로 둡니다. 별도 머리 보정기는 이 본을 쓰지 않습니다.

## 연결 방법

1. 모델마다 한 번만 아래 객체를 만듭니다. 기존 보행 보정기를 별도로 또 설치하면 안 됩니다.
2. 동작이나 모델을 바꾸기 **전**에 `skirt.reset()`을 호출합니다. 이 보정기가 맡지 않는 착석 모션이나 치마 키프레임이 있는 모션으로 갈 때도 먼저 해제합니다.
3. 믹서 업데이트 또는 `mixer.setTime(t)`가 끝난 뒤, 그림을 그리기 전에 현재 두 동작과 실제 혼합 비율을 전달합니다. 같은 두 동작에서 일시정지·이동·역재생 시에는 초기화가 필요 없습니다.

~~~js
import { createGemV4SkirtGuard } from './gem-v4-gait-guard.mjs';
import { createGemV4BlendGuard } from './gem-v4-blend-pressure.mjs';
const skirt = createGemV4BlendGuard(THREE, model, createGemV4SkirtGuard);
if (!skirt.pressureSupported) console.warn('Check Gem v4 Toon version');

const gait = new Set(['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop']);
const allowed = c => c && (c.name === 'Idle_Loop' || gait.has(c.name))
  && !c.tracks.some(t => t.name.includes('J_Sec_Skirt_'));

// Only call for the original pack and a compatible pair. Before changing
// either clip, reset once, before evaluation of the new pair.
function afterMix(source, target) {
  const a = source?.getClip(), b = target?.getClip();
  if (!b) return skirt.update(a); // one active action
  if (!allowed(a) || !allowed(b) || a === b) return false;
  const wa = source.enabled ? source.getEffectiveWeight() : 0;
  const wb = target.enabled ? target.getEffectiveWeight() : 0;
  if (wa <= 0) return skirt.update(wb > 0 ? b : null);
  if (wb <= 0) return skirt.update(a);
  return skirt.update(gait.has(a.name) ? a : b, wb / (wa + wb));
}
// mixer.update(dt) or mixer.setTime(t); afterMix(from, to);
// Apply the optional hair guard here. Update bone matrices before CPU
// raycasts, e.g. model.updateMatrixWorld(true), then render normally.
~~~

## 검증 범위

- Three.js 0.183.2, 원본 gemhwang-motions.glb와 Toon의 조합입니다. 120Hz에서 12방향·592개 선형 전환, 총 19,734표본을 확인했습니다. **손과 치맛감이 교차한 표본 565→0**, 검은 윤곽선까지 포함한 14쌍 중 하나라도 교차한 표본 721→0입니다. 수치는 게임에서 발생할 확률이 아니라, 재현을 위해 정한 경로에서의 검출 횟수입니다.
- 추가로 뽑은 192개 경로의 결과도 따로 기록했습니다. 6,304표본에서 14쌍의 교차 표본 222→0입니다. 측정은 골격에 맞춰 변형된 삼각형 기준입니다. 이전 계산과 모든 본의 스킨 행렬이 32비트로 동일한 프레임은 같은 교차 결과를 재사용했습니다.
- 추가 눌림이 동작한 127개 경로는 120Hz 표본 사이의 한가운데도 추가로 점검했습니다. 해당 중간 4,307표본에서 14쌍의 교차는 0건입니다. 별도 집중 검사 7개 전환은 960Hz로 1,839표본을 대조했습니다.
- 걷기·조깅·질주의 단독 240Hz 707표본에서 기본 보정기와 같은 스킨 행렬이 나왔습니다. 원본·앉기용 v2 모두에서 별도 재생·정지·거꾸로 탐색·원상복원과 3개의 손 접촉 장면을 독립 검사했습니다. v2 전체 전환은 재측정하지 않았습니다.
- 추가 눌림은 127개 경로, 1,021표본에서만 발생했습니다. 치마 천이 기본 보정에서 추가로 이동한 거리는 37.654mm 이내입니다. 천 자체의 접힌 주름을 별도 검사하면 자기교차 면이 기본 대비 증가한 경우가 있습니다(한 프레임 최대 2개, 윤곽층 16개). 14쌍 합계에는 이 내부 접힘과 셔츠 안쪽 경계, 머리카락이 들어가지 않습니다. 전체 충돌 물리 엔진이나 세 동작 이상의 혼합, 임의 의상 교체, 가산 애니메이션, 실제 게임 엔진 결과를 보장하는 용도가 아닙니다.

## 계산 비용

전체 치마 윤곽을 손가락마다 전부 비교하는 대신, 펼쳐 놓은 옷감을 가로세로 28mm 간격으로 나눕니다. 손끝 부근 최대 25칸을 살피되, 해당 칸에서 가능한 가장 강한 접촉도 현재 후보보다 약하면 건너뜁니다. 최적화 전후 48개 본의 위치·회전 41,533표본을 대조했고, 선택된 변환값이 일치했습니다. 기기별 비용은 모델 수와 GPU 렌더링 부하에 따라 달라집니다.

## 재현

- `qa.json`에 모델과 모션 Git blob·SHA256, 두 모듈의 SHA256, 실제 각 시점의 검사 경로(`paths.json`) 해시를 기록했습니다. 두 보정 파일은 경로를 바꾸지 않고 함께 두면 됩니다.
- Node.js와 `three@0.183.2`가 있는 프로젝트에서 `node verify-mix.mjs "모델.glb" "gemhwang-motions.glb"`를 실행하세요. 검수 스크립트는 파일 지문을 대조하고 4개 전환을 검사합니다. `microcheck.mjs`는 그중 사진 3개 시점의 손·치마 삼각형을 독립적으로 변형해 전후 교차 쌍을 다시 계산합니다. 이 미니 검사는 전체 경로의 14쌍 일괄 시험과 구분됩니다.
- `Gem-v4-Toon-hand-detail.jpg`는 동일한 시간·카메라의 Blender 비교입니다. 위에서부터 ① 대기→질주(위상 0.7805, 0.5605, 12/23), ② 질주→걷기(0.3353, 0.5887, 30/45), ③ 질주→대기(0.395, 0.212, 24/32)입니다.
