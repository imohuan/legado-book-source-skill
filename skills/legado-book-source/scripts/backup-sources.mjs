// 备份手机上的全部书源。用法：
//   node backup-sources.mjs http://192.168.1.4:1122 ./backup-20261201.json
import fs from "node:fs";

const base = process.argv[2] || "http://192.168.1.4:1122";
const out = process.argv[3] || "./book-sources-backup.json";

const res = await fetch(base + "/getBookSources");
const json = await res.json();
if (!json.isSuccess) {
  console.error("读取失败：", JSON.stringify(json).slice(0, 300));
  process.exit(1);
}
fs.writeFileSync(out, JSON.stringify(json.data));
console.log("已备份", json.data.length, "个书源 ->", out);


