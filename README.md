# 종이집 (paper-house)

합판 판에서 부품을 떼어 끌어다 끼우며 미니어처 집을 완성하는 three.js 사이트입니다. https://bicos.github.io/paper-house/

| 주소 | 내용 |
|---|---|
| `index.html` | 카탈로그. 만들 키트를 고르는 첫 화면 |
| `christmas.html` | **크리스마스 방** · 부품 16개. 다 끼우면 벽난로가 켜지고 창밖에 눈이 옵니다 |
| `greenhouse.html` | **작은 식물원** · 부품 16개. 다 끼우면 노을이 지고 꼬마전구가 켜집니다 |
| `house.html` | **햇살 이층집** · 부품 24개. 앞이 트인 인형의 집. 1층을 꾸미고 2층을 얹습니다 |
| `room.html` | 예전 크리스마스 작은 방(KIT-01). 카탈로그에는 없고 주소로만 열립니다 |

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
```

`main`에 push하면 GitHub Actions가 빌드해서 Cloudflare Worker `paper-house`에 올립니다(`.github/workflows/deploy.yml`, 설정은 `wrangler.jsonc`). 저장소 Secrets에 `CLOUDFLARE_API_TOKEN`과 `CLOUDFLARE_ACCOUNT_ID`가 있어야 합니다. 저장소가 공개인 동안에는 예전 주소(GitHub Pages)에도 같이 올라갑니다.

다른 브랜치에 push하면 빌드하고 모든 주소가 열리는지만 확인합니다(`check.yml`). 배포는 하지 않습니다.

## 모델은 어떻게 만드나 (`cad/`)

부품은 3D Builds(claude.ai의 CAD 아티팩트)의 Partdown 언어로 짓고, 그 결과를 웹용으로 옮깁니다. 단위는 mm이고 합판 두께는 4mm입니다.

| 파일 | 하는 일 |
|---|---|
| `christmas.mjs` `greenhouse.mjs` `house.mjs` | 키트 정의. 부품마다 조각(윤곽선, 구멍, 돋을새김), 놓일 자리, 먼저 끼울 부품(`needs`) |
| `lib.mjs` | 윤곽선 도구와 `piece()`. 조각 하나를 Partdown 파일 하나로 씀. `back`은 뒷면 그림, `domes`의 `glow`는 완성 때 빛나는 구슬 |
| `art.mjs` `plants.mjs` | 마루, 벽돌, 창, 가랜드, 화분, 글자처럼 여러 키트가 함께 쓰는 그림 |
| `build.mjs` | 키트 → Partdown 부품·조립 파일 → 커널 → 판 배치 → `public/models/<키트>.glbz`와 `.json` |
| `glb.mjs` | 조각마다 노드 하나인 GLB. 꼭짓점 색, 알파 0은 레이저에 그을린 옆면 |

```bash
node cad/build.mjs house <3D Builds 폴더> <cad 명령>
```

CAD 커널은 3D Builds 유형에 딸린 것이라 저장소에 없습니다. 사이트를 고치고 빌드하는 데는 필요 없고, 부품 모양을 바꿀 때만 필요합니다.

## 조립 화면 (`src/kit/`)

| 파일 | 하는 일 |
|---|---|
| `main.js` | 드래그 앤 드롭, 반투명 자리, 판 넘기기, 카메라, 낮에서 완성 조명으로. `<body data-kit>`로 키트를 고름 |
| `assembly.js` | 모델을 불러와 판과 조각을 놓고 옮김 |
| `ply.js` `post.js` `glow.js` | 합판 결, 화면 후처리, 빛점 |
| `ui.js` `kit.css` | 글과 버튼 |
| `christmas.js` `greenhouse.js` `house.js` | 키트별 글, 조명, 완성 연출 |

새 키트는 `cad/`에 정의를 만들어 짓고, `src/kits.js`의 목록과 `src/kit/main.js`의 `THEMES`, HTML 한 장, `vite.config.js`에 더하면 됩니다. 콘솔에서 `kit.finish(8)`로 부품 8개를 끼운 모습을 볼 수 있어요.

## 글꼴

제목은 Jua, 본문은 IBM Plex Sans KR입니다(Google Fonts, SIL OFL). 팻말 글자(`cad/glyphs.json`)는 Jua의 윤곽선에서 떴습니다.
