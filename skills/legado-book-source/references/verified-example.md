# 实测通过的完整例子：爱丽丝书屋

2026-12 实测，四条链路全部通过，两个关键词（紧缚 / 黑丝）都成功，目录完整（22 章 / 378 章）。

站点特征：Next.js 前端渲染。搜索页原始 HTML 里有 21 条书籍节点，但详情页里的类名带随机哈希。

## 书源 JSON

```json
[
  {
    "bookSourceUrl": "https://www.alicesw.com",
    "bookSourceName": "爱丽丝书屋",
    "bookSourceGroup": "小说",
    "bookSourceType": 0,
    "enabled": true,
    "enabledExplore": false,
    "enabledCookieJar": false,
    "bookUrlPattern": "https://www.alicesw.com/books/\\d+",
    "header": "{\"User-Agent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36\"}",
    "searchUrl": "https://www.alicesw.com/search?q={{key}}&sort=favorites&page={{page}}",
    "ruleSearch": {
      "checkKeyWord": "搜索结果",
      "bookList": "@css:article.book-feature",
      "name": "@css:.book-feature__title@text",
      "author": "@css:.book-feature__author@text##作者：",
      "bookUrl": "@css:a.book-feature__link@href",
      "coverUrl": "@css:.book-feature__cover img@src",
      "kind": "@css:.book-list-tags .tag-label__name@text",
      "wordCount": "@css:.book-meta__words@text##[\\s·]",
      "intro": "",
      "lastChapter": ""
    },
    "ruleBookInfo": {
      "name": "h1@text",
      "author": "a[title^='查看 ']@text",
      "kind": "a[title^='查看「']@text",
      "wordCount": "main span:has(svg.lucide-book-open)@text",
      "intro": "[data-detail-block=intro] p@text",
      "coverUrl": ".book-cover img@src<js>'https://www.alicesw.com'+result</js>",
      "lastChapter": "<js>var i=result.indexOf('bookId');var s=result.substring(i+6);var d='';for(var k=0;k<s.length;k++){var c=s.charAt(k);if(c>='0'&&c<='9'){d+=c}else if(d!==''){break}}var o=JSON.parse(java.ajax('https://www.alicesw.com/api/v1/books/'+d+'/chapters'));o.data[o.data.length-1].display_title</js>",
      "tocUrl": ""
    },
    "ruleToc": {
      "chapterList": "<js>var i=result.indexOf('bookId');var s=result.substring(i+6);var d='';for(var k=0;k<s.length;k++){var c=s.charAt(k);if(c>='0'&&c<='9'){d+=c}else if(d!==''){break}}java.ajax('https://www.alicesw.com/api/v1/books/'+d+'/chapters')</js>$.data[*]",
      "chapterName": "$.display_title",
      "chapterUrl": "<js>'/read/'+result.chapter_no</js>",
      "nextTocUrl": ""
    },
    "ruleContent": {
      "content": "article div[data-indent-line]@html"
    }
  }
]
```

## 为什么这样写

1. **搜索用网页 CSS**：这个站的搜索页原始 HTML 里就有 21 个 `article.book-feature`，虽然是 Next.js，但服务端把首屏渲染出来了。所以不需要接口。
2. **详情不用带哈希的类名**：`page_title__4Sgj6`、`page_summary__rvrcK` 这类的后缀会变。改用 `h1`、`a[title^='查看 ']`、`[data-detail-block=intro]`、`main span:has(svg.lucide-book-open)`。
3. **目录走接口**：网页只渲染前 10 章（「展开全部」要点一下才出全），App 不会点。详情页 HTML 里有 `\"bookId\":49600`，用它调 `/api/v1/books/{id}/chapters` 一次拿全。
4. **章节链接是相对地址**：`book_no` 就是章节号，拼 `/read/` + 它。
5. **正文用语义属性**：`article div[data-indent-line]@html`，不依赖任何哈希类名。

## 调试日志的实际样子

```
┌获取书籍列表
└列表大小:21
┌获取书名
└纯阳欲仙录
┌获取目录列表
└列表大小:22
└目录列表解析完成
┌获取正文内容
└（几万字正文）
```

## 踩过的坑

| 坑 | 表现 | 解法 |
|---|---|---|
| 直接照抄旧源的 CSS | `列表大小:0` | 旧规则是给老版页面写的，页面已改版 |
| 详情用 `page_title__4Sgj6` | 当期能跑，改版就空 | 换 `h1@text` |
| 目录用网页节点 | 只拿到 10 章 | 走接口 |
| JS 直接返回数组/数字 | `Double cannot be cast to List` | 返回 JSON 字符串 + `$.data[*]` |
| 用 `match(/bookId\":(\d+)/)` 抠 id | `无法读取 null 的属性 "1"` | 改用 `indexOf` + 逐字符读数字 |
| 封面相对地址 | 封面空白 | `<js>'https://站点'+result</js>` |
| 先点调试没保存 | 日志空白 | 先「✓保存源」 |


