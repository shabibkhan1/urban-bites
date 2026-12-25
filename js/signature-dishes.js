(() => {
  /* Drop-build dishes, scrubbed by scroll. Each dish section is pinned (sticky) inside a
   taller track; how far you have scrolled through the track picks the video frame.
   Scroll down = the dish builds step by step; scroll up = it un-builds. Same engine as
   the hero film: compressed frames kept, a sliding window decoded, eased with a lerp. */
  const ALL = window.DISH_FRAMES;
  const tracks = [...document.querySelectorAll(".db-track")];
  if (!tracks.length) return;
  const rm = matchMedia("(prefers-reduced-motion: reduce)");
  if (rm.matches) {
    tracks.forEach((t) => t.querySelector(".db-sec").classList.add("shown"));
    return;
  }
  const SCROLL = 1.6; /* viewport heights of scrolling per dish while it is pinned */
  const ease = (x) => x * x * (3 - 2 * x);
  function engine(track) {
    const F = ALL[+track.dataset.dish],
      N = F.length,
      sec = track.querySelector(".db-sec"),
      media = sec.querySelector(".db-media"),
      cv = media.querySelector("canvas"),
      ctx = cv.getContext("2d"),
      bar = document.createElement("span");
    bar.className = "db-bar";
    sec.appendChild(bar);
    const reveal = parseFloat(track.dataset.reveal) || 0.55,
      KEEP = 18,
      AHEAD = 12;
    const blobs = new Array(N),
      bm = new Map(),
      busy = new Set();
    let cur = -1,
      target = 0,
      smooth = 0,
      dir = 1,
      last = 0,
      raf = 0,
      near = false,
      on = false;
    function blob(i) {
      if (!blobs[i]) {
        const s = atob(F[i]),
          a = new Uint8Array(s.length);
        for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k);
        blobs[i] = new Blob([a], { type: "image/webp" });
        F[i] = null;
      }
      return blobs[i];
    }
    async function dec(i) {
      if (i < 0 || i >= N || bm.has(i) || busy.has(i)) return;
      busy.add(i);
      try {
        bm.set(i, await createImageBitmap(blob(i)));
      } catch (e) {}
      busy.delete(i);
      if (Math.abs(i - Math.round(smooth)) < 2) kick();
    }
    function win(c) {
      for (let d = 0; d <= AHEAD; d++) {
        dec(c + d * dir);
        dec(c - Math.min(d, 4) * dir);
      }
      if (bm.size > KEEP * 2)
        for (const [k, b] of bm)
          if (k % 8 && k !== N - 1 && Math.abs(k - c) > KEEP) {
            b.close && b.close();
            bm.delete(k);
          }
    }
    function nearest(i) {
      if (bm.has(i)) return i;
      for (let d = 1; d < N; d++) {
        if (bm.has(i - d)) return i - d;
        if (bm.has(i + d)) return i + d;
      }
      return -1;
    }
    function layout() {
      track.classList.add("pin");
      track.style.height = sec.offsetHeight + Math.round(innerHeight * SCROLL) + "px";
      const r = Math.min(devicePixelRatio || 1, 1.5),
        w = Math.round(cv.clientWidth * r),
        h = Math.round(cv.clientHeight * r);
      if (w && h && (cv.width !== w || cv.height !== h)) {
        cv.width = w;
        cv.height = h;
        cur = -1;
      }
    }
    function draw(i) {
      const j = nearest(i);
      if (j < 0 || j === cur) return;
      const b = bm.get(j),
        cw = cv.width,
        ch = cv.height;
      const s = Math.max(cw / b.width, ch / b.height),
        w = b.width * s,
        h = b.height * s;
      ctx.drawImage(b, (cw - w) / 2, (ch - h) / 2, w, h);
      cur = j;
      if (!on) {
        on = true;
        media.classList.add("film");
      }
    }
    function prog() {
      const r = track.getBoundingClientRect(),
        span = track.offsetHeight - sec.offsetHeight;
      if (span <= 0) return 0;
      return Math.min(1, Math.max(0, -r.top / span));
    }
    function tick(t) {
      raf = 0;
      const dt = Math.min((t - (last || t)) / 1000, 0.1);
      last = t;
      const k = 1 - Math.exp(-dt * 14);
      smooth += (target - smooth) * k;
      if (Math.abs(target - smooth) < 0.01) smooth = target;
      const i = Math.round(smooth);
      win(i);
      draw(i);
      sec.classList.toggle("shown", smooth / (N - 1) >= reveal);
      if (smooth !== target) kick();
      else last = 0;
    }
    function kick() {
      if (!raf && near) raf = requestAnimationFrame(tick);
    }
    function onScroll() {
      if (!track.offsetParent) return;
      const p = prog();
      bar.style.transform = "scaleX(" + p + ")";
      const t = ease(p) * (N - 1);
      if (t !== target) {
        dir = t > target ? 1 : -1;
        target = t;
        kick();
      }
    }
    function warm() {
      dec(0).then(() => {
        for (let i = 8; i < N; i += 8) dec(i);
        dec(N - 1);
        kick();
      });
    }
    new IntersectionObserver(
      (es) => {
        const was = near;
        near = es[0].isIntersecting;
        if (near) {
          if (!was) warm();
          onScroll();
          kick();
        }
      },
      { rootMargin: "100% 0px 100% 0px" },
    ).observe(track);
    layout();
    target = smooth = ease(prog()) * (N - 1);
    return { layout, onScroll, kick };
  }
  const E = tracks.map(engine);
  addEventListener("scroll", () => E.forEach((e) => e.onScroll()), { passive: true });
  let rw = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== rw || !/Mobi/.test(navigator.userAgent)) {
      rw = innerWidth;
      E.forEach((e) => e.layout());
    }
    E.forEach((e) => {
      e.onScroll();
      e.kick();
    });
  });
  addEventListener("hashchange", () =>
    setTimeout(
      () =>
        E.forEach((e) => {
          e.layout();
          e.onScroll();
          e.kick();
        }),
      60,
    ),
  );
  rm.addEventListener &&
    rm.addEventListener("change", (e) => {
      if (e.matches) location.reload();
    });
  window.__dishes = { E, tracks };
})();
