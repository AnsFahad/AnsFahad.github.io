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

// The experience line draws itself once, when it is first seen.
const path = document.querySelector(".path");
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  path.classList.add("waiting");
  new IntersectionObserver((seen, watcher) => {
    if (!seen[0].isIntersecting) return;
    path.classList.remove("waiting");
    watcher.disconnect();
  }, { threshold: 0.4 }).observe(path);
}
