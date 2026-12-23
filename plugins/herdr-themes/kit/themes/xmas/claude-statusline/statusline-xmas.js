// 두 칸짜리 상태줄 HUD. 왼쪽은 막대, 오른쪽은 항목/값.
// Claude Code 가 stdin 으로 넘기는 JSON 을 읽어 그린다.
const fs = require("fs");
const os = require("os");
const { execFileSync } = require("child_process");

const ESC = "\x1b[";
const RESET = ESC + "0m";
const fg = (h) => `${ESC}38;2;${rgb(h)}m`;
const bg = (h) => `${ESC}48;2;${rgb(h)}m`;
function rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return `${(n >> 16) & 255};${(n >> 8) & 255};${n & 255}`;
}
const paint = (h, s, bold) => (bold ? ESC + "1m" : "") + fg(h) + s + RESET;

const C = {
  label: "#e6ebf5",
  dim: "#8391a8",
  empty: "#3a4558",
  tick: "#c9d2e3",
  model: "#ff7a6b",
  ctx: "#4fd1b5",
  week: "#a98bf0",
  five: "#f2c14e",
  scoped: "#e8735a",
  effort: "#7fb0ff",
  cellEdge: "#0d1626",
  path: "#7fb0ff",
  sep: "#3a4558",
};

// 한글 같은 넓은 글자는 2칸으로 센다
function width(s) {
  let w = 0;
  for (const ch of s.replace(/\x1b\[[0-9;]*m/g, "")) {
    const c = ch.codePointAt(0);
    w += (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) ||
      (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xff00 && c <= 0xff60) ? 2 : 1;
  }
  return w;
}
const pad = (s, n) => s + " ".repeat(Math.max(0, n - width(s)));

const BAR = 20;
function bar(pct, color) {
  const filled = Math.round((Math.min(100, Math.max(0, pct)) / 100) * BAR);
  let out = "";
  for (let i = 0; i < BAR; i++) {
    const cell = i < filled ? color : C.empty;
    // 25/50/75% 지점에 눈금
    const tick = i > 0 && i % (BAR / 4) === 0;
    out += bg(cell) + (tick ? fg(C.tick) + "▏" : " ");
  }
  return out + RESET;
}
function pctColor(p) {
  if (p >= 80) return "#ff6b74";
  if (p >= 50) return "#ffd25a";
  return C.label;
}
function tokens(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return Math.round(n / 1e3) + "k";
  return String(n);
}
function until(epochSec) {
  if (!epochSec) return "";
  let m = Math.max(0, Math.round((epochSec * 1000 - Date.now()) / 60000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  m %= 60;
  const t = d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${m}분`;
  return `${t} 후 초기화`;
}
function duration(ms) {
  const s = Math.round((ms || 0) / 1000);
  if (s < 60) return `${s}초`;
  if (s < 3600) return `${Math.floor(s / 60)}분 ${s % 60}초`;
  return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
}

function branch(dir) {
  try {
    return execFileSync("git", ["-C", dir, "rev-parse", "--abbrev-ref", "HEAD"], {
      timeout: 800, stdio: ["ignore", "pipe", "ignore"],
    }).toString().trim();
  } catch {
    return "";
  }
}

// 결과가 아직 안 온 Agent/Task 호출 수 (포그라운드 서브에이전트)
function runningAgents(path) {
  try {
    const size = fs.statSync(path).size;
    const len = Math.min(size, 512 * 1024);
    const fd = fs.openSync(path, "r");
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    fs.closeSync(fd);
    const open = new Set();
    for (const line of buf.toString("utf8").split("\n")) {
      if (!line.includes("tool_")) continue;
      let j;
      try { j = JSON.parse(line); } catch { continue; }
      const content = j.message?.content;
      if (!Array.isArray(content)) continue;
      for (const b of content) {
        if (b.type === "tool_use" && (b.name === "Agent" || b.name === "Task")) open.add(b.id);
        if (b.type === "tool_result") open.delete(b.tool_use_id);
      }
    }
    return open.size;
  } catch {
    return 0;
  }
}

const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

function render(d) {
  const dir = d.workspace?.current_dir || d.cwd || process.cwd();
  const model = d.model?.display_name || "?";
  const effortRaw = typeof d.effort === "string" ? d.effort : d.effort?.level;
  const effort = (effortRaw || "").toLowerCase();
  const lvl = EFFORTS.indexOf(effort) + 1;

  const cw = d.context_window || {};
  const ctxPct = Math.round(cw.used_percentage ?? 0);
  const ctxSize = cw.context_window_size || 0;
  const u = cw.current_usage || {};
  const used = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) +
    (u.cache_read_input_tokens || 0) || Math.round((ctxSize * ctxPct) / 100);

  const rl = d.rate_limits || {};
  const week = rl.seven_day;
  const five = rl.five_hour;

  const dot = (c) => paint(c, "●");
  const LBL = 13;
  const row = (c, label, rest) => `${dot(c)} ${pad(paint(C.label, label), LBL)}${rest}`;
  const pctTxt = (p) => paint(pctColor(p), pad(`${p}%`.padStart(4), 5), true);

  let effortCells = "";
  // 칸마다 왼쪽에 어두운 경계선
  for (let i = 1; i <= 5; i++) {
    effortCells += bg(i <= lvl ? C.effort : C.empty) + (i > 1 ? fg(C.cellEdge) + "▏ " : "  ");
  }
  effortCells += RESET;
  const effortTxt = lvl ? paint(C.effort, `${effort.toUpperCase()} (${lvl}/5)`) : paint(C.dim, "-");

  const left = [
    row(C.model, "Model", `${paint(C.label, model)}  ${paint(C.dim, "Effort")} ${effortCells} ${effortTxt}`),
    row(C.ctx, "컨텍스트", `${bar(ctxPct, C.ctx)} ${pctTxt(ctxPct)}${paint(C.dim, `${tokens(used)} / ${tokens(ctxSize)} 토큰`)}`),
  ];
  for (const [c, label, r] of [[C.week, "7일 한도", week], [C.five, "5시간 한도", five]]) {
    if (r && r.used_percentage != null) {
      const p = Math.round(r.used_percentage);
      left.push(row(c, label, `${bar(p, c)} ${pctTxt(p)}${paint(C.dim, until(r.resets_at))}`));
    } else {
      left.push(row(c, label, paint(C.dim, "정보 없음")));
    }
  }
  // 모델별 주간 한도 (예: Fable). 사용량 API 캐시에서 읽는다.
  for (const s of scopedLimits()) {
    const p = Math.round(s.percent);
    left.push(row(C.scoped, `${s.name} 한도`, `${bar(p, C.scoped)} ${pctTxt(p)}${paint(C.dim, until(s.resets_at))}`));
  }

  const home = os.homedir();
  let shown = dir.replace(/\\/g, "/");
  const h = home.replace(/\\/g, "/");
  if (shown.toLowerCase().startsWith(h.toLowerCase())) shown = "~" + shown.slice(h.length);
  const agents = runningAgents(d.transcript_path || "");
  const cost = d.cost || {};
  const kv = (k, v) => pad(paint(C.dim, k), 14) + v;
  const right = [
    "",   // 첫 줄(Model 줄)은 비워 두고 둘째 줄부터 시작
    kv("경로", paint(C.path, shown)),
    kv("브랜치", paint(C.label, branch(dir) || "-", true)),
    kv("작업", paint(C.dim, `누적 ${duration(cost.total_api_duration_ms)}`)),
    kv("서브에이전트", agents ? paint("#ffd25a", `${agents}개 실행 중`) : paint(C.dim, "쉬는 중")),
  ];

  const lw = Math.max(...left.map(width)) + 2;
  const sep = paint(C.sep, "│");
  const lines = [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    lines.push(`${pad(left[i] || "\u2800", lw)}${sep}  ${right[i] || ""}`);
  }
  return lines.join("\n");
}

// ---- 사용량 API (모델별 한도용) ----
// 상태줄은 캐시만 읽고, 캐시가 오래됐으면 백그라운드 프로세스로 새로 받아 온다.
// 캐시에는 한도 이름/퍼센트/초기화 시각만 저장한다. 토큰은 저장하지 않는다.
const CACHE = require("path").join(os.homedir(), ".claude", "statusline-usage-cache.json");
const CACHE_TTL = 180 * 1000;

// 모델별 주간 한도(예: Fable) 표시. ~/.claude/.credentials.json 의 로그인 토큰으로 Anthropic 사용량 API 를 부른다.
// 원치 않으면 false 로 바꾼다.
const SHOW_MODEL_LIMITS = true;

function scopedLimits() {
  if (!SHOW_MODEL_LIMITS) return [];
  let c = null;
  try { c = JSON.parse(fs.readFileSync(CACHE, "utf8")); } catch {}
  if (!c || Date.now() - (c.at || 0) > CACHE_TTL) refreshInBackground(c);
  return c?.scoped || [];
}

function refreshInBackground(c) {
  // 여러 상태줄이 동시에 부르지 않게, 마지막 시도 후 30초는 건너뛴다
  if (c && Date.now() - (c.tried || 0) < 30 * 1000) return;
  try {
    fs.writeFileSync(CACHE, JSON.stringify({ ...(c || {}), tried: Date.now() }));
    const { spawn } = require("child_process");
    spawn(process.execPath, [__filename, "--fetch-usage"], { detached: true, stdio: "ignore", windowsHide: true }).unref();
  } catch {}
}

function fetchUsage() {
  const https = require("https");
  let token;
  try {
    const cred = JSON.parse(fs.readFileSync(require("path").join(os.homedir(), ".claude", ".credentials.json"), "utf8"));
    token = cred.claudeAiOauth?.accessToken;
  } catch {}
  if (!token) return;
  const req = https.get({
    hostname: "api.anthropic.com",
    path: "/api/oauth/usage",
    headers: { Authorization: `Bearer ${token}`, "anthropic-beta": "oauth-2025-04-20" },
    timeout: 8000,
  }, (res) => {
    let body = "";
    res.on("data", (x) => (body += x));
    res.on("end", () => {
      if (res.statusCode !== 200) return;
      try {
        const j = JSON.parse(body);
        const scoped = (j.limits || [])
          .filter((l) => l.kind === "weekly_scoped" && l.scope?.model?.display_name && l.percent != null)
          .map((l) => ({
            name: l.scope.model.display_name,
            percent: l.percent_precise ?? l.percent,
            resets_at: Math.floor(Date.parse(l.resets_at) / 1000) || null,
          }));
        fs.writeFileSync(CACHE, JSON.stringify({ at: Date.now(), tried: Date.now(), scoped }));
      } catch {}
    });
  });
  req.on("timeout", () => req.destroy());
  req.on("error", () => {});
}

if (process.argv.includes("--fetch-usage")) {
  fetchUsage();
  return;
}

let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  let d = {};
  try { d = JSON.parse(input); } catch {}
  process.stdout.write(render(d));
});
