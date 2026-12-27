import { View, div, svg } from "gpui-kit";
import { props, checking, shared, closeOverlay } from "herdr";

// 눈송이 하나. 작은 투명 오버레이 창 안에서 위에서 아래로 dist 만큼 내려온다.
// 출발/도착을 실제 시각(startAt, startAt + dur)으로 받는다.
// - 창이 늦게 떴으면 그만큼 내려간 자리에서 시작한다.
// - 자기 구간(출발~도착) 동안에만 보인다. 그래서 앞뒤 창이 겹쳐 떠 있어도 화면에는 눈송이가 하나만 보인다.
export default class SeollalFlake extends View {
  init() {
    this.goAt = null;
  }

  render() {
    const p = props() ?? {};
    // 눈을 끄면 스스로 닫힌다. mod 가 다시 로드될 때 주인을 잃고 남은 창도 이때 함께 정리된다
    if (shared("seollal.snow") === false) {
      if (p.overlay) closeOverlay(p.overlay);
      return div();
    }
    const s = p.size ?? 5;
    const dist = p.dist ?? 30;
    const dur = Math.max(1, p.dur ?? 1000);
    const startAt = p.startAt ?? Date.now();
    const posAt = (t) => Math.min(1, Math.max(0, (t - startAt) / dur)) * dist;

    let top, motion;
    if (this.goAt === null) {
      top = posAt(Date.now());
      motion = 0;
    } else {
      top = dist;
      const from = Math.max(this.goAt, startAt);
      motion = { duration: Math.max(16, startAt + dur - from), delay: Math.max(0, startAt - this.goAt), easing: "linear" };
    }
    // 도착 후 TAIL 만큼 더 보이게 해서, 다음 눈송이가 나타나기 전 한 프레임 틈을 메운다
    const TAIL = 25;
    const endAt = startAt + dur + TAIL;
    // 자기 구간(출발~도착) 동안에만 보인다: 바깥 div 가 출발 때 켜고, 눈송이가 도착 때 끈다
    const t0 = this.goAt ?? Date.now();
    const shown = this.goAt === null ? t0 >= startAt : true;
    const showMotion = this.goAt === null ? 0 : { duration: 1, delay: Math.max(0, startAt - t0) };
    const alive = this.goAt === null ? t0 < endAt : false;
    const hideMotion = this.goAt === null ? 0 : { duration: 1, delay: Math.max(0, endAt - t0) };

    const flake = p.star
      // 눈 결정 모양
      ? svg("mods/seollal-flake/flake.svg").size(s * 2 + 4).text_color("#ffffff").left(Math.max(0, (p.w ?? 10) / 2 - s - 2))
      // 동그란 눈송이
      : div().size(s).rounded_full().bg("#ffffff").left(Math.max(0, (p.w ?? 10) / 2 - s / 2));
    // 타이머 없이 움직인다: 첫 레이아웃(on_size_change)에서 출발 시각을 잡고, 보이기/숨기기는 opacity transition 의 delay 로 맡긴다.
    // (창마다 cx.timer 를 걸면 닫힌 창 몫까지 mod 런타임 타이머 한도 1024 에 쌓여, 오류 글자가 눈송이 창에 찍힌다)
    return div().id("show").size_full().relative()
      .on_size_change((_size, cx) => { if (this.goAt === null && !checking()) { this.goAt = Date.now(); cx.notify(); } }).opacity(shown ? 1 : 0).transition("opacity", showMotion)
      .child(flake.id("flake").absolute().top(top).opacity(alive ? (p.alpha ?? 0.9) : 0)
        .transition("top", motion).transition("opacity", hideMotion));
  }
}
