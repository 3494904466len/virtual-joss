const STORAGE_KEY = "virtual-burn:selected:v1";

const CATALOG = [
  { id: "house", name: "紙紮洋房", desc: "象徵安居與歸處，抽象呈現屋簷與窗格的光影。", keywords: ["住", "家", "安"], price: 188, emoji: "🏠" },
  { id: "car", name: "紙紮座駕", desc: "象徵行路順遂，以流線光帶呈現速度與方向。", keywords: ["行", "順", "路"], price: 128, emoji: "🚗" },
  { id: "phone", name: "紙紮手機", desc: "象徵連結與思念，以訊號粒子表達遠近。", keywords: ["連", "念", "訊"], price: 66, emoji: "📱" },
  { id: "gold", name: "金銀衣紙", desc: "象徵祝福與供養，以金屬光澤與灰燼層次呈現。", keywords: ["福", "供", "祈"], price: 88, emoji: "🪙" },
  { id: "clothes", name: "衣包", desc: "象徵照顧與溫度，以柔軟飄動的紙紋光感呈現。", keywords: ["暖", "衣", "護"], price: 58, emoji: "👘" },
  { id: "incense", name: "香與燭", desc: "象徵儀式與指引，以呼吸式火點連成一條光路。", keywords: ["引", "儀", "光"], price: 48, emoji: "🕯️" },
];

function $(sel, root = document) { return root.querySelector(sel); }
function $all(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function nowMs() { return performance.now(); }
function fmtQty(qty) { const n = Number(qty); return Number.isFinite(n) ? clamp(Math.round(n), 1, 99) : 1; }

function loadSelected() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === "string").map((x) => ({ id: x.id, qty: fmtQty(x.qty ?? 1) }));
  } catch { return []; }
}
function saveSelected(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function getCatalogById(id) { return CATALOG.find((x) => x.id === id) ?? null; }
function mergeSelected(list) {
  const map = new Map();
  for (const row of list) map.set(row.id, (map.get(row.id) ?? 0) + fmtQty(row.qty ?? 1));
  return Array.from(map.entries()).map(([id, qty]) => ({ id, qty: clamp(qty, 1, 99) }));
}
function upsertSelected(id, qtyDelta = 1) {
  const list = loadSelected();
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) list.push({ id, qty: fmtQty(qtyDelta) });
  else list[i].qty = clamp(fmtQty(list[i].qty) + qtyDelta, 1, 99);
  saveSelected(mergeSelected(list));
}
function setSelectedQty(id, qty) {
  const list = loadSelected();
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) return;
  list[i].qty = fmtQty(qty);
  saveSelected(mergeSelected(list));
}
function removeSelected(id) { saveSelected(loadSelected().filter((x) => x.id !== id)); }
function clearSelected() { saveSelected([]); }
function getCartCount() { return loadSelected().reduce((sum, row) => sum + fmtQty(row.qty), 0); }
function getCartTotal() {
  return loadSelected().reduce((sum, row) => sum + (getCatalogById(row.id)?.price ?? 0) * fmtQty(row.qty), 0);
}
function renderCartBadge() {
  const n = getCartCount();
  for (const el of $all("[data-cart-badge]")) el.textContent = String(n);
}

function renderSelected(root = document) {
  const list = loadSelected();
  for (const mount of $all("[data-selected]", root)) {
    mount.replaceChildren();
    if (!list.length) {
      const e = document.createElement("div");
      e.className = "selected-empty";
      e.textContent = "購物車目前為空。";
      mount.appendChild(e);
      continue;
    }
    for (const row of list) {
      const item = getCatalogById(row.id);
      const wrap = document.createElement("div");
      wrap.className = "sel-row";
      wrap.innerHTML = `<div><div class="sel-name">${item?.name ?? row.id}</div><div class="sel-meta">單價：$${item?.price ?? 0}</div></div>`;
      const right = document.createElement("div");
      right.className = "sel-right";
      const qty = document.createElement("input");
      qty.className = "qty";
      qty.type = "number";
      qty.min = "1";
      qty.max = "99";
      qty.value = String(row.qty);
      qty.addEventListener("change", () => { setSelectedQty(row.id, qty.value); renderSelected(document); renderCartBadge(); });
      const rm = document.createElement("button");
      rm.className = "small-btn";
      rm.textContent = "移除";
      rm.addEventListener("click", () => { removeSelected(row.id); renderSelected(document); renderCartBadge(); });
      right.appendChild(qty);
      right.appendChild(rm);
      wrap.appendChild(right);
      mount.appendChild(wrap);
    }
  }
}

function animateAddToCart(buttonEl) {
  const badge = $("[data-cart-badge]");
  if (!badge) return;
  const a = buttonEl.getBoundingClientRect();
  const b = badge.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.className = "fly-dot";
  document.body.appendChild(dot);
  const sx = a.left + a.width / 2;
  const sy = a.top + a.height / 2;
  const tx = b.left + b.width / 2;
  const ty = b.top + b.height / 2;
  const start = nowMs();
  function step() {
    const t = clamp((nowMs() - start) / 500, 0, 1);
    const e = 1 - Math.pow(1 - t, 3);
    const arc = Math.sin(Math.PI * t) * 42;
    dot.style.transform = `translate(${sx + (tx - sx) * e}px, ${sy + (ty - sy) * e - arc}px)`;
    if (t < 1) requestAnimationFrame(step);
    else dot.remove();
  }
  requestAnimationFrame(step);
}

function renderCatalog() {
  const grid = $("[data-items-grid]");
  if (!grid) return;
  grid.replaceChildren();
  const tempQty = new Map();
  for (const it of CATALOG) {
    const card = document.createElement("div");
    card.className = "item";
    card.innerHTML = `<div class="item-left"><div class="item-thumb">${it.emoji}</div><h3 class="item-name">${it.name}</h3><p class="item-desc">${it.desc}</p><div class="price">單價 $${it.price}</div></div>`;
    const actions = document.createElement("div");
    actions.className = "item-actions";
    const stepper = document.createElement("div");
    stepper.className = "stepper";
    const minus = document.createElement("button");
    minus.textContent = "−";
    const val = document.createElement("span");
    val.className = "stepper-value";
    val.textContent = "1";
    const plus = document.createElement("button");
    plus.textContent = "+";
    stepper.append(minus, val, plus);
    const setTemp = (v) => { const n = clamp(v, 1, 99); tempQty.set(it.id, n); val.textContent = String(n); };
    minus.addEventListener("click", () => setTemp((tempQty.get(it.id) ?? 1) - 1));
    plus.addEventListener("click", () => setTemp((tempQty.get(it.id) ?? 1) + 1));
    const add = document.createElement("button");
    add.className = "small-btn";
    add.textContent = "加入購物車";
    add.addEventListener("click", () => {
      upsertSelected(it.id, tempQty.get(it.id) ?? 1);
      renderSelected(document);
      renderCartBadge();
      animateAddToCart(add);
    });
    actions.append(stepper, add);
    card.appendChild(actions);
    grid.appendChild(card);
  }
}


function renderCheckoutList() {
  const mount = $("[data-checkout-list]");
  const total = $("[data-checkout-total]");
  const transmitBtn = $("[data-transmit]");
  if (!mount || !total) return;
  mount.replaceChildren();
  const list = loadSelected();
  if (!list.length) {
    const e = document.createElement("div");
    e.className = "selected-empty";
    e.innerHTML = "購物車目前為空。<br>已啟用體驗模式，你可直接按「心意傳輸」查看下單後動畫。";
    mount.appendChild(e);
    const demo = document.createElement("div");
    demo.className = "sel-row";
    demo.innerHTML = `<div><div class="sel-name">動畫體驗模式</div><div class="sel-meta">不需加入商品亦可觸發焚化動畫</div></div><div class="sel-name">$0</div>`;
    mount.appendChild(demo);
    total.textContent = "總計：$0（體驗模式）";
    transmitBtn?.removeAttribute("disabled");
    return;
  }
  for (const row of list) {
    const item = getCatalogById(row.id);
    const subtotal = (item?.price ?? 0) * row.qty;
    const wrap = document.createElement("div");
    wrap.className = "sel-row";
    wrap.innerHTML = `<div><div class="sel-name">${item?.name ?? row.id}</div><div class="sel-meta">單價：$${item?.price ?? 0} · 數量：${row.qty}</div></div><div class="sel-name">$${subtotal}</div>`;
    mount.appendChild(wrap);
  }
  total.textContent = `總計：$${getCartTotal()}`;
  transmitBtn?.removeAttribute("disabled");
}

function playTransmissionAnimation() {
  const wrap = $("[data-paper-wrap]");
  const result = $("[data-transmit-result]");
  const btn = $("[data-transmit]");
  const canvas = $("[data-paper-canvas]");
  if (!wrap || !result || !btn) return;
  if (!(canvas instanceof HTMLCanvasElement)) {
    wrap.classList.add("playing");
    result.classList.remove("show");
    btn.setAttribute("disabled", "true");
    window.setTimeout(() => {
      result.classList.add("show");
      btn.removeAttribute("disabled");
    }, 6200);
    return;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const duration = 6200;
  const start = nowMs();
  wrap.classList.add("playing");
  result.classList.remove("show");
  btn.setAttribute("disabled", "true");
  const ash = Array.from({ length: 56 }, () => ({ x: 110 + (Math.random() - 0.5) * 30, y: 128 + (Math.random() - 0.5) * 35, vx: (Math.random() - 0.5) * 0.7, vy: -0.4 - Math.random() * 0.8, r: 1 + Math.random() * 1.8 }));
  function frame() {
    const p = clamp((nowMs() - start) / duration, 0, 1);
    const t = (nowMs() - start) / 1000;
    ctx.clearRect(0, 0, 220, 220);
    const alpha = clamp(1 - p * 1.15, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#f5f5f5";
    ctx.beginPath(); ctx.arc(110, 68, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(96, 84, 28, 58); ctx.fillRect(84, 94, 12, 34); ctx.fillRect(124, 94, 12, 34); ctx.fillRect(96, 142, 11, 34); ctx.fillRect(113, 142, 11, 34);
    ctx.restore();
    const fire = clamp((t - 1) / 3.6, 0, 1);
    for (let i = 0; i < 6; i++) {
      const sway = Math.sin(t * 8 + i) * 6;
      const h = 12 + fire * 38 + Math.sin(t * 12 + i) * 4;
      ctx.fillStyle = i % 2 ? "rgba(255,170,90,0.55)" : "rgba(255,120,90,0.5)";
      ctx.beginPath(); ctx.ellipse(110 + sway + (i - 3) * 6, 170 - h * 0.45, 6, h, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (p > 0.6) {
      for (const k of ash) {
        k.x += k.vx; k.y += k.vy; k.vx *= 0.995; k.vy *= 0.993;
        ctx.fillStyle = "rgba(220,220,220,0.7)";
        ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (p < 1) requestAnimationFrame(frame);
    else { result.classList.add("show"); btn.removeAttribute("disabled"); }
  }
  requestAnimationFrame(frame);
}

function init() {
  const y = $("#year");
  if (y) y.textContent = String(new Date().getFullYear());
  renderCartBadge();
  const page = document.body.dataset.page;
  if (page === "select") {
    renderCatalog();
    renderSelected(document);
    $("[data-clear]")?.addEventListener("click", () => { clearSelected(); renderSelected(document); renderCartBadge(); });
  }
  if (page === "checkout") {
    renderCheckoutList();
    $("[data-transmit]")?.addEventListener("click", playTransmissionAnimation);
  }
}

window.playTransmissionAnimationFromUI = playTransmissionAnimation;
init();

