// herdr 테마 제거 스크립트 (Windows / macOS)
// 사용:  node uninstall.mjs <테마>     레이아웃, 테마, mod 제거 (기본 main 레이아웃으로 돌아감)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const kit = path.dirname(fileURLToPath(import.meta.url));
const themes = fs.readdirSync(path.join(kit, "themes"));
const words = process.argv.slice(2).join(" ").toLowerCase().split(/\s+/);
const theme = themes.find((name) => words.includes(name));
if (!theme) {
  console.log(`제거할 테마 이름을 적어 주세요: ${themes.join(", ")}`);
  process.exit(1);
}
const src = path.join(kit, "themes", theme);
const herdr = process.env.HERDR_APP_HOME || path.join(os.homedir(), ".config", "herdr-app");
spawnSync("herdr-app", ["do", "layout.switch", "--name", "main"], { stdio: "ignore" });

const items = ["layouts", "themes", "mods"].flatMap((dir) => fs.readdirSync(path.join(src, dir)).map((name) => `${dir}/${name}`));
for (const rel of items) {
  const target = path.join(herdr, rel);
  if (!fs.existsSync(target)) continue;
  fs.rmSync(target, { recursive: true, force: true });
  console.log(`  제거: ${rel}`);
}
console.log("제거를 마쳤습니다.");
