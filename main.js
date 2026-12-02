(() => {
  /* ---------- iPhone: корпус из слоёв + реальные дата и время на экране ---------- */
  const phone = document.getElementById("phone");
  const DEPTH = 19, LAYERS = 16; // передняя/задняя панели стоят на ±10px
  const keys = [
    ["l", 96, 26], ["l", 146, 50], ["l", 206, 50], // кнопка действия и громкость
    ["r", 150, 78], ["r", 300, 44],                // питание и Camera Control
  ];
  for (let i = 0; i < LAYERS; i++) {
    const s = document.createElement("div");
    s.className = "phone__slice";
    s.style.transform = `translateZ(${-DEPTH / 2 + (DEPTH * i) / (LAYERS - 1)}px)`;
    if (i > 4 && i < 11) {
      s.innerHTML = keys.map(([side, top, h]) =>
        `<i class="phone__key phone__key--${side}" style="top:${top}px;height:${h}px"></i>`).join("");
    }
    phone.prepend(s);
  }
  const now = new Date();
  document.getElementById("phoneDate").textContent =
    now.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("phoneTime").textContent =
    now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  /* ---------- Приветствие: режем текст на слова, каждому своя задержка ---------- */
  {
    let t = 0.75; // старт после появления UNIT
    const STEP = 0.11;
    const wrap = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          for (const p of parts) {
            if (!p) continue;
            if (/^\s+$/.test(p)) { frag.append(" "); continue; }
            const s = document.createElement("span");
            s.className = "w"; s.textContent = p; s.style.setProperty("--d", (t += STEP).toFixed(2) + "s");
            frag.append(s);
          }
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      }
    };
    const [hello, person, lead] = [".hero__hello", ".hero__person", ".hero__lead"].map((s) => document.querySelector(s));
    wrap(hello);
    t += 0.15;
    person.querySelector(".avatar").style.setProperty("--d", t.toFixed(2) + "s");
    t += 0.25;
    wrap(person.querySelector(".words"));
    t += 0.2;
    wrap(lead);
  }

  /* ---------- Интро: 3 оборота → палец жмёт кнопку → «влёт» в экран ---------- */
  const loader = document.getElementById("loader");
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));

  function finish() {
    timers.forEach(clearTimeout);
    loader.classList.add("is-tap", "is-press", "is-zoom");
    document.body.classList.remove("is-loading");
    setTimeout(() => document.body.classList.add("is-ready"), 350);
    setTimeout(() => loader.remove(), 1300);
  }
  at(3300, () => loader.classList.add("is-tap"));
  at(3900, () => loader.classList.add("is-press"));
  at(4500, finish);
  loader.addEventListener("click", finish, { once: true }); // клик — пропустить

  /* ---------- Переход между главной и «Мои работы»: белый экран, надпись, слева направо пролетают чёрные листы ---------- */
  const flight = document.getElementById("flight");
  const flightTitle = document.getElementById("flightTitle");
  const rnd = (a, b) => a + Math.random() * (b - a);
  let flying = false;

  /* Буря из чёрных квадратиков: влетают по спирали → кружат вихрем вокруг надписи → уносятся обратно.
     Всё на одном canvas, чтобы 200+ частиц не тормозили. */
  const storm = (() => {
    const cv = document.getElementById("storm");
    const c = cv.getContext("2d");
    let W, H, P = [], t0 = 0, raf = 0;
    const T_IN = 0.55, T_OUT = 1.2, T_END = 1.72; // секунды: влёт, начало ухода, конец
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const easeIn = (x) => x * x * x;
    function setup() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 150 : 240;
      const far = Math.hypot(W, H) * 0.75;
      const ring = Math.min(W, H);
      P = Array.from({ length: n }, () => {
        const layer = Math.random(); // 0 — дальние (мелкие, бледные), 1 — ближние
        return {
          a0: rnd(0, Math.PI * 2),
          w: rnd(4.5, 8) * (.8 + layer * .4), // скорость вращения вихря, рад/с (ближние — быстрее)
          r: ring * rnd(.18, .5),          // радиус орбиты
          far: far * rnd(1, 1.3),           // откуда прилетают и куда улетают
          wob: rnd(.05, .18), wobF: rnd(2, 5), ph: rnd(0, 6.28),
          s: 3 + layer * 9,                 // размер квадратика, px
          spin: rnd(-14, 14), rot: rnd(0, 6.28),
          alpha: .35 + layer * .65,
          dIn: rnd(0, .16), dOut: rnd(0, .14),
        };
      });
    }
    function frame(now) {
      const t = (now - t0) / 1000;
      // не стираем кадр целиком, а «припудриваем» белым — за квадратиками остаются короткие следы ветра
      c.globalAlpha = 1; c.fillStyle = "rgba(255,255,255,.38)"; c.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      for (const p of P) {
        let r;
        if (t < T_OUT) { const k = Math.min(1, Math.max(0, (t - p.dIn) / T_IN)); r = p.far + (p.r - p.far) * easeOut(k); }
        else { const k = Math.min(1, Math.max(0, (t - T_OUT - p.dOut) / (T_END - T_OUT - .14))); r = p.r + (p.far - p.r) * easeIn(k); }
        r *= 1 + p.wob * Math.sin(t * p.wobF + p.ph);
        const a = p.a0 + p.w * t;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .62; // приплюснутый вихрь
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        const rot = p.rot + p.spin * t, cs = Math.cos(rot), sn = Math.sin(rot);
        c.globalAlpha = p.alpha;
        c.setTransform(cs * devicePixelRatioCap, sn * devicePixelRatioCap, -sn * devicePixelRatioCap, cs * devicePixelRatioCap, x * devicePixelRatioCap, y * devicePixelRatioCap);
        c.fillStyle = "#0c0a0b";
        c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
      }
      const dprc = devicePixelRatioCap; c.setTransform(dprc, 0, 0, dprc, 0, 0); c.globalAlpha = 1;
      if (t < T_END) raf = requestAnimationFrame(frame); else c.clearRect(0, 0, W, H);
    }
    let devicePixelRatioCap = 1;
    return {
      play() { cancelAnimationFrame(raf); devicePixelRatioCap = Math.min(devicePixelRatio || 1, 2); setup(); t0 = performance.now(); raf = requestAnimationFrame(frame); },
    };
  })();

  function go(view) {
    const toWorks = view === "works";
    if (flying || document.body.classList.contains("is-works") === toWorks) return;
    flying = true;

    flightTitle.innerHTML = toWorks ? "<span>Мои</span> <span>работы</span>" : "<span>На</span> <span>главную</span>";

    flight.classList.add("is-in");
    storm.play();
    setTimeout(() => window.__rainPause && window.__rainPause(true), 260); // белый экран уже закрыл всё
    setTimeout(() => {
      document.body.classList.toggle("is-works", toWorks);
      scrollTo({ top: 0, behavior: "instant" });
      if (toWorks) scalePreviews();
      requestFade();
    }, 700);
    setTimeout(() => { flight.classList.remove("is-in"); flight.classList.add("is-out"); window.__rainPause && window.__rainPause(false); }, 1750);
    setTimeout(() => {
      flight.classList.remove("is-out"); flying = false;
      if (toWorks) loadPreviews(); // живые сайты грузим только после перехода, по одному
    }, 2400);
  }
  document.querySelectorAll("[data-go]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    go(a.dataset.go);
  }));

  /* ---------- Курсор ---------- */
  const cursor = document.getElementById("cursor");
  const dot = document.getElementById("cursorDot");
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  });
  (function follow() {
    cx += (mx - cx) * 0.15; cy += (my - cy) * 0.15;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(follow);
  })();
  document.addEventListener("mouseover", (e) => {
    cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .work"));
  });

  /* ---------- Магнитные кнопки ---------- */
  document.querySelectorAll(".magnetic").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });

  /* ---------- Шапка при скролле ---------- */
  const nav = document.querySelector(".nav");
  addEventListener("scroll", () => nav.classList.toggle("is-scrolled", scrollY > 40), { passive: true });

  /* ---------- Работы ---------- */
  const grid = document.getElementById("worksGrid");
  const projects = window.PROJECTS || [];

  if (projects.length) {
    grid.innerHTML = projects.map((p, i) => `
      <article class="work reveal" data-i="${i}" tabindex="0" role="button" aria-label="Открыть сайт: ${p.title}">
        <div class="work__preview"><iframe data-src="${p.url}" tabindex="-1" title=""></iframe></div>
        <div class="work__meta">
          <div>
            <div class="work__title">${p.title}</div>
            <div class="work__type">${p.type || ""}${p.year ? " · " + p.year : ""}</div>
          </div>
          ${p.address ? `<a class="work__map" href="https://yandex.ru/maps/2/saint-petersburg/?text=${encodeURIComponent(p.address)}" target="_blank" rel="noopener">
            <span class="work__pin">📍</span><span>${p.address.replace("Санкт-Петербург, ", "")}<b>На карте ↗</b></span>
          </a>` : ""}
        </div>
      </article>`).join("");
  } else {
    grid.innerHTML = [1, 2, 3, 4].map((n) => `
      <div class="work work--empty reveal">
        <div class="work__preview"><span class="work__soon">Скоро</span></div>
        <div class="work__meta">
          <div class="work__title">Проект ${String(n).padStart(2, "0")}</div>
          <div class="work__type">В работе</div>
        </div>
      </div>`).join("");
  }

  function scalePreviews() {
    grid.querySelectorAll(".work__preview iframe").forEach((f) => {
      f.style.transform = `scale(${f.parentElement.clientWidth / 1440})`;
    });
  }
  addEventListener("resize", scalePreviews);
  scalePreviews();
  // превью — это настоящие сайты со своими анимациями; грузим их по очереди, а не все разом во время перехода
  function loadPreviews() {
    grid.querySelectorAll(".work__preview iframe[data-src]").forEach((f, i) => {
      setTimeout(() => { f.src = f.dataset.src; f.removeAttribute("data-src"); }, i * 450);
    });
  }
  if (location.hash === "#works") loadPreviews();

  const viewer = document.getElementById("viewer");
  const frame = document.getElementById("viewerFrame");
  const openLink = document.getElementById("viewerOpen");
  const sizeBtns = viewer.querySelectorAll("[data-size]");

  grid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".work[data-i]")) e.target.click();
  });
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".work[data-i]");
    if (!card || e.target.closest(".work__map")) return;
    const p = projects[card.dataset.i];
    document.getElementById("viewerTitle").textContent = p.title;
    frame.src = p.url;
    openLink.href = p.url;
    setSize("100%");
    viewer.classList.add("is-open");
    viewer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  });

  function setSize(size) {
    frame.style.width = size;
    sizeBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.size === size));
  }
  sizeBtns.forEach((b) => b.addEventListener("click", () => setSize(b.dataset.size)));

  function closeViewer() {
    viewer.classList.remove("is-open");
    viewer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setTimeout(() => (frame.src = "about:blank"), 400);
  }
  document.getElementById("viewerClose").addEventListener("click", closeViewer);
  addEventListener("keydown", (e) => e.key === "Escape" && closeViewer());

  /* ---------- Скролл: снизу блоки выплывают, вверху — растворяются и уходят ---------- */
  const fading = [...document.querySelectorAll(".reveal, .scroll-fade")];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let ticking = false;

  function paintFade() {
    ticking = false;
    const vh = innerHeight;
    for (const el of fading) {
      const r = el.getBoundingClientRect();
      const inP = clamp((vh - r.top) / (vh * 0.3));   // появление: нижние 30% экрана
      const outP = clamp(r.bottom / (vh * 0.35));     // исчезновение: верхние 35% экрана
      const v = Math.min(inP, outP);
      const y = (1 - inP) * 70 - (1 - outP) * 70;
      el.style.opacity = v.toFixed(3);
      el.style.transform = `translateY(${y.toFixed(1)}px) scale(${(0.94 + 0.06 * v).toFixed(3)})`;
    }
  }
  const requestFade = () => { if (!ticking) { ticking = true; requestAnimationFrame(paintFade); } };
  addEventListener("scroll", requestFade, { passive: true });
  addEventListener("resize", requestFade);
  paintFade();

  /* ---------- Красный дождь на весь экран ---------- */
  const canvas = document.getElementById("rain");
  const ctx = canvas.getContext("2d");
  let W, H, drops = [];
  // пока белый экран перехода закрывает всё, дождь не рисуем — вся мощность уходит на листья
  let paused = false;
  window.__rainPause = (v) => { paused = v; };
  const WIND = 0.12;

  function newDrop(anyY) {
    const z = Math.random(); // «глубина»: дальние — тоньше, тусклее, медленнее
    return {
      x: Math.random() * (W + 200) - 100,
      y: anyY ? Math.random() * H : -Math.random() * 200,
      len: 12 + z * 38,
      speed: 4 + z * 14,
      alpha: 0.15 + z * 0.65,
      width: 0.6 + z * 1.4,
    };
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(W / (W < 700 ? 9 : 7));
    drops = Array.from({ length: count }, () => newDrop(true));
  }
  addEventListener("resize", resize);
  resize();

  const splashes = [];
  // Капли рисуем пачками по «глубине»: несколько stroke() на кадр вместо градиента на каждую каплю.
  // Хвост — отдельный тусклый отрезок, голова — яркий: выглядит как градиент, а стоит в десятки раз дешевле.
  const BUCKETS = 6;
  const bucketOf = (d) => Math.min(BUCKETS - 1, Math.floor(((d.alpha - 0.15) / 0.65) * BUCKETS));
  function draw() {
    if (paused) { requestAnimationFrame(draw); return; }
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    const heads = Array.from({ length: BUCKETS }, () => new Path2D());
    const tails = Array.from({ length: BUCKETS }, () => new Path2D());
    for (const d of drops) {
      d.y += d.speed;
      d.x += d.speed * WIND;
      const tx = d.x - d.len * WIND, ty = d.y - d.len;
      const mx = d.x - d.len * 0.45 * WIND, my = d.y - d.len * 0.45;
      const b = bucketOf(d);
      tails[b].moveTo(tx, ty); tails[b].lineTo(mx, my);
      heads[b].moveTo(mx, my); heads[b].lineTo(d.x, d.y);
      if (d.y > H) {
        if (d.alpha > 0.5 && splashes.length < 60) splashes.push({ x: d.x, r: 0, a: d.alpha });
        Object.assign(d, newDrop(false));
      }
    }
    for (let b = 0; b < BUCKETS; b++) {
      const a = 0.15 + ((b + 0.5) / BUCKETS) * 0.65;
      ctx.lineWidth = 0.6 + ((b + 0.5) / BUCKETS) * 1.4;
      ctx.strokeStyle = `rgba(255,40,60,${(a * 0.3).toFixed(3)})`; ctx.stroke(tails[b]);
      ctx.strokeStyle = `rgba(255,40,60,${a.toFixed(3)})`; ctx.stroke(heads[b]);
    }
    // брызги внизу экрана
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      s.r += 0.8; s.a -= 0.03;
      if (s.a <= 0) { splashes.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,40,60,${s.a})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(s.x, H - 2, s.r * 2, s.r * 0.5, 0, Math.PI, 0); ctx.stroke();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
