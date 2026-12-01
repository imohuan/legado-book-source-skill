# 书源字段与规则速查

## 手机调试页七个标签

| 标签 | 对应 JSON | 关键字段 |
|---|---|---|
| 基础 | 顶层 | 源域名 bookSourceUrl、源名称、源分组、源注释、链接验证 bookUrlPattern、请求头 header |
| 搜索 | ruleSearch | 搜索地址 searchUrl、校验文字 checkKeyWord、列表、书名、作者、分类、字数、最新章节、简介、封面、详情地址 |
| 发现 | ruleExplore | 发现地址 exploreUrl + 同一套列表字段 |
| 详情 | ruleBookInfo | 书名、作者、分类、字数、最新章节、简介、封面、目录地址 tocUrl |
| 目录 | ruleToc | 列表、章节名称、章节地址、下一页 nextTocUrl |
| 正文 | ruleContent | 正文 content、标题、下一页、webJs、资源正则、替换规则、图片样式 |
| 其他 | 杂项 | 搜索权重、排序编号、并发率、js 库 |

只有「搜索」里的列表规则和书名、详情地址是必填；详情/目录/正文都必须至少有一个列表规则和一个内容规则，否则断链。

## 顶层必填

```json
{
  "bookSourceUrl": "网站主页（唯一标识，重复会覆盖）",
  "bookSourceName": "网站名",
  "bookSourceType": 0,
  "enabled": true,
  "enabledExplore": false,
  "searchUrl": "…",
  "ruleSearch": {},
  "ruleBookInfo": {},
  "ruleToc": {},
  "ruleContent": {}
}
```

`bookSourceType`：0 文本，1 音频，2 图片，3 文件。
`enabledCookieJar`：需要登录态时才开，开了必须配 `loginUrl`。

## 请求头

```json
"header": "{\"User-Agent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36\"}"
```

UA 一定要完整，截断的 UA 容易被反爬拦。
注意 header 是一个「JSON 字符串」，不是对象，里面要转义引号。

## 搜索地址的几种写法

```
GET  ：https://站点/search?q={{key}}&page={{page}}
POST ：https://站点/search,{\"method\":\"POST\",\"body\":\"kw={{key}}&page={{page}}\"}
GBK  ：https://站点/search?q={{key}},{\"charset\":\"gbk\"}
接口 ：https://站点/api/v1/search?q={{key}}&page={{page}}
```

POST、charset 都用「网址后面跟一个逗号 + JSON 选项」的方式写，不是 `;post=`。

## 选择器动作

| 动作 | 用途 |
|---|---|
| `@text` | 文本 |
| `@html` | 内部 HTML |
| `@textNodes` | 纯文本节点，去标签最干净 |
| `@href` | 链接 |
| `@src` | 图片 |
| `@data-xxx` | 任意属性 |

后处理：

```
规则##正则            删除匹配内容，例：@text##作者：
规则##正则##替换      替换成别的内容
规则##正则##g         全部替换
规则&&规则            多个结果拼接
规则<js>…result…</js> 拿上一步结果做 JS 处理
```

伪类（手机实测可用）：

| 写法 | 含义 | 注意 |
|---|---|---|
| `:eq(n)` | 同层第 n 个，从 0 开始 | 可靠 |
| `:has(sel)` | 包含某子节点 | 可靠，适合替代哈希类名 |
| `:contains(字)` | 包含文字 | 会命中最外层祖先，容易把整页带出来 |
| `:first-child` / `:nth-child(n)` | 位置 | 可靠 |

`:visible` / `:hidden` 这类跟渲染有关的不要用，App 里没有浏览器渲染。

## JS 常用对象

| 对象 | 作用 |
|---|---|
| `result` | 上一步规则的结果（字符串） |
| `baseUrl` | 当前页面地址 |
| `java.ajax(url)` | 发请求拿文本 |
| `java.ajax(url, {headers})` | 带请求头发请求 |
| `java.base64Encode / Decode` | 编解码 |
| `java.md5Encode / md5Encode16` | 签名 |
| `java.put / java.get` | 跨规则传值 |
| `org.jsoup.Jsoup.parse(result)` | 手工解析 HTML |

JS 只能返回字符串、数字、布尔；**要返回数组必须先返回 JSON 文本**，再用 `$.data[*]`。

## JSONPath

接口返回的 JSON 用 `$.路径`：

```
$.data.items[*]         列表
$.title                 字段
$.data.max_page         嵌套
```

页面 HTML 里嵌的 JSON（比如 Next.js 的 `self.__next_f`）不能直接 JSONPath，要先 `<js>` 抠出 JSON 字符串。

## 目录与正文的常见结构

```json
"ruleToc": {
  "chapterList": "id.list@tag.dd",
  "chapterName": "tag.a@text",
  "chapterUrl": "tag.a@href",
  "nextTocUrl": "text.下一页@href"
}
```

`nextTocUrl` 只在目录分页时才填，没有分页就留空，不要编造。

```json
"ruleContent": {
  "content": "id.content@html",
  "nextContentUrl": "text.下一页@href"
}
```

`nextContentUrl` 是「正文分页」（一章拆几页），不是下一章。

## 校验文字 checkKeyWord

填搜索页上一定出现的一句话，比如「搜索结果」。如果网站返回验证码或改版，阅读会提示「校验失败」，比默默 0 结果更好排查。


