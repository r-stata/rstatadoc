#' R Markdown HTML output in the RStata document style
#'
#' \code{html_doc()} is an alternative to \code{rmarkdown::html_document()}.
#' It produces a self-contained HTML page with a macOS-inspired frosted-glass
#' header, an optional cover image in that header, orange accents, rounded
#' cards and a responsive two-column navigation. The output embeds WeChat
#' official account RStata branding (author, footer, QR code and print
#' footer), offline KaTeX math, Stata syntax highlighting, a document outline
#' and a figure/table index.
#'
#' @param highlight Syntax highlight style. One of \code{"rstatadoc-glass"}
#'   (default), \code{"xcode"}, \code{"github"} or \code{"vignette"}. The
#'   Stata grammar is registered with Pandoc through a bundled Kate XML
#'   definition.
#' @param css Additional CSS file. It is merged after the document theme.
#' @param math Math engine, \code{"katex"} (default, offline) or
#'   \code{"mathjax"}.
#' @param fig_retina Passed to \code{rmarkdown::html_document()}.
#' @param keep_md Keep the intermediate Markdown file.
#' @param compressed_css Reserved for compatibility; the theme CSS is compact.
#' @param docnav Add the outline and figure/table panels.
#' @param docnav_toc Show the left outline panel.
#' @param docnav_media Show the right figure/table index panel.
#' @param docnav_levels Deepest heading level shown in the outline (1--6).
#' @param docnav_min_width Window width from which panels are pinned.
#' @param docnav_toc_title Title of the outline panel.
#' @param docnav_media_title Title of the figure/table panel.
#' @param docnav_filter Show the heading filter box.
#' @param docnav_smooth Smooth scrolling.
#' @param docnav_qr Show the RStata QR code below the outline.
#' @param docnav_qr_text Caption under the QR code.
#' @param docnav_qr_image Path to a replacement QR code image.
#' @param docnav_stats Show document statistics.
#' @param banner Header backdrop. \code{"random"} (default) generates a fresh
#'   soft gradient on every render, shared by the HTML header and the cover
#'   images; \code{NULL} or a CSS gradient uses the bundled glass wallpaper;
#'   a character vector of colours becomes a linear gradient; \code{FALSE}
#'   keeps the CSS default without injecting a variable.
#' @param header_image Cover image shown in the header. \code{"embedded"}
#'   (default) uses the bundled abstract network cover; a local path is
#'   inlined as a data URI; a URL or \code{data:} URI is used as-is;
#'   \code{FALSE} or \code{""} hides the image. The same key can be set at the
#'   top level of the YAML front matter.
#' @param header_image_caption Caption text under the header cover image.
#' @param header_image_alt Alternative text for the header cover image.
#' @param cover_intro Opening paragraph shown on the generated cover images.
#'   \code{NULL} (default) extracts the first prose paragraph from the Rmd
#'   source; a top-level \code{cover_intro} YAML key overrides it.
#' @param header_kicker Small label above the title, for example
#'   \code{"RStata - Document"}.
#' @param docnav_print_footer Add the branding/page footer to printed pages.
#' @param docnav_print_text Text in the printed footer.
#' @param favicon Favicon. The default \code{"embedded"} inlines the bundled
#'   RStata \code{favicon.svg}; \code{NULL}/\code{FALSE} disables it.
#' @param titlepic Generate \code{titlepic.png} on every render: a white-card
#'   RStata title image built from \code{header_image} and the document title,
#'   using the \code{create_titlepic()} HTML/Chrome pipeline. Needs Chrome and
#'   \code{pagedown}/\code{pdftools}. Set \code{FALSE} to skip it; a top-level
#'   \code{titlepic} YAML key wins.
#' @param \dots Additional arguments passed to \code{html_document()}.
#'
#' @return An R Markdown output format.
#' @export
html_doc <- function(highlight = "rstatadoc-glass",
                     css = NULL,
                     math = c("katex", "mathjax"),
                     fig_retina = NULL,
                     keep_md = FALSE,
                     compressed_css = TRUE,
                     docnav = TRUE,
                     docnav_toc = TRUE,
                     docnav_media = TRUE,
                     docnav_levels = 3,
                     docnav_min_width = 1480,
                     docnav_toc_title = "\u76ee\u5f55",
                     docnav_media_title = "\u56fe\u8868\u7d22\u5f15",
                     docnav_filter = TRUE,
                     docnav_smooth = TRUE,
                     docnav_qr = TRUE,
                     docnav_qr_text = "\u6b22\u8fce\u5173\u6ce8\u5fae\u4fe1\u516c\u4f17\u53f7 RStata",
                     docnav_qr_image = NULL,
                     docnav_stats = TRUE,
                     banner = "random",
                     header_image = "embedded",
                     header_image_caption = NULL,
                     header_image_alt = "",
                     cover_intro = NULL,
                     header_kicker = "RStata \u00b7 Document",
                     docnav_print_footer = TRUE,
                     docnav_print_text = "\u5fae\u4fe1\u516c\u4f17\u53f7 RStata",
                     favicon = "embedded",
                     titlepic = TRUE,
                     ...) {

    ## Resolve "random" once per render so the HTML header and both cover
    ## images share exactly the same gradient.
    banner <- .rstatadoc_resolve_banner(banner)

    css_dir  <- system.file("resources", "css",              package = "rstatadoc")
    hl_dir   <- system.file("resources", "css", "highlight", package = "rstatadoc")
    font_dir <- system.file("resources", "fonts",            package = "rstatadoc")
    img_dir  <- system.file("resources", "images",           package = "rstatadoc")
    js_dir   <- system.file("resources", "js",               package = "rstatadoc")
    tmpl_dir <- system.file("resources", "templates",        package = "rstatadoc")
    stata_xml <- system.file("resources", "xml", "stata.xml", package = "rstatadoc")

    theme_css  <- file.path(css_dir, "doc.css")
    theme_tmpl <- file.path(tmpl_dir, "doc.html")
    if (!file.exists(theme_css) || !file.exists(theme_tmpl))
        stop("rstatadoc resources are missing; reinstall the package", call. = FALSE)

    ## Merge document theme + KaTeX + highlight + user CSS into one file.
    final_css <- tempfile(fileext = ".css")
    file.copy(theme_css, final_css, overwrite = TRUE)

    math <- match.arg(math)
    if (identical(math, "katex")) {
        file.append(final_css, file.path(css_dir, "katex", "katex.min.css"))
    }

    if (!is.null(highlight)) {
        highlight <- as.character(highlight)[1]
        avail_hl <- gsub("\\.css$", "", list.files(hl_dir, "\\.css$"))
        if (!(highlight %in% avail_hl)) {
            warning("highlight style not found, using rstatadoc-glass",
                    call. = FALSE)
            highlight <- "rstatadoc-glass"
        }
        file.append(final_css, file.path(hl_dir, paste0(highlight, ".css")))
    }

    if (!is.null(css)) file.append(final_css, css)

    ## Written after KaTeX CSS so the reference package's math-font convention
    ## actually takes effect (FiraCode for text inside .katex).
    cat("\n.katex { font-family: 'FiraCode', monospace; }\n",
        file = final_css, append = TRUE)

    cfg <- .rstatadoc_docnav_config(
        toc = docnav_toc,
        media = docnav_media,
        levels = docnav_levels,
        min_width = docnav_min_width,
        filter = docnav_filter,
        smooth = docnav_smooth,
        toc_title = docnav_toc_title,
        media_title = docnav_media_title,
        qr = docnav_qr,
        qr_text = docnav_qr_text,
        qr_image = docnav_qr_image,
        stats = docnav_stats
    )

    custom_css <- .rstatadoc_custom_css(banner = banner,
                                        print_footer = docnav_print_footer,
                                        print_text = docnav_print_text)

    pre_processor <- function(metadata, input_file, runtime, knit_meta,
                              files_dir, output_dir) {
        if (!dir.exists(files_dir)) dir.create(files_dir, recursive = TRUE)

        ## Keep the RStata QR poster and copyright notice beside the Rmd so
        ## authors can link to them from the document. Existing files are
        ## never overwritten.
        rmd_dir <- if (!is.null(input_file) && length(input_file) &&
                       !is.na(input_file[1]) && file.exists(input_file[1])) {
            dirname(input_file[1])
        } else {
            getwd()
        }
        bundled <- c(
            "rstata.png" = system.file("resources", "images", "rstata.png",
                                       package = "rstatadoc"),
            "版权声明.pdf" = system.file("resources", "docs", "版权声明.pdf",
                                     package = "rstatadoc")
        )
        for (nm in names(bundled)) {
            src <- bundled[[nm]]
            if (nzchar(src) && file.exists(src)) {
                dst <- file.path(rmd_dir, nm)
                if (!file.exists(dst) && !isTRUE(file.copy(src, dst))) {
                    warning("could not copy ", nm, " to ", rmd_dir,
                            call. = FALSE)
                }
            }
        }

        pandoc_flags <- character(0)

        ## Images, fonts and JavaScript live next to the HTML so that Pandoc
        ## can inline them when self_contained = TRUE (the default).
        file.copy(img_dir, files_dir, recursive = TRUE)
        file.copy(font_dir, files_dir, recursive = TRUE)
        if (identical(math, "katex")) {
            file.copy(js_dir, files_dir, recursive = TRUE)
            pandoc_flags <- c(pandoc_flags,
                              "--variable", sprintf("resource-dir=%s", files_dir),
                              "--variable", "katex")
        }

        doc_css <- file.path(files_dir, "style.css")
        file.copy(final_css, doc_css, overwrite = TRUE)
        pandoc_flags <- c(pandoc_flags, "--css", doc_css)

        ## Print/PDF replaces the top-right header image with a QR card.
        if (isTRUE(docnav_qr)) {
            print_qr <- .rstatadoc_qr_uri(docnav_qr_image)
            if (nzchar(print_qr)) {
                pandoc_flags <- c(pandoc_flags,
                                  "--variable", paste0("print_qr_image=", print_qr))
                qr_txt <- as.character(docnav_qr_text)[1]
                if (!isFALSE(docnav_qr_text) && !is.na(qr_txt) && nzchar(qr_txt)) {
                    pandoc_flags <- c(pandoc_flags,
                                      "--variable", paste0("print_qr_text=",
                                                           enc2utf8(qr_txt)))
                }
            }
        }

        ## Top-level YAML keys override format options, which makes
        ## `header_image: cover.png` work without nesting it under output.
        meta_value <- function(key, default) {
            v <- metadata[[key]]
            if (is.null(v) || length(v) == 0L) return(default)
            if (is.logical(v)) return(v)
            v <- as.character(v)[1]
            if (is.na(v) || !nzchar(v)) return(default)
            v
        }
        h_image <- meta_value("header_image", header_image)
        h_cap   <- meta_value("header_image_caption", header_image_caption)
        h_alt   <- meta_value("header_image_alt", header_image_alt)
        h_kick  <- meta_value("header_kicker", header_kicker)
        h_intro <- meta_value("cover_intro", cover_intro)
        if (isFALSE(h_intro)) h_intro <- ""

        ## Always emit the ready-to-share title images next to the HTML.
        cover_title <- meta_value("title", "RStata Document")
        if (!is.null(output_dir)) {
            cover_image <- .rstatadoc_cover_image_path(h_image, input_file)
            tryCatch(
                .rstatadoc_make_covers(
                    cover_title, output_dir, h_kick, banner,
                    header_image = cover_image,
                    intro = .rstatadoc_cover_intro(input_file, metadata, h_intro)
                ),
                error = function(e) {
                    warning("cover images could not be generated: ",
                            conditionMessage(e), call. = FALSE)
                }
            )
            if (!isFALSE(meta_value("titlepic", titlepic))) {
                tryCatch(
                    .rstatadoc_make_titlepic(cover_title, output_dir,
                                             image = cover_image),
                    error = function(e) {
                        warning("titlepic could not be generated: ",
                                conditionMessage(e), call. = FALSE)
                    }
                )
            }
        }

        ## Pass large data URIs through files and a Lua filter: --variable
        ## would exceed ARG_MAX, while writing them into YAML makes Pandoc
        ## parse the URI as Markdown and mangle it.
        meta_values <- list()
        h_uri <- .rstatadoc_image_uri(h_image, input_file)
        if (nzchar(h_uri)) {
            meta_values$header_image <- h_uri
            if (length(h_cap) && !isFALSE(h_cap) && nzchar(h_cap[1])) {
                meta_values$header_image_caption <- h_cap[1]
            }
            if (length(h_alt) && nzchar(h_alt[1])) {
                meta_values$header_image_alt <- h_alt[1]
            }
        } else {
            meta_values$header_image <- ""
        }
        if (length(h_kick) && !isFALSE(h_kick) && nzchar(h_kick[1])) {
            meta_values$header_kicker <- h_kick[1]
        }
        if (length(meta_values)) {
            for (nm in names(meta_values)) {
                .rstatadoc_write_utf8(
                    file.path(files_dir, paste0(nm, ".txt")),
                    meta_values[[nm]])
            }
            lua_lines <- c(
                sprintf("local dir = [=[%s]=]", files_dir),
                "local function read_value(name)",
                "  local f = io.open(dir .. \"/\" .. name, \"r\")",
                "  if not f then return nil end",
                "  local s = f:read(\"*a\")",
                "  s = s:gsub(\"\\r?\\n$\", \"\")",
                "  f:close()",
                "  return s",
                "end",
                "function Meta(meta)")
            for (nm in names(meta_values)) {
                lua_lines <- c(lua_lines,
                    sprintf("  local %s = read_value(\"%s.txt\")", nm, nm),
                    sprintf("  if %s then meta.%s = pandoc.MetaString(%s) end",
                            nm, nm, nm))
            }
            lua_lines <- c(lua_lines, "  return meta", "end")
            lua_file <- file.path(files_dir, "rstatadoc-meta.lua")
            .rstatadoc_write_utf8(lua_file, lua_lines)
            pandoc_flags <- c(pandoc_flags, "--lua-filter", lua_file)
        }

        head_include <- c(.rstatadoc_block_tools(), .rstatadoc_code_image(),
                          .rstatadoc_table_image(), .rstatadoc_lightbox())
        qr_path <- system.file("resources", "images", "rstata-qrcode1.png",
                               package = "rstatadoc")
        if (!is.null(favicon) && !isFALSE(favicon)) {
            fv <- as.character(favicon)[1]
            if (!nzchar(fv)) fv <- "embedded"
            if (identical(fv, "embedded")) {
                fv <- system.file("resources", "images", "favicon.svg",
                                  package = "rstatadoc")
            }
            if (nzchar(fv) && file.exists(fv)) {
                uri <- .rstatadoc_base64_uri(fv)
                if (nzchar(uri)) {
                    head_include <- c(head_include,
                        sprintf('<link rel="icon" href="%s">',
                                .rstatadoc_html_attr(uri)))
                }
            } else if (grepl("^(https?:)?//|^data:", fv)) {
                head_include <- c(head_include,
                    sprintf('<link rel="icon" href="%s" data-external="1">',
                            .rstatadoc_html_attr(fv)))
            }
        }

        if (isTRUE(docnav)) {
            nav_css <- file.path(files_dir, "docnav.css")
            file.copy(file.path(css_dir, "docnav.css"), nav_css, overwrite = TRUE)
            override_css <- file.path(files_dir, "doc-override.css")
            file.copy(file.path(css_dir, "doc-override.css"),
                      override_css, overwrite = TRUE)
            head_include <- c(head_include, .rstatadoc_header(cfg))
            pandoc_flags <- c(pandoc_flags, "--css", nav_css, "--css", override_css)
        }

        if (length(head_include)) {
            nav_head <- file.path(files_dir, "doc-header.html")
            .rstatadoc_write_utf8(nav_head, head_include)
            pandoc_flags <- c(pandoc_flags, "--include-in-header", nav_head)
        }

        if (length(custom_css)) {
            extra_css <- file.path(files_dir, "doc-custom.css")
            .rstatadoc_write_utf8(extra_css, custom_css)
            pandoc_flags <- c(pandoc_flags, "--css", extra_css)
        }

        pandoc_flags
    }

    extra_args <- list(...)
    self_contained <- extra_args$self_contained
    clean_supporting <- if (!is.null(self_contained)) self_contained else TRUE

    res <- rmarkdown::output_format(
        knitr = NULL,
        pandoc = NULL,
        keep_md = keep_md,
        clean_supporting = clean_supporting,
        pre_processor = pre_processor,
        base_format = rmarkdown::html_document(
            fig_retina = fig_retina,
            css = NULL,
            theme = NULL,
            highlight = "kate",
            pandoc_args = paste0("--syntax-definition=", stata_xml),
            ...
        )
    )

    ## html_document() disables some features when a custom template is used.
    ## doc.html only adds wrappers and the RStata footer, so it is safe to
    ## replace the template argument here.
    pandoc_args <- res$pandoc$args
    idx <- grep("^--template$", pandoc_args)
    if (length(idx)) pandoc_args[idx + 1] <- theme_tmpl
    res$pandoc$args <- pandoc_args
    res
}

## Backwards-compatible alias for documents created with rstatagallery.
#' @export
html_gallery <- html_doc


## ---------------------------------------------------------------------------
## Internal helpers
## ---------------------------------------------------------------------------

.rstatadoc_write_utf8 <- function(path, text) {
    con <- file(path, open = "wb")
    on.exit(close(con), add = TRUE)
    writeLines(enc2utf8(text), con, useBytes = TRUE)
    invisible(path)
}

.rstatadoc_json_string <- function(x) {
    x <- enc2utf8(as.character(x))
    x <- gsub("\n", " ", x, fixed = TRUE)
    x <- gsub("\\\\", "\\\\\\\\", x)
    gsub('"', '\\\\"', x)
}

.rstatadoc_html_attr <- function(x) {
    x <- enc2utf8(as.character(x))
    x <- gsub("&", "&amp;", x, fixed = TRUE)
    x <- gsub("<", "&lt;", x, fixed = TRUE)
    gsub('"', "&quot;", x)
}

.rstatadoc_css_string <- function(x) {
    x <- enc2utf8(as.character(x))
    x <- gsub("\\", "\\\\", x, fixed = TRUE)
    gsub('"', '\\"', x)
}

.rstatadoc_base64_uri <- function(path) {
    ext <- tolower(tools::file_ext(path))
    mime <- switch(ext, png = "image/png", jpg = "image/jpeg",
                   jpeg = "image/jpeg", svg = "image/svg+xml",
                   gif = "image/gif", webp = "image/webp",
                   "application/octet-stream")
    if (requireNamespace("xfun", quietly = TRUE)) {
        uri <- tryCatch(as.character(xfun::base64_uri(path)), error = function(e) NULL)
        if (!is.null(uri)) return(uri)
    }
    if (requireNamespace("jsonlite", quietly = TRUE)) {
        raw <- readBin(path, "raw", file.size(path))
        return(paste0("data:", mime, ";base64,", jsonlite::base64_enc(raw)))
    }
    ""
}

.rstatadoc_image_uri <- function(x, input_file = NULL) {
    if (is.null(x) || length(x) == 0L || isFALSE(x)) return("")
    x <- as.character(x)[1]
    if (is.na(x) || !nzchar(x)) return("")
    if (identical(tolower(x), "embedded")) {
        x <- system.file("resources", "images", "header-cover.svg",
                         package = "rstatadoc")
        if (!nzchar(x) || !file.exists(x)) return("")
        return(.rstatadoc_base64_uri(x))
    }
    if (grepl("^(https?:)?//|^data:", x)) return(.rstatadoc_html_attr(x))

    candidates <- x
    if (!is.null(input_file) && !file.exists(x)) {
        base <- dirname(input_file)
        candidates <- c(file.path(base, x), file.path(getwd(), x))
    }
    for (p in candidates) {
        if (file.exists(p)) return(.rstatadoc_base64_uri(p))
    }
    warning("header image not found: ", x, "; the image will be skipped",
            call. = FALSE)
    ""
}

.rstatadoc_qr_uri <- function(image = NULL) {
    if (is.null(image) || !nzchar(image)) {
        image <- system.file("resources", "images", "rstata-qrcode1.png",
                             package = "rstatadoc")
    }
    if (!nzchar(image) || !file.exists(image)) {
        warning("QR code image not found; the QR block will be skipped", call. = FALSE)
        return("")
    }
    .rstatadoc_base64_uri(image)
}

.rstatadoc_docnav_config <- function(toc = TRUE, media = TRUE, levels = 3,
                                   min_width = 1480, filter = TRUE,
                                   smooth = TRUE, toc_title = "\u76ee\u5f55",
                                   media_title = "\u56fe\u8868\u7d22\u5f15",
                                   filter_placeholder = "\u7b5b\u9009\u6807\u9898\u2026",
                                   back_to_top = "\u56de\u5230\u9876\u90e8",
                                   empty_text = "\u672c\u6587\u6863\u6ca1\u6709\u56fe\u6216\u8868",
                                   fig_group = "\u56fe", tbl_group = "\u8868",
                                   close_label = "\u6536\u8d77\u9762\u677f",
                                   toggle_toc = "\u76ee\u5f55", toggle_media = "\u56fe\u8868",
                                   no_preview = "\u4ea4\u4e92\u5f0f\u8868\u683c",
                                   qr = TRUE,
                                   qr_text = "\u6b22\u8fce\u5173\u6ce8\u5fae\u4fe1\u516c\u4f17\u53f7 RStata",
                                   qr_image = NULL, stats = TRUE,
                                   stats_title = "\u6587\u6863\u7edf\u8ba1",
                                   stat_words = "\u603b\u5b57\u6570",
                                   stat_read = "\u9884\u8ba1\u9605\u8bfb",
                                   stat_min_unit = "\u5206\u949f",
                                   stat_min_short = "\u4e0d\u8db3 1 \u5206\u949f",
                                   stat_para_unit = "\u6bb5",
                                   hist_title = "\u6bb5\u843d\u5b57\u6570\u5206\u5e03",
                                   sent_title = "\u6bb5\u843d\u60c5\u611f\u53d8\u5316",
                                   sent_note = "\u57fa\u4e8e\u5185\u7f6e\u8bcd\u5178\u7684\u60c5\u611f\u6253\u5206\uff08-1 ~ +1\uff09",
                                   print_label = "\u6253\u5370 / \u5bfc\u51fa PDF") {
    jsbool <- function(x) if (isTRUE(x)) "true" else "false"
    levels <- suppressWarnings(as.integer(levels))
    levels <- if (is.na(levels)) 3L else max(1L, min(6L, levels))
    min_width <- suppressWarnings(as.integer(min_width))
    min_width <- if (is.na(min_width)) 1480L else max(960L, min_width)

    qr_uri <- ""
    if (isTRUE(qr)) {
        qr_uri <- .rstatadoc_qr_uri(qr_image)
        if (!nzchar(qr_uri)) qr_text <- ""
    } else {
        qr_text <- ""
    }

    sprintf(
        paste0('{"toc":%s,"media":%s,"levels":%d,"filter":%s,"smooth":%s,',
               '"breakpoint":%d,"tocTitle":"%s","mediaTitle":"%s",',
               '"filterPlaceholder":"%s","backToTop":"%s","emptyText":"%s",',
               '"figGroup":"%s","tblGroup":"%s","closeLabel":"%s",',
               '"toggleToc":"%s","toggleMedia":"%s","noPreview":"%s",',
               '"qrImage":"%s","qrText":"%s","stats":%s,',
               '"statsTitle":"%s","statWords":"%s","statRead":"%s",',
               '"statMinUnit":"%s","statMinShort":"%s","statParaUnit":"%s",',
               '"histTitle":"%s","sentTitle":"%s","sentNote":"%s",',
               '"printLabel":"%s"}'),
        jsbool(toc), jsbool(media), levels, jsbool(filter), jsbool(smooth),
        min_width,
        .rstatadoc_json_string(toc_title), .rstatadoc_json_string(media_title),
        .rstatadoc_json_string(filter_placeholder),
        .rstatadoc_json_string(back_to_top),
        .rstatadoc_json_string(empty_text), .rstatadoc_json_string(fig_group),
        .rstatadoc_json_string(tbl_group), .rstatadoc_json_string(close_label),
        .rstatadoc_json_string(toggle_toc), .rstatadoc_json_string(toggle_media),
        .rstatadoc_json_string(no_preview), .rstatadoc_json_string(qr_uri),
        .rstatadoc_json_string(qr_text), jsbool(stats),
        .rstatadoc_json_string(stats_title), .rstatadoc_json_string(stat_words),
        .rstatadoc_json_string(stat_read), .rstatadoc_json_string(stat_min_unit),
        .rstatadoc_json_string(stat_min_short),
        .rstatadoc_json_string(stat_para_unit),
        .rstatadoc_json_string(hist_title), .rstatadoc_json_string(sent_title),
        .rstatadoc_json_string(sent_note), .rstatadoc_json_string(print_label)
    )
}

.rstatadoc_header <- function(cfg) {
    js <- system.file("resources", "js", "docnav.js", package = "rstatadoc")
    js_text <- paste(enc2utf8(readLines(js, encoding = "UTF-8", warn = FALSE)),
                     collapse = "\n")
    c(sprintf("<script>window.docnavConfig = %s;</script>", cfg),
      "<script>", js_text, "</script>")
}

.rstatadoc_block_tools <- function() {
    tools <- system.file("resources", "js", "block-tools.js",
                         package = "rstatadoc")
    if (!nzchar(tools) || !file.exists(tools)) return(character(0))
    tools_text <- paste(enc2utf8(readLines(tools, encoding = "UTF-8",
                                          warn = FALSE)),
                        collapse = "\n")
    c("<script>", tools_text, "</script>")
}

.rstatadoc_code_image <- function() {
    js <- system.file("resources", "js", "code-image.js",
                      package = "rstatadoc")
    if (!nzchar(js) || !file.exists(js)) return(character(0))
    js_text <- paste(enc2utf8(readLines(js, encoding = "UTF-8",
                                        warn = FALSE)),
                     collapse = "\n")
    c("<script>", js_text, "</script>")
}

.rstatadoc_table_image <- function() {
    js <- system.file("resources", "js", "table-image.js",
                      package = "rstatadoc")
    if (!nzchar(js) || !file.exists(js)) return(character(0))
    js_text <- paste(enc2utf8(readLines(js, encoding = "UTF-8",
                                        warn = FALSE)),
                     collapse = "\n")
    c("<script>", js_text, "</script>")
}

.rstatadoc_lightbox <- function() {
    js <- system.file("resources", "js", "lightbox.js", package = "rstatadoc")
    if (!nzchar(js) || !file.exists(js)) return(character(0))
    js_text <- paste(enc2utf8(readLines(js, encoding = "UTF-8",
                                        warn = FALSE)),
                     collapse = "\n")
    c("<script>", js_text, "</script>")
}

## ---------------------------------------------------------------------------
## Cover image helpers
## ---------------------------------------------------------------------------

.rstatadoc_cover_font <- "rstatadoc-lxgw-medium"

.rstatadoc_register_cover_font <- function() {
    font_file <- system.file("resources", "fonts", "LXGWWenKai-Medium.ttf",
                             package = "rstatadoc")
    if (!nzchar(font_file) || !file.exists(font_file) ||
        !requireNamespace("sysfonts", quietly = TRUE) ||
        !requireNamespace("showtext", quietly = TRUE)) {
        return("sans")
    }
    ok <- tryCatch({
        if (!(.rstatadoc_cover_font %in% sysfonts::font_families())) {
            sysfonts::font_add(family = .rstatadoc_cover_font,
                               regular = font_file)
        }
        showtext::showtext_auto(enable = TRUE)
        TRUE
    }, error = function(e) FALSE)
    if (ok) .rstatadoc_cover_font else "sans"
}

.rstatadoc_cover_image_path <- function(x, input_file = NULL) {
    if (is.null(x) || length(x) == 0L || isFALSE(x)) return("")
    x <- as.character(x)[1]
    if (is.na(x) || !nzchar(x)) return("")
    if (identical(tolower(x), "embedded")) {
        p <- system.file("resources", "images", "header-cover.svg",
                         package = "rstatadoc")
        return(if (nzchar(p) && file.exists(p)) p else "")
    }
    if (grepl("^data:", x)) {
        parts <- regmatches(x, regexec("^data:([^;,]+);base64,(.*)$", x))[[1]]
        if (length(parts) == 3L && requireNamespace("jsonlite", quietly = TRUE)) {
            raw <- tryCatch(jsonlite::base64_dec(parts[3]),
                            error = function(e) NULL)
            if (!is.null(raw)) {
                ext <- switch(parts[2], "image/png" = "png",
                              "image/jpeg" = "jpg", "image/svg+xml" = "svg",
                              "image/gif" = "gif", "image/webp" = "webp", "img")
                tmp <- tempfile(fileext = paste0(".", ext))
                writeBin(raw, tmp)
                return(tmp)
            }
        }
        return("")
    }
    if (grepl("^(https?:)?//", x)) return(x)

    candidates <- x
    if (!is.null(input_file) && !file.exists(x)) {
        candidates <- c(file.path(dirname(input_file), x), file.path(getwd(), x))
    }
    for (p in candidates) {
        if (file.exists(p)) return(normalizePath(p, mustWork = FALSE))
    }
    ""
}

.rstatadoc_cover_intro <- function(input_file, metadata = NULL, override = NULL) {
    if (!is.null(override) && length(override) && !isFALSE(override)) {
        v <- as.character(override)[1]
        if (is.na(v)) return("")
        if (!nzchar(v)) return("")
        return(v)
    }
    if (!is.null(metadata)) {
        for (key in c("abstract", "description")) {
            v <- metadata[[key]]
            if (length(v)) {
                v <- as.character(v)[1]
                if (!is.na(v) && nzchar(v)) return(v)
            }
        }
    }
    if (is.null(input_file) || !file.exists(input_file)) return("")

    lines <- tryCatch(readLines(input_file, warn = FALSE, encoding = "UTF-8"),
                      error = function(e) character(0))
    if (!length(lines)) return("")
    if (grepl("^---[[:space:]]*$", lines[1])) {
        end <- which(grepl("^(---|\\.\\.\\.)[[:space:]]*$", lines[-1]))
        if (length(end)) {
            end <- end[1] + 1L
            if (end >= length(lines)) return("")
            lines <- lines[(end + 1L):length(lines)]
        }
    }

    buf <- character(0)
    in_code <- FALSE
    for (line in lines) {
        txt <- trimws(line)
        if (grepl("^([`]{3}|~{3})", txt)) {
            in_code <- !in_code
            next
        }
        if (in_code) next
        if (!nzchar(txt)) {
            if (length(buf)) break
            next
        }
        if (grepl("^(#|>|\\$\\$|---|<!--)", txt)) next
        if (grepl("^</?(div|table|figure|img|p|br)", txt, ignore.case = TRUE)) next
        buf <- c(buf, txt)
    }
    if (!length(buf)) return("")

    txt <- paste(buf, collapse = " ")
    txt <- gsub("!\\[([^]]*)\\]\\([^)]*\\)", "\\1", txt)
    txt <- gsub("\\[([^]]*)\\]\\([^)]*\\)", "\\1", txt)
    txt <- gsub("`r [^`]*`", "", txt)
    txt <- gsub("`([^`]*)`", "\\1", txt)
    txt <- gsub("**", "", txt, fixed = TRUE)
    txt <- gsub("__", "", txt, fixed = TRUE)
    txt <- gsub("[*_]", "", txt)
    txt <- gsub("[[:space:]]+", " ", txt)
    txt <- trimws(txt)
    if (!nzchar(txt)) return("")
    if (nchar(txt) > 150L) txt <- paste0(substr(txt, 1L, 149L), "\u2026")
    txt
}

.rstatadoc_cover_raster <- function(path, width, height) {
    if (is.null(path) || !nzchar(path) ||
        !requireNamespace("magick", quietly = TRUE)) {
        return(NULL)
    }
    img <- tryCatch(magick::image_read(path), error = function(e) NULL)
    if (is.null(img)) return(NULL)
    ## Fit inside the panel without cropping: keep the full header image.
    img <- magick::image_resize(img, sprintf("%.0fx%.0f", width, height))
    info <- magick::image_info(img)
    list(raster = as.raster(img),
         width = info$width[1],
         height = info$height[1])
}

.rstatadoc_round_rect <- function(x0, y0, x1, y1, radius,
                                  col, border = NA, lwd = 1) {
    radius <- min(radius, (x1 - x0) / 2, (y1 - y0) / 2)
    a1 <- seq(-pi / 2, 0, length.out = 10)
    a2 <- seq(0, pi / 2, length.out = 10)
    a3 <- seq(pi / 2, pi, length.out = 10)
    a4 <- seq(pi, 3 * pi / 2, length.out = 10)
    pts <- rbind(
        cbind(x1 - radius + radius * cos(a1), y0 + radius + radius * sin(a1)),
        cbind(x1 - radius + radius * cos(a2), y1 - radius + radius * sin(a2)),
        cbind(x0 + radius + radius * cos(a3), y1 - radius + radius * sin(a3)),
        cbind(x0 + radius + radius * cos(a4), y0 + radius + radius * sin(a4))
    )
    graphics::polygon(pts, col = col, border = border, lwd = lwd)
    invisible(NULL)
}

.rstatadoc_wrap_text <- function(text, max_width, family, cex) {
    if (!nzchar(text)) return(character(0))
    tokens <- strsplit(text, " ", fixed = TRUE)[[1]]
    out <- character(0)
    cur <- ""
    for (token in tokens) {
        candidate <- if (nzchar(cur)) paste(cur, token) else token
        if (graphics::strwidth(candidate, family = family, cex = cex) <= max_width) {
            cur <- candidate
            next
        }
        if (nzchar(cur)) {
            out <- c(out, cur)
            cur <- ""
        }
        if (graphics::strwidth(token, family = family, cex = cex) <= max_width) {
            cur <- token
            next
        }
        piece <- ""
        for (ch in strsplit(token, "")[[1]]) {
            if (graphics::strwidth(paste0(piece, ch), family = family,
                                    cex = cex) <= max_width) {
                piece <- paste0(piece, ch)
            } else {
                if (nzchar(piece)) out <- c(out, piece)
                piece <- ch
            }
        }
        cur <- piece
    }
    if (nzchar(cur)) out <- c(out, cur)
    out
}

.rstatadoc_make_covers <- function(title, output_dir, kicker = NULL,
                                   banner = NULL, header_image = NULL,
                                   intro = NULL) {
    if (is.null(output_dir) || length(output_dir) == 0L ||
        is.na(output_dir[1]) || !nzchar(output_dir[1])) {
        return(invisible(NULL))
    }
    dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)

    title <- if (is.null(title) || length(title) == 0L ||
                 is.na(title[1]) || !nzchar(title[1])) {
        "RStata Document"
    } else {
        enc2utf8(as.character(title[1]))
    }
    kicker <- if (is.null(kicker) || length(kicker) == 0L ||
                  is.na(kicker[1]) || !nzchar(kicker[1])) {
        "RStata \u00b7 Document"
    } else {
        enc2utf8(as.character(kicker[1]))
    }
    intro <- if (is.null(intro) || length(intro) == 0L ||
                 is.na(intro[1]) || !nzchar(intro[1])) {
        ""
    } else {
        enc2utf8(as.character(intro[1]))
    }

    family <- .rstatadoc_register_cover_font()
    if (!identical(family, "sans")) {
        on.exit(showtext::showtext_auto(enable = FALSE), add = TRUE)
    }

    bg_text <- paste(as.character(banner), collapse = " ")
    cols <- regmatches(bg_text, gregexpr("#[0-9A-Fa-f]{6}", bg_text))[[1]]
    if (length(cols) < 2L) {
        cols <- c("#f7b08a", "#f8d3a8", "#b9cff6", "#d9e6ff")
    }
    grad <- function(t) {
        pos <- max(0, min(1, t)) * (length(cols) - 1)
        i <- min(floor(pos) + 1L, length(cols) - 1L)
        f <- pos - (i - 1)
        a <- grDevices::col2rgb(cols[i]) / 255
        b <- grDevices::col2rgb(cols[i + 1L]) / 255
        grDevices::rgb(a[1] + (b[1] - a[1]) * f,
                       a[2] + (b[2] - a[2]) * f,
                       a[3] + (b[3] - a[3]) * f)
    }

    draw <- function(width, height, path) {
        grDevices::png(path, width = width, height = height, bg = "white")
        on.exit(grDevices::dev.off(), add = TRUE)
        graphics::par(mar = c(0, 0, 0, 0), xaxs = "i", yaxs = "i", xpd = FALSE)
        graphics::plot.new()
        graphics::plot.window(c(0, width), c(0, height), xaxs = "i", yaxs = "i")

        n <- 280
        for (i in seq_len(n)) {
            x0 <- (i - 1) * width / n
            x1 <- i * width / n
            graphics::rect(x0, 0, x1, height,
                           col = grad((i - .5) / n), border = NA)
        }
        graphics::symbols(
            c(width * .12, width * .62, width * .94),
            c(height * .18, height * .92, height * .30),
            circles = c(height * .30, height * .26, height * .22),
            inches = FALSE, add = TRUE,
            bg = grDevices::adjustcolor(c("#ffffff", "#ffffff", "#ffd9a0"),
                                        alpha.f = .22),
            fg = NA
        )

        pad <- width * .055
        img_w <- width * .395
        img_h <- img_w * 9 / 16
        if (img_h > height * .56) {
            img_h <- height * .56
            img_w <- img_h * 16 / 9
        }
        img_x0 <- width - pad - img_w
        img_y0 <- (height - img_h) / 2 + height * .02
        text_x <- pad + width * .025
        text_w <- img_x0 - width * .035 - text_x
        card_y0 <- img_y0 - 11
        card_y1 <- img_y0 + img_h + 11

        .rstatadoc_round_rect(
            pad * .55, card_y0, img_x0 - width * .02, card_y1,
            radius = height * .042,
            col = grDevices::adjustcolor("white", alpha.f = .34),
            border = grDevices::adjustcolor("white", alpha.f = .78), lwd = 1.6)
        .rstatadoc_round_rect(
            img_x0 - 11, card_y0, img_x0 + img_w + 11, card_y1,
            radius = 20,
            col = grDevices::adjustcolor("white", alpha.f = .76),
            border = "white", lwd = 2)

        cover_img <- .rstatadoc_cover_raster(header_image, img_w, img_h)
        if (!is.null(cover_img)) {
            ix0 <- img_x0 + (img_w - cover_img$width) / 2
            iy0 <- img_y0 + (img_h - cover_img$height) / 2
            graphics::rasterImage(cover_img$raster, ix0, iy0,
                                  ix0 + cover_img$width,
                                  iy0 + cover_img$height,
                                  interpolate = TRUE)
        } else {
            xs <- img_x0 + img_w * c(.10, .24, .38, .54, .68, .84, .94)
            ys <- img_y0 + img_h * c(.62, .34, .56, .28, .70, .40, .60)
            graphics::segments(xs[-7], ys[-7], xs[-1], ys[-1],
                     col = grDevices::adjustcolor("#f05c3b", alpha.f = .42), lwd = 2)
            graphics::segments(c(xs[1], xs[3], xs[5]), c(ys[1], ys[3], ys[5]),
                     c(xs[3], xs[5], xs[7]), c(ys[3], ys[5], ys[7]),
                     col = grDevices::adjustcolor("#4f7bd8", alpha.f = .34), lwd = 2)
            graphics::symbols(xs, ys,
                    circles = img_h * c(.024, .016, .030, .018, .026, .014, .020),
                    inches = FALSE, add = TRUE,
                    bg = grDevices::adjustcolor("white", alpha.f = .88), fg = NA)
        }

        kicker_cex <- height / 1000 * 1.05
        kicker_y <- card_y1 - height * .055
        graphics::text(text_x, kicker_y, kicker, family = family,
                       cex = kicker_cex, col = "#e2502f", adj = 0)

        title_cex <- min(height / 1000 * 4.0,
                         text_w / (max(4, nchar(title)) * 13))
        title_lines <- .rstatadoc_wrap_text(title, text_w, family, title_cex)
        title_lh <- title_cex * 15
        title_y <- kicker_y - height * .105
        for (line in title_lines) {
            graphics::text(text_x, title_y, line, family = family,
                           cex = title_cex, col = "#1f2d3d", adj = 0)
            title_y <- title_y - title_lh
        }

        rule_y <- title_y - title_lh * .35
        graphics::segments(text_x, rule_y,
                           text_x + min(text_w, width * .16), rule_y,
                           col = "#e2502f", lwd = 3)

        if (nzchar(intro)) {
            intro_cex <- height / 1000 * 1.55
            intro_lines <- .rstatadoc_wrap_text(intro, text_w, family, intro_cex)
            intro_y <- rule_y - height * .05
            intro_lh <- intro_cex * 21
            max_lines <- max(1L, min(5L,
                floor((intro_y - card_y0 - height * .02) / intro_lh)))
            intro_lines <- head(intro_lines, max_lines)
            for (line in intro_lines) {
                graphics::text(text_x, intro_y, line, family = family,
                               cex = intro_cex, col = "#455a64", adj = 0)
                intro_y <- intro_y - intro_lh
            }
        }

        graphics::text(pad, height * .085,
                       "\u00a9 \u5fae\u4fe1\u516c\u4f17\u53f7 RStata",
                       family = family, cex = height / 1000 * .95,
                       col = "#5b6b7a", adj = 0)
        invisible(NULL)
    }

    draw(2350, 1000, file.path(output_dir, "wechat_titlepic.png"))
    draw(1920, 1080, file.path(output_dir, "duanshu_titlepic.png"))
    invisible(c("wechat_titlepic.png", "duanshu_titlepic.png"))
}

## ---------------------------------------------------------------------------
## White-card title picture (RStata titlepic style)
## ---------------------------------------------------------------------------

## Remote header images have to be on disk before magick / raster can read
## them; keep the same resolution rule as .rstatadoc_cover_image_path().
.rstatadoc_titlepic_local <- function(path) {
    if (is.null(path) || length(path) == 0L || is.na(path[1]) ||
        !nzchar(path[1])) {
        return("")
    }
    path <- as.character(path)[1]
    if (!grepl("^(https?:)?//", path)) return(path)
    ext <- tolower(tools::file_ext(path))
    if (!nzchar(ext)) ext <- "png"
    tmp <- tempfile(fileext = paste0(".", ext))
    ok <- tryCatch({
        status <- utils::download.file(path, tmp, quiet = TRUE, mode = "wb")
        is.numeric(status) && status == 0 && file.exists(tmp) && file.size(tmp) > 0
    }, error = function(e) FALSE)
    if (ok) tmp else ""
}

## Port of rstatacreator:::extract_edge_colors(): the white-card title image
## takes its background from the cover image's bottom-left edge pixel.
.rstatadoc_edge_colors <- function(image_path, edge_width = 1L) {
    img <- magick::image_read(image_path)
    info <- magick::image_info(img)
    width <- info$width[1]
    height <- info$height[1]
    corner <- function(x, y) {
        cropped <- magick::image_crop(
            img, magick::geometry_area(edge_width, edge_width, x, y))
        as.raster(cropped)[1, 1]
    }
    list(top_left = corner(0, 0),
         top_right = corner(width - edge_width, 0),
         bottom_left = corner(0, height - edge_width),
         bottom_right = corner(width - edge_width, height - edge_width))
}

## Direct port of rstatacreator::create_titlepic(): render the same HTML card
## with headless Chrome and convert it to PNG. Unlike the original, all
## assets (font, QR code, header image) are staged locally so the render
## works offline and never leaves temp files in the Rmd directory.
.rstatadoc_make_titlepic <- function(title, output_dir, image = NULL) {
    if (is.null(output_dir) || length(output_dir) == 0L ||
        is.na(output_dir[1]) || !nzchar(output_dir[1])) {
        return(invisible(NULL))
    }
    for (pkg in c("magick", "knitr", "pagedown", "pdftools")) {
        if (!requireNamespace(pkg, quietly = TRUE)) {
            stop("titlepic generation requires the ", pkg, " package",
                 call. = FALSE)
        }
    }
    dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)

    title <- if (is.null(title) || length(title) == 0L ||
                 is.na(title[1]) || !nzchar(title[1])) {
        "RStata Document"
    } else {
        enc2utf8(as.character(title[1]))
    }
    image <- .rstatadoc_titlepic_local(image)
    if (!nzchar(image) || !file.exists(image)) {
        image <- system.file("resources", "images", "header-cover.svg",
                             package = "rstatadoc")
    }
    if (!nzchar(image) || !file.exists(image)) {
        stop("no header image available for titlepic", call. = FALSE)
    }

    work_dir <- tempfile("rstatadoc-titlepic-")
    dir.create(work_dir, recursive = TRUE)
    on.exit(unlink(work_dir, recursive = TRUE, force = TRUE), add = TRUE)

    ## Normalise SVG / JPEG / remote downloads to PNG, then trim the blank
    ## edge just like create_titlepic() does with knitr::plot_crop().
    src <- file.path(work_dir, "header.png")
    magick::image_write(magick::image_read(image), src, format = "png")
    cropped <- file.path(work_dir, "cropped_header.png")
    file.copy(src, cropped, overwrite = TRUE)
    try(knitr::plot_crop(cropped), silent = TRUE)

    colors <- tryCatch(.rstatadoc_edge_colors(src), error = function(e) NULL)
    bg <- if (is.null(colors)) "#ffffff" else
        substr(as.character(colors$bottom_left), 1, 7)
    if (is.na(bg) || !grepl("^#[0-9A-Fa-f]{6}$", bg)) bg <- "#ffffff"

    font <- system.file("resources", "fonts", "LXGWWenKai-Regular.ttf",
                        package = "rstatadoc")
    if (nzchar(font) && file.exists(font)) {
        file.copy(font, file.path(work_dir, "LXGWWenKai-Regular.ttf"),
                  overwrite = TRUE)
        font_src <- "LXGWWenKai-Regular.ttf"
    } else {
        font_src <- paste0("https://mdniceczx.oss-cn-beijing.aliyuncs.com/",
                           "LXGWWenKai-Regular.ttf")
    }
    qr <- system.file("resources", "images", "rstata-qrcode1.png",
                      package = "rstatadoc")
    if (nzchar(qr) && file.exists(qr)) {
        file.copy(qr, file.path(work_dir, "rstata-qrcode.png"),
                  overwrite = TRUE)
        qr_src <- "rstata-qrcode.png"
    } else {
        qr_src <- paste0("https://mdniceczx.oss-cn-beijing.aliyuncs.com/",
                         "%E7%9F%AD%E4%B9%A6%E5%B9%B3%E5%8F%B0.png")
    }

    htmlstr <- paste0(
        '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">',
        '<meta name="viewport"content="width=device-width, initial-scale=1.0">',
        '<title>示例页面</title><style>',
        "@font-face {font-family: 'LXGWWenKai';src: url('", font_src,
        "') format('truetype');font-weight: normal;font-style: normal;}",
        '.container{width:fit-content;margin:0 auto;padding:10px;',
        'border:0px solid#fff;font-family: LXGWWenKai;}',
        '.content{display:flex;width:fit-content;margin:0 auto;padding:10px;',
        'border:4px solid#DCDCDC;min-height:500px;height:500px;',
        'background-color:', bg, ';}',
        '.left{flex:2.35;margin:10px;position:relative}',
        ".left::after{content:'';position:absolute;top:0;right:-20px;",
        'width:4px;height:100%;background-color:#DCDCDC}',
        '.left img{width:auto;height:480px;',
        'aspect-ratio:attr(width)/attr(height);display:block;margin:0 auto}',
        '.right{flex:1;display:flex;flex-direction:column;width:225px;',
        'max-width:225px}.right-top{text-align:right;font-size:18px;',
        'margin-bottom:10px;margin-left:30px;margin-top:10px;',
        'margin-right:10px;color:#585858;height:30px;}',
        '.right-middle{font-size:30px;margin-bottom:5px;text-align:right;',
        'margin-left:20px;margin-right:10px;margin-top:160px}',
        '.right-bottom img{width:180px;height:auto;display:block;',
        'margin-left:auto;margin-right:0px}',
        '.right-bottom-text{text-align:right;font-size:18px;margin-top:10px;',
        'margin-right:10px;margin-bottom:10px}',
        '.dotted-line{width:100%;border-bottom:6px dotted#DCDCDC;',
        'margin-top:30px}</style></head><body>',
        '<div class="container"><!--内容区域--><div class="content">',
        '<div class="left"><img class="image"src="cropped_header.png"/></div>',
        '<div class="right"><div class="right-top">',
        .rstatadoc_html_attr(title), '</div>',
        '<div class="right-middle">',
        '<span style="color:#f05c3b">R</span>',
        '<span style="color:#fed439">S</span>',
        '<span style="color:#fd7446">ta</span>',
        '<span style="color:#71d0f5">ta</span>',
        '<span style="color:#8a9197">&nbsp;学院</span></div>',
        '<div class="right-bottom"><img class="imageqr"src="', qr_src, '"/>',
        '<div class="right-bottom-text"style="color:#f05c3b">',
        '扫码进入<br>RStata 学院～</div></div></div></div>',
        '<!--点状虚线--><div class="dotted-line"></div></div></body></html>')

    html_file <- file.path(work_dir, "rstata_titlepic.html")
    .rstatadoc_write_utf8(html_file, htmlstr)

    pdf_file <- file.path(work_dir, "rstata_titlepic.pdf")
    ## Chrome needs these flags on macOS sandboxes; chrome_print serves the
    ## HTML's own directory, so the relative image / font paths resolve.
    pagedown::chrome_print(
        html_file, pdf_file,
        options = list(paperWidth = 16, paperHeight = 12),
        extra_args = c("--disable-gpu", "--disable-dev-shm-usage",
                       "--no-sandbox"))

    out <- file.path(output_dir, "titlepic.png")
    suppressWarnings(
        pdftools::pdf_convert(pdf_file, dpi = 300, filenames = out,
                              verbose = FALSE))
    if (!file.exists(out)) stop("titlepic conversion failed", call. = FALSE)
    try(knitr::plot_crop(out), silent = TRUE)
    invisible(out)
}

.rstatadoc_resolve_banner <- function(banner) {
    if (length(banner) == 1L && is.character(banner) &&
        !is.na(banner) && tolower(banner) %in% c("random", "auto")) {
        return(.rstatadoc_random_banner())
    }
    banner
}

.rstatadoc_random_banner <- function() {
    base <- stats::runif(1, 0, 1)
    ## Two adjacent warm-ish stops, then two cooler stops across the wheel:
    ## keeps the same gentle warm -> cool feel as the bundled default.
    spread <- c(0, 0.05, 0.42, 0.5)
    sat <- stats::runif(4, .22, .36)
    val <- stats::runif(4, .93, 1)
    cols <- grDevices::hsv((base + spread) %% 1, sat, val)
    angle <- sample(c(105, 115, 125, 135, 145), 1)
    stops <- c(0, 28, 62, 100)
    parts <- sprintf("%s %d%%", cols, stops)
    sprintf("linear-gradient(%ddeg, %s)", angle, paste(parts, collapse = ", "))
}

.rstatadoc_banner_value <- function(banner) {
    if (length(banner) == 1L && (isFALSE(banner) || is.na(banner))) return(NULL)
    if (is.null(banner))
        return("linear-gradient(125deg, #f7b08a 0%, #f8d3a8 28%, #b9cff6 62%, #d9e6ff 100%)")

    banner <- as.character(banner)
    banner <- banner[!is.na(banner) & nzchar(banner)]
    if (!length(banner)) return(NULL)
    if (length(banner) == 1L &&
        grepl("(gradient|image|cross-fade|element)\\s*\\(|^none$", banner))
        return(banner)
    sprintf("linear-gradient(120deg, %s)", paste(banner, collapse = ", "))
}

.rstatadoc_custom_css <- function(banner = NULL, print_footer = TRUE,
                                print_text = "\u5fae\u4fe1\u516c\u4f17\u53f7 RStata") {
    out <- character(0)
    bg <- .rstatadoc_banner_value(banner)
    if (!is.null(bg)) {
        bg <- .rstatadoc_css_string(bg)
        out <- c(out, sprintf(":root { --rstatadoc-banner: %s; --docnav-banner: %s; }",
                              bg, bg))
    }
    if (!isTRUE(print_footer)) {
        out <- c(out,
                 "@media print {",
                 "  @page {",
                 "    @bottom-left { content: none !important; }",
                 "    @bottom-right { content: none !important; }",
                 "  }",
                 "}")
    } else if (length(print_text) && !is.na(print_text[1]) && nzchar(print_text[1])) {
        out <- c(out, sprintf("html { --docnav-print-text: \"%s\"; }",
                              .rstatadoc_css_string(print_text[1])))
    }
    out
}
