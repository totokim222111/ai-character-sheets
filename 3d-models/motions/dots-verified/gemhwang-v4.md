# 젬짱 v4 · 제자리 제스처 3종

[모션 GLB](gemhwang-v4-gestures.glb)에는 **움직임만** 들어 있습니다. [Toon](../../gemhwang/original/gemhwang-toon_dots_polished.glb) 또는 [PBR](../../gemhwang/original/gemhwang-pbr_dots_polished.glb)을 먼저 열고, 이 파일의 애니메이션을 모델의 같은 이름의 뼈에 연결하세요. 3개 모두 제자리 반복 동작입니다.

| 장면 | 재생할 클립 | 길이 | 원본 |
|---|---|---:|---|
| 고개를 숙여 짧게 도리질할 때 | `GemV4_Disagree_Loop` | 2.50초 | UAL2 · `Idle_No_Loop` |
| 오른손을 귀 옆에 대고 왼손으로 설명할 때 | `GemV4_PhoneTalk_Loop` | 2.93초 | UAL2 · `Idle_TalkingPhone_Loop` |
| 왼팔을 뻗고 주문에 집중할 때 | `GemV4_SpellFocus_Loop` | 2.10초 | UAL1 · `Spell_Simple_Idle_Loop` |

## 연결할 때

서기나 기립 직후부터 여러 제스처를 이어 붙일 때는 [발을 고정하는 전환 예제](gemhwang-v4-transition.md)를 쓰세요.

- **착석용 내장 클립 4개는 그대로 둡니다.** 서 있는 기본 자세에서 한 동작씩 재생하세요. 앉았다가 이어갈 때는 내장 기립 동작을 마치고 치마 뼈와 `FabricDrape_Native`, `FabricDrape_UAL`의 값을 기본 상태로 되돌리세요.
- 도리질과 통화는 손·소매가 머리카락을 뚫지 않게 오른쪽 머리카락 뼈 `J_Sec_Hair_R_2`까지 움직입니다. 이 뼈에는 같은 시간에 추가 물리를 적용하지 마세요.
- 통화용 휴대폰이나 마법 효과는 별도로 붙이세요. 표정과 립싱크도 독립적으로 지정할 수 있습니다.

## 어떻게 확인했나

기본 변환 그대로는 도리질할 때 10장 중 10장에서 손이 치마와 겹쳤고, 통화할 때는 7장에서 손이 머리카락을 뚫었습니다. 양발을 바닥에 고정하고 팔과 머리카락 각도를 조절했습니다.

두 모델 각각에서 키와 키 사이의 중간까지 **455시점씩** 검사했습니다. 지정 부위의 삼각형 교차는 0건, 발목과 발끝 위치 변화는 0.012mm 미만이었습니다. 각 동작의 시작과 끝 값은 바이트 단위로 같습니다. Blender로 동작당 정면과 양 사선 3가지 장면도 확인했습니다.

검사 범위는 [검증 기록](gemhwang-v4-manifest.json)의 부위 조합입니다. 셔츠의 봉제선·천 자체의 접힘, 다른 동작과의 전환, 게임 엔진의 추가 물리와 소품 충돌은 별도로 확인하세요. 특히 팔을 뻗는 동작을 가까이서 보면 겨드랑이의 짧은 옷 주름이 진하게 보입니다.

원본 모션: Quaternius [UAL 1 Standard](https://quaternius.itch.io/universal-animation-library) · [UAL 2 Standard](https://quaternius.itch.io/universal-animation-library-2) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). 원본 동작을 젬짱 v4의 뼈대와 비율에 맞춰 변환했습니다. 캐릭터의 사용 조건은 [저장소 라이선스](../../../LICENSE)를 따릅니다.

