// Modified from the "workspace-status" mod shipped with herdr-app (https://herdr.dev, Apache License 2.0) for herdr-xmas.
import { View, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { exec, appHome, theme, window, checking, agents, spaces, run } from "herdr";
import { sleighInit, sleighLane } from "./sleigh.js";

const GIFT_COLORS = ["#ff5a5f", "#ffd25a", "#4fd27a", "#5aa9ff"];
const MAX_GIFTS = 5;
const ROAD_W = 2400;

// 크리스마스까지 남은 날 (당일 0, 지나면 내년 기준)
function daysLeft() {
  const n = new Date();
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  let xmas = new Date(n.getFullYear(), 11, 25);
  if (today > xmas) xmas = new Date(n.getFullYear() + 1, 11, 25);
  return Math.round((xmas - today) / 86400000);
}

// 상태바 한 줄: 컴퓨터, 브랜치, 에이전트 수 / 썰매 / CPU(추이 그래프), MEM, D-day, 트리와 선물
export default class SysMeter extends View {
  init(_props, cx) {
    this.cpu = null;
    this.mem = null;
    if (checking()) return;
    sleighInit(this, cx);
    this.script = appHome().replace(/\\/g, "/") + "/mods/sys-meter/sysinfo.js";
    this.refresh(cx);
    cx.timer.every(3000, (cx) => {
      if (window()?.visible === false) return;
      this.refresh(cx);
    });
  }

  refresh(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", [this.script], { timeout: 3000 });
        const v = JSON.parse(r.stdout);
        this.cpu = v.cpu;
        this.mem = v.mem;
        cx.notify();
      } catch {}
    });
  }

  status(t) {
    const space = spaces().find((s) => s.active);
    const list = agents();
    const needs = list.filter((a) => a.status === "blocked").length;
    const label = (icon, text) => h_flex().gap(6).items_center().child(svg(`mods/workspace-chrome/${icon}.svg`).size(13)).child(text);
    return h_flex().flex_none().gap(16).items_center()
      .child(label(space?.machine ? "server" : "monitor", space?.machine ?? "This computer"))
      .when(Boolean(space?.branch), (el) => el.child(label("branch", space.branch)))
      .child(h_flex().gap(6).items_center().child(div().size(6).rounded(3).bg(t.dim)).child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`)
        .when(needs > 0, (el) => el.child(div().text_color(t.blocked).child(`· ${needs} ${needs === 1 ? "needs" : "need"} you`))));
  }

  render() {
    const t = theme();
    const level = (p) => (p >= 85 ? t.ansi1 : p >= 60 ? t.ansi3 : t.ansi2);
    const pct = (p) => (p == null ? "-" : `${p}%`);
    const sep = () => div().w(1).h(12).bg(t.dim);
    const mem = this.mem ?? 0;

    const left = daysLeft();
    const dday = div().flex_none().text_color(left ? t.muted : t.ansi3).child(left ? `D-${left}` : "메리 크리스마스!");

    // 선물 하나 = 안 보는 사이에 끝난 에이전트 하나. 눌러서 열어 보면 herdr 가 done 을 idle 로 바꿔 사라진다.
    const done = agents().filter((a) => a.status === "done");
    const gifts = done.slice(0, MAX_GIFTS).map((a, i) =>
      div().id(`gift-${a.address}`).flex_none().cursor_pointer()
        .tooltip(`${a.space_name}: ${a.title || a.program.name} 완료`)
        .on_click(() => run("agent.focus", { terminal: a.address }))
        .child(svg("mods/sys-meter/gift.svg").size(13).text_color(GIFT_COLORS[i % GIFT_COLORS.length])));

    const tree = div().relative().w(16).h(18)
      .child(image("mods/sys-meter/tree.svg").absolute().left(0).top(0).w(16).h(18))
      .child(image("mods/sys-meter/star.svg").absolute().left(0).top(0).w(16).h(18)
        .loop("opacity", { from: 0.3, to: 1, period: left ? 1600 : 500 }));

    // 상태바 바닥 전체에 깔리는 눈길. 그림의 좌우가 이어져서 창이 더 넓으면 한 장 더 붙여도 이음매가 없다
    const road = [0, 1].map((i) => image("mods/sys-meter/snow-road.png").absolute().left(i * ROAD_W).bottom(0).w(ROAD_W).h(10));

    return h_flex().relative().overflow_hidden().size_full().pl(14).pr(12).pb(3).gap(10).items_center()
      .bg(t.chrome).border_t(1).border_color(t.border).text_size(11.8).text_color(t.muted)
      .children(road)
      .child(this.status(t))
      .child(sleighLane(this))
      .child(sep())
      .child(div().text_color(t.dim).child("CPU"))
      .child(svg("mods/sys-meter/chart.svg").size(13).text_color(this.cpu == null ? t.dim : level(this.cpu)))
      .child(div().w(32).text_color(this.cpu == null ? t.dim : level(this.cpu)).child(pct(this.cpu)))
      .child(sep())
      .child(div().text_color(t.dim).child("MEM"))
      .child(div().w(44).h(4).rounded(2).bg(t.border)
        .child(div().w(Math.round(44 * mem / 100)).h(4).rounded(2).bg(level(mem))))
      .child(div().w(32).text_color(this.mem == null ? t.dim : level(mem)).child(pct(this.mem)))
      .child(sep())
      .child(dday)
      .child(h_flex().flex_none().gap(4).items_center().child(tree).children(gifts)
        .when(done.length > MAX_GIFTS, (el) => el.child(`+${done.length - MAX_GIFTS}`)));
  }
}
