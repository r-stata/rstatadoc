<div align="center">
<p align="center">
  <img src="inst/resources/images/favicon.svg" width="96" alt="rstatadoc icon" />
</p>
  <h1>rstatadoc — an RStata-style R Markdown template</h1>
  <p><strong>Turn an R Markdown document into a macOS frosted-glass web card</strong></p>
  <p>Frosted-glass header · optional cover image · offline KaTeX · Stata highlighting · outline + figure/table index · three share-ready title images generated for free</p>
  <p><em>Self-contained HTML, native R Markdown output format. DeskDeck turns your desktop into a deck of cards; rstatadoc turns a document into one card.</em></p>
  <p><a href="README.md">简体中文</a> · <strong>English</strong></p>
</div>

<p align="center">
  <img src="https://img.shields.io/badge/R-R%20package-276DC3" alt="R package">
  <img src="https://img.shields.io/badge/rmarkdown-%3E%3D%201.17-5B85C6" alt="rmarkdown >= 1.17">
  <img src="https://img.shields.io/badge/Pandoc-%3E%3D%201.12.3-8B5CF6" alt="Pandoc >= 1.12.3">
  <img src="https://img.shields.io/badge/HTML-self--contained-30D158" alt="self-contained HTML">
  <img src="https://img.shields.io/badge/License-Apache%202.0-8B5CF6" alt="Apache 2.0">
</p>

<p align="center">
  <img src="inst/resources/images/header-cover.svg" width="100%" alt="rstatadoc: frosted-glass header and abstract network cover art">
</p>

rstatadoc is an R Markdown HTML output format. It asks you to learn no new syntax — just swap `rmarkdown::html_document()` for `rstatadoc::html_doc()` and you get a page ready to publish: a macOS-style frosted-glass header with an optional cover image, rounded content cards, an outline on the left and a figure/table index on the right, offline math, Stata syntax highlighting, and copy/download buttons on code blocks and tables. Fonts, images and math scripts are embedded into a single HTML file by default.

<p align="center">
  <img src="docs/screenshots/01-overview.png" width="900" alt="rstatadoc preview: frosted-glass header, outline and figure/table index">
</p>

<p align="center">
  <img src="docs/screenshots/02-code-highlight.png" width="900" alt="rstatadoc preview: Stata syntax highlighting and code-block buttons">
</p>

- Native R Markdown output format with two entry points, `html_doc()` and `html_gallery()`, plus an RStudio template
- macOS-style frosted-glass header: a random soft gradient or your own, a cover image, a kicker above the title, a favicon, RStata QR code and footer
- **Offline** KaTeX math (MathJax optional), and Stata highlighting via Pandoc with a bundled Kate XML definition
- Two-column navigation: a filterable outline with smooth scrolling and depth control, plus a figure/table index and document statistics
- Language badges and copy / download / PNG / SVG buttons on code blocks; CSV download on tables; click-to-zoom on images
- Every render also writes `titlepic.png` (white-card RStata title image), `wechat_titlepic.png` (2.35:1) and `duanshu_titlepic.png` (16:9), ready for a blog post or a slide deck

## Where the name comes from

**rstatadoc = RStata + doc.**

- **RStata**: the WeChat account and tidyfriday.cn behind the branding. The author line, footer, QR code and favicon are the template's default identity, and every one of them can be turned off.
- **doc**: it does one thing — turn R Markdown into an HTML document you can send out. Not a blog engine, not a slide framework, and no new syntax to learn.
- If you know DeskDeck: that is a deck of cards on the desktop; this is one card in your document — open the HTML and the layout, navigation and covers are all inside.

## What it does

### Frosted-glass header and cover image

The header is a translucent glass card on a soft gradient, with a cover image on the right. By default the gradient is regenerated on every render (`banner: random`) and the HTML header **shares the exact same colours** with the two generated share covers.

<p align="center">
  <img src="inst/resources/images/header-cover.svg" width="680" alt="Example cover image">
</p>

- Cover image: `header_image: embedded` uses the bundled abstract network art; a local path (relative to the Rmd or absolute) is inlined as a data URI; URLs and `data:` URIs are used as-is; `header_image: false` hides the image and keeps the glass header
- Cover text: `header_image_caption` for the caption, `header_image_alt` for alternative text, `header_kicker` for the label above the title (default `RStata · Document`)
- The intro on the covers is extracted from the first prose paragraph of the Rmd (up to 150 characters), or set explicitly with the top-level YAML key `cover_intro`
- `banner` accepts a fixed CSS gradient, a vector of colours (assembled into a linear gradient), `NULL` (bundled glass wallpaper) or `FALSE` (no injected variable)
- The favicon defaults to the bundled RStata `favicon.svg`; `favicon: false` disables it

### Two-column navigation and document statistics

On wide screens (1480 px by default) the outline is pinned on the left and the figure/table index on the right; narrow screens can expand both. The outline supports heading filtering, smooth scrolling and a depth limit; the figure/table index collects every captioned table and figure automatically.

- `docnav_toc` / `docnav_media` toggle the two panels individually; `docnav: false` turns both off
- `docnav_toc_title` / `docnav_media_title` rename them (default "目录" / "图表索引")
- `docnav_levels` sets outline depth (1–6); `docnav_min_width` sets the pinning breakpoint (minimum 960 px)
- `docnav_stats` shows word count, estimated reading time, paragraph count, a word-count distribution and paragraph sentiment changes
- `docnav_qr` shows the RStata QR code below the outline; use `docnav_qr_image` / `docnav_qr_text` to supply your own

### Math, code and figures

- `math: katex` (default) renders offline; `\(...\)` / `\[...\]` and `$...$` / `$$...$$` all work; `math: mathjax` switches back to the online engine
- `highlight` chooses `rstatadoc-glass` (default, matched to the glass cards), `xcode`, `github` or `vignette`; Stata grammar is registered with Pandoc via the bundled `stata.xml`
- When [StataEngine](https://github.com/r-stata/StataEngine) is installed, the template's setup chunk registers the `{stata}` engine automatically: Stata code runs, results are prefixed with `*>` right under each command, and figures are saved and inserted below their commands; without it the template still renders and static `stata` blocks keep their highlighting
- Code blocks get a language badge plus copy, source download and PNG / SVG export (carbon window + Monokai palette, generated in the browser with no external service)
- Tables get "copy Markdown / PNG / SVG" buttons generated from the table DOM
- Body images are sized by aspect ratio: 100% above 2:1, 50% below 0.5:1, 80% otherwise; click to zoom, with arrow buttons, keyboard arrows and `Esc` to close
- Cards, badges, tables, callouts and figure captions share one visual language; Markdown block quotes and `<div class="note">` / `<div class="ok">` use the same card styles

### Cover images and print

Each render writes three share-ready images into the output directory:

- `titlepic.png` (about 3500×1760, depending on the cropped `header_image`): a direct port of `rstatacreator::create_titlepic()`'s HTML/CSS → Chrome → PDF → PNG pipeline, with `header_image` on the left, the document title on the top right, a coloured RStata wordmark and the QR code; the card background is sampled from the cover image's bottom-left pixel
- `wechat_titlepic.png` (2350×1000, formerly `cover_2_35_1.png`): article header
- `duanshu_titlepic.png` (1920×1080, formerly `cover_16_9.png`): course / slide cover

The two share covers show the title, header image and opening paragraph, using the bundled LXGW WenKai Medium font. Set `titlepic: false` (YAML or format argument) to skip `titlepic.png`.

When printing or exporting to PDF the page switches to a compact title block, A4 margins and a numbered footer; the header image in print is replaced by a QR card. `docnav_print_footer` / `docnav_print_text` control the printed footer.

## Quick start

Install from local sources, or replace `USER` with your GitHub username:

```r
devtools::install("/path/to/rstatadoc")
# remotes::install_github("USER/rstatadoc")
```

In RStudio: `File → New File → R Markdown → From Template → RStata Document (macOS Glass HTML)`. A minimal skeleton:

```yaml
---
title: "A Case Study"
author: "WeChat: RStata"
date: "`r Sys.Date()`"
header_kicker: "RStata · Document"
header_image: embedded
header_image_alt: "Abstract network diagram"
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

Or render an existing Rmd without the template:

```r
rmarkdown::render("report.Rmd", output_format = rstatadoc::html_doc())
# html_gallery() is a backwards-compatible alias of html_doc()
```

`...` in `html_doc()` is forwarded to `rmarkdown::html_document()`, so `self_contained = FALSE`, `fig_retina`, `keep_md` and friends work as usual.

## Configuration cheat sheet

| What you want | How to do it |
| --- | --- |
| Change the cover image | Top-level YAML `header_image: "images/cover.png"`; hide it with `header_image: false` |
| Change the gradient | `banner: random` / a fixed gradient / a colour vector / `false` |
| Change the cover intro text | Top-level YAML `cover_intro: "..."`; otherwise the first prose paragraph is used |
| Rename the panels | `docnav_toc_title` / `docnav_media_title` |
| Hide the QR code or statistics | `docnav_qr: false` / `docnav_stats: false` |
| Switch the math engine | `math: mathjax` (default `katex`, offline) |
| Change the highlight palette | `highlight: xcode` / `github` / `vignette` |
| Add your own CSS | `css: "extra.css"`, merged after the theme |
| Split out resource files | `self_contained: false` (everything is inlined by default) |
| Keep the intermediate Markdown | `keep_md: true` |

## Output files

Rendering `report.Rmd` produces:

| File | Description |
| --- | --- |
| `report.html` | Self-contained page: fonts, images, KaTeX scripts, CSS and JS all inlined — one file to share |
| `titlepic.png` | about 3500×1760 white-card title image (`header_image` + title + QR code); disable with `titlepic: false`; needs Chrome plus `pagedown` / `pdftools` |
| `wechat_titlepic.png` | 2350×1000 cover, sized for article headers |
| `duanshu_titlepic.png` | 1920×1080 cover, sized for slides / video thumbnails |

Each render also copies the bundled `rstata.png` (QR poster) and `版权声明.pdf` into the Rmd's directory; existing files are never overwritten.

`keep_md: true` additionally keeps the intermediate `.md`. With `self_contained: false`, resources are written as separate files next to the HTML instead of being inlined.

## Implementation notes

<details>
<summary>Code structure</summary>

- `R/html_doc.R` — the `html_doc()` output format and all internal helpers: random gradients, cover rendering, base64 URIs, a Lua filter that passes oversized data URIs through files (avoiding `ARG_MAX` and YAML mangling), and `docnav` config injection
- `inst/rmarkdown/templates/html_doc/` — the RStudio template definition and example skeleton `skeleton.Rmd`
- `inst/resources/css/` — `doc.css` theme, `docnav.css`, `doc-override.css`, four highlight palettes and offline `katex.min.css`
- `inst/resources/js/` — `docnav.js` (outline / index / stats), `block-tools.js` (language badges / code download / image sizing), `code-image.js` (carbon + Monokai code images), `table-image.js` (table export), `lightbox.js` (image zoom), plus the two offline KaTeX scripts
- `inst/resources/fonts/` — LXGW WenKai Medium / Regular (covers and watermark), FiraCode, Cascadia Code, Open Sans and KaTeX fonts
- `inst/resources/images/` — `header-cover.svg`, `rstata-qrcode1.png`, `rstata.png` (QR poster), `favicon.svg`
- `inst/resources/docs/` — `版权声明.pdf` (copied to the Rmd directory on render)
- `inst/resources/xml/stata.xml` — Stata grammar definition for Pandoc (`--syntax-definition=`)
- `inst/resources/templates/doc.html` — Pandoc HTML template that only adds header wrappers and the RStata footer

</details>

## Known limitations

- Self-contained mode inlines fonts, KaTeX and images, so the HTML file is fairly large; set `self_contained: false` to split resources out
- Cover PNGs are drawn with base R graphics; Chinese titles rely on `sysfonts` + `showtext` (the LXGW WenKai font is bundled). Without those optional packages the font falls back to sans
- `math: katex` and `math: mathjax` are mutually exclusive; KaTeX is offline while MathJax needs a network connection
- The navigation panels, code-image buttons and lightbox need JavaScript; with JS disabled the document degrades to static HTML
- `docnav_min_width` is clamped to at least 960 px

## Credits

- Visual inspiration: macOS frosted glass, desktop widgets and card-style layouts
- Built by the WeChat account **RStata**

Apache License 2.0
