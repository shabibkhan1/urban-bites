(() => {
  /* Scroll-driven image sequence: the hero is pinned
   (sticky) inside a taller track; track progress picks the frame. Compressed blobs are
   kept, only a sliding window is decoded (mobile RAM); time-based lerp 1-exp(-dt*14)
   makes flicks glide; works forward and backward. */
  const F = window.HERO_FRAMES;
  const track = document.querySelector(".herotrack"),
    hero = track && track.querySelector(".hero"),
    cv = hero && hero.querySelector(".herofilm");
  if (!hero || !cv || !F.length) return;
  const rm = matchMedia("(prefers-reduced-motion: reduce)");
  if (rm.matches) return;
  const ctx = cv.getContext("2d");
  const N = F.length,
    KEEP = 30,
    AHEAD = 16,
    SCROLL = 1.7; /* SCROLL = viewport heights of scrubbing while pinned */
  const blobs = new Array(N),
    bm = new Map(),
    busy = new Set();
  let cur = -1,
    target = 0,
    smooth = 0,
    dir = 1,
    last = 0,
    raf = 0,
    visible = true,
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
      dec(c - Math.min(d, 5) * dir);
    }
    if (bm.size > KEEP * 2)
      for (const [k, b] of bm)
        if (k % 10 && Math.abs(k - c) > KEEP) {
          b.close && b.close();
          bm.delete(k);
        }
  }
  function near(i) {
    if (bm.has(i)) return i;
    for (let d = 1; d < N; d++) {
      if (bm.has(i - d)) return i - d;
      if (bm.has(i + d)) return i + d;
    }
    return -1;
  }
  function layout() {
    track.classList.add("film-pin");
    track.style.height = hero.offsetHeight + Math.round(innerHeight * SCROLL) + "px";
    const r = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(cv.clientWidth * r),
      h = Math.round(cv.clientHeight * r);
    if (w && h && (cv.width !== w || cv.height !== h)) {
      cv.width = w;
      cv.height = h;
      cur = -1;
    }
  }
  function draw(i) {
    const j = near(i);
    if (j < 0 || j === cur) return;
    const b = bm.get(j),
      cw = cv.width,
      ch = cv.height;
    const s = Math.max(cw / b.width, ch / b.height),
      w = b.width * s,
      h = b.height * s; /* cover, like the original hero img */
    ctx.drawImage(b, (cw - w) / 2, (ch - h) / 2, w, h);
    cur = j;
    if (!on) {
      on = true;
      hero.classList.add("film-on");
    }
  }
  const ease = (x) => x * x * (3 - 2 * x); /* smooth start and end */
  function prog() {
    const r = track.getBoundingClientRect(),
      span = track.offsetHeight - hero.offsetHeight;
    if (span <= 0) return 0;
    const p = Math.min(1, Math.max(0, -r.top / span));
    return ease(p);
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
    if (smooth !== target) kick();
    else last = 0;
  }
  function kick() {
    if (!raf && visible) raf = requestAnimationFrame(tick);
  }
  function onScroll() {
    if (!hero.offsetParent) return;
    const t = prog() * (N - 1);
    if (t !== target) {
      dir = t > target ? 1 : -1;
      target = t;
      kick();
    }
  }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) {
      onScroll();
      kick();
    }
  }).observe(track);
  addEventListener("scroll", onScroll, { passive: true });
  let rw = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== rw || !/Mobi/.test(navigator.userAgent)) {
      rw = innerWidth;
      layout();
    }
    onScroll();
    kick();
  });
  addEventListener("hashchange", () =>
    setTimeout(() => {
      layout();
      onScroll();
      kick();
    }, 60),
  );
  rm.addEventListener &&
    rm.addEventListener("change", (e) => {
      if (e.matches) {
        hero.classList.remove("film-on");
        track.classList.remove("film-pin");
        track.style.height = "";
        visible = false;
      }
    });
  layout();
  target = smooth = prog() * (N - 1);
  /* preload: first frame, then every 10th as a keyframe so any scroll position draws instantly */
  dec(0).then(() => {
    for (let i = 10; i < N; i += 10) dec(i);
    kick();
  });
  win(Math.round(smooth));
  kick();
})();
