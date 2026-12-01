// 用备份覆盖手机书源，并逐字段核对是否完全一致。
//   node restore-sources.mjs http://192.168.1.4:1122 ./backup-20261201.json
import fs from "node:fs";

const base = process.argv[2] || "http://192.168.1.4:1122";
const file = process.argv[3];
if (!file) {
  console.error("缺少备份文件路径");
  process.exit(1);
}
const backup = JSON.parse(fs.readFileSync(file, "utf8"));

const saved = await fetch(base + "/saveBookSources", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(backup),
}).then((r) => r.json());

const now = (await (await fetch(base + "/getBookSources")).json()).data;
const byUrl = new Map(backup.map((s) => [s.bookSourceUrl, s]));
const diffs = [];
for (const s of now) {
  const b = byUrl.get(s.bookSourceUrl);
  if (!b) { diffs.push(["多出来", s.bookSourceName]); continue; }
  for (const k of Object.keys(b)) {
    if (JSON.stringify(b[k]) !== JSON.stringify(s[k])) diffs.push([s.bookSourceName, k]);
  }
}

console.log("保存:", saved.isSuccess, "| 当前:", now.length, "| 备份:", backup.length);
console.log("差异:", diffs.length ? JSON.stringify(diffs) : "无");
if (diffs.length) process.exit(1);


