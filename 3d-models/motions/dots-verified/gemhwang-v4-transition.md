# 젬 v4 · 제자리 제스처를 자연스럽게 잇는 법

**발은 지금 선 자리에 두고, 상체만 0.35초 동안 섞는다.** 도리질 → 통화 → 집중 순으로 재생할 때도 각 동작 뒤에 중립 자세를 0.1초 둔다. 이 방법은 발이 움직이지 않아야 하는 대화 장면용이다. 원래 동작의 체중 이동이 필요하면 [원본 제스처 팩](./gemhwang-v4.md)을 쓴다.

| 어디서 시작하나 | 발·골반·치마를 고정할 기준 |
|---|---|
| 처음부터 서 있는 장면 | `GemV4_Disagree_Loop`의 첫 프레임 |
| 앉았다 일어난 직후 | 모델에 내장된 `UAL1_Sitting_Exit`의 마지막 프레임 |

상체의 중립은 두 경우 모두 도리질 첫 프레임이다. [실행 도우미](./gemhwang-v4-transition.mjs)는 이 기준으로 메모리 안에 임시 클립을 만든다. GLB에 저장된 동작은 그대로 유지한다. 두 하체 기준은 발 간격이 달라 화면에 보이는 상태에서 서로 바꾸면 발이 미끄러진다.

## Three.js r187 재현 예제

`avatar`는 젬 v4 Toon 또는 PBR 수정본, `pack`은 [제스처 GLB](./gemhwang-v4-gestures.glb)를 각각 GLTFLoader로 읽은 결과다. 인스턴스 하나에 믹서 하나를 쓰고, 다른 전신 액션이 꺼진 상태에서 시작한다.

```js
import * as THREE from 'three';
import { gemV4Standing, crossGemV4 } from './gemhwang-v4-transition.mjs';

export function sampleStanding(avatar, pack, afterExit, sample) {
  const root = avatar.scene; // 매 테스트마다 새 인스턴스를 사용
  const mixer = new THREE.AnimationMixer(root);
  const exit = afterExit
    ? avatar.animations.find(c => c.name === 'UAL1_Sitting_Exit') : null;
  if (afterExit && !exit) throw new Error('Missing embedded stand-up clip');
  const group = gemV4Standing(THREE, pack.animations, exit);
  const d = 0.35;
  // 오프라인 검수용. 실시간 앱에서는 프레임마다 delta로 한 번씩만 진행한다.
  function run(seconds) {
    const n = Math.round(60 * seconds);
    for (let i = 0; i <= n; ++i) {
      mixer.update(i ? seconds / n : 0);
      root.updateMatrixWorld(true);
      sample(root, mixer.time);
    }
  }
  let neutral;
  if (afterExit) {
    root.position.y = 0.006775; // 이 예제의 평지·원점·미터 단위 기준
    const stand = mixer.clipAction(exit).setLoop(THREE.LoopOnce, 1);
    stand.clampWhenFinished = true;
    stand.reset().play();
    mixer.update(exit.duration + 1e-6); // 검수 시작점: 기립 마지막 자세
    neutral = crossGemV4(mixer, stand, group.neutral, d);
    run(d);
    stand.stop();
  } else {
    neutral = mixer.clipAction(group.neutral).play();
  }
  run(0.1);
  for (const clip of group.gestures.values()) {
    const moving = crossGemV4(mixer, neutral, clip, d);
    run(d);
    neutral.stop();
    run(clip.duration - 2 * d);
    neutral = crossGemV4(mixer, moving, group.neutral, d);
    run(d);
    moving.stop();
    run(0.1);
  }
  return { mixer, neutral };
}
```

- **반드시 페이드가 끝난 뒤에** 이전 액션을 멈춘다. 실시간 재생에서는 기립을 끝까지 재생해 마지막 자세를 유지한 시점에 전환한다. 위 예제의 시간 건너뛰기는 검수를 위한 것이다.
- 원본 기립 마지막 자세의 두 신발 밑면은 바닥보다 각각 6.77mm, 4.48mm 낮다. 예제는 장면을 놓을 때 미리 6.775mm 올린다. 그러면 기립 직후 두 밑면은 바닥에서 약 0mm, 2.29mm다. 다른 바닥 높이·축척·발 IK를 쓰는 장면은 해당 장면 기준으로 맞춘다.
- 예제는 두 시작 조건을 각각 시험한다. `sampleStanding(avatar, pack, false, inspect)`로 기본 서기, 새 인스턴스에서 `true`로 기립 직후를 확인한다. `inspect(root, time)`는 자세를 기록하거나 렌더하는 콜백이다.

## 검수 결과

| 전환 시간 | 전환 중 손목 최고 속도 | 지정 부위 교차 |
|---|---:|---:|
| 0.15초 | 5.31m/s | 0 |
| 0.25초 | 3.21m/s | 0 |
| **0.35초** | **2.30m/s** | **0** |

기본 서기와 기립 직후 모두 같은 설정을 쓸 수 있다. 비교용으로 별도 모션 파일의 `Idle_Loop` 첫 자세에서 직접 섞으면 발목·발끝의 수평 이동 범위가 최대 20.1cm였다. 검사한 336개 전환 표본 중 Toon 89개, PBR 7개에서 교차가 잡혔다. 바인드 T 자세를 쓰면 기립 뒤 발 이동 범위가 최대 29.5cm로 늘었다. 이동 범위는 좌우 발목·발끝 각 점의 수평 위치를 감싼 사각형의 대각선 중 최댓값이다.

- **대상:** `gemhwang-toon_dots_polished.glb` (Git blob `80570461aa46`), `gemhwang-pbr_dots_polished.glb` (`8b23bf4e49ff`), 제스처 팩 (`a471029ba525`). 다른 리그에 바로 적용하지 않는다.
- **방법:** Three.js r187에서 60Hz로 키 사이를 포함해 뼈 행렬과 신발 밑면을 기록했다. 스키닝한 삼각형 기준으로 손·소매와 머리카락, 얼굴, 치마, 스타킹, 셔츠 몸판, 안감, 리본, 멜빵의 교차 및 치마와 스타킹·안감의 교차를 검사했다. PBR 18쌍, Toon은 외곽선까지 40쌍이다.
- **표본:** 모델마다 전환 624개, 고정된 하체로 세 동작을 한 바퀴씩 재생한 표본 910개에서 지정 부위 교차 0개. 위 두 시작 조건으로 0.35초 연속 재생도 각각 489개·511개 표본에서 교차 0개, 발목·발끝 위치 변화 0.001mm 미만이었다. 표본 수에는 구간 경계의 중복 시점이 들어간다.
- **범위:** 기립은 마지막 자세에서 이어지는 구간을 봤다. 기립 과정 전체, 천 자체의 주름 겹침, 의자나 소품과의 충돌, 물리 엔진·IK 적용 후 움직임은 별도 검수 대상이다. 이 검사는 질감이나 표정의 미감 대신 전환 중의 형상과 발 위치를 측정한다.

