const STORAGE_KEY = "virtual-burn:selected:v1";

const CATALOG = [
  {
    id: "house",
    name: "紙紮洋房",
    desc: "象徵安居與歸處，抽象呈現屋簷與窗格的光影。",
    keywords: ["住", "家", "安"],
    price: 188,
    emoji: "🏠",
  },
  {
    id: "car",
    name: "紙紮座駕",
    desc: "象徵行路順遂，以流線光帶呈現速度與方向。",
    keywords: ["行", "順", "路"],
    price: 128,
    emoji: "🚗",
  },
  {
    id: "phone",
    name: "紙紮手機",
    desc: "象徵連結與思念，以訊號粒子表達遠近。",
    keywords: ["連", "念", "訊"],
    price: 66,
    emoji: "📱",
  },
  {
    id: "gold",
    name: "金銀衣紙",
    desc: "象徵祝福與供養，以金屬光澤與灰燼層次呈現。",
    keywords: ["福", "供", "祈"],
    price: 88,
    emoji: "🪙",
  },
  {
    id: "clothes",
    name: "衣包",
    desc: "象徵照顧與溫度，以柔軟飄動的紙紋光感呈現。",
    keywords: ["暖", "衣", "護"],
    price: 58,
    emoji: "👘",
  },
  {
    id: "incense",
    name: "香與燭",
    desc: "象徵儀式與指引，以呼吸式火點連成一條光路。",
    keywords: ["引", "儀", "光"],
    price: 48,
    emoji: "🕯️",
  },
];

const LATEST_PACKAGES = [
  {
    id: "pkg-quiet",
    title: "靜夜·安居套餐",
    desc: "洋房 + 衣包 + 香燭。視覺偏低飽和、慢焰與細煙，適合溫柔追思。",
    tags: ["NEW", "柔和焚化", "三件套"],
  },
  {
    id: "pkg-journey",
    title: "遠行·順途套餐",
    desc: "座駕 + 手機 + 金銀衣紙。視覺偏明亮火點與流動灰燼，象徵一路順遂。",
    tags: ["HOT", "動態灰燼", "四件套"],
  },
  {
    id: "pkg-blessing",
    title: "祈願·祝福套餐",
    desc: "金銀衣紙 + 香燭。以金色火邊與煙霧層疊呈現「祝福上行」。",
    tags: ["NEW", "金色火邊", "兩件套"],
  },
  {
    id: "pkg-family",
    title: "家書·思念套餐",
    desc: "手機 + 衣包。以訊號粒子與紙紋飄動，呈現「未說完的話」。",
    tags: ["HOT", "情感向", "兩件套"],
  },
];

function $(sel, root = document) {
  return root.querySelector(sel);
}

function $all(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function nowMs() {
  return performance.now();
}

function fmtQty(qty) {
  const n = Number(qty);
  if (!Number.isFinite(n)) return 1;
  return clamp(Math.round(n), 1, 99);
}

function loadSelected() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === "string")
      .map((x) => ({
        id: x.id,
        qty: fmtQty(x.qty ?? 1),
      }));
  } catch {
    return [];
  }
}

function saveSelected(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function getCatalogById(id) {
  return CATALOG.find((x) => x.id === id) ?? null;
}

function mergeSelected(list) {
  const map = new Map();
  for (const row of list) {
    const id = row.id;
    const qty = fmtQty(row.qty ?? 1);
    map.set(id, (map.get(id) ?? 0) + qty);
  }
  const merged = [];
  for (const [id, qty] of map.entries()) merged.push({ id, qty: clamp(qty, 1, 99) });
  merged.sort((a, b) => a.id.localeCompare(b.id));
  return merged;
}

function upsertSelected(id, qtyDelta = 1) {
  const list = loadSelected();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) {
    list.push({ id, qty: fmtQty(qtyDelta) });
  } else {
    list[idx].qty = clamp(fmtQty(list[idx].qty) + qtyDelta, 1, 99);
  }
  saveSelected(mergeSelected(list));
}

function setSelectedQty(id, qty) {
  const list = loadSelected();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return;
  list[idx].qty = fmtQty(qty);
  saveSelected(mergeSelected(list));
}

function removeSelected(id) {
  const list = loadSelected().filter((x) => x.id !== id);
  saveSelected(list);
}

function clearSelected() {
  saveSelected([]);
}

function getCartCount() {
  return loadSelected().reduce((sum, row) => sum + fmtQty(row.qty), 0);
}

function getCartTotal() {
  return loadSelected().reduce((sum, row) => {
    const item = getCatalogById(row.id);
    return sum + (item?.price ?? 0) * fmtQty(row.qty);
  }, 0);
}

function renderCartBadge() {
  const count = getCartCount();
  for (const el of $all("[data-cart-badge]")) el.textContent = String(count);
}

function mountTemplate(tplId) {
  const tpl = document.getElementById(tplId);
  if (!(tpl instanceof HTMLTemplateElement)) {
    console.error(`Template not found: ${tplId}`);
    const root = $("#route-root");
    root.innerHTML = `
      <section class="page">
        <div class="page-head">
          <div>
            <h1 class="page-title">頁面載入失敗</h1>
            <p class="page-desc">模板不存在，請重新整理頁面後再試。</p>
          </div>
          <div class="page-actions">
            <a class="btn primary" href="./index.html#/">返回主頁</a>
          </div>
        </div>
      </section>
    `;
    return root;
  }
  const node = tpl.content.cloneNode(true);
  const root = $("#route-root");
  root.replaceChildren(node);
  return root;
}

function makePackageTag(tag) {
  const el = document.createElement("span");
  el.className = "tag";
  const upper = String(tag).toUpperCase();
  if (upper === "HOT") el.classList.add("hot");
  if (upper === "NEW") el.classList.add("new");
  el.textContent = tag;
  return el;
}

function renderPackages(root) {
  const track = $("[data-carousel-track]", root);
  if (!track) return;
  track.replaceChildren();

  for (const pkg of LATEST_PACKAGES) {
    const card = document.createElement("article");
    card.className = "carousel-item";

    const h = document.createElement("h3");
    h.className = "pkg-title";
    h.textContent = pkg.title;

    const p = document.createElement("p");
    p.className = "pkg-desc";
    p.textContent = pkg.desc;

    const meta = document.createElement("div");
    meta.className = "pkg-meta";
    for (const tag of pkg.tags) meta.appendChild(makePackageTag(tag));

    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(meta);
    track.appendChild(card);
  }

  const prev = $("[data-carousel-prev]", root);
  const next = $("[data-carousel-next]", root);
  const step = () => Math.max(260, Math.round(track.clientWidth * 0.72));

  const scrollByX = (dx) => track.scrollBy({ left: dx, behavior: "smooth" });
  prev?.addEventListener("click", () => scrollByX(-step()));
  next?.addEventListener("click", () => scrollByX(step()));
}

function renderSelected(root) {
  const mountPoints = $all("[data-selected]", root);
  const list = loadSelected();

  for (const mount of mountPoints) {
    mount.replaceChildren();
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "selected-empty";
      empty.textContent = "尚未加入任何紙紮品。你可在左側目錄點擊「加入」。";
      mount.appendChild(empty);
      continue;
    }

    for (const row of list) {
      const item = getCatalogById(row.id);
      const name = item?.name ?? row.id;
      const keywords = item?.keywords?.join(" · ") ?? "—";
      const price = item?.price ?? 0;

      const wrap = document.createElement("div");
      wrap.className = "sel-row";

      const left = document.createElement("div");
      const n = document.createElement("div");
      n.className = "sel-name";
      n.textContent = name;
      const m = document.createElement("div");
      m.className = "sel-meta";
      m.textContent = `意象：${keywords} · 單價：$${price}`;
      left.appendChild(n);
      left.appendChild(m);

      const right = document.createElement("div");
      right.className = "sel-right";

      const qty = document.createElement("input");
      qty.className = "qty";
      qty.type = "number";
      qty.min = "1";
      qty.max = "99";
      qty.inputMode = "numeric";
      qty.value = String(row.qty);
      qty.addEventListener("change", () => {
        setSelectedQty(row.id, qty.value);
        renderSelected(document);
        renderCartBadge();
      });

      const removeBtn = document.createElement("button");
      removeBtn.className = "small-btn";
      removeBtn.type = "button";
      removeBtn.textContent = "移除";
      removeBtn.addEventListener("click", () => {
        removeSelected(row.id);
        renderSelected(document);
        renderCartBadge();
      });

      right.appendChild(qty);
      right.appendChild(removeBtn);

      wrap.appendChild(left);
      wrap.appendChild(right);
      mount.appendChild(wrap);
    }
  }
}

function renderCatalog(root) {
  const grid = $("[data-items-grid]", root);
  if (!grid) return;
  grid.replaceChildren();
  const tempQty = new Map();

  for (const it of CATALOG) {
    const card = document.createElement("div");
    card.className = "item";

    const left = document.createElement("div");
    left.className = "item-left";

    const thumb = document.createElement("div");
    thumb.className = "item-thumb";
    thumb.textContent = it.emoji ?? "📦";

    const name = document.createElement("h3");
    name.className = "item-name";
    name.textContent = it.name;

    const desc = document.createElement("p");
    desc.className = "item-desc";
    desc.textContent = it.desc;

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = `單價 $${it.price ?? 0}`;

    left.appendChild(thumb);
    left.appendChild(name);
    left.appendChild(desc);
    left.appendChild(price);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const stepper = document.createElement("div");
    stepper.className = "stepper";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    const val = document.createElement("span");
    val.className = "stepper-value";
    val.textContent = "1";
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    stepper.appendChild(minus);
    stepper.appendChild(val);
    stepper.appendChild(plus);

    const setTemp = (next) => {
      const v = clamp(next, 1, 99);
      tempQty.set(it.id, v);
      val.textContent = String(v);
    };
    minus.addEventListener("click", () => setTemp((tempQty.get(it.id) ?? 1) - 1));
    plus.addEventListener("click", () => setTemp((tempQty.get(it.id) ?? 1) + 1));

    const add = document.createElement("button");
    add.className = "small-btn";
    add.type = "button";
    add.textContent = "加入購物車";
    add.addEventListener("click", () => {
      const n = tempQty.get(it.id) ?? 1;
      upsertSelected(it.id, n);
      renderSelected(document);
      renderCartBadge();
      animateAddToCart(add);
    });

    actions.appendChild(stepper);
    actions.appendChild(add);

    card.appendChild(left);
    card.appendChild(actions);
    grid.appendChild(card);
  }
}

function animateAddToCart(buttonEl) {
  const badge = $("[data-cart-badge]");
  if (!badge || !buttonEl) return;
  const a = buttonEl.getBoundingClientRect();
  const b = badge.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.className = "fly-dot";
  document.body.appendChild(dot);
  const sx = a.left + a.width * 0.5;
  const sy = a.top + a.height * 0.5;
  const tx = b.left + b.width * 0.5;
  const ty = b.top + b.height * 0.5;
  const duration = 520;
  const start = nowMs();
  function step() {
    const t = clamp((nowMs() - start) / duration, 0, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    const arc = Math.sin(Math.PI * t) * 42;
    const x = sx + (tx - sx) * ease;
    const y = sy + (ty - sy) * ease - arc;
    dot.style.transform = `translate(${x}px, ${y}px) scale(${1 - t * 0.35})`;
    if (t < 1) requestAnimationFrame(step);
    else {
      dot.remove();
      badge.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
        { duration: 280, easing: "ease-out" }
      );
    }
  }
  requestAnimationFrame(step);
}

function renderCheckoutList(root) {
  const mount = $("[data-checkout-list]", root);
  const totalEl = $("[data-checkout-total]", root);
  if (!mount || !totalEl) return;
  mount.replaceChildren();
  const list = loadSelected();
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "selected-empty";
    empty.textContent = "購物車目前為空。請先前往挑選頁加入產品。";
    mount.appendChild(empty);
    totalEl.textContent = "總計：$0";
    return;
  }
  for (const row of list) {
    const item = getCatalogById(row.id);
    const unit = item?.price ?? 0;
    const subtotal = unit * row.qty;
    const wrap = document.createElement("div");
    wrap.className = "sel-row";
    wrap.innerHTML = `<div><div class="sel-name">${item?.name ?? row.id}</div><div class="sel-meta">單價：$${unit} · 數量：${row.qty}</div></div><div class="sel-name">$${subtotal}</div>`;
    mount.appendChild(wrap);
  }
  totalEl.textContent = `總計：$${getCartTotal()}`;
}

function playTransmissionAnimation(root) {
  const wrap = $("[data-paper-wrap]", root);
  const result = $("[data-transmit-result]", root);
  const btn = $("[data-transmit]", root);
  const canvas = $("[data-paper-canvas]", root);
  if (!(canvas instanceof HTMLCanvasElement) || !wrap || !result || !btn) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const duration = 6200;
  const start = nowMs();
  wrap.classList.add("playing");
  result.classList.remove("show");
  btn.setAttribute("disabled", "true");

  const embers = Array.from({ length: 64 }, () => ({
    x: 110 + (Math.random() - 0.5) * 42,
    y: 132 + (Math.random() - 0.5) * 46,
    vx: (Math.random() - 0.5) * 0.6,
    vy: -0.5 - Math.random() * 0.8,
    r: 1 + Math.random() * 2.2,
  }));

  function drawPerson(burnP) {
    const alpha = clamp(1 - burnP * 1.12, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#f5f5f5";
    ctx.beginPath();
    ctx.arc(110, 68, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(96, 84, 28, 58);
    ctx.fillRect(84, 94, 12, 34);
    ctx.fillRect(124, 94, 12, 34);
    ctx.fillRect(96, 142, 11, 34);
    ctx.fillRect(113, 142, 11, 34);
    ctx.restore();
  }

  function drawFire(t, burnP) {
    const fireLevel = clamp((t - 1.1) / 3.8, 0, 1);
    if (fireLevel <= 0) return;
    for (let i = 0; i < 6; i++) {
      const sway = Math.sin(t * 8 + i) * 6;
      const h = 16 + fireLevel * 38 + Math.sin(t * 10 + i * 1.3) * 5;
      ctx.fillStyle = i % 2 ? "rgba(255,170,90,0.55)" : "rgba(255,120,90,0.5)";
      ctx.beginPath();
      ctx.ellipse(110 + sway + (i - 3) * 6, 170 - h * 0.45, 6, h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const ashMask = clamp((burnP - 0.45) / 0.55, 0, 1);
    if (ashMask > 0) {
      ctx.fillStyle = `rgba(20,20,20,${ashMask * 0.55})`;
      ctx.fillRect(80, 55, 60, 120);
    }
  }

  function drawAsh(t, burnP) {
    const ashP = clamp((burnP - 0.58) / 0.42, 0, 1);
    if (ashP <= 0) return;
    ctx.save();
    for (const p of embers) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.996;
      p.vy *= 0.992;
      const a = (1 - ashP * 0.2) * 0.75;
      ctx.fillStyle = `rgba(220,220,220,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame() {
    const t = (nowMs() - start) / 1000;
    const p = clamp((nowMs() - start) / duration, 0, 1);
    ctx.clearRect(0, 0, 220, 220);
    drawPerson(p);
    drawFire(t, p);
    drawAsh(t, p);
    if (p < 1) requestAnimationFrame(frame);
    else {
      result.classList.add("show");
      btn.removeAttribute("disabled");
    }
  }
  requestAnimationFrame(frame);
}

// --- Canvas: abstract burn visual -------------------------------------------------

function createBurnEngine(canvas, { textProvider } = {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D not supported");

  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  let w = 0;
  let h = 0;
  let running = false;
  let lastT = nowMs();

  let intensity = 1.0;
  let smoke = 0.35;
  let ash = 0.45;
  let boost = 0; // press/hold boost

  const sparks = [];
  const smokes = [];
  const ashes = [];

  const state = {
    paperEnergy: 1.0, // 1 -> 0
    elapsed: 0,
    phase: "點火",
    seed: Math.random() * 9999,
  };

  function resizeToCSSPixels() {
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(240, Math.floor(rect.width));
    const ch = Math.max(240, Math.floor(rect.height));
    w = Math.floor(cw * DPR);
    h = Math.floor(ch * DPR);
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(DPR, DPR);
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function addSpark(x, y, power) {
    sparks.push({
      x,
      y,
      vx: rand(-0.8, 0.8) * power,
      vy: rand(-2.8, -1.2) * power,
      life: rand(0.35, 0.9),
      hue: rand(18, 48),
      r: rand(1.2, 2.8),
    });
  }

  function addSmoke(x, y, power) {
    smokes.push({
      x,
      y,
      vx: rand(-0.35, 0.35) * power,
      vy: rand(-0.55, -0.15) * power,
      life: rand(0.9, 2.8),
      a: rand(0.10, 0.22),
      r: rand(16, 48) * rand(0.8, 1.2),
    });
  }

  function addAsh(x, y, power) {
    ashes.push({
      x,
      y,
      vx: rand(-0.7, 0.7) * power,
      vy: rand(-0.2, 0.6) * power,
      life: rand(1.0, 3.2),
      a: rand(0.08, 0.16),
      r: rand(0.9, 2.4),
    });
  }

  function paintBackground() {
    const cw = canvas.getBoundingClientRect().width;
    const ch = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, cw, ch);

    // soft vignette
    const g = ctx.createRadialGradient(cw * 0.5, ch * 0.72, 40, cw * 0.5, ch * 0.65, Math.max(cw, ch) * 0.75);
    g.addColorStop(0, "rgba(255, 178, 106, 0.10)");
    g.addColorStop(0.35, "rgba(255, 106, 106, 0.06)");
    g.addColorStop(1, "rgba(0, 0, 0, 0.65)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }

  function paintPaperHint(textLines) {
    const cw = canvas.getBoundingClientRect().width;
    const ch = canvas.getBoundingClientRect().height;

    const pad = 22;
    const pw = Math.min(520, cw - pad * 2);
    const ph = Math.min(360, ch - pad * 2);
    const px = (cw - pw) / 2;
    const py = ch * 0.18;

    // paper plate
    const paper = ctx.createLinearGradient(px, py, px + pw, py + ph);
    paper.addColorStop(0, "rgba(255,255,255,0.10)");
    paper.addColorStop(0.5, "rgba(255,255,255,0.06)");
    paper.addColorStop(1, "rgba(255,255,255,0.03)");
    ctx.fillStyle = paper;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1;
    roundRect(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 18);
    ctx.stroke();

    // subtle fibers
    ctx.save();
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 120; i++) {
      const x = rand(px + 18, px + pw - 18);
      const y = rand(py + 18, py + ph - 18);
      const len = rand(6, 18);
      ctx.strokeStyle = i % 3 === 0 ? "rgba(255,178,106,0.35)" : "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * rand(-1, 1), y + len * rand(-0.5, 0.5));
      ctx.stroke();
    }
    ctx.restore();

    // text fades with burn progress
    ctx.save();
    const textAlpha = clamp(0.85 * (state.paperEnergy + 0.08), 0.04, 0.85);
    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = "rgba(255, 246, 236, 0.88)";
    ctx.font = "600 15px ui-sans-serif, system-ui, -apple-system, 'PingFang HK', 'Noto Sans TC', Arial";
    const tx = px + 18;
    let ty = py + 26;
    for (const line of textLines) {
      ctx.fillText(line, tx, ty);
      ty += 22;
      if (ty > py + ph - 16) break;
    }
    ctx.restore();

    // irregular burn edge with char mark (based on energy)
    const e = clamp(state.paperEnergy, 0, 1);
    const edge = (1 - e) * (pw * 0.72);
    if (edge > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      const jitter = Math.sin(state.elapsed * 8.2 + state.seed) * 10;
      const fire = ctx.createLinearGradient(px, py, px + pw + jitter, py + ph);
      fire.addColorStop(0, "rgba(255,178,106,0.00)");
      fire.addColorStop(0.45, "rgba(255,178,106,0.08)");
      fire.addColorStop(0.70, "rgba(255,106,106,0.24)");
      fire.addColorStop(1, "rgba(0,0,0,0.48)");
      ctx.fillStyle = fire;
      ctx.fillRect(px + pw - edge, py - 20, edge + 40, ph + 40);

      // char/ash bite marks near edge
      ctx.globalCompositeOperation = "destination-out";
      const biteCount = Math.round(edge / 18);
      for (let i = 0; i < biteCount; i++) {
        const bx = px + pw - edge + rand(-8, edge + 8);
        const by = py + rand(0, ph);
        const br = rand(4, 14) * clamp(1.2 - state.paperEnergy, 0.2, 1.2);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function roundRect(c, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + width, y, x + width, y + height, r);
    c.arcTo(x + width, y + height, x, y + height, r);
    c.arcTo(x, y + height, x, y, r);
    c.arcTo(x, y, x + width, y, r);
    c.closePath();
  }

  function tick(dt) {
    const cw = canvas.getBoundingClientRect().width;
    const ch = canvas.getBoundingClientRect().height;

    state.elapsed += dt;
    const power = intensity * (1 + boost);
    const ignition = clamp(state.elapsed / 1.8, 0.15, 1);
    const burnRate = 0.02 * power * ignition;
    state.paperEnergy = clamp(state.paperEnergy - burnRate * dt, 0, 1);
    state.phase = resolvePhase(state.elapsed, state.paperEnergy);

    const baseX = cw * 0.5;
    const baseY = ch * 0.82;
    const spread = Math.min(240, cw * 0.22);

    // spawn
    const alive = state.paperEnergy > 0.02;
    const spawnMul = alive ? 1 : 0.45;
    const phaseMul = state.phase === "點火" ? 0.65 : state.phase === "燃燒" ? 1.2 : state.phase === "化灰" ? 0.85 : 0.45;

    const sparkN = Math.round((10 + 16 * power) * dt * spawnMul * phaseMul);
    for (let i = 0; i < sparkN; i++) addSpark(baseX + rand(-spread, spread), baseY + rand(-18, 12), power);

    const smokeN = Math.round((3 + 7 * smoke * power) * dt * (state.phase === "收束" ? 0.5 : 1));
    for (let i = 0; i < smokeN; i++) addSmoke(baseX + rand(-spread * 0.65, spread * 0.65), baseY + rand(-40, 0), 0.8 + smoke * power);

    const ashN = Math.round((5 + 12 * ash * power) * dt * (state.phase === "化灰" ? 1.25 : 1));
    for (let i = 0; i < ashN; i++) addAsh(baseX + rand(-spread * 0.8, spread * 0.8), baseY + rand(-22, 8), 0.7 + ash * power);

    // integrate
    stepParticles(sparks, dt, (p) => {
      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;
      p.vy += 0.04 * 60 * dt;
      p.life -= dt;
    });

    stepParticles(smokes, dt, (p) => {
      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;
      p.vx *= 0.995;
      p.vy *= 0.997;
      p.r += 10 * dt;
      p.life -= dt;
    });

    stepParticles(ashes, dt, (p) => {
      p.x += p.vx * 60 * dt;
      p.y += p.vy * 60 * dt;
      p.vx *= 0.992;
      p.vy += 0.018 * 60 * dt;
      p.life -= dt;
    });

    // draw
    paintBackground();

    const lines = (textProvider?.() ?? ["（未選擇任何紙紮品）"]).slice(0, 10);
    paintPaperHint(lines);

    paintSmoke(smokes);
    paintAsh(ashes);
    paintSparks(sparks);

    // status line
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "12px ui-sans-serif, system-ui, -apple-system, 'PingFang HK', Arial";
    const pct = Math.round(state.paperEnergy * 100);
    ctx.fillText(`紙張剩餘：${pct}%`, 16, 22);
    ctx.restore();
  }

  function stepParticles(arr, dt, stepFn) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      stepFn(p);
      if (p.life <= 0) arr.splice(i, 1);
    }
    // cap for performance
    if (arr.length > 1400) arr.splice(0, arr.length - 1400);
  }

  function paintSparks(arr) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of arr) {
      const a = clamp(p.life, 0, 1);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 65%, ${0.8 * a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintSmoke(arr) {
    ctx.save();
    for (const p of arr) {
      const a = clamp(p.life / 2.4, 0, 1) * p.a;
      ctx.fillStyle = `rgba(180, 190, 220, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintAsh(arr) {
    ctx.save();
    for (const p of arr) {
      const a = clamp(p.life / 2.8, 0, 1) * p.a;
      ctx.fillStyle = `rgba(230, 230, 240, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame() {
    if (!running) return;
    const t = nowMs();
    const dt = clamp((t - lastT) / 1000, 0, 0.05);
    lastT = t;
    tick(dt);
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    resizeToCSSPixels();
    running = true;
    lastT = nowMs();
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  function restart() {
    state.paperEnergy = 1.0;
    state.elapsed = 0;
    state.phase = "點火";
    sparks.length = 0;
    smokes.length = 0;
    ashes.length = 0;
  }

  function setControls({ intensity: i, smoke: s, ash: a } = {}) {
    if (typeof i === "number") intensity = clamp(i, 0.2, 2.5);
    if (typeof s === "number") smoke = clamp(s, 0, 1);
    if (typeof a === "number") ash = clamp(a, 0, 1);
  }

  function setBoosting(on) {
    boost = on ? 0.85 : 0;
  }

  const ro = new ResizeObserver(() => resizeToCSSPixels());
  ro.observe(canvas);

  return {
    start,
    stop,
    restart,
    setControls,
    setBoosting,
    get paperEnergy() {
      return state.paperEnergy;
    },
    get phase() {
      return state.phase;
    },
  };
}

function resolvePhase(elapsed, energy) {
  if (elapsed < 1.8) return "點火";
  if (energy > 0.45) return "燃燒";
  if (energy > 0.08) return "化灰";
  return "收束";
}

function selectedTextLines() {
  const list = loadSelected();
  if (list.length === 0) return ["（未選擇任何紙紮品）", "可返回「挑選紙紮」加入內容。"];
  const lines = [];
  for (const row of list) {
    const it = getCatalogById(row.id);
    const name = it?.name ?? row.id;
    lines.push(`${name} × ${row.qty}`);
  }
  lines.push("——");
  lines.push("願思念有處安放，願祝福有所去向。");
  return lines;
}

// --- Routes ----------------------------------------------------------------------

let homeEngine = null;
let burnEngine = null;

function routeHome() {
  const root = mountTemplate("tpl-home");
  renderPackages(root);

  const c = $("#home-canvas");
  if (c instanceof HTMLCanvasElement) {
    homeEngine?.stop?.();
    homeEngine = createBurnEngine(c, { textProvider: () => ["點擊進入挑選入口", "或直接前往焚化呈現", "（此視覺僅為概念原型）"] });
    homeEngine.setControls({ intensity: 0.55, smoke: 0.28, ash: 0.18 });
    homeEngine.start();

    const press = () => homeEngine?.setBoosting(true);
    const release = () => homeEngine?.setBoosting(false);
    c.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
  }
}

function routeSelect() {
  const root = mountTemplate("tpl-select");
  renderCatalog(root);
  renderSelected(root);
  renderPackages(root);

  $("[data-clear]", root)?.addEventListener("click", () => {
    clearSelected();
    renderSelected(document);
    renderCartBadge();
  });
}

function routeCheckout() {
  const root = mountTemplate("tpl-checkout");
  renderCheckoutList(root);
  const btn = $("[data-transmit]", root);
  btn?.addEventListener("click", () => {
    playTransmissionAnimation(root);
  });
}

function routeBurn() {
  const root = mountTemplate("tpl-burn");
  renderSelected(root);

  const canvas = $("#burn-canvas");
  const status = $("[data-status]", root);
  const phaseEl = $("[data-phase]", root);

  const intensityEl = $("[data-intensity]", root);
  const smokeEl = $("[data-smoke]", root);
  const ashEl = $("[data-ash]", root);

  if (canvas instanceof HTMLCanvasElement) {
    burnEngine?.stop?.();
    burnEngine = createBurnEngine(canvas, { textProvider: selectedTextLines });
    burnEngine.setControls({
      intensity: Number(intensityEl?.value ?? 1.0),
      smoke: Number(smokeEl?.value ?? 0.35),
      ash: Number(ashEl?.value ?? 0.45),
    });
    burnEngine.start();

    const update = () => {
      burnEngine?.setControls({
        intensity: Number(intensityEl?.value ?? 1.0),
        smoke: Number(smokeEl?.value ?? 0.35),
        ash: Number(ashEl?.value ?? 0.45),
      });
      renderSelected(document);
    };

    intensityEl?.addEventListener("input", update);
    smokeEl?.addEventListener("input", update);
    ashEl?.addEventListener("input", update);

    $("[data-restart]", root)?.addEventListener("click", () => {
      burnEngine?.restart();
      if (status) status.textContent = "已重新開始";
    });

    const press = () => burnEngine?.setBoosting(true);
    const release = () => burnEngine?.setBoosting(false);
    canvas.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    // status ticker
    const id = window.setInterval(() => {
      if (!burnEngine || !status) return;
      const pct = Math.round(burnEngine.paperEnergy * 100);
      if (phaseEl) phaseEl.textContent = burnEngine.phase;
      status.textContent = pct <= 3 ? "焚化完成（可重新開始）" : `焚化進行中 · 紙張剩餘 ${pct}%`;
    }, 220);
    window.addEventListener(
      "hashchange",
      () => {
        window.clearInterval(id);
      },
      { once: true }
    );
  }
}

function routeNotFound() {
  const root = $("#route-root");
  root.innerHTML = `
    <section class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">頁面不存在</h1>
          <p class="page-desc">請返回主頁或使用上方導覽。</p>
        </div>
        <div class="page-actions">
          <a class="btn primary" href="#/">返回主頁</a>
        </div>
      </div>
    </section>
  `;
}

function router() {
  window.scrollTo({ top: 0, behavior: "auto" });
  const hash = location.hash || "#/";
  if (hash === "#/" || hash === "#") return routeHome();
  if (hash.startsWith("#/select")) return routeSelect();
  if (hash.startsWith("#/checkout")) return routeCheckout();
  if (hash.startsWith("#/burn")) return routeBurn();
  return routeNotFound();
}

function init() {
  const y = $("#year");
  if (y) y.textContent = String(new Date().getFullYear());

  window.addEventListener("hashchange", () => {
    router();
  });
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const a = target.closest("a[href*='#/']");
    if (!(a instanceof HTMLAnchorElement)) return;
    window.setTimeout(() => router(), 0);
  });
  renderCartBadge();
  router();
}

init();

