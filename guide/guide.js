const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const track = $("#track"), cards = $$("figure"), topics = $$("section"), nav = $("#nav"), bars = $("#bars"), next = $("#next");
let at = -1;

// One card shows at a time. The address names it, so a link can point at one move.
const go = i => { i = Math.max(0, Math.min(cards.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: still || Math.abs(i - at) > 1 ? "instant" : "smooth" }); };
const lists = topics.map(s => {
  const t = document.createElement("button"), m = document.createElement("div"), mine = $$("figure", s);
  t.className = "topic"; t.textContent = s.dataset.name; t.onclick = () => go(cards.indexOf(mine[0])); m.className = "moves";
  m.append(...mine.map(f => { const b = document.createElement("button"), c = $("figcaption", f).cloneNode(true), w = document.createElement("span"), h = c.firstElementChild; h.remove(); w.append(...c.childNodes); b.append(h, w); b.onclick = () => go(cards.indexOf(f)); return b; }));
  nav.append(t, m); return { t, m, mine };
});
const show = i => {
  if (i === at) return;
  const old = cards[at], card = cards[i], { t, m, mine } = lists.find(l => l.mine.includes(card)); at = i;
  if (old) { const v = $("video", old); if (v) { v.pause(); v.ontimeupdate = null; } old.classList.remove("held"); }
  const v = $("video", card); if (v) { v.currentTime = 0; still ? card.classList.add("held") : v.play().catch(() => card.classList.add("held")); }
  lists.forEach(l => { l.t.setAttribute("aria-expanded", l.t === t); $$("button", l.m).forEach(b => b.removeAttribute("aria-current")); });
  m.children[mine.indexOf(card)].setAttribute("aria-current", "true");
  if (nav.scrollHeight > nav.clientHeight + 1) { const b = m.children[mine.indexOf(card)]; nav.scrollTo({ top: b.offsetTop - nav.offsetTop - nav.clientHeight / 2, behavior: still ? "auto" : "smooth" }); }
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: t.offsetLeft - (nav.clientWidth - t.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  bars.replaceChildren(...mine.map((f, n) => { const b = document.createElement("i"); if (n < mine.indexOf(card) || (f === card && !v)) b.className = "seen"; return b; }));
  if (v) v.ontimeupdate = () => bars.children[mine.indexOf(card)]?.style.setProperty("--p", v.currentTime / v.duration || 0);
  next.hidden = i === cards.length - 1;
  history.replaceState(null, "", "#" + card.id);
  dispatchEvent(new CustomEvent("card", { detail: card.id }));
};
$$("video").forEach(v => {
  const f = v.closest("figure"), b = document.createElement("button");
  v.muted = v.loop = v.playsInline = true; v.preload = "none"; b.className = "play"; b.setAttribute("aria-label", "Play or stop: " + $("figcaption b", f).textContent); v.after(b);
  b.onclick = () => { f.classList.toggle("held", !v.paused); v.paused ? v.play() : v.pause(); };
});
track.addEventListener("scroll", () => show(Math.round(track.scrollLeft / track.clientWidth)), { passive: true });
addEventListener("resize", () => track.scrollTo({ left: at * track.clientWidth, behavior: "instant" }));
addEventListener("hashchange", () => { const i = cards.findIndex(c => c.id === location.hash.slice(1)); if (i >= 0) go(i); });
addEventListener("keydown", e => { if (e.target.closest(".try")) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } });
next.onclick = () => go(at + 1);

// The first card: Home above, Workspaces below, the Dock moves between them.
{
  const phone = $(".try"), floors = $(".floors"), rows = $$(".floor"), dock = $(".dock"), finger = $(".try .finger"), spots = $$(".map div").map(d => $$("i", d));
  const col = [0, 0, 0]; let floor = 0, demo = 0;
  const draw = (dx = 0, dy = 0) => {
    floors.style.transform = `translateY(calc(${-100 * floor}% + ${dy}px))`;
    rows.forEach((r, i) => r.style.transform = `translateX(calc(${-100 * col[i]}% + ${i === floor ? dx : 0}px))`);
    phone.dataset.floor = floor;
    spots.forEach((r, y) => r.forEach((s, x) => s.classList.toggle("here", y === floor && x === col[y])));
  };
  const can = { up: () => floor < 2, down: () => floor > 0, left: () => col[floor] < rows[floor].children.length - 1, right: () => col[floor] > 0 };
  const move = way => {
    if (can[way]()) { if (way === "up") floor++; if (way === "down") floor--; if (way === "left") col[floor]++; if (way === "right") col[floor]--; draw(); }
    else { draw(...{ up: [0, -14], down: [0, 14], left: [-14, 0], right: [14, 0] }[way]); setTimeout(draw, 140); }
  };
  const mine = () => { clearTimeout(demo); demo = -1; finger.style.opacity = 0; };
  const way = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
  let from = null;
  dock.onpointerdown = e => { mine(); from = [e.clientX, e.clientY]; dock.setPointerCapture(e.pointerId); phone.classList.add("drag"); };
  dock.onpointermove = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1], w = way(dx, dy), k = can[w]() ? 1.6 : .2, side = w === "left" || w === "right"; draw(side ? dx * k : 0, side ? 0 : dy * k); };
  dock.onpointerup = dock.onpointercancel = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1], w = way(dx, dy); from = null; phone.classList.remove("drag"); e.type === "pointerup" && Math.max(Math.abs(dx), Math.abs(dy)) > 24 && can[w]() ? move(w) : draw(); };
  phone.onkeydown = e => { const w = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (w) { e.preventDefault(); mine(); move(w); } };

  // Until someone touches the Dock, a finger shows the moves, twice.
  const script = ["up", "left", "up", "down", "right", "down"]; let step = 0;
  const swipe = () => {
    if (demo === -1 || step >= script.length * 2) return;
    const w = script[step++ % script.length], [x, y] = { up: [0, -46], down: [0, 40], left: [-90, 0], right: [90, 0] }[w];
    finger.style.left = ({ left: 70, right: 30 }[w] || 50) + "%"; finger.style.top = (w === "down" ? 86 : 92) + "%";
    const end = `translate(${x}px,${y}px)`;
    finger.animate([{ opacity: 0, transform: "none" }, { opacity: .95, transform: "none", offset: .3 }, { opacity: .95, transform: end, offset: .75 }, { opacity: 0, transform: end }], { duration: 1100, easing: "ease-in-out" });
    setTimeout(() => demo !== -1 && move(w), 520);
    demo = setTimeout(swipe, 2300);
  };
  draw();
  if (!still) addEventListener("card", e => { if (demo === -1) return; clearTimeout(demo); if (e.detail === "dock") demo = setTimeout(swipe, 900); });
}

const first = Math.max(0, cards.findIndex(c => c.id === location.hash.slice(1)));
if (first) track.scrollTo({ left: first * track.clientWidth, behavior: "instant" });
show(first);
