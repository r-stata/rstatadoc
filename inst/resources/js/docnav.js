/*! docnav.js -- left outline (TOC) + right figure/table index for tidyfridoc2
 *
 *  This script is injected into rendered documents by tidyfridoc2::html_pretty()
 *  (via --include-in-header) and by tidyfridoc2::inject_docnav() for documents
 *  that were rendered by an older version of the package.
 *
 *  It builds, at runtime, three blocks inside the left panel:
 *    - top    : an outline of every heading, click to jump, scroll-spy highlight
 *    - middle : a QR code block (optional)
 *    - bottom : document statistics: a print / export PDF button, word count,
 *               reading time, a paragraph-length histogram and a paragraph
 *               sentiment line chart
 *  plus the right panel: an index of every figure and table, with a live preview
 *  (thumbnail for images, scaled-down clone for tables).
 *
 *  It also rewrites the document's external hyperlinks so that they open in a
 *  new tab (see externalizeLinks below), which is what makes them clickable at
 *  all when the page is shown inside an embedded preview frame.
 *
 *  Every user-visible string comes from window.docnavConfig (filled in by R);
 *  the only literals kept in here are the Chinese sentiment lexicon entries,
 *  which also match Chinese prose better than a translated copy would.
 */
(function () {
  "use strict";

  var CONF = window.docnavConfig || {};
  var C = {
    toc: CONF.toc !== false,
    media: CONF.media !== false,
    levels: CONF.levels || 3,
    filter: CONF.filter !== false,
    smooth: CONF.smooth !== false,
    breakpoint: CONF.breakpoint || 1480,
    tocTitle: CONF.tocTitle || "Contents",
    mediaTitle: CONF.mediaTitle || "Figures & Tables",
    filterPlaceholder: CONF.filterPlaceholder || "Filter headings",
    backToTop: CONF.backToTop || "Back to top",
    emptyText: CONF.emptyText || "No figures or tables in this document",
    figGroup: CONF.figGroup || "Figures",
    tblGroup: CONF.tblGroup || "Tables",
    closeLabel: CONF.closeLabel || "Collapse panel",
    toggleToc: CONF.toggleToc || "Contents",
    toggleMedia: CONF.toggleMedia || "Figures",
    noPreview: CONF.noPreview || "interactive table",
    qrImage: CONF.qrImage || "",
    qrText: CONF.qrText || "",
    stats: CONF.stats !== false,
    statsTitle: CONF.statsTitle || "Document statistics",
    statWords: CONF.statWords || "Words",
    statRead: CONF.statRead || "Reading time",
    statMinUnit: CONF.statMinUnit || "min",
    statMinShort: CONF.statMinShort || "< 1 min",
    statParaUnit: CONF.statParaUnit || "paras",
    histTitle: CONF.histTitle || "Paragraph length",
    sentTitle: CONF.sentTitle || "Paragraph sentiment",
    sentNote: CONF.sentNote || "lexicon based",
    printLabel: CONF.printLabel || "Print to PDF"
  };

  var STORE_KEY = "docnav-pref-v1";
  var tocItems = [];
  var mediaItems = [];
  var pref = { left: null, right: null };
  /* Some themes (e.g. leonids on wide screens) scroll an inner container
     instead of the window -- then this points at that container. */
  var scrollerEl = null;
  var contentRoot = null;
  var lastWide = null;

  /* ---------------------------------------------------------------- helpers */

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }

  function findScroller(from) {
    var node = from;
    while (node && node !== document.body && node !== document.documentElement) {
      var cs = window.getComputedStyle ? window.getComputedStyle(node) : null;
      var oy = cs ? cs.overflowY : "";
      if ((oy === "auto" || oy === "scroll" || oy === "overlay") &&
          node.scrollHeight > node.clientHeight + 4) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function scrollHost() { return scrollerEl || window; }

  function scrollTopNow() {
    if (scrollerEl) return scrollerEl.scrollTop;
    return window.pageYOffset || document.documentElement.scrollTop ||
           document.body.scrollTop || 0;
  }

  function doScrollTo(y) {
    if (y < 0) y = 0;
    var opt = { top: y, behavior: C.smooth ? "smooth" : "auto" };
    if (scrollerEl) {
      if (typeof scrollerEl.scrollTo === "function") {
        try { scrollerEl.scrollTo(opt); return; } catch (e) { /* fall through */ }
      }
      scrollerEl.scrollTop = y;
      return;
    }
    window.scrollTo(opt);
  }

  function viewportTop() {
    return scrollerEl ? scrollerEl.getBoundingClientRect().top : 0;
  }

  function viewportHeight() {
    if (scrollerEl) return scrollerEl.clientHeight;
    return window.innerHeight || document.documentElement.clientHeight;
  }

  function atDocumentBottom() {
    if (scrollerEl) {
      return scrollerEl.scrollTop + scrollerEl.clientHeight >= scrollerEl.scrollHeight - 8;
    }
    var vh = viewportHeight();
    var dh = Math.max(document.documentElement.scrollHeight,
                      document.body.scrollHeight);
    if (!(dh > vh + 16)) return false;
    return scrollTopNow() + vh >= dh - 8;
  }

  function loadPref() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          pref.left = (o.left === true || o.left === false) ? o.left : null;
          pref.right = (o.right === true || o.right === false) ? o.right : null;
        }
      }
    } catch (e) { /* private mode -- ignore */ }
  }

  function savePref() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(pref)); }
    catch (e) { /* ignore */ }
  }

  function isFullWidth() { return window.innerWidth >= C.breakpoint; }

  /* ------------------------------------------------------- content picking */

  function pickRoot() {
    var sels = [
      "article.post-content",
      "#main-content",
      ".entry-content",
      ".main-content",
      "#post",
      "#content-wrapper",
      "#container",
      "#main",
      "article",
      "body"
    ];
    for (var i = 0; i < sels.length; i++) {
      var el = $(sels[i]);
      if (!el || el.closest(".docnav-panel")) continue;
      if ($$("h2, h3", el).length && (el.textContent || "").length > 200) return el;
    }
    return document.body;
  }

  function skipHeading(h) {
    if (h.classList.contains("toc-ignore")) return true;
    if (h.classList.contains("title") || h.classList.contains("subtitle") ||
        h.classList.contains("author") || h.classList.contains("date")) return true;
    if (h.closest("header, .page-header, .header-title, .docnav-head")) return true;
    if (h.closest("#TOC, .tocify, .list-group")) return true;
    return false;
  }

  function slug(text, i) {
    var s = text.replace(/\s+/g, "-")
                .replace(/[^\w\u4e00-\u9fa5-]/g, "")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
    if (!s) s = "section";
    return "docnav-" + s + "-" + (i + 1);
  }

  function collectHeadings(root) {
    var out = [];
    var used = {};
    var nodes = $$("h1, h2, h3, h4, h5, h6", root);
    for (var i = 0; i < nodes.length; i++) {
      var h = nodes[i];
      if (skipHeading(h)) continue;
      var lvl = parseInt(h.tagName.charAt(1), 10);
      if (lvl > C.levels) continue;
      var text = (h.textContent || "").replace(/\s+/g, " ").trim();
      if (!text) continue;
      if (/^[\u00a9(]/.test(text)) continue;           /* e.g. the RStata footer */
      if (h.closest(".docnav-panel")) continue;

      var sec = (h.parentNode && h.parentNode.classList &&
                 h.parentNode.classList.contains("section")) ? h.parentNode : null;
      var holder = sec || h;
      var id = h.getAttribute("id") || (sec ? sec.getAttribute("id") : "") || "";
      if (!id) id = slug(text, i);
      if (used[id]) id = id + "-" + i;
      used[id] = true;
      holder.setAttribute("id", id);

      out.push({ el: h, id: id, text: text, level: lvl });
    }
    return out;
  }

  function isInteractive(el) {
    if (el.closest(".html-widget, .datatables, .dataTables_wrapper, .js-plotly-plot, .leaflet")) {
      return true;
    }
    return !!el.querySelector("input, select, textarea, button");
  }

  function collectMedia(root) {
    var out = [];
    var nodes = $$("img, table", root);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest(".docnav-panel, .docnav-toolbar, #TOC")) continue;
      if (el.closest("pre, code, .sourceCode")) continue;
      if (el.closest(".docnav-thumb")) continue;
      if (el.classList && el.classList.contains("docnav-thumb-img")) continue;

      if (el.tagName.toLowerCase() === "img") {
        var src = el.currentSrc || el.getAttribute("src") || "";
        if (!src) continue;
        var w = el.naturalWidth || parseInt(el.getAttribute("width") || "0", 10) || 0;
        var h = el.naturalHeight || parseInt(el.getAttribute("height") || "0", 10) || 0;
        if (w && h && (w < 90 || h < 50)) continue;      /* skip icons / logos */
        out.push({ kind: "fig", el: el });
      } else {
        out.push({ kind: "tbl", el: el, interactive: isInteractive(el) });
      }
    }
    return out;
  }

  function cleanCaption(s) {
    s = (s || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    var m = s.match(/^(?:figure|fig\.?|table|图|表)\s*\d+\s*[:：.\-—]?\s*/i);
    if (m) s = s.slice(m[0].length).trim();
    return s;
  }

  function titleFromHeadings(heads, el) {
    var title = "";
    for (var i = 0; i < heads.length; i++) {
      var pos = heads[i].el.compareDocumentPosition(el);
      if (pos & 4 /* DOCUMENT_POSITION_FOLLOWING */) title = heads[i].text;
      else break;
    }
    return title;
  }

  function labelMedia(media, heads) {
    var nf = 0;
    var nt = 0;
    for (var i = 0; i < media.length; i++) {
      var it = media[i];
      var anchor, flashEl, capText = "";

      if (it.kind === "fig") {
        nf += 1;
        it.badge = C.figGroup + " " + nf;
        var figDiv = it.el.closest(".figure");
        anchor = figDiv || it.el;
        flashEl = anchor;
        if (figDiv) {
          var cap = figDiv.querySelector("p.caption, .caption");
          if (cap) capText = cleanCaption(cap.textContent);
        }
        if (!capText) capText = cleanCaption(it.el.getAttribute("alt") || "");
      } else {
        nt += 1;
        it.badge = C.tblGroup + " " + nt;
        anchor = it.el;
        flashEl = it.el;
        var tc = it.el.querySelector("caption");
        if (tc) capText = cleanCaption(tc.textContent);
        if (!capText) {
          var nx = it.el.nextElementSibling;
          if (nx && nx.classList && nx.classList.contains("caption")) {
            capText = cleanCaption(nx.textContent);
          }
        }
      }

      if (!capText) capText = titleFromHeadings(heads, anchor);
      it.capText = capText;
      it.anchor = anchor;
      it.scrollEl = anchor;
      it.flashEl = flashEl;
      var want = "docnav-" + (it.kind === "fig" ? "fig" : "tbl") + "-" +
                 (it.kind === "fig" ? nf : nt);
      var has = anchor.getAttribute("id");
      it.id = has || want;
      if (!has) anchor.setAttribute("id", want);
      anchor.classList.add("docnav-anchor");
    }
    return media;
  }

  /* ------------------------------------------------------------- previews */

  function previewNode(it) {
    var box = mk("div", "docnav-thumb");
    if (it.kind === "fig") {
      var im = mk("img", "docnav-thumb-img");
      im.setAttribute("aria-hidden", "true");
      im.alt = "";
      im.src = it.el.currentSrc || it.el.getAttribute("src") || "";
      box.appendChild(im);
      return box;
    }
    box.className = "docnav-thumb is-table";
    if (it.interactive) {
      box.appendChild(mk("div", "docnav-thumb-placeholder", C.noPreview));
      return box;
    }
    var wrap = mk("div", "docnav-mini");
    var clone = it.el.cloneNode(true);
    clone.removeAttribute("id");
    $$("[id]", clone).forEach(function (n) { n.removeAttribute("id"); });
    $$("a", clone).forEach(function (n) { n.removeAttribute("href"); });
    wrap.appendChild(clone);
    box.appendChild(wrap);
    return box;
  }

  /* ------------------------------------------------------- document stats */

  var SVG_NS = "http://www.w3.org/2000/svg";
  /* The charts are drawn in a 240 x 80 user-unit box and scaled to the width
     of the left panel (~220px), so text has to be sized generously here to
     stay legible on screen. */
  var CH_W = 240, CH_H = 80, CH_L = 36, CH_R = 234, CH_TOP = 9, CH_BASE = 58,
      CH_LABEL = 72;

  function svgEl(tag, attrs, txt) {
    var e = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
      }
    }
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }

  var CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

  function countChars(s) {
    var cjk = (s.match(CJK_RE) || []).length;
    var latin = (s.replace(CJK_RE, " ").match(/[A-Za-z0-9][A-Za-z0-9_'.-]*/g) || []).length;
    return { cjk: cjk, latin: latin, total: cjk + latin };
  }

  function groupDigits(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  /* Prose blocks of the document: text-bearing blocks outside code. */
  function proseBlocks(root) {
    var nodes = $$("p, li, h1, h2, h3, h4, h5, h6, td, th, dd", root);
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest(".docnav-panel, #TOC, pre, code, .sourceCode, .footnotes, .docnav-toc")) continue;
      var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!txt) continue;
      out.push({ text: txt, isPara: el.tagName.toLowerCase() === "p" });
    }
    return out;
  }

  /* --------------------------------------------------- lexicon sentiment */

  var LEX = {
    "成功": 1, "顺利": 1, "完成": 0.8, "方便": 1, "便捷": 1, "简单": 0.9, "简洁": 1,
    "清晰": 1, "稳定": 1, "高效": 1, "优势": 1, "优点": 1, "推荐": 1.1, "重要": 0.6,
    "关键": 0.6, "强大": 1.1, "灵活": 0.9, "丰富": 0.9, "完整": 0.8, "准确": 0.9,
    "精确": 0.8, "正确": 0.8, "一致": 0.7, "可靠": 1, "实用": 0.9, "美观": 0.9,
    "优雅": 0.9, "漂亮": 0.9, "优秀": 1.2, "出色": 1.2, "提升": 0.8, "提高": 0.7,
    "增长": 0.6, "改善": 0.8, "优化": 0.7, "领先": 0.9, "保证": 0.7, "轻松": 1,
    "容易": 0.9, "省事": 0.9, "免费": 0.7, "开源": 0.6, "严谨": 0.8, "规范": 0.7,
    "成熟": 0.8, "主流": 0.5, "合理": 0.8, "满意": 1, "值得": 0.7, "欢迎": 0.8,
    "喜欢": 1, "感谢": 1, "好": 0.7, "棒": 1,
    "失败": -1.1, "错误": -1, "报错": -1, "异常": -1, "问题": -0.7, "麻烦": -0.9,
    "复杂": -0.7, "困难": -0.9, "难以": -0.8, "无法": -0.9, "不能": -0.6,
    "崩溃": -1.2, "冲突": -0.9, "臃肿": -0.8, "冗余": -0.7, "缺失": -0.8,
    "缺少": -0.8, "忽略": -0.6, "警告": -0.7, "风险": -0.7, "坑": -0.9,
    "缺点": -0.9, "不足": -0.8, "限制": -0.6, "繁琐": -0.9, "冗长": -0.7,
    "混乱": -0.9, "模糊": -0.6, "过时": -0.7, "废弃": -0.7, "危险": -0.9,
    "遗憾": -0.7, "可惜": -0.7, "担心": -0.7, "慢": -0.6, "卡": -0.6, "难": -0.7,
    "success": 1, "error": -1, "warning": -0.6, "fail": -1, "failed": -1,
    "missing": -0.6, "easy": 0.8, "hard": -0.6, "bug": -0.9, "issue": -0.6,
    "problem": -0.8, "works": 0.7, "better": 0.7, "best": 0.9
  };

  var NEG_RE = /(不|没|无|非|未|别)$/;
  var DEG_RE = /(非常|特别|十分|极其|很|太)$/;
  var MOD_RE = /(有点|略微|稍微|比较|较)$/;

  /* A deliberately simple lexicon based score in [-1, 1]. */
  function sentimentOf(text) {
    var t = text.toLowerCase();
    var score = 0;
    for (var w in LEX) {
      if (!LEX.hasOwnProperty(w)) continue;
      var first = t.indexOf(w);
      if (first === -1) continue;
      var n = 0, from = 0, idx;
      while ((idx = t.indexOf(w, from)) !== -1 && n < 8) { n += 1; from = idx + w.length; }
      var pre = t.slice(Math.max(0, first - 3), first);
      var wgt = LEX[w];
      if (NEG_RE.test(pre)) wgt = -wgt * 0.8;
      else if (DEG_RE.test(pre)) wgt *= 1.5;
      else if (MOD_RE.test(pre)) wgt *= 0.75;
      score += wgt * n;
    }
    var len = t.replace(/\s/g, "").length || 1;
    var norm = score / Math.sqrt(len);
    if (norm > 1) norm = 1;
    if (norm < -1) norm = -1;
    return Math.round(norm * 1000) / 1000;
  }

  /* ---------------------------------------------------------- svg charts */

  function histogramSVG(values) {
    /* Five buckets with short axis labels: the panel is only ~220px wide and
       ships a 240-unit wide viewBox, so a label of eight characters would
       exactly fill its slot and touch its neighbours. The exact range is still
       available in the <title> tooltip. */
    var bins = [0, 50, 200, 500, 1000];
    var labels = ["\u226450", "50+", "200+", "500+", "1000+"];
    var ranges = ["0-50", "50-200", "200-500", "500-1000", "1000+"];
    var counts = [0, 0, 0, 0, 0];
    var i, j, v;
    for (i = 0; i < values.length; i++) {
      v = values[i];
      for (j = bins.length - 1; j >= 0; j--) {
        if (v >= bins[j]) { counts[j] += 1; break; }
      }
    }
    var svg = svgEl("svg", {
      viewBox: "0 0 " + CH_W + " " + CH_H, class: "docnav-chart",
      role: "img", "aria-label": C.histTitle, preserveAspectRatio: "xMidYMid meet"
    });
    svg.appendChild(svgEl("line", {
      x1: CH_L, y1: CH_BASE + 0.5, x2: CH_R, y2: CH_BASE + 0.5, class: "docnav-chart-axis"
    }));

    var maxC = 0;
    for (i = 0; i < counts.length; i++) maxC = Math.max(maxC, counts[i]);
    var n = counts.length;
    var gap = 5;
    var bw = ((CH_R - CH_L) - gap * (n - 1)) / n;
    var maxH = CH_BASE - CH_TOP - 10;

    for (i = 0; i < n; i++) {
      var x = CH_L + i * (bw + gap);
      var cy = CH_BASE;
      if (counts[i] > 0 && maxC > 0) {
        var h = Math.max(2, Math.round(counts[i] / maxC * maxH));
        var bar = svgEl("rect", {
          x: x.toFixed(1), y: (CH_BASE - h).toFixed(1),
          width: bw.toFixed(1), height: h.toFixed(1), rx: 1.5,
          class: "docnav-chart-bar"
        });
        bar.appendChild(svgEl("title", null,
          ranges[i] + " \u5b57 \u00d7 " + counts[i]));
        svg.appendChild(bar);
        cy = CH_BASE - h;
        svg.appendChild(svgEl("text", {
          x: (x + bw / 2).toFixed(1), y: (cy - 2.5).toFixed(1),
          class: "docnav-chart-num", "text-anchor": "middle"
        }, String(counts[i])));
      }
      svg.appendChild(svgEl("text", {
        x: (x + bw / 2).toFixed(1), y: CH_LABEL,
        class: "docnav-chart-lab", "text-anchor": "middle"
      }, labels[i]));
    }

    if (maxC > 0) {
      svg.appendChild(svgEl("text", {
        x: CH_L - 4, y: CH_TOP + 6, class: "docnav-chart-lab", "text-anchor": "end"
      }, String(maxC)));
      svg.appendChild(svgEl("text", {
        x: CH_L - 4, y: CH_BASE, class: "docnav-chart-lab", "text-anchor": "end"
      }, "0"));
    }
    return svg;
  }

  function sentimentSVG(scores) {
    var n = scores.length;
    var svg = svgEl("svg", {
      viewBox: "0 0 " + CH_W + " " + CH_H, class: "docnav-chart",
      role: "img", "aria-label": C.sentTitle, preserveAspectRatio: "xMidYMid meet"
    });
    if (!n) return svg;

    var maxAbs = 0, i;
    for (i = 0; i < n; i++) maxAbs = Math.max(maxAbs, Math.abs(scores[i]));
    maxAbs = Math.max(0.1, Math.ceil(maxAbs * 100) / 100);

    var mid = (CH_TOP + CH_BASE) / 2;
    var half = (CH_BASE - CH_TOP) / 2 - 2;
    function px(i) { return n <= 1 ? (CH_L + CH_R) / 2 : CH_L + i * (CH_R - CH_L) / (n - 1); }
    function py(s) { return mid - (s / maxAbs) * half; }

    svg.appendChild(svgEl("line", {
      x1: CH_L, y1: mid.toFixed(1), x2: CH_R, y2: mid.toFixed(1), class: "docnav-chart-zero"
    }));

    var pts = [];
    for (i = 0; i < n; i++) pts.push(px(i).toFixed(1) + "," + py(scores[i]).toFixed(1));
    if (n > 1) {
      svg.appendChild(svgEl("polyline", { points: pts.join(" "), class: "docnav-chart-line" }));
    }
    if (n <= 120) {
      for (i = 0; i < n; i++) {
        var dot = svgEl("circle", {
          cx: px(i).toFixed(1), cy: py(scores[i]).toFixed(1), r: 1.6,
          class: "docnav-chart-dot"
        });
        dot.appendChild(svgEl("title", null, (i + 1) + ": " + scores[i].toFixed(2)));
        svg.appendChild(dot);
      }
    }

    svg.appendChild(svgEl("text", {
      x: CH_L - 4, y: CH_TOP + 6, class: "docnav-chart-lab", "text-anchor": "end"
    }, "+" + maxAbs.toFixed(2)));
    svg.appendChild(svgEl("text", {
      x: CH_L - 4, y: (mid + 3).toFixed(1), class: "docnav-chart-lab", "text-anchor": "end"
    }, "0"));
    svg.appendChild(svgEl("text", {
      x: CH_L - 4, y: CH_BASE, class: "docnav-chart-lab", "text-anchor": "end"
    }, "-" + maxAbs.toFixed(2)));
    if (n > 1) {
      svg.appendChild(svgEl("text", {
        x: CH_L, y: CH_LABEL, class: "docnav-chart-lab", "text-anchor": "middle"
      }, "1"));
      svg.appendChild(svgEl("text", {
        x: CH_R, y: CH_LABEL, class: "docnav-chart-lab", "text-anchor": "middle"
      }, String(n)));
    }
    return svg;
  }

  function chartBlock(title, note, svg) {
    var box = mk("div", "docnav-chart-box");
    var head = mk("div", "docnav-chart-title");
    head.appendChild(mk("span", "docnav-chart-name", title));
    if (note) head.appendChild(mk("span", "docnav-chart-note", note));
    box.appendChild(head);
    box.appendChild(svg);
    return box;
  }

  /* The statistics block, shown below the QR code block. */
  function buildStats() {
    if (!C.stats || !contentRoot) return null;
    var blocks = proseBlocks(contentRoot);
    var paras = [];
    var i, chars = 0, cjk = 0, latin = 0;
    var paraLens = [], scores = [], sum = 0;
    for (i = 0; i < blocks.length; i++) {
      var c = countChars(blocks[i].text);
      cjk += c.cjk;
      latin += c.latin;
      if (blocks[i].isPara) {
        paras.push(blocks[i].text);
        paraLens.push(c.total);
        var s = sentimentOf(blocks[i].text);
        scores.push(s);
        sum += s;
      }
    }
    chars = cjk + latin;

    var box = mk("div", "docnav-stats");

    /* The print action sits in the title row: it is the first thing the user
       asked for, and keeping it out of the scrolling part of the block means
       it is always reachable. */
    var head = mk("div", "docnav-stats-head");
    head.appendChild(mk("span", "docnav-stats-title", C.statsTitle));
    var btn = mk("button", "docnav-print", C.printLabel);
    btn.type = "button";
    btn.title = C.printLabel;
    btn.addEventListener("click", function () {
      try { window.print(); } catch (e) { /* ignore */ }
    });
    head.appendChild(btn);
    box.appendChild(head);

    var metrics = mk("div", "docnav-metrics");
    function metric(value, key) {
      var m = mk("div", "docnav-metric");
      m.appendChild(mk("span", "docnav-metric-val", value));
      m.appendChild(mk("span", "docnav-metric-key", key));
      metrics.appendChild(m);
    }
    metric(groupDigits(chars), C.statWords);
    var minutes = chars / 400;
    metric(minutes < 1 ? C.statMinShort : Math.round(minutes) + " " + C.statMinUnit,
          C.statRead);
    box.appendChild(metrics);

    var nFig = 0, nTbl = 0;
    for (i = 0; i < mediaItems.length; i++) {
      if (mediaItems[i].kind === "fig") nFig += 1; else nTbl += 1;
    }
    box.appendChild(mk("div", "docnav-stats-meta",
      paras.length + " " + C.statParaUnit + " \u00b7 " + C.figGroup + " " + nFig +
      " \u00b7 " + C.tblGroup + " " + nTbl));

    if (paraLens.length) {
      box.appendChild(chartBlock(C.histTitle, "", histogramSVG(paraLens)));
      var mean = sum / scores.length;
      var meanTxt = (mean >= 0 ? "+" : "") + mean.toFixed(2);
      box.appendChild(chartBlock(C.sentTitle, meanTxt, sentimentSVG(scores)));
      box.appendChild(mk("div", "docnav-stats-note", C.sentNote));
    }

    return box;
  }

  /* ------------------------------------------------------------- panel DOM */

  function iconButton(title, onClick) {
    var b = mk("button", "docnav-icon-btn", "\u00d7");
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("click", onClick);
    return b;
  }

  /* QR code block, pinned under the outline so that it stays visible while
     the outline itself scrolls. */
  function qrBlock() {
    if (!C.qrImage) return null;
    var box = mk("div", "docnav-qr");
    var im = mk("img", "docnav-qr-img");
    im.src = C.qrImage;
    im.alt = C.qrText || "";
    box.appendChild(im);
    if (C.qrText) box.appendChild(mk("div", "docnav-qr-text", C.qrText));
    return box;
  }

  function buildLeftPanel() {
    var p = mk("aside", "docnav-panel docnav-panel-left");
    p.id = "docnav-panel-left";
    p.setAttribute("aria-label", C.tocTitle);

    var head = mk("div", "docnav-head");
    head.appendChild(mk("div", "docnav-title", C.tocTitle));
    var cnt = mk("span", "docnav-count", "0");
    cnt.id = "docnav-left-count";
    head.appendChild(cnt);
    head.appendChild(iconButton(C.closeLabel, function () { setPref("left", false); }));
    p.appendChild(head);

    var body = mk("div", "docnav-body");
    body.id = "docnav-left-body";

    if (C.filter) {
      var inp = mk("input", "docnav-filter");
      inp.id = "docnav-filter";
      inp.type = "search";
      inp.placeholder = C.filterPlaceholder;
      inp.setAttribute("aria-label", C.filterPlaceholder);
      body.appendChild(inp);
    }

    var nav = mk("nav", "docnav-toc");
    nav.id = "docnav-toc";
    body.appendChild(nav);

    var foot = mk("div", "docnav-foot");
    var top = mk("a", "docnav-top-link", "\u2191 " + C.backToTop);
    top.href = "#";
    top.id = "docnav-back-to-top";
    top.addEventListener("click", function (e) {
      e.preventDefault();
      doScrollTo(0);
      if (!isFullWidth()) closePanels();
    });
    foot.appendChild(top);
    body.appendChild(foot);

    p.appendChild(body);

    var qr = qrBlock();
    if (qr) p.appendChild(qr);

    var st = buildStats();
    if (st) p.appendChild(st);

    return p;
  }

  function buildRightPanel() {
    var p = mk("aside", "docnav-panel docnav-panel-right");
    p.id = "docnav-panel-right";
    p.setAttribute("aria-label", C.mediaTitle);

    var head = mk("div", "docnav-head");
    head.appendChild(mk("div", "docnav-title", C.mediaTitle));
    var cnt = mk("span", "docnav-count", "0");
    cnt.id = "docnav-right-count";
    head.appendChild(cnt);
    head.appendChild(iconButton(C.closeLabel, function () { setPref("right", false); }));
    p.appendChild(head);

    var body = mk("div", "docnav-body");
    body.id = "docnav-right-body";
    p.appendChild(body);
    return p;
  }

  function buildToolbar() {
    var bar = mk("div", "docnav-toolbar");
    if (C.toc) {
      var bl = mk("button", "docnav-btn docnav-btn-left", C.toggleToc);
      bl.type = "button";
      bl.id = "docnav-btn-left";
      bl.addEventListener("click", function () { toggle("left"); });
      bar.appendChild(bl);
    }
    if (C.media) {
      var br = mk("button", "docnav-btn docnav-btn-right", C.toggleMedia);
      br.type = "button";
      br.id = "docnav-btn-right";
      br.addEventListener("click", function () { toggle("right"); });
      bar.appendChild(br);
    }
    return bar;
  }

  function buildTocList(heads) {
    var nav = $("#docnav-toc");
    if (!nav) return;
    var minLevel = heads.length ? heads[0].level : 2;
    for (var i = 0; i < heads.length; i++) minLevel = Math.min(minLevel, heads[i].level);

    for (var j = 0; j < heads.length; j++) {
      var h = heads[j];
      var a = mk("a", "docnav-toc-link docnav-l" + Math.min(h.level - minLevel, 5));
      a.href = "#" + h.id;
      a.textContent = h.text;
      a.title = h.text;
      a.setAttribute("data-text", h.text.toLowerCase());
      (function (item, link) {
        link.addEventListener("click", function (e) {
          e.preventDefault();
          jumpTo(item.el, item.id, item.el);
          if (!isFullWidth()) closePanels();
        });
      })(h, a);
      var li = mk("div", "docnav-toc-item");
      li.appendChild(a);
      h.link = a;
      nav.appendChild(li);
    }
    if (!heads.length) nav.appendChild(mk("div", "docnav-empty", C.emptyText));
  }

  function buildMediaList(media) {
    var body = $("#docnav-right-body");
    if (!body) return;
    var figs = media.filter(function (m) { return m.kind === "fig"; });
    var tbls = media.filter(function (m) { return m.kind === "tbl"; });

    if (!media.length) {
      body.appendChild(mk("div", "docnav-empty", C.emptyText));
      return;
    }

    var groups = [
      { title: C.figGroup, items: figs },
      { title: C.tblGroup, items: tbls }
    ];

    for (var g = 0; g < groups.length; g++) {
      if (!groups[g].items.length) continue;
      var gt = mk("div", "docnav-group-title",
                  groups[g].title + " (" + groups[g].items.length + ")");
      body.appendChild(gt);
      for (var i = 0; i < groups[g].items.length; i++) {
        body.appendChild(mediaNode(groups[g].items[i]));
      }
    }
  }

  function mediaNode(it) {
    var a = mk("a", "docnav-media");
    a.href = "#" + it.id;
    a.appendChild(previewNode(it));
    var cap = mk("div", "docnav-cap");
    cap.appendChild(mk("span", "docnav-badge", it.badge));
    if (it.capText) cap.appendChild(mk("span", "docnav-ttl", it.capText));
    a.appendChild(cap);
    a.title = it.badge + (it.capText ? " " + it.capText : "");
    a.addEventListener("click", function (e) {
      e.preventDefault();
      jumpTo(it.scrollEl, it.id, it.flashEl);
      if (!isFullWidth()) closePanels();
    });
    it.node = a;
    return a;
  }

  /* --------------------------------------------------------------- actions */

  function flash(el) {
    if (!el || !el.classList) return;
    el.classList.remove("docnav-flash");
    void el.offsetWidth;                       /* restart the animation */
    el.classList.add("docnav-flash");
    window.setTimeout(function () { el.classList.remove("docnav-flash"); }, 1700);
  }

  function jumpTo(scrollEl, id, flashEl) {
    if (!scrollEl) return;
    var y = scrollEl.getBoundingClientRect().top - viewportTop() + scrollTopNow() - 14;
    doScrollTo(y);
    if (id) {
      try { window.history.replaceState(null, "", "#" + id); }
      catch (e) {
        try { window.history.replaceState(null, "", "#" + encodeURIComponent(id)); }
        catch (e2) { /* ignore */ }
      }
    }
    flash(flashEl || scrollEl);
    window.setTimeout(update, 80);
  }

  function setPref(side, value) {
    pref[side] = value;
    savePref();
    applyState();
  }

  function toggle(side) {
    var open = document.documentElement.classList.contains("docnav-" + side + "-open");
    var next = !open;
    if (next && !isFullWidth()) {
      pref[side === "left" ? "right" : "left"] = false;
    }
    pref[side] = next;
    savePref();
    applyState();
    update();
  }

  function closePanels() {
    pref.left = false;
    pref.right = false;
    savePref();
    applyState();
  }

  function applyState() {
    var html = document.documentElement;
    var wide = isFullWidth();

    /* The window crossed the breakpoint: go back to the automatic state,
       i.e. both panels are shown on a wide window and hidden on a narrow
       one. Manual choices made at the current window size are kept. */
    if (lastWide !== wide) {
      pref.left = null;
      pref.right = null;
      savePref();
      lastWide = wide;
    }

    html.classList.toggle("docnav-overlay", !wide);

    var leftOpen = C.toc && (pref.left === null ? wide : !!pref.left);
    var rightOpen = C.media && (pref.right === null ? wide : !!pref.right);
    html.classList.toggle("docnav-left-open", leftOpen);
    html.classList.toggle("docnav-right-open", rightOpen);

    var allOpen = wide && (!C.toc || leftOpen) && (!C.media || rightOpen);
    html.classList.toggle("docnav-toolbar-show", (C.toc || C.media) && !allOpen);

    var bl = $("#docnav-btn-left");
    var br = $("#docnav-btn-right");
    if (bl) bl.classList.toggle("is-on", leftOpen);
    if (br) br.classList.toggle("is-on", rightOpen);
  }

  /* -------------------------------------------------------------- spy/active */

  function activeIndexOf(list, offset) {
    var idx = -1;
    var base = viewportTop();
    for (var i = 0; i < list.length; i++) {
      var r = list[i].scrollEl.getBoundingClientRect();
      if (r.top - base - offset <= 0) idx = i; else break;
    }
    if (atDocumentBottom()) idx = list.length - 1;
    if (idx < 0 && list.length) idx = 0;
    return idx;
  }

  function keepVisible(container, node) {
    if (!container || !node) return;
    if (container.scrollHeight <= container.clientHeight + 1) return;
    var cr = container.getBoundingClientRect();
    var nr = node.getBoundingClientRect();
    var pad = 10;
    if (nr.top < cr.top + pad) {
      container.scrollTop -= (cr.top + pad - nr.top);
    } else if (nr.bottom > cr.bottom - pad) {
      container.scrollTop += (nr.bottom - cr.bottom + pad);
    }
  }

  var hovering = false;

  function update() {
    if (C.toc && tocItems.length) {
      var ti = activeIndexOf(tocItems, 100);
      for (var i = 0; i < tocItems.length; i++) {
        var it = tocItems[i];
        if (!it.link) continue;
        var on = (i === ti);
        var changed = it.link.classList.contains("is-active") !== on;
        it.link.classList.toggle("is-active", on);
        if (on && changed && !hovering) keepVisible($("#docnav-left-body"), it.link);
      }
    }
    if (C.media && mediaItems.length) {
      var mi = activeIndexOf(mediaItems, Math.round(viewportHeight() * 0.35));
      for (var j = 0; j < mediaItems.length; j++) {
        var m = mediaItems[j];
        if (!m.node) continue;
        var on2 = (j === mi);
        m.node.classList.toggle("is-active", on2);
        if (on2 && !hovering) keepVisible($("#docnav-right-body"), m.node);
      }
    }
  }

  function setCount() {
    var left = $("#docnav-left-count");
    if (left) {
      var vis = tocItems.filter(function (it) {
        return !it.link || !it.link.parentNode.classList.contains("is-hidden");
      }).length;
      left.textContent = String(vis);
    }
    var right = $("#docnav-right-count");
    if (right) right.textContent = String(mediaItems.length);
  }

  function bindFilter() {
    var inp = $("#docnav-filter");
    if (!inp) return;
    inp.addEventListener("input", function () {
      var q = (inp.value || "").trim().toLowerCase();
      for (var i = 0; i < tocItems.length; i++) {
        var it = tocItems[i];
        if (!it.link) continue;
        var hit = !q || it.link.getAttribute("data-text").indexOf(q) !== -1;
        it.link.parentNode.classList.toggle("is-hidden", !hit);
      }
      setCount();
    });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { inp.value = ""; inp.dispatchEvent(new Event("input")); }
    });
  }

  function bind() {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; update(); });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    if (scrollerEl) scrollerEl.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () {
      scrollerEl = findScroller(contentRoot);
      applyState();
      update();
    });

    var left = $("#docnav-left-body");
    var right = $("#docnav-right-body");
    [left, right].forEach(function (el) {
      if (!el) return;
      el.addEventListener("mouseenter", function () { hovering = true; });
      el.addEventListener("mouseleave", function () { hovering = false; });
    });

    var bd = $("#docnav-backdrop");
    if (bd) bd.addEventListener("click", closePanels);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !isFullWidth()) closePanels();
    });

    bindFilter();
    setCount();
  }

  /* ----------------------------------------------------------------- start */

  /*
     Make the hyperlinks of the document actually openable.

     A plain `<a href="https://...">` in a self-contained HTML file is fine in a
     normal browser tab, but as soon as the document is shown inside an embedded
     preview pane (an iframe with a restricted sandbox) the click is swallowed:
     the frame is not allowed to navigate itself, so nothing happens at all.
     Opening external targets in a new tab sidesteps that, and it also keeps the
     reader's place in a long tutorial. Internal anchors (#id), relative links
     (local files next to the document) and non-web schemes (mailto:, tel:) are
     deliberately left untouched.
  */
  function externalizeLinks(root) {
    if (!root) return 0;
    var links = $$("a[href]", root);
    var n = 0;
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.closest && a.closest(".docnav-panel")) continue;
      var href = a.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#") continue;
      if (!/^(https?:)?\/\//i.test(href)) continue;
      if (a.getAttribute("target") === "_blank") continue;
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
      n++;
    }
    return n;
  }

  function init() {
    if ($("#docnav-panel-left") || $("#docnav-panel-right")) return;

    var root = pickRoot();
    contentRoot = root;
    scrollerEl = findScroller(root);
    externalizeLinks(root);
    var heads = collectHeadings(root);
    var media = labelMedia(collectMedia(root), heads);
    if (!heads.length && !media.length) return;

    for (var q = 0; q < heads.length; q++) {
      heads[q].scrollEl = heads[q].el;
      heads[q].flashEl = heads[q].el;
    }

    tocItems = heads;
    mediaItems = media;

    document.documentElement.classList.add("docnav-enabled");
    document.body.classList.add("docnav-enabled");

    var bd = mk("div", "docnav-backdrop");
    bd.id = "docnav-backdrop";
    document.body.appendChild(bd);

    if (C.toc) {
      document.body.appendChild(buildLeftPanel());
      buildTocList(heads);
    }
    if (C.media) {
      document.body.appendChild(buildRightPanel());
      buildMediaList(media);
    }
    document.body.appendChild(buildToolbar());

    loadPref();
    lastWide = isFullWidth();
    bind();
    applyState();
    update();
  }

  function boot() {
    if (document.readyState === "complete") { init(); return; }
    var done = false;
    function once() { if (done) return; done = true; init(); }
    window.addEventListener("load", once);
    window.setTimeout(once, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
