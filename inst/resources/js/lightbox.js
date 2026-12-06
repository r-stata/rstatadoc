/* lightbox.js -- click an image to enlarge and browse with prev/next */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function textOf(el) {
    return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "";
  }

  function captionOf(img) {
    var holder = img.closest ? img.closest("figure, .figure") : null;
    if (holder) {
      var cap = holder.querySelector("figcaption, .caption");
      var capText = textOf(cap);
      if (capText) return capText;
    }
    return textOf({ textContent: img.getAttribute("aria-label") || img.getAttribute("alt") || "" });
  }

  function sourceOf(img) {
    return img.getAttribute("data-lightbox-src") || img.currentSrc || img.src;
  }

  ready(function () {
    var images = Array.prototype.slice.call(
      document.querySelectorAll(".entry-content img, .hero-media img")
    ).filter(function (img) {
      return !img.closest(".rt-lightbox") && (img.currentSrc || img.src);
    });
    if (!images.length) return;

    var overlay = document.createElement("div");
    overlay.className = "rt-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "图片预览");
    overlay.innerHTML =
      '<button type="button" class="rt-lightbox__close" aria-label="关闭">×</button>' +
      '<button type="button" class="rt-lightbox__nav rt-lightbox__prev" aria-label="上一张">‹</button>' +
      '<div class="rt-lightbox__stage">' +
        '<img class="rt-lightbox__img" alt="">' +
        '<div class="rt-lightbox__meta">' +
          '<div class="rt-lightbox__caption"></div>' +
          '<div class="rt-lightbox__count"></div>' +
          '<div class="rt-lightbox__hint">← → 切换 · Esc 关闭</div>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="rt-lightbox__nav rt-lightbox__next" aria-label="下一张">›</button>';

    document.body.appendChild(overlay);

    var stageImg = overlay.querySelector(".rt-lightbox__img");
    var captionEl = overlay.querySelector(".rt-lightbox__caption");
    var countEl = overlay.querySelector(".rt-lightbox__count");
    var closeBtn = overlay.querySelector(".rt-lightbox__close");
    var prevBtn = overlay.querySelector(".rt-lightbox__prev");
    var nextBtn = overlay.querySelector(".rt-lightbox__next");
    var index = 0;
    var lastFocused = null;

    function render() {
      var img = images[index];
      stageImg.src = sourceOf(img);
      stageImg.alt = img.alt || "";
      captionEl.textContent = captionOf(img);
      countEl.textContent = images.length > 1
        ? (index + 1) + " / " + images.length
        : "";
    }

    function preload(i) {
      var img = images[(i + images.length) % images.length];
      var pre = new Image();
      pre.src = sourceOf(img);
    }

    function open(i) {
      lastFocused = document.activeElement;
      index = i;
      render();
      overlay.classList.add("is-open");
      document.documentElement.classList.add("rt-lightbox-open");
      closeBtn.focus();
      if (images.length > 1) {
        preload(index + 1);
        preload(index - 1);
      }
    }

    function close() {
      overlay.classList.remove("is-open");
      document.documentElement.classList.remove("rt-lightbox-open");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    function move(step) {
      if (images.length < 2) return;
      index = (index + step + images.length) % images.length;
      render();
      preload(index + step);
    }

    if (images.length < 2) {
      prevBtn.style.display = "none";
      nextBtn.style.display = "none";
    }

    images.forEach(function (img, i) {
      img.style.cursor = "zoom-in";
      img.addEventListener("click", function (event) {
        event.preventDefault();
        open(i);
      });
    });

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () { move(-1); });
    nextBtn.addEventListener("click", function () { move(1); });
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", function (event) {
      if (!overlay.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      }
    });
  });
})();
