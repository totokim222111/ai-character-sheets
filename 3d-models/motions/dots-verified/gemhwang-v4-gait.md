# 젬짱 v4 · 앉은 자세에서 첫 두 걸음까지

[전후 비교](gemhwang-v4-gait.jpg) · [기립과 두 걸음](gemhwang-v4-steps.jpg) · [모션 4종](gemhwang-v4-gait.glb) · [Three.js 연결 모듈](gemhwang-v4-gait.mjs) · [검증 수치와 SHA-256](gemhwang-v4-gait.json)

[젬짱 v4 Toon](../../gemhwang/original/gemhwang-toon_dots_polished.glb)과 [v4 PBR](../../gemhwang/original/gemhwang-pbr_dots_polished.glb) 전용입니다. 걸을 때 허벅지가 치마를 뚫는 부분을 고쳤습니다. 치마 전체가 뜨지 않도록 내딛는 다리 쪽 주름만 들어 올립니다. [기존 공용 모션집](../../gemhwang/original/gemhwang-motions.glb)과 모델 파일은 그대로 두고 **모션만** 선택해 사용하세요.

| 이름 | 길이 | 재생 |
|---|---:|---|
| `GemV4_ExitToWalk` | 0.83초 | 기립 후 두 발을 차례로 옮기는 연결 동작. 한 번만 재생 |
| `GemV4_Walk_Loop` | 1.33초 | 보행 반복. 연결 동작 끝에서 0초로 시작 |
| `GemV4_Jog_Loop` | 0.93초 | 가볍게 달리기 반복 |
| `GemV4_Sprint_Loop` | 0.67초 | 전력 질주 반복 |

## Three.js에서 불러오기

걷기나 달리기만 쓸 때는 모델의 믹서에 `gait.animations`의 해당 클립을 재생하세요. **제자리 반복**이라 월드 이동은 게임에서 적용합니다. 모션 파일의 뼈대를 화면에 따로 붙일 필요는 없습니다.

의자에서 일어나 바로 걸어가는 장면에는 아래 예제를 씁니다. 모델 속 기립 클립과 새 보행 사이에 발 위치와 높이가 달라서, 기립 뒤 곧바로 걷기만 재생하면 튑니다.

```js
import { gemV4ChairWalk } from './gemhwang-v4-gait.mjs';
// avatar: v4 모델, gait: 위 모션 GLB를 GLTFLoader로 불러온 각각의 결과
const mixer = new THREE.AnimationMixer(avatar.scene);
const sequence = gemV4ChairWalk(THREE, mixer, avatar.animations, gait.animations, 1);

// 매 프레임 장면을 시작한 뒤 지난 시간(초)을 전달. 원하는 시점으로 탐색 가능.
function pose(elapsedSeconds) {
  sequence.sample(elapsedSeconds);
}
// 끝낼 때 sequence.stop();
```

- 위 예제는 **이미 앉아 있는 상태**에서 1초 대기 → 기립 → 두 걸음 → 걷기 반복입니다. 믹서는 이 장면에만 쓰세요. 모듈이 직접 갱신하므로 따로 `mixer.update()`를 호출할 필요가 없습니다.
- 모듈은 모델의 `UAL1_Sitting_*` 클립 복사본에서 머리와 손의 연결을 부드럽게 하고, 오른쪽 머리카락과 소매를 떼며 치마 앞주름을 조정합니다. 앉는 동작은 `sequence.enter`로 별도 제공됩니다.
- 골반 높이가 앉은 상태에서 약 3.52cm, 기립 끝에서 약 0.89cm 올라갑니다. 원본 배율 기준으로 바닥을 Y=0에 두고 의자 좌판 높이를 맞추세요. 치마와 머리카락에 추가 물리를 겹치면 동작이 달라집니다.

## 검증

- 기준은 `9c5a8958`의 젬짱 v4입니다. 첫 비교 사진은 위에서부터 걷기·전력 질주·가볍게 달리기입니다. Blender에서 모델·조명·시점과 다리 동작을 맞췄습니다. 두 번째 사진의 첫 두 컷은 모델에 들어 있는 기립 원본이고 다음 네 컷은 새 연결 동작입니다. 사진에는 Three.js 높이 보정이 들어가지 않았습니다.
- 초당 240번 검사한 걷기·조깅·질주 707시점에서 치마와 스타킹 면이 교차한 시점은 **기존 639 → 새 동작 0**입니다. 연결 동작 201시점을 더해 모델별 908시점에서 지정한 외부 조합(Toon 40쌍, PBR 18쌍)의 교차는 0건이었습니다.
- Three.js r187에서 앉기·앉은 대기·기립 보정본도 모델별 483시점(120Hz) 검사했습니다. 같은 조합에서 교차 0건입니다. 별도로 앉은 대기부터 걷기 두 주기까지 666시점을 재생해 연결을 확인했습니다. 대기에서 기립으로 넘어가는 순간 183개 관절 중 최대 위치 차이가 12.5mm에서 0.001mm 미만으로 줄었습니다.
- 검사는 지정한 겉면끼리의 삼각형 교차 기준입니다. 소매는 기본 자세에서 몸 중심선으로부터 15cm 넘는 곳이 대상입니다. 주름 자체의 겹침, 옷 속 가려진 면, 장신구, 실제 의자, 별도 물리와 임의의 클립 전환은 게임 환경에서 확인하세요. glTF Validator 오류·경고 0개.

원본 모션: Quaternius [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). 모델 이용 조건은 [젬짱 안내](../../gemhwang/README.md)를 따릅니다.
