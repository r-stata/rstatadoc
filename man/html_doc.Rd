\name{html_doc}
\alias{html_doc}
\alias{html_gallery}
\title{R Markdown HTML Output in the RStata Document Style}
\usage{
html_doc(highlight = "rstatadoc-glass", css = NULL, math = c("katex", "mathjax"),
  fig_retina = NULL, keep_md = FALSE, compressed_css = TRUE,
  docnav = TRUE, docnav_toc = TRUE, docnav_media = TRUE,
  docnav_levels = 3, docnav_min_width = 1480,
  docnav_toc_title = "目录", docnav_media_title = "图表索引",
  docnav_filter = TRUE, docnav_smooth = TRUE, docnav_qr = TRUE,
  docnav_qr_text = "欢迎关注微信公众号 RStata", docnav_qr_image = NULL,
  docnav_stats = TRUE,
  banner = "linear-gradient(125deg, #f7b08a 0\%, #f8d3a8 28\%, #b9cff6 62\%, #d9e6ff 100\%)",
  header_image = "embedded", header_image_caption = NULL,
  header_image_alt = "", cover_intro = NULL,
  header_kicker = "RStata · Document",
  docnav_print_footer = TRUE, docnav_print_text = "微信公众号 RStata",
  favicon = "embedded", titlepic = TRUE, ...)
}
\arguments{
  \item{highlight}{Syntax highlight style: \code{rstatadoc-glass} (default), \code{xcode}, \code{github} or \code{vignette}.}
  \item{css}{Additional CSS file merged after the document theme.}
  \item{math}{\code{katex} (default, offline) or \code{mathjax}.}
  \item{fig_retina}{Passed to \code{html_document()}.}
  \item{keep_md}{Keep the intermediate Markdown file.}
  \item{compressed_css}{Reserved for compatibility.}
  \item{docnav}{Add the outline and figure/table panels.}
  \item{docnav_toc, docnav_media}{Show the left outline / right index panel.}
  \item{docnav_levels}{Deepest heading level in the outline (1--6).}
  \item{docnav_min_width}{Window width from which panels are pinned.}
  \item{docnav_toc_title, docnav_media_title}{Panel titles.}
  \item{docnav_filter, docnav_smooth}{Filter box and smooth scrolling.}
  \item{docnav_qr}{Show the embedded RStata QR code.}
  \item{docnav_qr_text}{Caption below the QR code.}
  \item{docnav_qr_image}{Path to a replacement QR code image.}
  \item{docnav_stats}{Show document statistics.}
  \item{banner}{Header backdrop. \code{FALSE} keeps the CSS default.}
  \item{header_image}{Cover image in the header. \code{"embedded"} uses the
  bundled cover; local paths are inlined; URLs and \code{data:} URIs are used
  as-is; \code{FALSE} hides the image. May also be set in YAML front matter.}
  \item{header_image_caption}{Caption under the header cover image.}
  \item{header_image_alt}{Alternative text for the cover image.}
  \item{cover_intro}{Opening paragraph shown on the generated cover images.
  \code{NULL} extracts it from the Rmd source; a top-level \code{cover_intro}
  YAML key overrides it.}
  \item{header_kicker}{Small label above the title.}
  \item{docnav_print_footer}{Add branding/page footer to printed pages.}
  \item{docnav_print_text}{Text in the printed footer.}
  \item{favicon}{Default \code{"embedded"} inlines the bundled RStata \code{favicon.svg}.}
  \item{titlepic}{Generate \code{titlepic.png} on every render: a white-card
  RStata title image built from \code{header_image} and the document title,
  using the \code{create_titlepic()} HTML/Chrome pipeline. Needs Chrome and
  \code{pagedown}/\code{pdftools}. Set \code{FALSE} to skip it; a top-level
  \code{titlepic} YAML key wins.}
  \item{\dots}{Additional arguments passed to \code{html_document()}.}
}
\value{
An R Markdown output format.
}
\description{
Creates a self-contained HTML document with a macOS-inspired frosted-glass
header and an optional 16:9 cover image. Code blocks, figures and tables use
frosted panels; code blocks receive language badges and download buttons and
tables receive CSV download buttons. Rendering also writes
\code{wechat_titlepic.png} (2.35:1), \code{duanshu_titlepic.png} (16:9) and
\code{titlepic.png} into the output directory. The page embeds RStata branding, an outline,
a figure/table index, offline KaTeX math and Stata syntax highlighting.
\code{html_gallery()} is a backwards-compatible alias.
}
\examples{
\dontrun{
rmarkdown::render("report.Rmd", output_format = rstatadoc::html_doc())
}
}
