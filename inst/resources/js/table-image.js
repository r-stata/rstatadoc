/* table-image.js -- export HTML tables as PNG / SVG.
   Renders the table to a standalone SVG using measured cell geometry from the
   live DOM (fonts, padding, borders), then either saves the SVG or rasterises
   it through a canvas for a high-resolution PNG. No external dependencies. */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var PNG_SCALE = 4;
  var CJK = /[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/;

  /* Visual constants mirrored from doc.css so exports match the page. */
  var RADIUS = 12;
  var PAD_X = 12;
  var PAD_Y = 9;
  var FONT_SIZE = 14;
  var CAPTION_SIZE = 13;
  var LINE = "rgba(31,45,61,.13)";
  var HEADER_BG = "#eef2f4";
  var ZEBRA_BG = "#fafbfc";
  var BODY_BG = "rgba(255,255,255,.58)";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function escapeXml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;",
               '"': "&quot;", "'": "&apos;" }[c];
    });
  }

  function splitCjk(text) {
    var runs = [];
    var buf = "", isCjk = null;
    for (var i = 0; i < text.length; i++) {
      var flag = CJK.test(text.charAt(i));
      if (isCjk !== null && flag !== isCjk) {
        runs.push({ t: buf, cjk: isCjk });
        buf = "";
      }
      isCjk = flag;
      buf += text.charAt(i);
    }
    if (buf) runs.push({ t: buf, cjk: isCjk });
    return runs;
  }

  function fontFamilyFor(cell) {
    var ff = window.getComputedStyle(cell).fontFamily;
    /* CJK-only face first: Latin keeps FiraCode, Chinese uses WenKai. */
    var cjk = window.__rstatadocCjkFont;
    if (cjk) {
      return cjk.family + ", " + ff;
    }
    return ff;
  }

  /* font-family values carry double quotes; escape them for XML attributes. */
  function ffAttr(cell) {
    return escapeXml(fontFamilyFor(cell));
  }

  function fontCss() {
    var cjk = window.__rstatadocCjkFont;
    return cjk ? cjk.css : "";
  }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function saveSvg(svg, filename) {
    saveBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), filename);
  }

  function savePng(svg, filename, width, height) {
    var blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = Math.ceil(width * PNG_SCALE);
      canvas.height = Math.ceil(height * PNG_SCALE);
      var ctx = canvas.getContext("2d");
      ctx.scale(PNG_SCALE, PNG_SCALE);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(function (png) {
        if (png) saveBlob(png, filename);
        URL.revokeObjectURL(url);
      }, "image/png");
    };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
  }

  /* Build a standalone SVG from the table's rendered geometry. */
  function buildSvg(table) {
    var caption = table.querySelector("caption");
    var captionText = caption ? caption.textContent.trim() : "";
    var rows = Array.prototype.slice.call(table.rows);
    var nRows = rows.length;
    var nCols = rows.reduce(function (m, r) {
      return Math.max(m, r.cells.length);
    }, 0);

    /* Measure column widths from the first row's cells. */
    var colW = [];
    var first = rows[0];
    for (var j = 0; j < nCols; j++) {
      var cell = first && first.cells[j];
      colW.push(cell ? cell.getBoundingClientRect().width : 80);
    }
    var totalW = colW.reduce(function (a, b) { return a + b; }, 0);
    if (totalW < 40) totalW = 400;

    /* Row heights from the DOM. */
    var rowH = rows.map(function (r) {
      return Math.max(30, r.getBoundingClientRect().height);
    });

    var capH = captionText ? CAPTION_SIZE + 10 : 0;
    var pad = 2; /* outer room for the rounded border stroke */
    var width = Math.ceil(totalW + pad * 2);
    var height = Math.ceil(capH + rowH.reduce(function (a, b) { return a + b; }, 0) + pad * 2);

    var parts = [];
    parts.push('<svg xmlns="' + SVG_NS + '" width="' + width +
               '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">');
    parts.push('<defs><style>' + fontCss() + '</style>' +
               '<clipPath id="rt-tbl-clip"><rect x="' + pad + '" y="' +
               (capH + pad) + '" width="' + totalW + '" height="' +
               (height - capH - pad * 2) + '" rx="' + RADIUS +
               '"/></clipPath></defs>');

    /* Caption. */
    if (captionText) {
      parts.push('<text x="' + (pad + 2) + '" y="' + (CAPTION_SIZE + 2) +
                 '" fill="#607d8b" font-size="' + CAPTION_SIZE +
                 '" font-family="' + ffAttr(table) + '">' +
                 escapeXml(captionText) + '</text>');
    }

    parts.push('<g clip-path="url(#rt-tbl-clip)">');
    /* Body background. */
    parts.push('<rect x="' + pad + '" y="' + (capH + pad) + '" width="' +
               totalW + '" height="' + (height - capH - pad * 2) +
               '" fill="' + BODY_BG + '"/>');

    var y = capH + pad;
    rows.forEach(function (row, i) {
      var h = rowH[i];
      var isHeader = row.sectionRowIndex === 0 && row.parentElement === table.tHead;
      if (isHeader) {
        parts.push('<rect x="' + pad + '" y="' + y + '" width="' + totalW +
                   '" height="' + h + '" fill="' + HEADER_BG + '"/>');
      } else if (i % 2 === 0) {
        /* doc.css zebra striping starts on the second body row; approximate
           with alternating data rows for a clean exported look. */
        parts.push('<rect x="' + pad + '" y="' + y + '" width="' + totalW +
                   '" height="' + h + '" fill="' + ZEBRA_BG + '"/>');
      }
      y += h;
    });

    /* Grid lines: horizontal after every row, vertical between columns. */
    y = capH + pad;
    rows.forEach(function (row, i) {
      y += rowH[i];
      if (i < nRows - 1) {
        parts.push('<line x1="' + pad + '" y1="' + y + '" x2="' + (pad + totalW) +
                   '" y2="' + y + '" stroke="' + LINE + '" stroke-width="1"/>');
      }
    });
    var x = pad;
    for (var c = 0; c < nCols - 1; c++) {
      x += colW[c];
      parts.push('<line x1="' + x + '" y1="' + (capH + pad) + '" x2="' + x +
                 '" y2="' + (height - pad) + '" stroke="' + LINE +
                 '" stroke-width="1"/>');
    }

    /* Cell text. */
    y = capH + pad;
    rows.forEach(function (row, i) {
      var h = rowH[i];
      var isHeader = row.sectionRowIndex === 0 && row.parentElement === table.tHead;
      var cx = pad;
      for (var j = 0; j < row.cells.length; j++) {
        var cell = row.cells[j];
        var text = cell.textContent.trim();
        var cs = window.getComputedStyle(cell);
        var align = cs.textAlign || "left";
        var color = cs.color;
        var size = parseFloat(cs.fontSize) || FONT_SIZE;
        var weight = parseInt(cs.fontWeight, 10) || 400;
        var fs = ffAttr(cell);
        var tx = cx + PAD_X;
        var anchor = "start";
        if (align === "center") {
          tx = cx + colW[j] / 2;
          anchor = "middle";
        } else if (align === "right" || align === "end") {
          tx = cx + colW[j] - PAD_X;
          anchor = "end";
        }
        var ty = y + h / 2 + size * 0.35;
        parts.push('<text x="' + tx + '" y="' + ty + '" fill="' + escapeXml(color) +
                   '" font-size="' + size + '" font-family="' + fs + '"' +
                   (weight >= 600 ? ' font-weight="600"' : "") +
                   ' text-anchor="' + anchor + '" xml:space="preserve">');
        splitCjk(text).forEach(function (run) {
          if (run.cjk) {
            parts.push('<tspan font-family="' + fs + '">' +
                       escapeXml(run.t) + '</tspan>');
          } else {
            parts.push('<tspan>' + escapeXml(run.t) + '</tspan>');
          }
        });
        parts.push('</text>');
        cx += colW[j];
      }
      y += h;
    });

    parts.push('</g>');
    /* Outer rounded border. */
    parts.push('<rect x="' + pad + '" y="' + (capH + pad) + '" width="' +
               (totalW - 0.5) + '" height="' + (height - capH - pad * 2 - 0.5) +
               '" rx="' + RADIUS + '" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1"/>');
    parts.push('</svg>');
    return { svg: parts.join(""), width: width, height: height };
  }

  function addButton(actions, cls, text, handler) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = text;
    b.addEventListener("click", handler);
    actions.appendChild(b);
    return b;
  }

  /* Convert the table to a GitHub-flavoured Markdown pipe table. */
  function toMarkdown(table) {
    function cellText(cell) {
      return (cell.innerText || cell.textContent || "")
        .replace(/\u00a0/g, " ")
        .replace(/\r?\n/g, "<br>")
        .replace(/\|/g, "\\|")
        .trim();
    }
    var rows = Array.prototype.slice.call(table.rows);
    if (!rows.length) return "";
    var lines = [];
    var header = Array.prototype.slice.call(rows[0].cells).map(cellText);
    lines.push("| " + header.join(" | ") + " |");
    lines.push("| " + header.map(function () { return "---"; }).join(" | ") + " |");
    rows.slice(1).forEach(function (row) {
      var cells = Array.prototype.slice.call(row.cells).map(cellText);
      while (cells.length < header.length) cells.push("");
      lines.push("| " + cells.slice(0, header.length).join(" | ") + " |");
    });
    var caption = table.querySelector("caption");
    var prefix = caption && caption.textContent.trim()
      ? "**" + caption.textContent.trim() + "**\n\n" : "";
    return prefix + lines.join("\n");
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function init() {
    if (window.__rstatadocTableImage) return;
    var content = document.querySelector(".entry-content");
    if (!content) return;
    window.__rstatadocTableImage = true;

    Array.prototype.forEach.call(
      content.querySelectorAll("table"), function (table, i) {
        /* Skip the floating mini table-of-contents. */
        if (table.closest(".docnav-mini")) return;
        var bar = document.createElement("div");
        bar.className = "rt-table-toolbar";
        var copyBtn = addButton(bar, "rt-table-copy", "\u590d\u5236 Markdown", function () {
          copyText(toMarkdown(table)).then(function (ok) {
            var original = "\u590d\u5236 Markdown";
            copyBtn.textContent = ok ? "\u5df2\u590d\u5236" : "\u590d\u5236\u5931\u8d25";
            window.setTimeout(function () { copyBtn.textContent = original; }, 1600);
          });
        });
        addButton(bar, "rt-table-png", "PNG", function () {
          var out = buildSvg(table);
          savePng(out.svg, "table_" + (i + 1) + ".png", out.width, out.height);
        });
        addButton(bar, "rt-table-svg", "SVG", function () {
          var out = buildSvg(table);
          saveSvg(out.svg, "table_" + (i + 1) + ".svg");
        });
        table.parentNode.insertBefore(bar, table);
      });
  }

  ready(init);
})();
