# 젬짱 v4 · 대화 사이에 숨을 고르는 대기

[동작 GLB](gemhwang-v4-stand.glb) 하나로 [Toon](../../gemhwang/original/gemhwang-toon_dots_polished.glb)과 [PBR](../../gemhwang/original/gemhwang-pbr_dots_polished.glb)에서 같은 자세를 씁니다. **2.4초마다 천천히 상체만 움직이고 양발은 고정됩니다.** 모델 없이 뼈 애니메이션만 들어 있습니다. 클립 이름은 `GemV4_StandBreathe_Loop`입니다.

## 기존 대기 동작과의 차이

[기존 모션집](../../gemhwang/original/gemhwang-motions.glb)의 `Idle_Loop`은 발을 다르게 벌립니다. [제스처 3종](gemhwang-v4.md)의 서 있는 기준 자세에서 이 동작으로 곧장 바꾸면 첫 프레임에 왼쪽 발목은 5.2cm, 오른쪽은 17.8cm 차이가 납니다. 새 동작은 같은 기준 자세에서 시작하고 끝납니다. 상체는 약 7mm, 머리는 9mm 움직입니다. 대화 중 다음 동작을 기다릴 때 넣기 좋습니다.

## 연결법

1. v4 모델을 먼저 불러오고 동작을 **같은 이름의 뼈**에 연결하세요. 별도 캐릭터나 스켈레톤을 추가할 필요가 없습니다.
2. [전환 예제](gemhwang-v4-transition.mjs)의 `gemV4Standing(THREE, gestureClips)`로 만든 일반 서기 자세에서 시작하세요. `crossGemV4`로 대기 동작에 0.35초 동안 섞어 들어갑니다. 대기를 마치면 0.35초 동안 일반 서기로 돌아온 뒤 다음 제스처를 재생하세요.
3. **앉았다 일어나는 동작은 발 위치가 다릅니다.** 기립 직후에는 기존 예제의 기립 전용 서기 자세를 유지하세요. 이 대기 동작은 두 발을 다시 일반 서기 위치에 둔 다음 사용하세요. `J_Sec_Hair_R_2`에는 재생 중 별도 머리카락 물리를 겹치지 마세요.

## 검증 범위

- Blender로 두 모델의 정면에 가까운 전신과 양옆을 확인했습니다. 각 모델에서 73개 키와 키 사이 72곳을 검사했습니다. 치마와 다리, 손과 머리, 소매와 몸통 등 지정한 조합(Toon 41쌍, PBR 19쌍)에서 삼각형 교차는 0건이었습니다. 소매 검사는 기본 자세에서 몸 중심선으로부터 15cm 넘게 떨어진 곳이 대상입니다. 옷깃과 머리카락의 기존 접촉은 따로 13시점씩 검사했고, 새로 닿는 면은 없었습니다.
- Three.js r187에서 일반 서기 → 대기 두 바퀴 → 일반 서기를 두 모델에 적용했습니다. 각 312시점(60fps)에서 최대 발목·발끝 이동은 0.001mm 미만입니다. 첫·끝 54개 트랙의 값은 기준 자세와 바이트 단위로 같습니다. 추가 물리, 다른 자세에서의 임의 전환, 표정, 소품 충돌은 적용 환경에서 확인하세요.
- [측정값과 파일 검증용 SHA-256](gemhwang-v4-stand.json) · glTF Validator 오류 및 경고 0개.

## 출처와 이용 조건

- Kay Lousberg, [KayKit Character Animations Free 1.1](https://kaylousberg.itch.io/kaykit-character-animations), `Rig_Medium_General.glb`의 `Idle_A` 한 주기를 느리게 재생하고 등과 팔의 움직임을 젬짱에 맞췄습니다. 발과 목은 기준 자세를 유지합니다.
- 기준 자세: Quaternius, [Universal Animation Library 2 Standard](https://quaternius.itch.io/universal-animation-library-2), `Idle_No_Loop`을 변환한 `GemV4_Disagree_Loop`의 첫 프레임입니다.
- 두 원본 모션은 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 상업적 사용·수정·재배포가 가능합니다. 캐릭터 모델에는 [저장소 라이선스](../../../LICENSE)가 적용됩니다.

