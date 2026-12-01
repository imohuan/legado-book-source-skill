---
name: legado-book-source
description: 用「阅读」(Legado) 书源规则把任意小说网站做成书源，并在手机本地调试服务里实测搜索/详情/目录/正文四条链路，通过后把 JSON 存到本地。Use when 用户说「帮我做个书源」「某某网站的书源」「书源规则」「生成书源」「这个站能不能做源」「帮我调这个源」。目标是传统 JSON 书源（book-source.json）。
---

# 阅读书源制作

把「一个网站网址 + 一个关键词」变成「手机里能搜到书、能点开读」的书源。

固定流程：**看真实网页 → 写规则 → 手机调试 → 通过才交付**。
四条链路（搜索 / 详情 / 目录 / 正文）全部拿到内容，才算做完。

## 第一步：先问清楚三件事

1. 目标站点主页（例：`https://www.alicesw.com`）。
2. 用来测试的搜索词（例：`紧缚`）。用户没给就自己挑网站上一个真实存在的词，不要用「测试」「xxx」。
3. 手机调试服务地址。默认 `http://192.168.1.4:1122/vue/index.html#/bookSource`；打不开就问用户手机是否开着 Legado 的 Web 服务。

手机页面的位置：`<手机IP>:1122/vue/index.html#/bookSource`。
手机和电脑必须在同一 Wi-Fi。换 Wi-Fi 后 IP 常变，先访问一次再继续。

## 第二步：用 Chrome 看真实网页

浏览器一律用 Codex 的 Chrome（cua_repl，browser id 通常是 `3`），不用别的工具。

```js
let tab = await cua.getTab("135378440", { browser: "3" });
await tab.playwright.waitForLoadState({ state: "load" });
await tab.playwright.waitForTimeout(1500);
```

要做的事：

- 打开搜索页，输入关键词，看地址栏。把关键词换成 `{{key}}`，页码换成 `{{page}}`。
- 打开一本书的详情页，看书名、作者、简介、字数、目录在哪里。
- 打开一章正文，看正文在哪。**注意「阅读」App 抓的是网页源码，不执行网页里的 JS。**
- 需要看源码时用终端（`Invoke-WebRequest`）拿原始 HTML，比看渲染后的页面更接近 App 行为。

## 第三步：判断网站类型（决定规则写法）

这一步最容易做错，先判断再动手：

| 现象 | 结论 | 做法 |
|---|---|---|
| 原始 HTML 里能看到书名/正文 | 普通网页 | 用 CSS 选择器 |
| 原始 HTML 只有骨架、内容由 JS 填充 | 前端渲染站 | 找它自己调用的 JSON 接口，用 `java.ajax` + JSONPath |
| 详情页 HTML 里嵌着一大段 JSON | 内嵌数据站 | 可以从这段数据里取，也可以走接口 |

判断方法：终端请求页面，搜书名。搜不到就是前端渲染。

```powershell
$h=(Invoke-WebRequest -Uri 'https://站点/搜索页?q=词' -UseBasicParsing -TimeoutSec 25).Content
'书名出现次数: ' + ([regex]::Matches($h,'书名')).Count
```

前端渲染站不要硬写 CSS。**CSS 规则在阅读里一定会得到 0 条**，这是最常见的返工原因。

### 找接口的办法

- 浏览器里打开页面，看 Network 里的 `/api/` 请求。
- 页面源码里搜 `/api/v1/`。
- 猜常见形式再验证：`/api/v1/search?q=词&page=1`、`/api/v1/books?keyword=词`。

接口能用就直接用，比解析 HTML 稳，也快。

## 第四步：写规则

### 基本字段

```json
{
  "bookSourceUrl": "https://站点主页（必填，唯一标识）",
  "bookSourceName": "网站名",
  "bookSourceGroup": "分组",
  "searchUrl": "https://站点/search?q={{key}}&page={{page}}",
  "header": "{\"User-Agent\":\"普通浏览器完整 UA\"}",
  "ruleSearch": {
    "bookList": "书籍列表节点",
    "name": "书名",
    "author": "作者",
    "bookUrl": "详情页链接",
    "coverUrl": "封面",
    "kind": "分类",
    "wordCount": "字数",
    "intro": "简介",
    "lastChapter": "最新章节"
  },
  "ruleBookInfo": { "name": "", "author": "", "kind": "", "wordCount": "", "intro": "", "coverUrl": "", "lastChapter": "", "tocUrl": "" },
  "ruleToc": { "chapterList": "", "chapterName": "", "chapterUrl": "" },
  "ruleContent": { "content": "" }
}
```

### 选择器语法

| 写法 | 含义 |
|---|---|
| `.book` / `#list` / `article.book-item` | 标准 CSS 选择器 |
| `:eq(n)` | 同层的第 n 个（从 0 开始），例 `main span:eq(3)@text` |
| `:has(子选择器)` | 包含某个子节点，例 `article:has(a[data-chapter-row])` |
| `:contains(文字)` | 文字里包含这几个字 |
| `@text` | 取文字 |
| `@html` | 取内部 HTML（正文常用） |
| `@textNodes` | 取纯文本节点（正文更干净） |
| `@href` / `@src` | 取链接 / 图片地址 |
| `##正则` | 用正则删掉不要的内容，例：`@text##作者：` |
| `&&` | 多个结果拼起来 |
| `<js>…</js>` | 执行 JS，里面的 `result` 是上一步结果 |
| `$.data[*]` | JSONPath，处理接口返回的 JSON |

**2026-12 在手机上逐条实测过**：`:eq()`、`:has()`、`:contains()` 都能用。
不要相信网上「阅读不支持 jQuery 选择器」的说法，那是在说 `:visible`、`:hidden` 这类跟渲染有关的伪类。

`:contains()` 有一个真实陷阱：匹配到的是**包含该文字的最外层节点**，一取就会把整页文字都带出来。
实测 `article div:contains(正文里的一句话)@html` 会命中整个 `article`，结果整章变成了页面全文。
所以 `:contains()` 只用在你确定节点很深、且能配合类名或层级一起限制的时候，日常优先用 `id`、`data-` 属性、`h1` 这种。

### 四个最容易踩的坑（务必按这里写）

1. **哈希类名**。现在很多站是 React/Vue，类名长这样 `page_title__4Sgj6`、`ChapterList_row__yAf4E`，后面那截每次发版都会变。看到下划线加随机串，**不要用**，换标签名或稳定属性：
   ```
   @css:h1@text                          稳定
   @css:.page_title__4Sgj6@text          下次改版就废
   ```
2. **图片和链接是相对地址**。`/api/media/xxx` 要变成完整网址：
   ```
   .book-cover img@src<js>'https://站点'+result</js>
   ```
3. **正文要取对节点**。优先 `article div[data-indent-line]@html` 这种带语义属性的；只有 `@css:.xxx@html` 时，确认这个类名没有哈希。
4. **目录可能被截断**。网页为了快，目录常常只渲染前 10 章。这时浏览页面看到 10 章、书其实有 22 章，必须用接口取全量。

### 前端渲染站的搜索（重要）

搜索页如果原始 HTML 里没有书名，说明骨架是空壳，但有两条路：

- 用站点搜索接口：`https://站点/api/v1/search?q={{key}}&page={{page}}`，然后 `$.data.items[*]`、`$.title`、`$.book_no` 这样取。
- 如果 HTML 里其实藏着完整内容（有的站会把数据塞在隐藏 div 或 `self.__next_f` 里），可以先确认再决定。

接口返回的字段名要自己核对一遍，别照抄。取详情链接常用：`<js>'https://站点/books/'+result.book_no</js>`。

### 目录取全量的写法（实测通过）

很多站的详情页 HTML 里带 `bookId`，可以直接拿它调接口：

```
<js>var i=result.indexOf('bookId');var s=result.substring(i+6);var d='';for(var k=0;k<s.length;k++){var c=s.charAt(k);if(c>='0'&&c<='9'){d+=c}else if(d!==''){break}}java.ajax('https://站点/api/v1/books/'+d+'/chapters')</js>$.data[*]
```

章节名 `$.display_title`，章节地址 `<js>'/read/'+result.chapter_no</js>`。

注意：JS 只能返回**字符串**，返回数组/数字会报 `Double cannot be cast to List`。所以先返回 JSON 文本，再交给 `$.data[*]` 解析，不要直接 `return` 数组。

## 第五步：在手机里实测（必须做）

细节字段对照看 `references/fields.md`；实测样例看 `references/verified-example.md`；报错对照看 `references/troubleshooting.md`。

打开 `http://<手机IP>:1122/vue/index.html#/bookSource`，用 Chrome 填表。

### 安全规则（务必遵守）

- **先备份**。进页面前先拉一次书源列表存到本地，测试完恢复原样，别把用户几百个源弄乱。
  ```powershell
  node "<skill-dir>/scripts/backup-sources.mjs" http://192.168.1.4:1122 .\backup.json
  node "<skill-dir>/scripts/restore-sources.mjs" http://192.168.1.4:1122 .\backup.json
  ```
  恢复脚本会逐字段比对，输出「差异: 无」才算恢复干净。
- **用临时分组和明显名字**，例如分组写「临时测试」，名字加「(临时)」。不要覆盖用户已有的同名源。
- 测完把测试源删掉，恢复备份，并核对数量没变。
- 不要往源里写账号、Cookie、Token。

### 填表技巧

页面字段很多，同类字段会重复出现（搜索/发现/详情/目录/正文都有「书名规则」）。**按占位文字定位，不要按顺序猜**：

```js
await tabLocal.playwright.locator('textarea[placeholder^="选择节点书名 (规则结果为String)"]').fill("h1@text");
```

填写前先点对应的标签：基础 / 搜索 / 发现 / 详情 / 目录 / 正文 / 其他。

### 调试与读数

输入搜索词（右上「调试源」里的输入框），点 **⇏调试源**，等 10～20 秒，读日志：

```js
await tabLocal.playwright.locator("#debug-key").fill("紧缚");
await tabLocal.playwright.getByRole("button", { name: "⇏调试源" }).click();
await tabLocal.playwright.waitForTimeout(15000);
const log = await tabLocal.playwright.evaluate(() => document.getElementById("debug-text").value);
```

### 日志怎么读（对照表）

| 日志 | 含义 | 怎么办 |
|---|---|---|
| `获取成功` | 请求到了页面 | 继续看下面 |
| `列表大小:0` | 列表规则没命中 | 选择器错，或这站是前端渲染，要换接口 |
| `列表大小:N` 但书名空 | 列表对了，字段规则错 | 改字段选择器 |
| `目录列表为空` | 目录规则错，或目录在别的页面 | 检查 tocUrl，或改用接口 |
| `TocEmptyException` | 同上 | 同上 |
| `Double cannot be cast to List` | JS 返回了数字 | 改成返回 JSON 字符串再 JSONPath |
| `无法读取 null 的属性 "1"` | 正则没匹配到 | `match()` 前先判断，或换更宽的正则 |
| `获取正文内容` 下面有文字 | 成功 | 可以交付 |

### 判定标准

只有当下面四条**同时在日志里出现真实内容**，才算通过：

1. 搜索页拿到书籍列表，书名、作者正确；
2. 详情页书名、作者、简介、字数都有值；
3. 目录拿到的章节数**等于全书真实章节数**（去书页对一下总数，别少章）；
4. 正文有几千字以上的实际内容。

然后用**第二个关键词**再跑一遍，确认不是只对一本书成立。

## 第六步：保存到本地

通过后点 **✓保存源**，然后导出 JSON，存到工作目录：

建议路径：`<工作目录>/outputs/<站点名>/book-source.json`，同时留一份 `NOTES.md` 记录站点特征和踩过的坑。

导出的 JSON 可能带用户的旧字段（发现页、自定义顺序等），交付前清理：

- 保留必要字段，去掉别人的名字、旧分组、失效的发现页。
- 顶部是数组：`[ { … } ]`，阅读导入要数组。
- 用 Node 的 `JSON.parse` 校验一遍格式。

最后把手机恢复成测试前的样子，告诉用户新的书源文件在哪。

## 常见失败与修复

| 现象 | 根因 | 修复 |
|---|---|---|
| 搜索 0 本，但浏览器能看到 | 页面是 JS 渲染，CSS 拿到空骨架 | 改成接口 JSONPath |
| 搜索有结果，详情全空 | 详情页选择器用了哈希类名 | 换 `h1`、`a[title^=]` 等稳定选择器 |
| 目录只有 10 章 | 网页懒加载截断 | 用接口取全量 |
| 目录 22 章但名字都相同 | JSONPath 用错层级 | 检查 `$.data[*]` 和字段名 |
| 封面打不开 | 相对地址 | 拼上站点域名 |
| 正文只有一句 | 选择器太窄 | 用 `article` + `data-` 属性，或 `@html` |
| 改完规则还是旧结果 | 页面缓存 | 重新点调试、刷新页面再试 |
| 手机页面打不开 | IP 变了或服务关了 | 让用户重开 Web 服务，问新 IP |
| 调试日志空白 | 还没保存源就点了调试 | 先点保存，再调试 |

## 交付检查清单

- [ ] 四条链路都拿到真实内容
- [ ] 换第二个关键词也能用
- [ ] 目录章节数与书页一致
- [ ] JSON 是数组格式、能被解析
- [ ] 没有哈希类名残留
- [ ] 手机书源数量恢复到测试前
- [ ] 文件已保存到本地并告知路径

## 参考过的东西

技能仓库：`https://github.com/imohuan/legado-book-source-skill`（安装：`npx skills add imohuan/legado-book-source-skill --skill legado-book-source`）。更新这个技能时，本地和仓库两处都要改。

- 语雀《破冰的源教程》：规则写法的来源，讲了 `{{key}}`、`{{page}}`、`@css:`、`tag.a@text`、`##正则` 这些基本写法。
- GitHub `Narylr350/book-source-creator-skill`：思路很好（先观察再写规则、失败要定位根因），但它的 Kotlin 校验器要装 JDK，本机没有。它的 `official-rule-pack.json` 里有一条「禁用 `:has()` `:eq()` `:contains()`」的说法，**在手机实测是错的**，这几个都能用。照抄这条会把本来能用的选择器全废掉。
- 手机 Legado Web 调试页：最终判定只看它。别的工具说通过都不算。


