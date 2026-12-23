// CPU 사용률(0.5초 표본)과 메모리 사용률을 JSON 한 줄로 출력
const os = require("os");
const snap = () => os.cpus().reduce((a, c) => {
  const t = c.times;
  a.idle += t.idle;
  a.total += t.user + t.nice + t.sys + t.idle + t.irq;
  return a;
}, { idle: 0, total: 0 });
const a = snap();
setTimeout(() => {
  const b = snap();
  const cpu = 100 * (1 - (b.idle - a.idle) / Math.max(1, b.total - a.total));
  const mem = 100 * (1 - os.freemem() / os.totalmem());
  process.stdout.write(JSON.stringify({ cpu: Math.round(cpu), mem: Math.round(mem) }));
}, 500);
