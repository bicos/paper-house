// 전개도(net) 데이터
// ─────────────────────────────────────────────────────────────
// 평평하게 펼친 종이를 위에서 내려다본 상태로 정의합니다.
//   N = 화면 안쪽(-z), S = 바깥쪽(+z), E = 오른쪽(+x), W = 왼쪽(-x)
//
// 패널 필드
//   id        고유 이름
//   parent    붙어 있는 패널 id (없으면 바닥 = 루트)
//   edge      부모의 어느 변에 붙는지: 'N' | 'S' | 'E' | 'W'
//   shape     'rect'(기본) | 'tab'(풀칠 날개, 사다리꼴)
//   w         접는 선 방향 길이 (루트는 x 방향 길이)
//   h         접는 선에서 바깥쪽으로 뻗는 길이 (루트는 z 방향 길이)
//   offset    접는 선을 부모 변의 가운데에서 얼마나 옮길지 (기본 0)
//   angle     다 접혔을 때 각도(도). 양수 = 종이 안쪽 면 방향으로 접힘(산→골)
//   start     접기 시작 시각(초, 1배속 기준)
//   duration  접는 데 걸리는 시간(초)
//
// 이 형식 그대로 집(벽 4장 + 지붕 2장 + 박공 삼각형)으로 확장할 예정입니다.

// 날개는 90°보다 살짝 더 접어서 맞닿는 면과 겹쳐 깜빡이지 않게 합니다.
const TAB = { shape: 'tab', h: 0.16, taper: 0.14, angle: 95 };

export const cubeNet = {
  name: '정육면체',
  code: 'NET-01',
  thickness: 0.012,
  panels: [
    { id: 'bottom', w: 1, h: 1 },

    { id: 'front', parent: 'bottom', edge: 'S', angle: 90, start: 0.0, duration: 0.9 },
    { id: 'left', parent: 'bottom', edge: 'W', angle: 90, start: 0.35, duration: 0.9 },
    { id: 'right', parent: 'bottom', edge: 'E', angle: 90, start: 0.35, duration: 0.9 },
    { id: 'back', parent: 'bottom', edge: 'N', angle: 90, start: 0.7, duration: 0.9 },

    // 풀칠 날개: 옆면이 서기 직전에 안쪽으로 접혀 들어갑니다.
    { ...TAB, id: 'tab-left-s', parent: 'left', edge: 'S', start: 0.05, duration: 0.5 },
    { ...TAB, id: 'tab-left-n', parent: 'left', edge: 'N', start: 0.1, duration: 0.5 },
    { ...TAB, id: 'tab-right-s', parent: 'right', edge: 'S', start: 0.05, duration: 0.5 },
    { ...TAB, id: 'tab-right-n', parent: 'right', edge: 'N', start: 0.1, duration: 0.5 },

    // 뚜껑은 뒷면에 붙어 있고, 마지막에 덮입니다.
    { id: 'top', parent: 'back', edge: 'N', angle: 90, start: 1.75, duration: 1.0 },
    { ...TAB, id: 'tab-top-w', parent: 'top', edge: 'W', start: 1.45, duration: 0.45 },
    { ...TAB, id: 'tab-top-e', parent: 'top', edge: 'E', start: 1.45, duration: 0.45 },
    { ...TAB, id: 'tab-top-n', parent: 'top', edge: 'N', start: 1.55, duration: 0.45 },
  ],
};
