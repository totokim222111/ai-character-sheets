# 캐릭터용 모션

**캐릭터를 먼저 열고, 해당 버전의 모션 파일을 붙이세요.** 모션 GLB에는 뼈와 동작만 있습니다. 재킷과 민소매는 같은 파일을 쓰고, 캐릭터의 원본과 게임용 파일은 그대로 둡니다.

## 젬짱 v4

[Toon·PBR 제스처 3종과 검증 기록](gemhwang-v4.md) · [전환 예제](gemhwang-v4-transition.md): 고개 젓기, 통화, 주문 집중. 서 있는 상태에서 제자리 반복 재생합니다.

## 지피짱 v1 이동

[서기·걷기·달리기](chatjip-v1-locomotion.glb) · [클립 이름과 접지 검수표](chatjip-v1-locomotion.json). 재킷과 민소매 공용입니다. 제자리 동작이므로 걷기는 0.985m/s, 달리기는 5.66m/s로 이동시키세요. 재킷 소매와 몸판 연결부에 겹침이 남습니다.

평지에서 서기 → 걷기 → 달리기로 출발하려면 [Three.js 발 고정 예제](chatjip-v1-takeoff.mjs)를 쓰세요. 모델과 세 클립은 그대로입니다. 역방향 전환과 경사는 별도 접지 처리가 필요합니다.

## 지피짱

| 모델 | 파일 | 선택할 클립 | 검수 결과 |
|---|---|---|---|
| [v1](../../chatjip/original/) | [팔짱](chatjip-v1-foldarms.glb) | `UAL2_Idle_FoldArms_Loop` | **참고용** · 재킷 소매 교차 남음 |
| [v2](../../chatjip/v2/) | [달리기](chatjip-v2-run.glb) | `UAL1_Jog_Fwd_Loop` · `UAL1_Sprint_Loop` | 손 접촉 검사 통과 |
| [v2r](../../chatjip/v2r/) | [달리기](chatjip-v2r-run.glb) | `UAL1_Jog_Fwd_Loop` · `UAL1_Sprint_Loop` | 손 접촉 검사 통과 |

세 파일에 **동작 3종, 리그별 클립 5개**를 담았습니다. 30fps 제자리 동작입니다. 게임에서 이동 거리는 직접 제어하고, 다른 체형에는 기본 자세와 뼈 길이를 맞춰 옮기세요. 모션이 제어하는 뼈 52개의 이름이 같아도 기본 각도가 다를 수 있습니다.

### 뷰어에서 재생하기

외부 애니메이션을 지원하는 뷰어에서 `_dots_polished.glb` 모델에 표의 모션을 연결하세요. Three.js에서는 `GLTFLoader`로 두 파일을 읽고 **모델**에 애니메이션을 재생합니다. 다음은 이 폴더를 기준으로 v2 조깅을 불러오는 예시입니다.

```js
import { AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const [model, motion] = await Promise.all([
  loader.loadAsync('../../chatjip/v2/chatjip-v2-jacket_dots_polished.glb'),
  loader.loadAsync('./chatjip-v2-run.glb')
]);
const clip = motion.animations.find(c => c.name === 'UAL1_Jog_Fwd_Loop');
if (!clip) throw new Error('모션 파일과 클립 이름을 확인하세요.');
scene.add(model.scene); // 기존 Three.js 장면
const mixer = new AnimationMixer(model.scene);
mixer.clipAction(clip).play();
// 기존 렌더 루프에서 프레임마다 mixer.update(deltaSeconds)를 호출합니다.
```

### 무엇을 검사했나

기준은 [26f30d9](https://github.com/totokim222111/ai-character-sheets/commit/26f30d90aa8d1cfdfdd0fce87ad3ee9bd1f8122c)의 여섯 모델입니다. 세 모션 파일 모두 Khronos glTF Validator 오류·경고 0건입니다. Three.js r187로 모델과 클립의 10개 조합에서 모든 53개 트랙을 뼈에 연결하고, 키 352시점의 변환 행렬을 검사했습니다. 화면과 질감은 별도로 확인하세요.

- **팔짱:** 팔꿈치 아래·손목·손가락의 회전 34개를 조정했습니다. 옷마다 키 76개와 중간 75개를 검사했습니다. 손과 몸통, 양손 사이, 서로 다른 손가락의 교차는 각각 151시점에서 0으로 줄었습니다. 재킷의 손과 반대쪽 소매·안감은 교차선 길이 합이 약 68% 줄었지만 151시점 모두 교차가 남았습니다. 민소매의 팔과 몸통 교차선 길이 합은 0.10% 늘었습니다. 비교 수치는 두 표면이 서로 교차하는 선의 길이입니다.
- **달리기:** 손가락 30개 마디의 회전만 바꿨습니다. 각 동작에서 손가락 굽힘은 일정합니다. 네 모델에 조깅 113시점, 전력 질주 81시점을 적용해 양손 1,552표본을 검사했습니다. 보정 후 손등과 손가락, 손 피부 자체, 양손 사이, 손과 옷·몸의 삼각형 교차는 검출 0건입니다. 동작 사이 전환, 발 미끄러짐, 그 밖의 부위와 실시간 옷 물리는 엔진에서 확인하세요.
- **반복 경계:** 첫 키와 끝 키의 차이는 최대 회전 0.66° 미만, 위치 3.49mm 미만입니다. 반복 시 끊김이 보이면 짧게 혼합하세요.

### 출처와 사용 조건

원본은 Quaternius의 [Universal Animation Library Standard](https://quaternius.itch.io/universal-animation-library)와 [Universal Animation Library 2 Standard](https://quaternius.itch.io/universal-animation-library-2)입니다. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 상업용 게임 제작·변형·재배포가 가능합니다. [배포본 라이선스](Quaternius-CC0.txt)와 [캐릭터 뼈대의 Unlicense 안내](../../chatjip/README.md)를 참고하세요. 별도 캐릭터의 상표·로고 권리는 각 소유자에게 있습니다.

두 배포 ZIP의 무결성과 보관된 SHA-256을 확인하고, 안에 든 GLB로 보정 전 세 파일을 바이트 단위까지 재현했습니다. 팔짱은 검수본의 해당 동작만 분리해 키 데이터를 그대로 유지했고, 달리기는 검수본을 파일명만 바꿔 수록했습니다. [파일별 해시·호환 모델·검사 기록](chatjip-manifest.json)
