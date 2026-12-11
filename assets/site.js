(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var lang = document.body.getAttribute("data-lang") || "en";
  var cfg = window.OP_CONFIG || {};

  /* Cloudflare Web Analytics (no cookies) */
  if (cfg.cfBeaconToken) {
    var b = document.createElement("script");
    b.defer = true;
    b.src = "https://static.cloudflareinsights.com/beacon.min.js";
    b.setAttribute("data-cf-beacon", JSON.stringify({ token: cfg.cfBeaconToken }));
    document.body.appendChild(b);
  }

  /* Public visit counter */
  var counter = $("#visits");
  if (counter && cfg.counterUrl) {
    fetch(cfg.counterUrl.replace(/\/$/, "") + "/hit", { method: "POST", mode: "cors", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && typeof d.n === "number") {
          counter.textContent = d.n.toLocaleString(lang === "fr" ? "fr-FR" : "en-US");
          counter.hidden = false;
        }
      })
      .catch(function () {});
  }

  /* Mobile menu */
  var burger = $("#burger"), nav = $("#nav");
  if (burger && nav) burger.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* Copy buttons */
  var toast = $("#toast");
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove("show"); }, 1800);
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.getAttribute("data-copy");
      var done = function () { say(toast.getAttribute("data-done")); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, function () {});
      else {
        var t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        document.body.removeChild(t);
      }
    });
  });

  /* Open / close all sections */
  $$(".secbar [data-all]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var o = btn.getAttribute("data-all") === "1";
      $$("details.sec").forEach(function (d) { d.open = o; });
    });
  });
  function openHash() {
    var h = location.hash.slice(1); if (!h) return;
    var el = document.getElementById(h);
    if (el && el.tagName === "DETAILS") el.open = true;
  }
  window.addEventListener("hashchange", openHash); openHash();

  /* Timeline range */
  $$(".tl-controls [data-range]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var k = btn.getAttribute("data-range");
      $$(".tl-controls [data-range]").forEach(function (x) { x.setAttribute("aria-pressed", x === btn ? "true" : "false"); });
      $$(".tlview").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== k; });
    });
  });

  /* A-Z filters */
  var azdata = $("#azdata");
  if (azdata) {
    var items = JSON.parse(azdata.textContent);
    var fold = function (s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
    var fq = $("#fq"), fs = $("#fs"), ff = $("#ff"), fr = $("#fr"), cnt = $("#azcount"), nores = $("#nores");
    var q = new URLSearchParams(location.search).get("q");
    if (q) fq.value = q;
    var run = function () {
      var t = fold(fq.value.trim()), shown = 0;
      items.forEach(function (it) {
        var ok = (!t || fold(it.n + " " + it.o + " " + it.x).indexOf(t) >= 0) &&
          (!fs.value || it.st === fs.value) && (!ff.value || it.f === ff.value) && (!fr.value || it.g === fr.value);
        var li = $('li[data-id="' + it.id + '"]'); if (li) li.hidden = !ok;
        if (ok) shown++;
      });
      $$("#azlist ul").forEach(function (ul) {
        var any = $$("li", ul).some(function (li) { return !li.hidden; });
        ul.hidden = !any; var h = ul.previousElementSibling; if (h) h.hidden = !any;
      });
      cnt.textContent = shown + " / " + cnt.getAttribute("data-total") + " " + cnt.getAttribute("data-shown");
      nores.hidden = shown > 0;
    };
    [fq, fs, ff, fr].forEach(function (el) { el.addEventListener("input", run); el.addEventListener("change", run); });
    run();
  }

  /* Map */
  var md = $("#mapdata");
  if (md) {
    var M = JSON.parse(md.textContent), box = $("#mapbox"), tip = $("#maptip"), panel = $("#mappanel");
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var paths = $$("path.c", box);
    var mark = function (r, cls, on) {
      paths.forEach(function (p) {
        if (p.getAttribute("data-r") === r) p.classList.toggle(cls, on);
        else if (on && cls === "sel") p.classList.remove("sel");
      });
    };
    var show = function (r) {
      var d = M.regions[r]; if (!d) return;
      var L = M.labels, n = d.items.length;
      var h = "<span class=\"eyebrow\">" + esc(d.cont) + "</span><h3>" + esc(d.name) + "</h3>";
      if (n) {
        h += "<p class=\"small muted\">" + n + " " + (n === 1 ? L.born1 : L.born) + "</p><ul>";
        d.items.forEach(function (it) { h += "<li><a href=\"" + it.url + "\">" + esc(it.n) + "</a><span class=\"chip " + it.st + "\">" + esc(L[it.st]) + "</span></li>"; });
        h += "</ul>";
      } else h += "<p class=\"small muted\">" + esc(L.none) + "</p>";
      h += "<p><a href=\"" + d.url + "\">" + esc(L.open) + " →</a></p>";
      panel.innerHTML = h;
      mark(r, "sel", true);
    };
    paths.forEach(function (p) {
      var r = p.getAttribute("data-r");
      p.addEventListener("mouseenter", function () { mark(r, "hl", true); tip.textContent = M.regions[r] ? M.regions[r].name : r; tip.style.display = "block"; });
      p.addEventListener("mousemove", function (ev) { var bb = box.getBoundingClientRect(); tip.style.left = (ev.clientX - bb.left + 12) + "px"; tip.style.top = (ev.clientY - bb.top + 12) + "px"; });
      p.addEventListener("mouseleave", function () { mark(r, "hl", false); tip.style.display = "none"; });
      p.addEventListener("click", function () { show(r); if (window.innerWidth < 960) panel.scrollIntoView({ behavior: "smooth", block: "start" }); });
    });
  }
})();
