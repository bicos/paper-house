# paper-house

부품 판에서 조각을 떼어 미니어처 방을 조립하는 three.js 사이트입니다.

- `greenhouse.html` · **KIT-03 작은 식물원**: 박공지붕 유리 온실 키트. 아치 유리창과 장미창이 뚫린 벽, 유리 격자 지붕, 몬스테라, 선인장, 튤립 화단, 작업대 위 화분, 걸이 화분, 정원 벤치, 물뿌리개, 징검돌, 팻말, 나비까지 16개 부품(합판 11장). 다 끼우면 창밖 정원이 노을빛으로 물들고, 용마루 꼬마전구가 켜지고, 꽃가루가 떠오르고, 식물이 살랑이고 나비가 날아다닙니다.
- `index.html` · **KIT-02 크리스마스 합판 방**: 레이저로 자른 합판 키트 느낌. 그림이 인쇄된 납작한 합판 조각(16개 부품, 판 7장)을 판에서 떼어 끌어다 끼웁니다. 떼어 낸 자리에는 그 모양대로 구멍이 남고, 다 끼우면 벽난로 불이 켜지고 창밖에 눈이 오고 흔들의자가 흔들립니다.

## 합판 키트 구조 (`src/laser/`)

| 파일 | 하는 일 |
|---|---|
| `ply.js` | 2D 윤곽선 하나로 입체 합판 조각(앞면 그림, 생 합판 뒷면, 그을린 옆면), 키트 판의 구멍, 그림 클리핑을 모두 만듦. 판 배치와 조각별 이동 |
| `art.js` | 판자, 벽돌, 징두리, 가랜드, 리스, 리본, 불꽃 같은 그림 도구 |
| `christmasKit.js` | 부품 데이터. 부품 = 조각 여러 장(예: 테이블 = 상판 + 받침 2장), 윤곽선, 구멍(창살), 그림 |
| `main.js` | 나무 작업대, 꼬마전구, 드래그 앤 드롭, 카메라. `<body data-kit>`로 키트를 고름 (`christmas`, `greenhouse`) |
| `greenhouseKit.js` · `greenhouseFx.js` | KIT-03 부품 데이터와 완성 연출(창밖 정원, 노을, 꽃가루, 나비) |
| `christmasFx.js` | KIT-02 완성 연출(눈, 벽난로 불꽃, 흔들의자) |

새 키트는 `xxxKit.js`(부품, `lights`, `text`, `finale`, `roomBox`)와 `xxxFx.js`(`update(dt, glow, elapsed)`)를 만들고 `main.js`의 `KITS`에 등록한 뒤, HTML의 `data-kit`만 바꾸면 됩니다.

- `room.html` · **KIT-01 크리스마스 작은 방**: 합판 위 부품 41개를 직접 끌어다 방 안 반투명한 자리에 놓으면 딸깍 끼워집니다. 다 조립하면 트리와 전구가 켜지고 창밖에 눈이 내립니다. "자동 재생"을 누르면 혼자 조립되는 모습을 볼 수 있어요.
- `cube.html` · **NET-01 정육면체**: 전개도가 힌지를 따라 접히는 첫 실험.

## 조립 키트 구조 (`src/room/`)

| 파일 | 하는 일 |
|---|---|
| `christmasRoom.js` | 부품 데이터. 도형, 완성 위치/회전, 묶음 좌표계(frame), 출발 간격(gap), 먼저 끼워야 할 부품(needs) |
| `assembly.js` | 부품마다 키트 판 위에 가장 납작하게 눕는 자세를 골라 배치하고, 시각 t에 따라 포물선 궤적으로 제자리에 끼움 |
| `textures.js` | 마루, 합판, 러그, 체크 무늬, 액자 그림, 밤하늘을 캔버스로 그림 |
| `main.js` | 드래그 앤 드롭(집기, 고스트 미리보기, 스냅), 조명, 완성 연출(어두워짐, 전구 반짝임, 블룸, 눈), 자동 카메라, 컨트롤 |

새 방을 만들려면 `christmasRoom.js`를 복사해 부품 목록만 바꾸면 됩니다. 콘솔에서 `kit.model.setTime(8)`로 특정 순간을 볼 수 있어요.

---

# NET-01 정육면체

평평한 전개도가 접히면서 정육면체가 세워지는 three.js 데모입니다.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ 에 정적 파일 생성 (GitHub Pages, Vercel 등에 그대로 올리면 됨)
```

## 구조

| 파일 | 하는 일 |
|---|---|
| `src/cube/nets.js` | 전개도 데이터. 패널, 붙는 변, 접는 각도, 접는 타이밍 |
| `src/cube/foldable.js` | 데이터를 힌지 계층(pivot → frame → 자식 pivot)으로 바꾸고, 시각 t에 맞춰 각도 설정 |
| `src/cube/paperTextures.js` | 캔버스로 그린 종이 결, 커팅 매트 텍스처 |
| `src/cube/main.js` | 씬, 조명, 그림자, 카메라, 재생 컨트롤 |

## 힌지 계층

패널마다 `pivot`(부모 변 위의 회전축)과 `frame`(패널 중심 좌표계)을 둡니다.
자식 패널의 pivot은 부모의 frame에 붙기 때문에, 부모가 접히면 자식이 함께 따라옵니다.
예를 들어 뚜껑(`top`)은 뒷면(`back`)에 붙어 있어서 뒷면이 서면 같이 올라가고, 그다음 자기 각도만큼 덮입니다.

## 새 전개도 추가하기

`src/cube/nets.js`에 같은 형식으로 패널 목록을 쓰면 됩니다. 부모가 항상 자식보다 먼저 나와야 합니다.

```js
{ id: 'roof-l', parent: 'wall-front', edge: 'N', w: 1, h: 0.8, angle: 135, start: 2.0, duration: 0.8 }
```

- `angle` 양수는 종이 안쪽 면 쪽으로 접힙니다.
- `shape: 'tab'`은 사다리꼴 풀칠 날개입니다.
- 다음 단계(집)에서는 박공용 삼각형 `shape`를 추가할 예정입니다.

콘솔에서 `paper.model.setTime(1.2)`처럼 특정 시각의 모양을 바로 볼 수 있습니다.

## 배포

`main`에 push하면 GitHub Actions가 빌드해서 GitHub Pages에 올립니다 (`.github/workflows/deploy.yml`).
처음 한 번은 레포 Settings → Pages → Source를 **GitHub Actions**로 골라야 합니다.
