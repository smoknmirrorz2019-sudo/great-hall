(function () {
  "use strict";
  var M = window.MENFINITY;
  if (!M || !M.looks) return;
  var track = document.getElementById("track");
  var grid = document.getElementById("grid");
  var chips = document.getElementById("chips");
  var deptById = {};
  M.depts.forEach(function (d) { deptById[d.id] = d; });
  var byDept = {};
  M.looks.forEach(function (l) { (byDept[l.dept] = byDept[l.dept] || []).push(l); });
  var order = []; // looks in magazine order (for lightbox)
  M.depts.forEach(function (d) { (byDept[d.id] || []).forEach(function (l) { order.push(l); }); });

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---- pages ----
  var pages = [];
  var coverLook = M.looks.filter(function (l) { return l.id === M.cover; })[0] || M.looks[0];
  var cover = el("article", "page cover");
  cover.id = "cover";
  cover.innerHTML = '<img src="img/' + coverLook.id + '.webp" alt="' + esc(coverLook.title) + '" fetchpriority="high">' +
    '<div class="veil"></div><h1 class="mast">MENFINITY</h1>' +
    '<p class="issue">' + esc(M.issue) + ' &middot; ' + esc(M.season) + '</p>' +
    '<div class="lines">' + M.depts.slice(0, 3).map(function (d) { return "<p>" + esc(d.name) + "</p>"; }).join("") +
    '<small>' + M.looks.length + ' looks &middot; ' + M.depts.length + ' departments &middot; swipe to turn</small></div>';
  pages.push(cover);

  var toc = el("article", "page toc");
  toc.id = "contents";
  toc.innerHTML = '<p class="kicker">' + esc(M.issue) + ", " + esc(M.season) + '</p><h2>Contents</h2><ol></ol>';
  var tocList = toc.querySelector("ol");
  pages.push(toc);

  var openerIndex = {};
  M.depts.forEach(function (d) {
    var list = byDept[d.id] || [];
    var op = el("article", "page opener");
    op.id = "dept-" + d.id;
    op.innerHTML = '<p class="num">' + esc(d.num) + '</p><div class="rule"></div><h2>' + esc(d.name) + '</h2>' +
      '<p class="dek">' + esc(d.dek) + '</p><p class="count">' + list.length + ' looks</p>';
    openerIndex[d.id] = pages.length;
    pages.push(op);
    list.forEach(function (l) {
      var pg = el("article", "page look");
      pg.innerHTML = '<div class="ph" data-id="' + l.id + '"><img decoding="async" data-src="img/' + l.id + '.webp" width="' + l.w + '" height="' + l.h + '" alt="' + esc(l.title + ". " + l.caption) + '"></div>' +
        '<div class="cap"><span class="d">' + esc(d.name) + '</span><h3>' + esc(l.title) + '</h3><p>' + esc(l.caption) + '</p></div>';
      pages.push(pg);
    });
    var li = el("li");
    li.innerHTML = '<button type="button" data-dept="' + d.id + '"><span class="n">' + esc(d.num) + '</span><span class="t">' + esc(d.name) +
      '</span><span class="c">' + list.length + '</span><span class="dk">' + esc(d.dek) + '</span></button>';
    tocList.appendChild(li);
  });
  pages.forEach(function (p) { track.appendChild(p); });

  // lazy-load page images: only pages within about one screen of the view
  function hydrate(img) { if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); } }
  var lazyImgs = track.querySelectorAll("img[data-src]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { hydrate(en.target); io.unobserve(en.target); } });
    }, { root: track, rootMargin: "0px 100% 0px 100%" });
    lazyImgs.forEach(function (i) { io.observe(i); });
  } else { lazyImgs.forEach(hydrate); }

  // ---- page turning ----
  var prev = document.getElementById("prev"), next = document.getElementById("next"), folio = document.getElementById("folio");
  function perView() { return window.innerWidth >= 900 ? 2 : 1; }
  function pageW() { return track.clientWidth / perView(); }
  function current() { return Math.round(track.scrollLeft / pageW()); }
  function goTo(i) {
    var pv = perView();
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (pv === 2) i = i - (i % 2);
    var far = Math.abs(i - current()) > pv * 2; // long jumps (contents, cover) go instantly so lazy images in between are not fetched
    track.scrollTo({ left: i * pageW(), behavior: far ? "instant" : "smooth" });
  }
  function update() {
    var i = current(), pv = perView();
    var last = Math.min(pages.length, i + pv);
    folio.textContent = pv === 2 && last - i === 2 ? (i + 1) + "\u2013" + last + " / " + pages.length : (i + 1) + " / " + pages.length;
    prev.disabled = i <= 0;
    next.disabled = i + pv >= pages.length;
  }
  prev.addEventListener("click", function () { goTo(current() - perView()); });
  next.addEventListener("click", function () { goTo(current() + perView()); });
  var t; track.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
  window.addEventListener("resize", update);
  update();

  tocList.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-dept]");
    if (b) goTo(openerIndex[b.getAttribute("data-dept")]);
  });
  document.querySelectorAll('a[href="#cover"]').forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); goTo(0); });
  });
  document.querySelectorAll('a[href="#contents"]').forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); goTo(1); });
  });

  // ---- lookbook grid ----
  function renderGrid(filter) {
    grid.innerHTML = "";
    order.forEach(function (l) {
      if (filter && l.dept !== filter) return;
      var b = el("button", "tile");
      b.type = "button";
      b.setAttribute("data-id", l.id);
      b.innerHTML = '<div class="im"><img loading="lazy" decoding="async" src="thumbs/' + l.id + '.webp" alt="' + esc(l.title) + '"></div>' +
        '<span>' + esc(l.title) + '</span><small>' + esc(deptById[l.dept].name) + '</small>';
      grid.appendChild(b);
    });
  }
  var allChip = el("button", null, "All " + M.looks.length);
  allChip.type = "button"; allChip.setAttribute("aria-pressed", "true"); allChip.dataset.dept = "";
  chips.appendChild(allChip);
  M.depts.forEach(function (d) {
    var c = el("button", null, esc(d.name));
    c.type = "button"; c.setAttribute("aria-pressed", "false"); c.dataset.dept = d.id;
    chips.appendChild(c);
  });
  chips.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    chips.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    renderGrid(b.dataset.dept);
  });
  renderGrid("");

  // ---- lightbox ----
  var lb = document.getElementById("lightbox"), lxImg = document.getElementById("lxImg");
  var lxTitle = document.getElementById("lxTitle"), lxCap = document.getElementById("lxCap"), lxDept = document.getElementById("lxDept"), lxCount = document.getElementById("lxCount");
  var cur = 0, lastFocus = null;
  function show(i) {
    cur = (i + order.length) % order.length;
    var l = order[cur];
    lxImg.src = "img/" + l.id + ".webp";
    lxImg.alt = l.title + ". " + l.caption;
    lxTitle.textContent = l.title; lxCap.textContent = l.caption;
    lxDept.textContent = deptById[l.dept].name;
    lxCount.textContent = (cur + 1) + " / " + order.length;
    var n = order[(cur + 1) % order.length]; (new Image()).src = "img/" + n.id + ".webp";
  }
  function open(id) {
    var i = order.findIndex(function (l) { return l.id === id; });
    if (i < 0) return;
    lastFocus = document.activeElement;
    show(i); lb.hidden = false; document.body.style.overflow = "hidden";
    document.getElementById("lxClose").focus();
  }
  function close() { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  document.addEventListener("click", function (e) {
    var t = e.target.closest(".tile, .look .ph"); if (t) open(t.getAttribute("data-id"));
  });
  document.getElementById("lxClose").addEventListener("click", close);
  document.getElementById("lxPrev").addEventListener("click", function () { show(cur - 1); });
  document.getElementById("lxNext").addEventListener("click", function () { show(cur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.hidden) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") show(cur + 1);
      else if (e.key === "ArrowLeft") show(cur - 1);
      return;
    }
    var r = track.getBoundingClientRect();
    if (r.bottom < 80) return; // reader scrolled away
    if (e.key === "ArrowRight") goTo(current() + perView());
    else if (e.key === "ArrowLeft") goTo(current() - perView());
  });
  var sx = null;
  lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  });
})();
