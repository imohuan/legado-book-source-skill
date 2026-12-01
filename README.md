# 阅读书源制作技能

一个给 Codex / Claude Code 等 AI 助手用的技能：把任意小说网站做成「阅读」(Legado) 书源，并且在手机本地调试服务里真的跑通四条链路（搜索 / 详情 / 目录 / 正文）之后才交付。

[![skills.sh](https://skills.sh/b/imohuan/legado-book-source-skill)](https://skills.sh/imohuan/legado-book-source-skill)

## 这是个什么技能

你只要给一个网站地址和一个搜索词，它会：

1. 用 Chrome 打开真实网页，判断网站是普通网页还是前端渲染。
2. 写规则：优先用稳定选择器，避开会随发版变化的哈希类名。
3. 在手机 Legado 的 Web 调试页逐项填规则、点「调试源」。
4. 四条链路都出现真实内容才算通过，再换第二个关键词复核。
5. 把通过的 book-source.json 存到本地。

它在测试前会先备份手机上的全部书源，测完恢复，并逐字段核对。

## 安装

```bash
npx skills add imohuan/legado-book-source-skill --skill legado-book-source
```

也可以装全部：

```bash
npx skills add imohuan/legado-book-source-skill --all
```

装好后直接说：

```text
帮我给 https://example.com 做个书源，测试词用「xxx」
```

## 需要什么

- 手机上装了「阅读」(Legado)，并开启了 Web 服务（默认 http://手机IP:1122）。
- 手机和电脑在同一个 Wi-Fi。
- 电脑端有 Chrome，供技能自动打开网页分析。

## 仓库结构

```text
skills/legado-book-source/
├── SKILL.md                       主流程
├── references/fields.md           字段与选择器速查
├── references/troubleshooting.md  按日志查错
├── references/verified-example.md 实测通过的完整样例
└── scripts/                       备份 / 恢复手机书源
```

## 已验证

对 alicesw.com 实测通过：「紧缚」「丝袜」两个关键词，搜索 21 本、详情字段齐全、目录 22 章与 378 章完整、正文正常。完整规则见 references/verified-example.md。

## 说明

只用它分析你有权访问的网站。它不绕过登录、验证码、付费墙或版权限制。生成的书源仅供个人阅读使用。

