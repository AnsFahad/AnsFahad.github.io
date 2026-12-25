// Project cards: a mouse turns a card by resting on it, a finger by tapping it.
const cards = [...document.querySelectorAll(".card")];
const turn = (card, on) => card.classList.toggle("turned", on);

// Not every browser says on a click whether it came from a finger, so remember it from the press.
let touch = false;
document.addEventListener("pointerdown", (e) => { touch = e.pointerType === "touch"; }, true);

for (const card of cards) {
  card.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") turn(card, true); });
  card.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") turn(card, false); });
  card.addEventListener("click", (e) => {
    if (e.target.closest("a")) return; // the link on the back opens the project
    if (touch) turn(card, !card.classList.contains("turned"));
    else card.querySelector("a").click(); // with a mouse the card is already turned, so all of it is the link
  });
}
// Safari sends no click for a tap on plain text, so listen for the finger lifting instead.
document.addEventListener("pointerup", (e) => {
  if (e.pointerType !== "touch") return;
  for (const card of cards) if (!card.contains(e.target)) turn(card, false);
});

// The experience line and the steps of a project draw themselves once, when they are first seen.
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const drawing of document.querySelectorAll(".path, .flow")) {
    drawing.classList.add("waiting");
    new IntersectionObserver((seen, watcher) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      drawing.classList.remove("waiting");
      watcher.disconnect();
    }, { threshold: 0.35 }).observe(drawing);
  }
}

// The name is cut into thin columns joined like a string. Moving across it plucks the string,
// and the line below says how long the page took to redraw after the pointer moved.
const title = document.querySelector(".name");
if (title && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const canvas = title.querySelector("canvas"), svg = title.querySelector("svg"), reply = document.querySelector(".reply");
  const paint = canvas.getContext("2d"), box = svg.viewBox.baseVal, shape = new Path2D(title.querySelector(".word").getAttribute("d"));
  const COLUMNS = 240, y = new Float32Array(COLUMNS + 2), v = new Float32Array(COLUMNS + 2);
  const white = document.createElement("canvas"), amber = document.createElement("canvas");
  const live = getComputedStyle(document.documentElement).getPropertyValue("--live");
  let scale = 1, moving = false, asked = 0, wrote = 0, last = null, drawn = 0;

  const size = () => {
    const wide = svg.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1);
    if (wide < 1) return; // not laid out yet
    scale = wide / box.width;
    for (const c of [canvas, white, amber]) { c.width = Math.round(wide); c.height = Math.round(box.height * scale); }
    for (const [c, ink] of [[white, "#fff"], [amber, live]]) {
      const p = c.getContext("2d");
      p.scale(scale, scale); p.fillStyle = ink; p.fill(shape, "evenodd");
    }
    draw();
  };
  const draw = () => {
    paint.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < COLUMNS; i++) {
      const from = Math.round((i * canvas.width) / COLUMNS), wide = Math.round(((i + 1) * canvas.width) / COLUMNS) - from;
      const shift = y[i + 1] * scale;
      paint.drawImage(white, from, 0, wide, canvas.height, from, shift, wide, canvas.height);
      const lit = Math.min(1, Math.abs(y[i + 1]) / 11);
      if (lit < 0.03) continue;
      paint.globalAlpha = lit;
      paint.drawImage(amber, from, 0, wide, canvas.height, from, shift, wide, canvas.height);
      paint.globalAlpha = 1;
    }
  };
  const step = () => {
    // A step is about 4 ms of real time, so the ripple runs at the same speed on every screen.
    const began = performance.now(), turns = Math.max(1, Math.min(12, Math.round((began - drawn) / 4.17)));
    let most = 0;
    drawn = began;
    for (let turn = 0; turn < turns; turn++) {
      for (let i = 1; i <= COLUMNS; i++) v[i] = (v[i] + 0.3 * (y[i - 1] + y[i + 1] - 2 * y[i]) - 0.004 * y[i]) * 0.985;
      for (let i = 1; i <= COLUMNS; i++) { y[i] = Math.max(-20, Math.min(20, y[i] + v[i])); most = Math.max(most, Math.abs(y[i]), Math.abs(v[i])); }
    }
    if (most < 0.12) { y.fill(0); v.fill(0); moving = false; }
    draw();
    const now = performance.now();
    if (asked) {
      const took = now - asked;
      asked = 0;
      if (took > 0 && took < 1000 && now - wrote > 150) { wrote = now; reply.textContent = `Redrawn ${Math.max(1, Math.round(took))} ms after you moved.`; }
    }
    if (moving) requestAnimationFrame(step);
  };
  const pluck = (at, force) => {
    for (let i = 1; i <= COLUMNS; i++) v[i] += force * Math.exp(-(((i - at * COLUMNS) / 9) ** 2));
    if (!moving) { moving = true; drawn = performance.now(); requestAnimationFrame(step); }
  };
  title.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect(), at = (e.clientX - r.left) / r.width;
    if (last) {
      // Measured as if the name were 1100 pixels wide, so a small name ripples as much as a big one.
      const zoom = 1100 / r.width, dx = (e.clientX - last[0]) * zoom, dy = (e.clientY - last[1]) * zoom;
      asked ||= e.timeStamp;
      pluck(at, Math.max(-1.5, Math.min(1.5, (dy + Math.sign(dy || -1) * Math.abs(dx) * 0.45) * 0.05)));
    }
    last = [e.clientX, e.clientY];
  });
  title.addEventListener("pointerleave", () => { last = null; });
  title.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    asked = e.timeStamp;
    pluck((e.clientX - r.left) / r.width, -4);
  });
  title.classList.add("live");
  reply.textContent = matchMedia("(hover: hover)").matches ? "Move across the name." : "Touch the name.";
  new ResizeObserver(size).observe(svg);
  setTimeout(() => pluck(0.06, -4), 500); // one ripple on arrival, so people see that it moves
}

// A recorded walkthrough: Loom's player loads only when someone presses play, so the page stays fast.
for (const link of document.querySelectorAll(".video[data-embed]")) {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const player = document.createElement("iframe");
    player.src = link.dataset.embed;
    player.title = "Video: " + link.querySelector("img").alt;
    player.allow = "autoplay; fullscreen; picture-in-picture";
    player.allowFullscreen = true;
    link.replaceWith(player);
  });
}
