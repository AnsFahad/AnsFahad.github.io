// Small demos at the top of each project page. They run entirely in the browser.
const demo = document.querySelector(".demo");
const find = (what) => demo.querySelector(what);
const said = find(".said");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Calls step(ms since the start) on every frame until it returns true. Starting again replaces the last run.
let frame = 0;
function run(step) {
  cancelAnimationFrame(frame);
  const start = performance.now();
  const next = (now) => { if (!step(Math.max(0, now - start))) frame = requestAnimationFrame(next); };
  next(start);
}
const press = (buttons, on) => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

const demos = {
  // Finds an event in a drawn street clip, then lets you play it back.
  qwerty() {
    const LENGTH = 12, HIT = 7;
    const events = [
      { words: /helmet|rider|bike|motor/i, name: "Person without a helmet", from: 8.3, to: 11.3, who: ["rider"] },
      { words: /colli|crash|accident|hit/i, name: "Car collision", from: 6.6, to: 8.4, who: ["red", "van"] },
      { words: /person|people|pedestrian|walk|cross/i, name: "Person crossing the road", from: 1.2, to: 4.4, who: ["walker"] },
    ];
    const car = (fill) => `<rect x="-46" y="-22" width="92" height="44" rx="11" fill="${fill}"/><path d="M12-16h12q5 16 0 32H12zM-28-15h9v30h-9z" fill="#2a0f09" fill-opacity=".55"/>`;
    const looks = {
      far: [car("#d9b3a8"), 104, 56], red: [car("#fff"), 112, 64], van: [car("#eac9bf"), 112, 76],
      walker: [`<ellipse rx="8" ry="14" fill="#fff"/><circle r="7" fill="#2a0f09"/>`, 36, 42],
      rider: [`<rect x="-28" y="-5" width="56" height="10" rx="5" fill="#fff"/><ellipse rx="9" ry="14" fill="#eac9bf"/><circle r="7" fill="#2a0f09"/>`, 72, 44],
    };
    // Where each thing is at a given second: x, y and which way it points. Nothing when it is out of view.
    const slide = (t) => 1 - (1 - Math.min(1, Math.max(0, (t - HIT) / 0.45))) ** 3;
    const where = {
      far: (t) => (t < 2.8 ? [800 - 320 * t, 150, 180] : null),
      walker: (t) => (t > 1.2 && t < 4.4 ? [220, 330 - ((t - 1.2) / 3.2) * 260, 0] : null),
      red: (t) => (t > 4.5 ? [568 - Math.max(0, HIT - t) * 260 + slide(t) * 16, 250 - slide(t) * 6, slide(t) * -9] : null),
      van: (t) => (t > 5.7 ? [634 + slide(t) * 16, 258 + Math.max(0, HIT - t) * 150 - slide(t) * 8, -90 + slide(t) * 17] : null),
      rider: (t) => (t > 8.3 && t < 11.7 ? [840 - (t - 8.3) * 265, 150, 180] : null),
    };
    const things = find(".things"), range = find("input[type=range]"), field = find("input[type=text]"), found = find(".found");
    things.innerHTML = Object.entries(looks).map(([k, [art, w, h]]) => `<g data-k="${k}"><g class="body">${art}</g><rect class="box" width="${w}" height="${h}" x="${-w / 2}" y="${-h / 2}" rx="3"/></g>`).join("");
    const parts = [...things.children].map((g) => ({ g, key: g.dataset.k, body: g.firstChild, box: g.lastChild }));
    let match = null, scanning = false;
    const clock = (s) => `0:${String(Math.floor(s)).padStart(2, "0")}`;
    function show(t) {
      range.value = t;
      for (const { g, key, body, box } of parts) {
        const at = where[key](t);
        g.style.display = at ? "" : "none";
        if (!at) continue;
        g.setAttribute("transform", `translate(${at[0]} ${at[1]})`);
        body.setAttribute("transform", `rotate(${at[2]})`);
        const hit = match && match.who.includes(key) && t >= match.from && t <= match.to;
        box.setAttribute("class", hit ? "box hit" : scanning ? "box" : "box off");
        const turned = Math.abs(at[2]) > 45 && Math.abs(at[2]) < 135;
        box.setAttribute("transform", turned ? "rotate(90)" : "");
      }
      const end = match ? Math.min(t, match.to) : 0;
      if (scanning && match) found.style.width = `${(Math.max(0, end - match.from) / LENGTH) * 100}%`;
    }
    function play(from, to, speed, done) {
      if (still) { show(to); done?.(); return; }
      run((ms) => {
        const t = Math.min(to, from + (ms / 1000) * speed);
        show(t);
        if (t >= to) { done?.(); return true; }
      });
    }
    function search() {
      match = events.find((e) => e.words.test(field.value)) || null;
      found.style.width = 0;
      found.style.left = match ? `${(match.from / LENGTH) * 100}%` : 0;
      scanning = true;
      said.textContent = "Searching the clip";
      play(0, LENGTH, 3, () => {
        scanning = false;
        if (!match) { show(LENGTH); said.textContent = "No match. This clip has a car collision, a rider without a helmet and a person crossing the road."; return; }
        const m = match;
        said.innerHTML = `${m.name}, ${clock(m.from)} to ${clock(m.to)}. <button class="again">Play the moment</button>`;
        said.querySelector("button").onclick = () => play(m.from, m.to, 1);
        show((m.from + m.to) / 2);
      });
    }
    find("form").onsubmit = (e) => { e.preventDefault(); search(); };
    demo.querySelectorAll("[data-try]").forEach((b) => { b.onclick = () => { field.value = b.dataset.try; search(); }; });
    range.oninput = () => { cancelAnimationFrame(frame); scanning = false; show(+range.value); };
    match = events[1];
    show(7.3);
    match = null;
    said.textContent = "Type what to look for, then search.";
  },

  // The same answer twice: once after every stage has finished, once spoken clause by clause.
  aura() {
    const words = "Sunlight holds every colour, and air scatters blue the most, so blue light reaches you from all over the sky.".split(" ");
    const EACH = 300, SPAN = 3000 + words.length * EACH;
    const lanes = [...demo.querySelectorAll(".lane")].map((el, i) => ({ first: [3000, 500][i], el, state: el.querySelector(".state"), wait: el.querySelector("i"), talk: el.querySelector("b"), text: el.querySelector(".words") }));
    const ask = find(".ask"), cut = find(".cut");
    let cutAt = Infinity, now = 0;
    for (const l of lanes) l.text.innerHTML = words.map((w) => `<span>${w}</span>`).join(" ");
    const heard = (l, t) => Math.max(0, Math.min(words.length, Math.floor((t - l.first) / EACH) + 1)) * (t >= l.first);
    function draw(t) {
      now = t;
      lanes.forEach((l, i) => {
        const until = i ? Math.min(t, cutAt) : t, n = heard(l, until), end = l.first + words.length * EACH;
        l.wait.style.width = `${(Math.min(until, l.first) / SPAN) * 100}%`;
        l.talk.style.width = `${(Math.max(0, Math.min(until, end) - l.first) / SPAN) * 100}%`;
        [...l.text.children].forEach((s, j) => { s.className = j < n ? "heard" : i && cutAt < Infinity ? "never" : ""; });
        l.state.textContent = i && cutAt <= t ? "Stopped when you spoke" : t >= end ? `First words after ${l.first / 1000} s` : n ? `Speaking. First words after ${l.first / 1000} s` : i ? "Listening and thinking together" : t < 1000 ? "Listening" : "Thinking";
      });
      cut.disabled = !(heard(lanes[1], t) && t < lanes[1].first + words.length * EACH && cutAt === Infinity);
      return t >= SPAN;
    }
    ask.onclick = () => {
      cutAt = Infinity; said.textContent = "Interrupt while Aura is speaking.";
      if (still) { draw(SPAN); said.textContent = ""; return; }
      run((ms) => draw(Math.min(ms, SPAN)) && (cutAt < Infinity || (said.textContent = "The words are the same. Aura started 2.5 seconds sooner."), true));
    };
    cut.onclick = () => {
      cutAt = now;
      said.textContent = `Aura remembers only what you heard: “${words.slice(0, heard(lanes[1], now)).join(" ").replace(/[,.]$/, "")}”. The other one keeps talking.`;
    };
  },

  // Dots are customers. Without indexes every one is checked in turn, with them only the matches are touched.
  pulsestack() {
    const COLS = 40, ROWS = 12, TIMES = { scan: 153.43, index: 3.67, cache: 2.54 }, SHOWN = { scan: "153.4", index: "3.67", cache: "2.54" };
    let seed = 7;
    const chance = (p) => (seed = (seed * 48271) % 2147483647) / 2147483647 < p;
    const all = Array.from({ length: COLS * ROWS }, () => ({ viewed: chance(0.45), unsold: chance(0.7), agreed: chance(0.6) }));
    const stage = find(".people");
    stage.innerHTML = all.map((_, i) => `<circle cx="${20 + (i % COLS) * 19.5}" cy="${20 + Math.floor(i / COLS) * 20}" r="6"/>`).join("");
    const dots = [...stage.children], filters = [...demo.querySelectorAll("[data-filter]")], modes = [...demo.querySelectorAll("[data-mode]")];
    let mode = "scan";
    const fits = (p) => filters.every((f) => f.getAttribute("aria-pressed") === "false" || p[f.dataset.filter]);
    function ask() {
      const total = all.filter(fits).length, slow = TIMES[mode] * 10;
      const finish = () => {
        dots.forEach((d, i) => d.setAttribute("class", fits(all[i]) ? "in" : ""));
        said.textContent = `${total} of ${all.length} customers match. Answered in ${SHOWN[mode]} ms.`;
        return true;
      };
      if (still) { finish(); return; }
      dots.forEach((d) => d.setAttribute("class", ""));
      said.textContent = mode === "scan" ? "Checking every customer" : "Going straight to the matches";
      run((ms) => {
        if (ms >= slow) return finish();
        if (mode === "scan") {
          const upTo = Math.floor((ms / slow) * all.length);
          for (let i = 0; i < upTo; i++) dots[i].setAttribute("class", fits(all[i]) ? "in" : "seen");
        }
      });
    }
    filters.forEach((f) => { f.onclick = () => { f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") === "false")); ask(); }; });
    modes.forEach((m) => { m.onclick = () => { mode = m.dataset.mode; press(modes, m); ask(); }; });
    find(".leave").onclick = () => {
      cancelAnimationFrame(frame);
      const agreed = filters.find((f) => f.dataset.filter === "agreed");
      agreed.setAttribute("aria-pressed", "true"); // nobody can be emailed without it
      const inside = all.map((p, i) => i).filter((i) => fits(all[i]));
      dots.forEach((d, i) => d.setAttribute("class", fits(all[i]) ? "in" : ""));
      if (!inside.length) { said.textContent = "Nobody is left in this audience."; return; }
      const who = inside[Math.floor(Math.random() * inside.length)];
      all[who].agreed = false;
      dots[who].setAttribute("class", "gone");
      said.textContent = `That customer is out of the audience at once. ${inside.length - 1} left.`;
    };
    ask();
  },

  // Your drawing is moved into the safe area and smoothed, then the arm follows it.
  autoquest() {
    const BASE = [130, 268], L1 = 240, L2 = 225, REACH = 450, FLOOR = 300, LEFT = 200, TOP = 20, N = 100;
    const stage = find(".draw"), raw = find(".raw"), clean = find(".clean"), arm = find(".links2"), tip = find(".tip");
    const line = (pts) => pts.length ? "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") : "";
    // The safe area: above the table, clear of the base, within reach.
    const edge = Math.sqrt(REACH ** 2 - (FLOOR - BASE[1]) ** 2) + BASE[0], high = Math.sqrt(REACH ** 2 - (TOP - BASE[1]) ** 2) + BASE[0];
    find(".safe").setAttribute("d", `M${LEFT} ${TOP}H${high}A${REACH} ${REACH} 0 0 1 ${edge} ${FLOOR}H${LEFT}z`);
    function inside([x, y]) {
      let p = [Math.max(LEFT, x), Math.min(FLOOR, Math.max(TOP, y))];
      for (let i = 0; i < 4; i++) {
        const d = Math.hypot(p[0] - BASE[0], p[1] - BASE[1]);
        if (d > REACH) p = [BASE[0] + ((p[0] - BASE[0]) * REACH) / d, BASE[1] + ((p[1] - BASE[1]) * REACH) / d];
        p = [Math.max(LEFT, p[0]), Math.min(FLOOR, Math.max(TOP, p[1]))];
      }
      return p;
    }
    // N points evenly spaced along the drawing.
    function even(pts) {
      const far = [0];
      for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      let j = 1;
      return Array.from({ length: N }, (_, i) => {
        const d = (far.at(-1) * i) / (N - 1);
        while (j < pts.length - 1 && far[j] < d) j++;
        const k = (d - far[j - 1]) / (far[j] - far[j - 1] || 1);
        return [0, 1].map((a) => pts[j - 1][a] + (pts[j][a] - pts[j - 1][a]) * k);
      });
    }
    function smooth(pts) {
      for (let pass = 0; pass < 3; pass++) pts = pts.map((_, i) => {
        const w = Math.min(7, i, N - 1 - i), near = pts.slice(i - w, i + w + 1);
        return [0, 1].map((a) => near.reduce((s, p) => s + p[a], 0) / near.length);
      });
      return pts;
    }
    const jerk = (pts) => pts.slice(3).reduce((s, p, i) => s + Math.hypot(...[0, 1].map((a) => p[a] - 3 * pts[i + 2][a] + 3 * pts[i + 1][a] - pts[i][a])), 0);
    function reach([x, y]) {
      const dx = x - BASE[0], dy = y - BASE[1], d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx) - Math.acos(Math.max(-1, Math.min(1, (L1 ** 2 + d ** 2 - L2 ** 2) / (2 * L1 * d))));
      arm.setAttribute("d", line([[BASE[0], 340], BASE, [BASE[0] + L1 * Math.cos(a), BASE[1] + L1 * Math.sin(a)], [x, y]]));
      tip.setAttribute("cx", x); tip.setAttribute("cy", y);
    }
    function check(drawn) {
      const points = even(drawn), out = points.filter((p) => { const q = inside(p); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.5; }).length;
      const path = smooth(points.map(inside)), before = jerk(points), less = before ? Math.max(0, Math.round((1 - jerk(path) / before) * 100)) : 0;
      raw.setAttribute("d", line(drawn));
      clean.setAttribute("d", line(path));
      said.textContent = `The arm follows the amber path, with ${less}% less jerk than yours. ${out ? `${out}% of your path was outside the safe area and was moved back in.` : "All of your path was in the safe area."}`;
      if (still) { reach(path.at(-1)); return; }
      run((ms) => {
        const at = Math.min(N - 1, (ms / 2600) * (N - 1)), i = Math.min(N - 2, Math.floor(at)), k = at - i;
        reach([0, 1].map((a) => path[i][a] + (path[i + 1][a] - path[i][a]) * k));
        return at >= N - 1;
      });
    }
    let drawing = null;
    const spot = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(stage.getScreenCTM().inverse()); return [p.x, p.y]; };
    stage.onpointerdown = (e) => {
      cancelAnimationFrame(frame);
      stage.setPointerCapture(e.pointerId);
      drawing = [spot(e)]; clean.setAttribute("d", ""); raw.setAttribute("d", "");
    };
    stage.onpointermove = (e) => { if (drawing) { drawing.push(spot(e)); raw.setAttribute("d", line(drawing)); } };
    stage.onpointerup = stage.onpointercancel = () => {
      const d = drawing; drawing = null;
      if (!d) return;
      const long = d.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - d[i][0], p[1] - d[i][1]), 0);
      if (long > 40) check(d); else said.textContent = "That path is too short. Drag further across the picture.";
    };
    find(".rough").onclick = () => check(Array.from({ length: 70 }, (_, i) => {
      const k = i / 69;
      return [240 + 390 * k + (Math.random() - 0.5) * 22, 210 - 150 * Math.sin(k * Math.PI) + 150 * k ** 2 + (Math.random() - 0.5) * 34];
    }));
    reach([420, 150]);
  },
};
demos[document.body.className]?.();
