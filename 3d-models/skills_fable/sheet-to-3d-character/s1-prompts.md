# S1 도면 지시문

지시문은 영어로 쓴다. 구성은 항상 **참조 역할 → 할 일 → 파츠 규칙 → 화풍 → 배치 → 포즈 → 출력** 순서다. 화풍·배치·포즈·출력은 아래 고정 문구를 그대로 붙이고, 캐릭터마다 바뀌는 것은 참조 역할과 파츠 규칙뿐이다. 지피짱의 완성된 요청은 `characters/chatjip/s1_sheets/requests/`에 있다.

## 참조 넣는 순서

- 01번(화풍 기준)을 만들 때: ① 원화 마스터 시트 ② 모델링 시트(있으면) ③ 큰 초상.
- 그 뒤 모든 도면: ① **01번 결과(흰 배경, 2048px로 줄인 사본)** ② 그 도면에 필요한 기준(얼굴이면 초상, 체형이면 02번 결과) ③ 원화 마스터 시트.
- 참조마다 무엇의 기준인지 한 문장으로 적는다. "Image 1 is … the authority for …".

## 고정 문구

### 화풍 (STYLE)

```
STYLE (3D-friendly, mandatory): the character looks like a finished stylized anime 3D game character model captured by an ORTHOGRAPHIC camera in a model viewer. Smooth sculpted volumes with clearly readable forms. Soft, even, shadowless studio light from all sides, only faint ambient occlusion inside creases. No cast shadows, no rim light, no bloom, no glossy hot spots, no drawn ink outlines, no sketch lines, no painterly brush strokes. Matte true-color materials so the surface colors read like albedo. Cloth folds, seams, straps, zips and padding are shallow real geometry, not line art.
```

- 02번 이후에는 `(3D-friendly, mandatory, same as Image 1)`로 바꿔 01번에 묶는다.
- 검은 파츠 단품에는 `the black material is rendered slightly lifted dark grey so its forms stay readable`를 덧붙인다(새까맣게 뭉치면 생성기가 형태를 못 읽는다).
- 헤어에는 `modelled as thick clean overlapping locks with clear tips, not thin loose strands`.

### 배치 — 가로 4뷰 (LAYOUT row)

```
LAYOUT: one wide image with FOUR separate views of the same <대상> side by side at exactly the same scale, <위쪽 기준> on one shared horizontal line and <아래쪽 기준> on another. Left to right: (1) FRONT, facing the camera; (2) THREE-QUARTER, turned 45 degrees toward the left edge of the image so the front and <캐릭터 기준 왼쪽 면> are visible; (3) LEFT SIDE profile, facing the left edge of the image; (4) BACK. A wide clearly empty gap between neighbouring views; no view touches or overlaps another, even at the fingertips.
```

### 배치 — 2×2 (LAYOUT grid, 폭이 넓은 파츠)

```
LAYOUT: a 2 by 2 grid of FOUR separate views of the same <대상> at exactly the same scale, each centred in its own quarter of the image with wide clearly empty space around it; no view touches another or crosses into another quarter. Top left: FRONT. Top right: THREE-QUARTER, turned 45 degrees toward the left edge of the image. Bottom left: LEFT SIDE profile, front toward the left edge of the image. Bottom right: BACK.
```

### 포즈 (POSE, 전신 도면)

```
POSE: strict symmetric A-pose in every view. Arms straight, held about 45 degrees away from the torso, elbows not bent, hands relaxed with fingers slightly spread and clearly separated, palms facing the thighs. Legs straight, feet a little apart, toes pointing forward. Head upright, looking straight ahead. Identical pose in all four views.
```

### 출력 (OUTPUT)

```
OUTPUT: fully transparent background. No floor, no ground shadow, no backdrop, no labels, no text captions, no borders, no panel frames, no extra props, no duplicated or mirrored views.
```

- 단품에는 `openings with nothing behind them must also be transparent`와 `No body, no mannequin, no stand`를 더한다.

## 도면별 요점

| 도면 | 할 일(TASK)에 꼭 넣을 말 | 파츠 규칙에 꼭 넣을 말 |
|---|---|---|
| 01 전신 착의 | "Redraw this exact adult character as a production turnaround for 3D modelling… Do not redesign anything." | 의상 전체를 위에서 아래로 나열, 좌우 표식은 "at the VIEWER'S RIGHT in the front view" |
| 02 소체 | "neutral BASE BODY reference for a game dress-up system… shown in plain modest base-layer sportswear the way character model sheets show a base body" | 무지 회색 크롭탑+브리프, "thin second skin… no padding, no raised hems", 민머리·귀 노출, 맨발, 손가락·발가락 분리, "Neutral, technical, non-suggestive presentation" |
| 03 민머리 헤드 | "ONLY this character's HEAD… completely bald head with neck, cut off cleanly and horizontally at the base of the neck" | 얼굴 요소를 하나씩(눈·속눈썹·눈꺼풀·눈썹·코·입·턱·홍조), "No hair at all, no hair clip" |
| 04 헤어 포함 헤드 | "HEAD WITH HAIR as a large head study" | 앞머리·옆머리·뒷머리·속머리 색을 각각, 머리핀 위치 |
| 05 헤어 단품 | "ONLY this character's HAIR as a separate removable 3D part, like a figure's hair piece… One single coherent hollow hair shell" | "The space where the head would be is genuinely empty and open", 안쪽 색 |
| 의상 단품 | "ONLY <의상> … as if worn by a completely invisible body (ghost mannequin)" | 열린 곳으로 "its own inner lining, never a body"가 보인다, 입은 상태의 모양(A포즈 소매 각도 등), **빼야 할 인접 파츠 나열** |
| 07 겉옷 벗긴 전신 | "with ONLY the outer jacket removed… Nothing else changes." | 남은 의상 나열, 겉옷에 가려졌던 부분(등, 옆구리) 설명 |

## 설정

```json
"options": {"model": "gpt-image-2.6-sunburst", "size": "3840x2160", "quality": "high", "n": 1, "output_format": "png", "background": "transparent"}
```

```powershell
python <imagegen-cli> generate --request <요청.json> --idempotency-key <프로젝트>-<캐릭터>-s1-<도면>-v1 --out-dir <raw/도면>
```

같은 도면을 고쳐 다시 만들 때는 멱등 키의 `v` 숫자를 올린다.
