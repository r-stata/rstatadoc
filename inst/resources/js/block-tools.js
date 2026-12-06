/* block-tools.js -- language badges, code downloads and adaptive image width */
(function () {
  "use strict";

  var LANGUAGES = {
    stata:  { label: "Stata",  ext: "do" },
    r:      { label: "R",      ext: "R" },
    python: { label: "Python", ext: "py" },
    bash:   { label: "Bash",   ext: "sh" },
    sh:     { label: "Shell",  ext: "sh" },
    julia:  { label: "Julia",  ext: "jl" },
    sql:    { label: "SQL",    ext: "sql" },
    cpp:    { label: "C++",    ext: "cpp" },
    javascript: { label: "JavaScript", ext: "js" },
    js:     { label: "JavaScript", ext: "js" },
    json:   { label: "JSON",   ext: "json" },
    yaml:   { label: "YAML",   ext: "yml" },
    tex:    { label: "LaTeX",  ext: "tex" },
    html:   { label: "HTML",   ext: "html" },
    css:    { label: "CSS",    ext: "css" }
  };

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function saveText(text, filename, mime) {
    var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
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

  function toolbar(label, onDownload, onCopy) {
    var bar = document.createElement("div");
    bar.className = "rt-block-toolbar";

    var badge = document.createElement("span");
    badge.className = "rt-lang";
    badge.textContent = label;

    var actions = document.createElement("span");
    actions.className = "rt-actions";

    var copy = document.createElement("button");
    copy.type = "button";
    copy.className = "rt-copy";
    copy.textContent = "\u590d\u5236\u4ee3\u7801";
    copy.addEventListener("click", onCopy);

    var download = document.createElement("button");
    download.type = "button";
    download.className = "rt-dl";
    download.textContent = "\u4e0b\u8f7d\u4ee3\u7801";
    download.addEventListener("click", onDownload);

    actions.appendChild(copy);
    actions.appendChild(download);
    bar.appendChild(badge);
    bar.appendChild(actions);
    return bar;
  }

  /* Wide images (>2:1) fill the text column, tall images (<0.5:1) get half,
     everything else keeps the comfortable 80% default. */
  function sizeImage(img) {
    if (img.getAttribute("data-rt-sized") === "1") return;
    var w = img.naturalWidth;
    var h = img.naturalHeight;
    if (!w || !h) return;
    var ratio = w / h;
    img.classList.remove("rt-img-wide", "rt-img-tall", "rt-img-normal");
    if (ratio > 2) {
      img.classList.add("rt-img-wide");
    } else if (ratio < 0.5) {
      img.classList.add("rt-img-tall");
    } else {
      img.classList.add("rt-img-normal");
    }
    img.setAttribute("data-rt-sized", "1");
  }

  function initImages(content) {
    var images = content.querySelectorAll("img");
    Array.prototype.forEach.call(images, function (img) {
      if (img.complete && img.naturalWidth) {
        sizeImage(img);
      } else {
        img.addEventListener("load", function () { sizeImage(img); }, { once: true });
        img.addEventListener("error", function () { sizeImage(img); }, { once: true });
      }
    });
  }

  function init() {
    if (window.__rstatadocBlockTools) return;
    var content = document.querySelector(".entry-content");
    if (!content) return;
    window.__rstatadocBlockTools = true;

    /* ---- code blocks: language badge + download ---- */
    var blocks = content.querySelectorAll(".sourceCode");
    Array.prototype.forEach.call(blocks, function (div, i) {
      var existing = false;
      for (var k = 0; k < div.children.length; k++) {
        if (div.children[k].classList &&
            div.children[k].classList.contains("rt-block-toolbar")) {
          existing = true;
          break;
        }
      }
      if (existing) return;

      var pre = div.querySelector("pre");
      if (!pre) return;

      var cls = (pre.className || "") + " " +
                ((pre.firstElementChild && pre.firstElementChild.className) || "");
      var match = cls.match(/(?:^|\s)sourceCode\s+([A-Za-z0-9+#_-]+)/);
      var key = match ? match[1].toLowerCase() : "";
      var lang = LANGUAGES[key] || {
        label: key ? key.toUpperCase() : "Code",
        ext: key || "txt"
      };
      var code = pre.innerText || pre.textContent || "";

      var bar = toolbar(lang.label, function () {
        saveText(code, "code_" + (i + 1) + "." + lang.ext,
                 "text/plain;charset=utf-8");
      }, function () {
        copyText(code).then(function (ok) {
          var original = "\u590d\u5236\u4ee3\u7801";
          copy.textContent = ok ? "\u5df2\u590d\u5236" : "\u590d\u5236\u5931\u8d25";
          window.setTimeout(function () { copy.textContent = original; }, 1600);
        });
      });
      var copy = bar.querySelector(".rt-copy");
      div.insertBefore(bar, pre);
    });

    initImages(content);
  }

  ready(init);
})();
