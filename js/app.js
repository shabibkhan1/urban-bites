/* Hash routing, menu/item pages, header and reveal animations. */
const IMGSRC = {};
document.querySelectorAll("#menu-section .card img").forEach((im) => {
  const s = im.closest("a").getAttribute("href").split("/").pop();
  IMGSRC[s] = im.src;
});
document.querySelectorAll("img[data-img]").forEach((im) => (im.src = IMGSRC[im.dataset.img]));
const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const card = (i) =>
  `<a class="card" data-reveal href="#/menu/${i.cat}/${i.slug}"><img src="${IMGSRC[i.slug]}" alt="${esc(i.name)}" loading="lazy"><div class="cb"><div class="top"><h3>${esc(i.name)}</h3><span class="price">${i.prices.join(" / ")}</span></div><p class="desc">${esc(i.desc)}</p><span class="more">View details →</span></div></a>`;
const crumbs = (a) =>
  `<nav class="crumb" aria-label="Breadcrumb">${a.map(([h, t]) => (h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(" / ")}</nav>`;
const chiprow = (skip) =>
  `<div class="chiprow">${D.cats
    .filter((c) => c.slug !== skip)
    .map(
      (c) =>
        `<a href="#/menu/${c.slug}">${esc(c.name)} <span class="muted">&nbsp;${c.items.length}</span></a>`,
    )
    .join("")}<a href="#/menu" style="background:var(--p);color:#fff">Full menu</a></div>`;
const H = document.getElementById("site-header"),
  IND = H.querySelector(".nav-indicator"),
  MB = H.querySelector(".menu-button");
function show(v) {
  document.querySelectorAll(".view").forEach((x) => (x.hidden = x.dataset.view !== v));
  document.body.classList.toggle("home", v === "home");
  onScroll();
  if (v !== "home") {
    const pg = document.getElementById("page");
    pg.classList.remove("penter");
    void pg.offsetWidth;
    pg.classList.add("penter");
  }
  setTimeout(reveal, 30);
}
function onScroll() {
  const y = scrollY;
  H.classList.toggle("scrolled", y > 8);
  H.classList.toggle("glass", y > 8);
  document.body.classList.toggle("past", !document.body.classList.contains("home") || y > innerHeight * 0.45);
}
addEventListener("scroll", onScroll, { passive: true });
function placeInd() {
  const a = H.querySelector("nav.desk a.on");
  if (!a) {
    IND.classList.remove("show");
    return;
  }
  IND.style.left = a.offsetLeft + "px";
  IND.style.width = a.offsetWidth + "px";
  IND.classList.add("show");
}
addEventListener("resize", placeInd);
const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/#*+";
function scr(a) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fx = a.querySelector(".nav-scramble"),
    L = a.dataset.label || "";
  if (!fx || a.dataset.scrambling) return;
  a.dataset.scrambling = "1";
  let f = 0;
  const N = 12;
  const t = () => {
    f++;
    const s = Math.floor((f / N) * L.length);
    fx.textContent = L.split("")
      .map((c, i) => (i < s ? c : GL[Math.floor(Math.random() * GL.length)]))
      .join("");
    if (f < N) setTimeout(() => requestAnimationFrame(t), 28);
    else {
      fx.textContent = "";
      delete a.dataset.scrambling;
    }
  };
  requestAnimationFrame(t);
}
H.querySelectorAll("nav.desk .nav-link").forEach((a) => {
  a.addEventListener("pointerenter", () => scr(a));
  a.addEventListener("focus", () => scr(a));
});
H.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const r = H.getBoundingClientRect();
  H.style.setProperty("--mx", e.clientX - r.left + "px");
});
MB.addEventListener("click", () => {
  const o = !H.classList.contains("open");
  H.classList.toggle("open", o);
  MB.setAttribute("aria-expanded", o);
  MB.setAttribute("aria-label", o ? "Close menu" : "Open menu");
});
function closeMenu() {
  H.classList.remove("open");
  MB.setAttribute("aria-expanded", "false");
  MB.setAttribute("aria-label", "Open menu");
}
H.querySelectorAll(".mobile-link").forEach((a) => a.addEventListener("click", closeMenu));
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let rio = null;
function reveal() {
  if (RM) return;
  document.documentElement.classList.add("rv");
  rio && rio.disconnect();
  rio = new IntersectionObserver(
    (es) =>
      es.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          rio.unobserve(en.target);
        }
      }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  document.querySelectorAll(".view:not([hidden]) [data-reveal]:not(.in)").forEach((el) => {
    const p = el.parentElement;
    el.style.setProperty("--i", [...p.children].indexOf(el) % 6);
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) el.classList.add("in");
    else rio.observe(el);
  });
}
function setNav(k) {
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("on", a.dataset.nav === k);
    a.toggleAttribute("aria-current", a.dataset.nav === k);
    if (a.dataset.nav === k) a.setAttribute("aria-current", "page");
  });
  placeInd();
}
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const p = h.split("/").filter(Boolean);
  const page = document.getElementById("page");
  if (!p.length) {
    show("home");
    setNav("home");
    document.title = "Urban Bites – Restaurant & Digital Menu";
    scrollTo(0, 0);
    return;
  }
  if (["about", "contact", "menu-section"].includes(p[0]) && p.length === 1) {
    show("home");
    setNav(p[0] === "menu-section" ? "menu" : p[0]);
    document.getElementById(p[0]).scrollIntoView();
    return;
  }
  if (p[0] === "qr") {
    show("qr");
    setNav("");
    document.title = "Menu QR code – Urban Bites";
    scrollTo(0, 0);
    return;
  }
  if (p[0] === "menu" && p.length === 1) {
    show("home");
    setNav("menu");
    document.getElementById("menu-section").scrollIntoView();
    return;
  }
  const c = p[0] === "menu" && D.cats.find((x) => x.slug === p[1]);
  if (c && p.length === 2) {
    show("page");
    setNav("menu");
    document.title = c.name + " – Urban Bites Menu";
    page.innerHTML =
      crumbs([
        ["#/", "Home"],
        ["#/menu", "Menu"],
        [null, c.name],
      ]) +
      `<h1>${esc(c.name)}</h1><span class="bar"></span><p class="muted">${esc(c.desc)} · ${c.items.length} items</p><div class="grid">${c.items.map((s) => card(D.items[s])).join("")}</div><h2 style="margin-top:48px">More from our menu</h2>${chiprow(c.slug)}`;
    scrollTo(0, 0);
    return;
  }
  const it = c && p.length === 3 && D.items[p[2]];
  if (it && it.cat === c.slug) {
    show("page");
    setNav("menu");
    document.title = it.name + " – Urban Bites";
    const rel = c.items
      .filter((s) => s !== it.slug)
      .slice(0, 6)
      .map((s) => D.items[s]);
    page.innerHTML =
      crumbs([
        ["#/", "Home"],
        ["#/menu", "Menu"],
        ["#/menu/" + c.slug, c.name],
      ]) +
      `<article class="item"><img src="${IMGSRC[it.slug]}" alt="${esc(it.name)}"><div><a class="catlink" href="#/menu/${c.slug}">${esc(c.name)}</a><h1>${esc(it.name)}</h1><span class="bar"></span><div class="chips">${it.prices.map((x) => `<span class="chip">${x}</span>`).join("")}</div><div class="facts"><div class="fact"><b>Preparation time</b>Ask our staff</div><div class="fact"><b>Category</b>${esc(c.name)}</div></div><p class="lead">${esc(it.desc)}</p><p class="muted">Call or WhatsApp <a href="tel:+923440464539"><b>03440464539</b></a></p></div></article>` +
      (rel.length
        ? `<h2 style="margin-top:48px">More from ${esc(c.name)}</h2><span class="bar"></span><div class="grid">${rel.map(card).join("")}</div>`
        : "");
    scrollTo(0, 0);
    return;
  }
  show("page");
  setNav("");
  document.title = "Page not found – Urban Bites";
  page.innerHTML = `<h1>Page not found</h1><p class="muted">This dish or page doesn't exist.</p><a class="pill brand" href="#/menu">View the menu</a>`;
  scrollTo(0, 0);
}
addEventListener("hashchange", route);
route();
let spyQ = 0;
function spyNow() {
  spyQ = 0;
  if (!document.body.classList.contains("home")) return;
  let k = "home";
  for (const [id, key] of [
    ["menu-section", "menu"],
    ["about", "about"],
    ["contact", "contact"],
  ]) {
    const r = document.getElementById(id).getBoundingClientRect();
    if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) k = key;
  }
  const cur = H.querySelector("nav.desk a.on");
  if (!cur || cur.dataset.nav !== k) setNav(k);
}
addEventListener(
  "scroll",
  () => {
    if (!spyQ) spyQ = requestAnimationFrame(spyNow);
  },
  { passive: true },
);
document.querySelectorAll("[data-jump]").forEach((a) =>
  a.addEventListener("click", (ev) => {
    if (!document.querySelector("[data-view=home]").hidden) {
      ev.preventDefault();
      document.getElementById("sec-" + a.dataset.jump).scrollIntoView({ behavior: "smooth" });
    }
  }),
);
const bar = document.querySelector(".catbar .wrap"),
  tabs = [...bar.querySelectorAll("a")];
const io = new IntersectionObserver(
  (es) =>
    es.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.id.slice(4);
      tabs.forEach((t) => t.classList.toggle("on", t.dataset.jump === id));
      const t = tabs.find((t) => t.dataset.jump === id);
      bar.scrollTo({
        left:
          bar.scrollLeft +
          t.getBoundingClientRect().left -
          bar.getBoundingClientRect().left -
          (bar.clientWidth - t.offsetWidth) / 2,
        behavior: "smooth",
      });
    }),
  { rootMargin: "-90px 0px -60% 0px" },
);
document.querySelectorAll(".cat").forEach((s) => io.observe(s));
