// 상태바 빈자리를 오가는 산타 썰매. 일하는 에이전트 수만큼 루돌프가 붙고, 모두 쉬면 그 자리에 멈춘다.
import { div, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, settings, window } from "herdr";

const SLEIGH = 26, DEER = 17, MAX_DEER = 4, PAD = 8;
const SPEED = 40;   // px / 초
const GROUND = 21.5;   // 눈 표면 높이 (나무와 눈사람 발끝)
// 길가의 나무: [길에서의 위치, 키]. 간격과 키를 일부러 들쭉날쭉하게 둔다. 길이 좁으면 앞의 몇 그루만 세운다
const FIRS = [[0.17, 17], [0.83, 18], [0.36, 13], [0.665, 12], [0.195, 11], [0.93, 13], [0.07, 12], [0.685, 16], [0.55, 10]];

const deerCount = () => Math.min(MAX_DEER, agents().filter((a) => a.status === "working").length);
const endOf = (s, deer) => Math.max(PAD, s.w - PAD - SLEIGH - deer * DEER);

// 지금 화면에 보이는 위치. 움직임이 linear 라서 남은 시간으로 계산할 수 있다
const posOf = (s) => s.x + (s.from - s.x) * (s.dur ? Math.max(0, s.until - Date.now()) / s.dur : 0);
function moveTo(s, x, dur) {
  s.from = posOf(s);
  s.x = x;
  s.dur = dur;
  s.until = Date.now() + dur;
}

// 모두 쉬면 그 자리에 세우고, 다시 일하면 그 자리에서 잇는다.
// 왼쪽으로 달릴 때는 루돌프가 썰매 앞(왼쪽)에 있으므로, 그 폭만큼 옮겨야 썰매가 제자리에 있다
function syncTeam(s, deer) {
  if (!deer !== !s.deer) moveTo(s, Math.max(PAD, posOf(s) + (s.right ? 0 : (s.deer - deer) * DEER)), 1);
  s.deer = deer;
}

export function sleighInit(view, cx) {
  const s = { w: 0, x: PAD, from: PAD, dur: 0, until: 0, right: false, deer: 0 };   // 첫 출발 때 오른쪽으로 바뀐다
  view.sleigh = s;
  // 움직임은 transition 이 맡고, 타이머는 끝에 닿았을 때 방향만 바꾼다
  cx.timer.every(500, (cx) => {
    const deer = deerCount();
    if (!deer !== !s.deer) cx.notify();
    syncTeam(s, deer);
    if (window()?.visible === false || !s.w || !deer || Date.now() < s.until) return;
    const goal = () => (s.right ? endOf(s, deer) : PAD);
    if (s.x === goal()) s.right = !s.right;   // 중간에 멈췄던 썰매는 가던 방향으로 마저 간다
    moveTo(s, goal(), Math.max(1, Math.round((Math.abs(goal() - s.x) / SPEED) * 1000)));
    cx.notify();
  });
}

export function sleighLane(view) {
  const s = view.sleigh;
  if (!s) return div().flex_1();
  const deer = deerCount();
  syncTeam(s, deer);
  // 달리는 중에 루돌프가 늘거나 길이 좁아지면 도착 지점을 당겨서 잘리지 않게 한다
  const end = endOf(s, deer);
  if (s.w && s.x > end) moveTo(s, end, Math.max(300, s.until - Date.now()));
  const side = s.right ? "right" : "left";
  const art = (name, w) => image(`mods/sys-meter/${name}-${side}.svg`).w(w).h(15).flex_none();
  // 다리 두 자세(뻗음, 모음)를 번갈아 보여 달리는 모습을 낸다. 루돌프마다 박자를 조금씩 다르게 한다
  const runner = (i) => {
    const period = 360 + i * 40;
    const legs = (name, from, to) => art(name, DEER).absolute().left(0).top(0).loop("opacity", { from, to, period });
    return div().relative().flex_none().w(DEER).h(15)
      .child(legs("legs-a", 0, 1)).child(legs("legs-b", 1, 0)).child(art("deer", DEER).absolute().left(0).top(0));
  };
  const team = [art("sleigh", SLEIGH), ...Array.from({ length: deer }, (_, i) => runner(i))];
  if (!s.right) team.reverse();
  const stand = (file, at, w, h) => image(`mods/sys-meter/${file}.svg`).absolute().left(s.w * at - w / 2).top(GROUND - h).w(w).h(h);
  const scenery = s.w < 200 ? [] : [
    ...FIRS.slice(0, Math.floor(s.w / 100)).map(([at, h]) => stand("fir", at, h * 0.7, h)),
    stand("snowman", 0.475, 13.6, 17),
  ];
  return div().id("sleigh-lane").relative().flex_1().h_full().overflow_hidden()
    .on_size_change((size, cx) => {
      s.w = size.width / (settings().zoom || 1);
      cx.notify();
    })
    .children(scenery)
    .child(h_flex().id("sleigh").absolute().top(6).left(s.x).opacity(deer ? 1 : 0.55)
      .transition("left", { duration: s.dur, easing: "linear" })
      .children(team));
}
