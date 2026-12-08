<div align="center">
<p align="center">
  <img src="inst/resources/images/favicon.svg" width="96" alt="rstatadoc 图标" />
</p>
  <h1>rstatadoc：RStata 风格的 R Markdown 文档模板</h1>
  <p><strong>把一份 R Markdown 编译成一张 macOS 磨砂玻璃风格的网页卡片</strong></p>
  <p>磨砂玻璃 header · 可选封面图 · 离线 KaTeX · Stata 高亮 · 左侧目录 + 右侧图表索引 · 顺手生成三张标题 PNG</p>
  <p><em>Self-contained HTML, native R Markdown output format. DeskDeck 把桌面变成一叠卡片，rstatadoc 把文档变成一张卡片。</em></p>
  <p><strong>简体中文</strong> · <a href="README.en.md">English</a></p>
</div>

<p align="center">
  <img src="https://img.shields.io/badge/R-R%20package-276DC3" alt="R package">
  <img src="https://img.shields.io/badge/rmarkdown-%3E%3D%201.17-5B85C6" alt="rmarkdown >= 1.17">
  <img src="https://img.shields.io/badge/Pandoc-%3E%3D%201.12.3-8B5CF6" alt="Pandoc >= 1.12.3">
  <img src="https://img.shields.io/badge/HTML-self--contained-30D158" alt="self-contained HTML">
  <img src="https://img.shields.io/badge/License-Apache%202.0-8B5CF6" alt="Apache 2.0">
</p>

<p align="center">
  <img src="inst/resources/images/header-cover.svg" width="100%" alt="rstatadoc：磨砂玻璃标题区与抽象网络封面图">
</p>

rstatadoc 是一个 R Markdown HTML 输出格式：不引入新的写作语法，只把 `rmarkdown::html_document()` 换成 `rstatadoc::html_doc()`，就得到一份可以直接发出去的网页——顶部是 macOS 风格的磨砂玻璃 header，右侧可选封面图，正文是圆角卡片；左侧目录、右侧图表索引、离线公式、Stata 代码高亮、代码块/表格的复制与下载按钮都已就位。所有字体、图片、公式脚本默认内嵌在单个 HTML 里。

<p align="center">
  <img src="docs/screenshots/01-overview.png" width="900" alt="rstatadoc 效果预览：磨砂玻璃标题区、左侧目录与右侧图表索引">
</p>

<p align="center">
  <img src="docs/screenshots/02-code-highlight.png" width="900" alt="rstatadoc 效果预览：Stata 代码高亮与代码块按钮">
</p>

- 原生 R Markdown 输出格式，`html_doc()` / `html_gallery()` 两个入口；兼容 RStudio 模板
- macOS 风格磨砂玻璃 header：随机柔和渐变或自定义渐变、封面图、标题上方小标签、站点图标、RStata 二维码与页脚
- **离线** KaTeX 公式（也可切回 MathJax），Pandoc + 内置 Kate XML 实现 Stata 语法高亮
- 双栏导航：左侧目录（支持筛选、平滑滚动、层级控制），右侧图表索引与文档统计
- 代码块带语言徽章与「复制代码 / 下载代码 / PNG / SVG」按钮；表格可下载 CSV；图片点击放大预览
- 每次编译额外生成 `titlepic.png`（RStata 白底标题图）、`wechat_titlepic.png`（2.35:1）与 `duanshu_titlepic.png`（16:9），直接可用于公众号、课程或 slides

## 名字从哪来

**rstatadoc = RStata + doc。**

- **RStata**：微信公众号与 tidyfriday.cn 的署名出处。作者、页脚、二维码、favicon 是模板的默认身份，不想用可以逐项关掉。
- **doc**：它只做一件事——把 R Markdown 变成一份能直接发出去的 HTML 文档。不是博客系统，不是幻灯片框架，也不要求你学新语法。
- 如果你用过 DeskDeck：那边是桌面上的一叠卡片，这边是文档里的一张卡片——打开 HTML，版式、导航、封面都在里面。

## 它都做了什么

### 磨砂玻璃 header 与封面图

标题区是半透明玻璃卡片 + 柔和渐变背景，右上角放封面图。渐变默认每次编译随机生成（`banner: random`），并且 HTML 标题区和自动生成的两张分享封面**共享同一组颜色**。

<p align="center">
  <img src="inst/resources/images/header-cover.svg" width="680" alt="封面图示例">
</p>

- 封面图：`header_image: embedded` 用内置的抽象网络图；本地路径（相对 Rmd 或绝对路径）自动转成 data URI 内嵌；URL / `data:` URI 原样使用；`header_image: false` 隐藏图片，只留玻璃标题区
- 封面文字：`header_image_caption` 图注、`header_image_alt` 替代文本、`header_kicker` 标题上方小标签（默认 `RStata · Document`）
- 封面上那段介绍默认从 Rmd 正文第一段散文自动提取（最长 150 字），也可用 YAML 顶层 `cover_intro` 指定
- `banner` 可填固定 CSS 渐变、颜色向量（自动拼成线性渐变）、`NULL`（用内置玻璃壁纸）或 `FALSE`（不注入变量）
- 站点图标默认内嵌 RStata `favicon.svg`；`favicon: false` 关闭

### 双栏导航与文档统计 

宽屏（默认 ≥ 1480 px）时目录固定在左、图表索引固定在右，窄屏可展开。目录支持标题筛选、平滑滚动、最深层级控制；图表索引自动收集带 caption 的表格和图片。

- `docnav_toc` / `docnav_media` 分别开关两侧面板，`docnav: false` 一次全关
- `docnav_toc_title` / `docnav_media_title` 改面板标题（默认「目录」「图表索引」）
- `docnav_levels` 控制目录深度（1–6），`docnav_min_width` 控制固定布局的断点（最小 960 px）
- `docnav_stats` 显示总字数、预计阅读时间、段落数与字数分布、段落情感变化
- `docnav_qr` 在目录下方显示 RStata 二维码，可用 `docnav_qr_image` / `docnav_qr_text` 换成自己的

### 公式、代码与图表

- `math: katex`（默认）离线渲染，`\(...\)` / `\[...\]` 以及 `$...$` / `$$...$$` 都支持；`math: mathjax` 可切回在线公式
- `highlight` 可选 `rstatadoc-glass`（默认，贴合玻璃卡片）、`xcode`、`github`、`vignette`；Stata 语法由内置的 `stata.xml` 注册到 Pandoc 
- 装了 [StataEngine](https://github.com/r-stata/StataEngine) 后，模板 setup 块会自动注册 `{stata}` 引擎：Stata 代码可执行，结果用 `*>` 前缀紧跟命令，绘图命令的图片自动保存并插在命令下方；未安装时模板照常渲染，静态 `stata` 代码块的高亮不受影响
- 代码块自动识别语言并加徽章，提供复制、下载源码、导出 PNG / SVG 图片（carbon 窗口 + Monokai 配色，浏览器端生成，无需外部服务）
- 表格提供「复制 Markdown / PNG / SVG」按钮（SVG/PNG 由表格 DOM 生成）
- 正文图片按原始宽高比自动设宽：宽高比 > 2 为 100%，< 0.5 为 50%，其余 80%；点击可放大，支持左右按钮、方向键切换与 `Esc` 关闭
- 卡片、徽章、表格、提示框与图注都有配套样式；Markdown 块引用与 `<div class="note">` / `<div class="ok">` 共用同一套卡片外观

### 封面图与打印

渲染时会在输出目录生成三张可直接分享的标题图：

- `titlepic.png`（约 3500×1760，随 `header_image` 裁剪略有变化）：直接移植 `rstatacreator::create_titlepic()` 的 HTML/CSS → Chrome → PDF → PNG 流程，RStata 白底卡片风格，左侧放 `header_image`，右上放文档标题，右侧还有彩色 RStata 学院标识与二维码；卡片底色取自封面图左下角像素
- `wechat_titlepic.png`（2350×1000，原 `cover_2_35_1.png`）：公众号头图
- `duanshu_titlepic.png`（1920×1080，原 `cover_16_9.png`）：短书 / slides 封面

两张分享封面展示标题、header 封面图和开头介绍；标题使用包内自带的文凯 Medium 字体。设 `titlepic: false`（YAML 顶层或输出格式参数）可以跳过 `titlepic.png`。

打印 / 导出 PDF 时自动切到简洁标题块、A4 页边距和页脚页码；打印页右上角原本的封面图换成二维码卡片。`docnav_print_footer` / `docnav_print_text` 控制打印页脚。

## 快速开始

安装：

```r
devtools::install("/path/to/rstatadoc")
# remotes::install_github("r-stata/rstatadoc")
```

在 RStudio 里新建一个 R Markdown：`File → New File → R Markdown → From Template → RStata Document (macOS Glass HTML)`。模板文件的最小骨架：

```yaml
---
title: "案例分析标题"
author: "微信公众号 RStata"
date: "`r Sys.Date()`"
header_kicker: "RStata · Document"
header_image: embedded
header_image_alt: "抽象网络关系图"
output:
  rstatadoc::html_doc:
    math: katex
    highlight: rstatadoc-glass
    banner: random
    docnav: true
    docnav_toc: true
    docnav_media: true
    docnav_qr: true
---
```

也可以不用模板，直接在已有 Rmd 上渲染：

```r
rmarkdown::render("report.Rmd", output_format = rstatadoc::html_doc())
# html_gallery() 是 html_doc() 的向后兼容别名
```

`html_doc()` 的 `...` 会原样传给 `rmarkdown::html_document()`，所以 `self_contained = FALSE`、`fig_retina`、`keep_md` 等参数照常用。

## 配置速查

| 想做什么 | 怎么写 |
| --- | --- |
| 换封面图 | YAML 顶层 `header_image: "images/cover.png"`；隐藏用 `header_image: false` |
| 改渐变底色 | `banner: random`（每次随机）/ 固定渐变 / 颜色向量 / `false` |
| 改封面上的介绍文字 | YAML 顶层 `cover_intro: "..."`；不填自动取正文第一段 |
| 不生成白底标题图 | `titlepic: false`（YAML 顶层或 `html_doc()` 参数） |
| 改目录 / 图表索引标题 | `docnav_toc_title` / `docnav_media_title` |
| 关掉二维码或统计 | `docnav_qr: false` / `docnav_stats: false` |
| 换公式引擎 | `math: mathjax`（默认 `katex`，离线） |
| 换代码高亮配色 | `highlight: xcode` / `github` / `vignette` |
| 加自己的样式 | `css: "extra.css"`，在主题样式之后合并 |
| 拆分资源文件 | `self_contained: false`（默认全部内嵌为单文件） |
| 保留中间 Markdown | `keep_md: true` |

## 输出文件

以 `report.Rmd` 为例，渲染后输出目录里会有：

| 文件 | 说明 |
| --- | --- |
| `report.html` | 自包含网页：字体、图片、KaTeX 脚本、CSS / JS 全部内嵌，单文件即可分发 |
| `titlepic.png` | 约 3500×1760 白底卡片标题图（header_image + 标题 + 二维码），可用 `titlepic: false` 关闭；需 Chrome 与 `pagedown` / `pdftools` |
| `wechat_titlepic.png` | 2350×1000 封面，适合公众号头图 |
| `duanshu_titlepic.png` | 1920×1080 封面，适合短书 / slides / 视频封面 |

另外每次编译会把包内自带的 `rstata.png`（公众号二维码海报）和 `版权声明.pdf` 复制到 Rmd 所在文件夹；已存在的同名文件不会被覆盖。

设置 `keep_md: true` 会额外保留中间 `.md`。`self_contained: false` 时资源改为同目录的独立文件，不会内嵌。

## 实现要点

<details>
<summary>点开看代码结构</summary>

- `R/html_doc.R` — `html_doc()` 输出格式与全部内部 helper：随机渐变、封面图绘制、base64 URI、Lua filter（用文件传递超长 data URI，绕开 `ARG_MAX` 与 YAML 解析）、`docnav` 配置注入
- `inst/rmarkdown/templates/html_doc/` — RStudio 模板定义与示例骨架 `skeleton.Rmd`
- `inst/resources/css/` — `doc.css` 主题、`docnav.css` 导航、`doc-override.css` 覆盖、四种 highlight 配色、离线 `katex.min.css`
- `inst/resources/js/` — `docnav.js`（目录 / 索引 / 统计）、`block-tools.js`（语言徽章 / 代码下载 / 图片自适应）、`code-image.js`（carbon + Monokai 代码图）、`table-image.js`（表格导出）、`lightbox.js`（图片放大），以及离线 KaTeX 两个脚本
- `inst/resources/fonts/` — 文凯 Medium / Regular（封面与水印）、FiraCode、Cascadia Code、Open Sans 与 KaTeX 字体
- `inst/resources/images/` — `header-cover.svg`、`rstata-qrcode1.png`、`rstata.png`（二维码海报）、`favicon.svg`
- `inst/resources/docs/` — `版权声明.pdf`（编译时复制到 Rmd 目录）
- `inst/resources/xml/stata.xml` — Pandoc 的 Stata 语法定义（`--syntax-definition=`）
- `inst/resources/templates/doc.html` — Pandoc HTML 模板，只加 header wrapper 与 RStata 页脚

</details>

## 已知限制

- 自包含模式把字体、KaTeX 和图片全部内嵌，HTML 体积会偏大；需要拆分时设 `self_contained: false`
- 两张分享封面 PNG 由 R 基础图形设备绘制，中文标题依赖 `sysfonts` + `showtext`（包内已带文凯字体）；这两个可选包缺失时回退到 sans 字体
- `titlepic.png` 需要本机 Chrome 及 `pagedown` / `pdftools` / `knitr` / `magick`；缺失时只跳过这一张图，不影响 HTML 与另两张封面
- `math: katex` 与 `math: mathjax` 二选一；KaTeX 离线，MathJax 需要联网加载脚本
- 导航面板、代码图片按钮、图片灯箱依赖 JavaScript；禁用 JS 时文档退化为静态 HTML
- `docnav_min_width` 会被夹取到不小于 960 px

## 致谢

- 视觉灵感：macOS 的磨砂玻璃与桌面小组件、卡片式排版
- 开发：微信公众号 **RStata**

Apache License 2.0
