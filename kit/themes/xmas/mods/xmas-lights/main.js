import { View, div } from "gpui-kit";
import { settings, window, checking, props, openOverlay, closeOverlay, shared, setShared } from "herdr";

// 전구 색: 빨강, 금색, 초록, 파랑 순으로 반복
const COLORS = ["#ff5a5f", "#ffd25a", "#4fd27a", "#5aa9ff"];
const GAP = 40;

export default class XmasLights extends View {
  init(_props, cx) {
    this.width = 1200;
    if (checking() || !props()?.snow) return;
    this.startFrontSnow(cx);
  }

  // 창 앞쪽 눈: 눈송이마다 세로로 긴 투명 오버레이 창을 띄우고, 창 안에서는 transition 으로 내려오게 한다.
  // 바닥에 닿으면 바로 아래에 다음 창을 이어 붙인다. 클릭이 막히는 곳은 눈송이 창(22x192)뿐이다. (창이 클수록 교체가 적어 herdr 부담이 준다)
  startFrontSnow(cx) {
    const COUNT = 24, BW = 22, BH = 192, TICK = 50;
    const z = () => settings().zoom || 1;
    // 실제 창 크기: 작업 영역 폭 + 사이드바 폭, 사이드바 고정 칸(로고 46 + 전구 14 + 아래 69) + 두 목록 높이
    const W = () => (this.rawW || 1600) + (shared("xmas.sideW") ?? 268 * z());
    const H = () => {
      const a = shared("xmas.h.spaces"), b = shared("xmas.h.agents");
      return a && b ? (46 + 14 + 69) * z() + a + b : W() / 1.84;
    };
    const now = () => Date.now();
    this.flakes = Array.from({ length: COUNT }, () => ({
      x: Math.random() * (W() - BW), y: Math.random() * (H() - BH - 40 * z()),
      speed: 22 + Math.random() * 26,            // 창 px / 초
      size: 3 + Math.round(Math.random() * 3),
      alpha: 0.6 + Math.random() * 0.4, id: null, until: 0,
      star: Math.random() < 0.3,
    }));
    // 다음 창은 LEAD 만큼 미리 띄워 두고(herdr 가 바쁠 때 창이 늦게 그려지는 것 대비), 그 안의 눈송이는 이전 눈송이가 바닥에 닿을 때까지 기다렸다가 움직인다.
    // 넘겨받는 순간 두 눈송이가 같은 자리에 있으므로 깜빡임도, 겹쳐 길어 보이는 것도 없다.
    const LEAD = 400, CLOSE_AFTER = 150;
    cx.timer.every(TICK, () => {
      if (window()?.visible === false) return;
      const t = now();
      for (const f of this.flakes) {
        if (f.prevId && t >= f.closeAt) { closeOverlay(f.prevId); f.prevId = null; }
        if (t < f.until) continue;
        const glyph = (f.star ? f.size * 2 + 4 : f.size) * z();
        const travel = BH - glyph;                  // 한 창에서 내려올 거리 (창 px)
        const start = f.id ? f.segEnd : t;          // 다음 구간이 시작할 시각
        if (f.id) f.y += travel;
        // 창 아래 끝에 걸리면 herdr 가 오버레이를 위로 밀어 올려 떨린다. 상태바(약 28px) 위에서 끝낸다.
        if (f.y > H() - BH - 40 * z()) { f.y = 0; f.x = Math.random() * (W() - BW); }
        const dur = Math.round((travel / f.speed) * 1000);
        const old = f.id;
        f.id = openOverlay({
          mod: "xmas-flake", kind: "window", frame: "none", width: BW, height: BH,
          at: { x: Math.round(f.x), y: Math.round(f.y) },
          props: { size: f.size, alpha: f.alpha, star: f.star, w: BW / z(), dist: travel / z(), dur, startAt: start },
        });
        if (f.prevId) closeOverlay(f.prevId);
        f.prevId = old;
        f.closeAt = start + CLOSE_AFTER;
        f.segEnd = start + dur;
        f.until = f.segEnd - LEAD;
      }
    });
  }

  async close() {
    for (const f of this.flakes ?? []) {
      if (f.id) closeOverlay(f.id);
      if (f.prevId) closeOverlay(f.prevId);
    }
  }

  render() {
    const count = Math.max(4, Math.floor(this.width / GAP));
    const bulbs = [];
    for (let i = 0; i < count; i++) {
      bulbs.push(
        div()
          .absolute()
          .left(i * GAP + GAP / 2)
          .top(i % 2 ? 4 : 2)
          .w(6)
          .h(8)
          .rounded(3)
          .bg(COLORS[i % COLORS.length])
          .loop("opacity", { from: 0.25, to: 1, period: 1300 + (i % 5) * 370 })
      );
    }
    return div()
      .id("root")
      .relative()
      .size_full()
      .on_size_change((size, cx) => {
        this.width = size.width / (settings().zoom || 1);
        this.rawW = size.width;
        if (!props()?.snow) setShared("xmas.sideW", size.width);   // 사이드바 쪽 전구 줄 = 사이드바 폭
        cx.notify();
      })
      .child(div().absolute().left(0).top(2).w(this.width).h(1).bg("#2b3a55"))
      .children(bulbs);
  }
}
