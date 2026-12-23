// 상태바 빈자리를 오가는 양 떼. 일하는 에이전트 하나가 양 한 마리다. 모두 쉬면 양도 없다.
import { div, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, settings, window } from "herdr";

const SHEEP = 19, PAD = 8;
const SPEED = 40;   // px / 초
const GROUND = 21.5;   // 눈 표면 높이 (나무와 장독 발끝)
// 길가의 소나무: [길에서의 위치, 키]. 길이 좁으면 앞의 몇 그루만 세운다
const PINES = [[0.17, 18], [0.83, 17], [0.36, 14], [0.665, 13], [0.93, 14], [0.07, 13], [0.55, 11]];

// 길에 다 못 서는 만큼은 그리지 않는다
const working = (s) => Math.min(Math.floor(Math.max(0, s.w - PAD * 2) / SHEEP), agents().filter((a) => a.status === "working").length);
const endOf = (s, n) => Math.max(PAD, s.w - PAD - n * SHEEP);

// 지금 화면에 보이는 위치. 움직임이 linear 라서 남은 시간으로 계산할 수 있다
const posOf = (s) => s.x + (s.from - s.x) * (s.dur ? Math.max(0, s.until - Date.now()) / s.dur : 0);
function moveTo(s, x, dur) {
  s.from = posOf(s);
  s.x = x;
  s.dur = dur;
  s.until = Date.now() + dur;
}

// 모두 쉬면 그 자리를 기억해 두고, 다시 일하면 거기서 잇는다
function sync(s, n) {
  if (!n !== !s.n) moveTo(s, posOf(s), 1);
  s.n = n;
}

export function flockInit(view, cx) {
  const s = { w: 0, x: PAD, from: PAD, dur: 0, until: 0, right: false, n: 0 };   // 첫 출발 때 오른쪽으로 바뀐다
  view.flock = s;
  // 움직임은 transition 이 맡고, 타이머는 끝에 닿았을 때 방향만 바꾼다
  cx.timer.every(500, (cx) => {
    const n = working(s);
    if (!n !== !s.n) cx.notify();
    sync(s, n);
    if (window()?.visible === false || !s.w || !n || Date.now() < s.until) return;
    const goal = () => (s.right ? endOf(s, n) : PAD);
    if (s.x === goal()) s.right = !s.right;   // 중간에 멈췄던 양 떼는 가던 방향으로 마저 간다
    moveTo(s, goal(), Math.max(1, Math.round((Math.abs(goal() - s.x) / SPEED) * 1000)));
    cx.notify();
  });
}

export function flockLane(view) {
  const s = view.flock;
  if (!s) return div().flex_1();
  const n = working(s);
  sync(s, n);
  // 달리는 중에 양이 늘거나 길이 좁아지면 도착 지점을 당겨서 잘리지 않게 한다
  const end = endOf(s, n);
  if (s.w && s.x > end) moveTo(s, end, Math.max(300, s.until - Date.now()));
  const side = s.right ? "right" : "left";
  // 다리 두 자세를 번갈아 보여 달리는 모습을 내고, 양마다 박자를 조금씩 다르게 한다
  const sheep = (i) => {
    const art = (name) => image(`mods/seollal-status/${name}-${side}.svg`).w(18).h(15).absolute().left(0).top(0);
    const period = 360 + i * 40;
    return div().relative().flex_none().w(SHEEP).h(15)
      .child(art("legs-a").loop("opacity", { from: 0, to: 1, period }))
      .child(art("legs-b").loop("opacity", { from: 1, to: 0, period }))
      .child(art("sheep"));
  };
  const flock = Array.from({ length: n }, (_, i) => sheep(i));
  const stand = (file, at, w, h) => image(`mods/seollal-status/${file}.svg`).absolute().left(s.w * at - w / 2).top(GROUND - h).w(w).h(h);
  const scenery = s.w < 200 ? [] : [
    ...PINES.slice(0, Math.floor(s.w / 100)).map(([at, h]) => stand("pine", at, h * 0.8, h)),
    stand("jars", 0.46, 17, 12),
  ];
  return div().id("flock-lane").relative().flex_1().h_full().overflow_hidden()
    .on_size_change((size, cx) => {
      s.w = size.width / (settings().zoom || 1);
      cx.notify();
    })
    .children(scenery)
    .child(h_flex().id("flock").absolute().top(6).left(s.x)
      .transition("left", { duration: s.dur, easing: "linear" })
      .children(flock));
}
