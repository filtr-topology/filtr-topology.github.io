// Step players for the slide animations (ported from slides/slides.js).
// Each .anim figure autoplays while in view, loops, and can be stepped manually.

const CANVAS_W = 1132;
const HOLD_MS = 5000; // pause on the final step before looping

const PH_RADII = [0, 69, 84, 96, 104, 120, 136];
const PH_SWEEP = [0, 198, 241, 275, 298, 344, 391];
const PH_BARS = [
  { b0: 650, b1: 650, b2: 650, b3: 650, b4: 650, b5: 948 },
  { b0: 848, b1: 848, b2: 848, b3: 848, b4: 848, b5: 948 },
  { b0: 891, b1: 848, b2: 848, b3: 891, b4: 891, b5: 948 },
  { b0: 925, b1: 848, b2: 848, b3: 891, b4: 925, b5: 948 },
  { b0: 948, b1: 848, b2: 848, b3: 891, b4: 925, b5: 948 },
  { b0: 994, b1: 848, b2: 848, b3: 891, b4: 925, b5: 994 },
  { b0: 1041, b1: 848, b2: 848, b3: 891, b4: 925, b5: 1041 },
];

function updatePersistentHomology(scene, step) {
  const s = Math.min(step, 6);
  scene.querySelectorAll(".ball").forEach((ball) => ball.setAttribute("r", PH_RADII[s]));
  Object.entries(PH_BARS[s]).forEach(([klass, x2]) => scene.querySelector(`.${klass}`).setAttribute("x2", x2));
  scene.querySelector(".sweep").setAttribute("transform", `translate(${PH_SWEEP[s]} 0)`);
}

function fillTokenRows(root) {
  const left = ["#7B61FF", "#7370E8", "#6B7FD2", "#638FBC", "#5B9EA6", "#53AD90", "#4BBC79", "#2A9D8F"];
  const right = ["#2A9D8F", "#3E9B9F", "#529AAF", "#6698BF", "#7A96CF", "#7E83E5", "#7B61FF", "#7B61FF"];
  root.querySelectorAll(".tokens").forEach((row) => {
    const colors = row.matches(".tok-left, .tok-left-ghost") ? left : right;
    colors.forEach((c) => {
      const tok = document.createElement("i");
      tok.style.background = c;
      row.appendChild(tok);
    });
  });
}

function fillMiniDiagram(root) {
  const dots = root.querySelector(".diag-mini .dots");
  if (!dots) return;
  const pts = [[42, 112], [52, 101], [66, 88], [78, 73], [90, 62], [105, 52], [119, 43], [134, 34], [48, 84], [72, 52], [98, 39], [125, 25]];
  pts.forEach(([cx, cy]) => {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", cx);
    c.setAttribute("cy", cy);
    c.setAttribute("r", "5");
    dots.appendChild(c);
  });
}

function setupPlayer(fig, reducedMotion) {
  const stage = fig.querySelector(".anim-stage");
  const scene = fig.querySelector("[data-anim]");
  const captions = [...fig.querySelectorAll(".anim-captions li")];
  const playBtn = fig.querySelector(".anim-play");
  const progress = fig.querySelector(".anim-progress");
  const last = captions.length - 1;
  const stepMs = Number(fig.dataset.stepMs) || 2400;

  fillTokenRows(scene);
  fillMiniDiagram(scene);

  // Scale the fixed-size canvas to the stage width
  new ResizeObserver(() => stage.style.setProperty("--s", stage.clientWidth / CANVAS_W)).observe(stage);

  const dots = captions.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Step ${i + 1} of ${captions.length}`);
    b.addEventListener("click", () => { pause(); show(i); });
    progress.appendChild(b);
    return b;
  });

  let step = 0;
  let playing = !reducedMotion;
  let visible = false;
  let timer = null;

  function show(i) {
    step = i;
    for (let k = 0; k <= last; k += 1) scene.classList.toggle(`step-${k}`, k <= i);
    if (scene.dataset.anim === "ph") updatePersistentHomology(scene, i);
    captions.forEach((c, k) => c.classList.toggle("is-active", k === i));
    dots.forEach((d, k) => {
      d.classList.toggle("is-active", k === i);
      d.classList.toggle("is-done", k < i);
    });
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || !visible) return;
    timer = setTimeout(() => {
      show(step === last ? 0 : step + 1);
      schedule();
    }, step === last ? HOLD_MS : stepMs);
  }

  function play() {
    playing = true;
    fig.toggleAttribute("data-playing", true);
    playBtn.setAttribute("aria-label", "Pause animation");
    schedule();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    fig.toggleAttribute("data-playing", false);
    playBtn.setAttribute("aria-label", "Play animation");
  }

  playBtn.addEventListener("click", () => {
    if (playing) return pause();
    if (step === last) show(0);
    play();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.45 }).observe(stage);

  show(reducedMotion ? last : 0);
  if (playing) play(); else pause();
}

document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".anim").forEach((fig) => setupPlayer(fig, reducedMotion));
});
