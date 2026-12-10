(() => {
  "use strict";

  const carols = window.CAROLS;
  const $ = (id) => document.getElementById(id);
  const library = $("library"), viewer = $("viewer");
  const search = $("search"), list = $("list"), empty = $("empty");
  const scroller = $("scroller"), pagesEl = $("pages");

  // ---------- Theme ----------
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme ? savedTheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches) {
    root.classList.add("dark");
  }
  $("themeBtn").onclick = () => {
    root.classList.toggle("dark");
    localStorage.setItem("theme", root.classList.contains("dark") ? "dark" : "light");
  };

  // ---------- Search ----------
  // Lower-case, strip accents and punctuation (so "jacobs" matches "Jacob's").
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  carols.forEach((c) => { c._text = norm(`${c.title} ${c.first}`); });

  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  // Highlight query words inside original text (punctuation-insensitive best effort).
  function highlight(text, words) {
    let html = esc(text);
    words.filter((w) => !/^\d+$/.test(w)).forEach((w) => {
      const pattern = w.split("").map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[’'`]?");
      html = html.replace(new RegExp(`(${pattern})`, "gi"), "<mark>$1</mark>");
    });
    return html;
  }

  function filter(q) {
    const nq = norm(q);
    if (!nq) return carols;
    const words = nq.split(" ");
    // A lone number: exact carol number first, then numbers starting with it.
    if (words.length === 1 && /^\d+$/.test(words[0])) {
      const exact = carols.filter((c) => String(c.n) === words[0]);
      const prefix = carols.filter((c) => String(c.n).startsWith(words[0]) && String(c.n) !== words[0]);
      return exact.concat(prefix);
    }
    const scored = [];
    carols.forEach((c) => {
      const titleN = norm(c.title);
      let ok = true, score = 0;
      for (const w of words) {
        if (/^\d+$/.test(w) && String(c.n) === w) { score += 5; continue; }
        const inTitle = titleN.split(" ").some((t) => t.startsWith(w));
        const inText = c._text.includes(w);
        if (!inTitle && !inText) { ok = false; break; }
        score += inTitle ? 3 : 1;
      }
      if (ok) scored.push({ c, score });
    });
    return scored.sort((a, b) => b.score - a.score || a.c.n - b.c.n).map((x) => x.c);
  }

  function renderList() {
    const q = search.value;
    const words = norm(q).split(" ").filter(Boolean);
    const res = filter(q);
    list.innerHTML = res.map((c) => `
      <li><a href="#/carol/${c.n}">
        <span class="num">${c.n}</span>
        <span class="meta">
          <div class="title">${highlight(c.title, words)}</div>
          <div class="first">${highlight(c.first, words)}</div>
        </span>
      </a></li>`).join("");
    empty.hidden = res.length > 0;
  }
  search.addEventListener("input", () => {
    renderList();
    sessionStorage.setItem("q", search.value);
  });
  // Enter opens the top result.
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = filter(search.value)[0];
      if (first) { search.blur(); location.hash = `#/carol/${first.n}`; }
    }
  });
  search.value = sessionStorage.getItem("q") || "";

  // ---------- Viewer ----------
  let zoom = parseFloat(localStorage.getItem("zoom")) || 1;
  const MIN_Z = 1, MAX_Z = 4;
  let current = null;

  function applyZoom(z, anchorX, anchorY) {
    z = Math.min(MAX_Z, Math.max(MIN_Z, z));
    const w = scroller.clientWidth;
    // Keep the point under the anchor (viewport coords inside scroller) fixed.
    const ax = anchorX ?? 0, ay = anchorY ?? 0;
    const ratio = z / zoom;
    const contentX = scroller.scrollLeft + ax, contentY = scroller.scrollTop + ay;
    zoom = z;
    pagesEl.style.width = zoom === 1 ? "" : `${Math.round(w * zoom)}px`;
    pagesEl.style.maxWidth = zoom === 1 ? "900px" : "none";
    scroller.scrollLeft = contentX * ratio - ax;
    scroller.scrollTop = contentY * ratio - ay;
    localStorage.setItem("zoom", String(zoom));
  }
  // Buttons zoom around the top-left of the view, so the start of a line stays visible.
  $("zoomIn").onclick = () => applyZoom(zoom * 1.25, 0, 0);
  $("zoomOut").onclick = () => applyZoom(zoom / 1.25, 0, 0);

  // Pinch-to-zoom on the score only (keeps the toolbar a fixed size).
  let pinch = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scroller.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      const r = scroller.getBoundingClientRect();
      pinch = {
        d: dist(e.touches), z: zoom,
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top,
      };
    }
  }, { passive: true });
  scroller.addEventListener("touchmove", (e) => {
    if (pinch && e.touches.length === 2) {
      e.preventDefault();
      applyZoom(pinch.z * dist(e.touches) / pinch.d, pinch.x, pinch.y);
    }
  }, { passive: false });
  scroller.addEventListener("touchend", (e) => { if (e.touches.length < 2) pinch = null; });
  // Desktop: ctrl + wheel / trackpad pinch.
  scroller.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const r = scroller.getBoundingClientRect();
    applyZoom(zoom * Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  addEventListener("resize", () => { if (current) applyZoom(zoom); });

  const pageSrc = (p) => `pages/p${String(p).padStart(2, "0")}.png`;

  function navButton(btn, c, label, cls) {
    btn.className = `nav-btn ${cls}`;
    btn.disabled = !c;
    if (c) {
      btn.innerHTML = `<small>${label}</small>${c.n}. ${esc(c.title)}`;
      btn.onclick = () => { location.replace(`#/carol/${c.n}`); };
    }
  }

  function openCarol(c) {
    current = c;
    $("scoreTitle").textContent = `${c.n}. ${c.title}`;
    document.title = `${c.n}. ${c.title} – PACC Carols`;
    const imgs = [];
    for (let p = c.pages[0]; p <= c.pages[1]; p++) {
      const [w, h] = (window.PAGE_SIZES || {})[p] || [1653, 2339];
      imgs.push(`<img src="${pageSrc(p)}" width="${w}" height="${h}" alt="${esc(c.title)}, page ${p - c.pages[0] + 1}" ${p > c.pages[0] ? 'loading="lazy"' : ""}>`);
    }
    pagesEl.innerHTML = imgs.join("");
    const i = carols.indexOf(c);
    navButton($("prevBtn"), carols[i - 1], "‹ Previous", "prev");
    navButton($("nextBtn"), carols[i + 1], "Next ›", "next");
    library.hidden = true;
    viewer.hidden = false;
    applyZoom(zoom);
    scroller.scrollTop = 0;
    scroller.scrollLeft = 0;
    // Preload neighbouring carols' first pages.
    [carols[i - 1], carols[i + 1]].forEach((n) => { if (n) new Image().src = pageSrc(n.pages[0]); });
    requestWakeLock();
  }

  function showLibrary() {
    current = null;
    cameFromList = false;
    viewer.hidden = true;
    library.hidden = false;
    document.title = "PACC Carols";
    renderList();
    releaseWakeLock();
  }

  $("backBtn").onclick = () => {
    if (cameFromList) history.back();
    else location.hash = "";
  };

  function route() {
    const m = location.hash.match(/^#\/carol\/(\d+)/);
    const c = m && carols.find((x) => x.n === +m[1]);
    if (c) openCarol(c); else showLibrary();
  }
  addEventListener("hashchange", route);
  let cameFromList = false;
  list.addEventListener("click", () => { cameFromList = true; });

  // Arrow keys on desktop / Bluetooth page turners.
  addEventListener("keydown", (e) => {
    if (!current || e.target === search) return;
    const i = carols.indexOf(current);
    if (e.key === "ArrowRight" && carols[i + 1]) location.replace(`#/carol/${carols[i + 1].n}`);
    if (e.key === "ArrowLeft" && carols[i - 1]) location.replace(`#/carol/${carols[i - 1].n}`);
    if (e.key === "Escape") $("backBtn").click();
  });

  // ---------- Keep screen awake while reading ----------
  let wakeLock = null;
  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => { wakeLock = null; });
      }
    } catch (_) { /* not supported or denied */ }
  }
  function releaseWakeLock() { if (wakeLock) { wakeLock.release(); wakeLock = null; } }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && current) requestWakeLock();
  });

  // ---------- Offline ----------
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  route();
})();
