// 사이드바 목록 뒤에서 내리는 눈. 1초마다 목표 위치를 바꾸고 그 사이는 transition 으로 움직인다.
import { div } from "gpui-kit";
import { window, settings, shared, setShared } from "herdr";

const TICK = 1000;

export function snowInit(view, count, cx, sizeKey) {
  const s = { w: 260, h: 400, flakes: [] };
  for (let i = 0; i < count; i++) {
    s.flakes.push({
      x: Math.random() * s.w,
      y: Math.random() * s.h,
      v: 10 + Math.random() * 22,
      size: 2 + Math.round(Math.random() * 2),
      a: 0.35 + Math.random() * 0.5,
      lap: 0,
    });
  }
  view.snow = s;
  view.snowSizeKey = sizeKey;
  cx.timer.every(TICK, (cx) => {
    if (window()?.visible === false || shared("seollal.snow") === false) return;
    for (const f of s.flakes) {
      f.y += f.v;
      if (f.y > s.h) {
        // 새 요소로 갈아 끼워서 위로 되돌아가는 움직임이 보이지 않게 한다
        f.y = -6;
        f.x = Math.random() * s.w;
        f.lap++;
      }
    }
    cx.notify();
  });
}

export function snowLayer(view) {
  const s = view.snow;
  if (!s) return div();
  return div().id("snow-layer").absolute().top(0).left(0).size_full().overflow_hidden()
    .on_size_change((size, cx) => {
      const z = settings().zoom || 1;
      s.w = size.width / z;
      s.h = size.height / z;
      // 창 앞 눈(seollal-lanterns)이 실제 창 높이를 계산할 수 있게 목록 높이를 남긴다 (크기가 바뀔 때만)
      if (view.snowSizeKey) setShared(view.snowSizeKey, size.height);
      cx.notify();
    })
    .children((shared("seollal.snow") === false ? [] : s.flakes).map((f, i) =>
      div().id(`flake-${i}-${f.lap}`).absolute().left(f.x).top(f.y).size(f.size).rounded_full()
        .bg("#e8eefc").opacity(f.a)
        .transition("top", { duration: TICK, easing: "linear" })));
}
