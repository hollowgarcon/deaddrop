// "Step off the roof" is a flight of steps. Point at it and the marker walks down to the edge; press it and the marker goes over.
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function stairs(btn, go) {
  const dot = btn.querySelector('b'), steps = [...btn.querySelectorAll('span')], words = steps.map((s) => s.firstElementChild); let walk = null, busy = false;
  const path = () => { const o = dot.offsetTop + dot.offsetHeight / 2, base = steps[0].offsetTop, P = [[0, 0]]; steps.forEach((s, i) => { const y = s.offsetTop - base, x = s.offsetLeft + s.offsetWidth; P.push([x, y]); const n = steps[i + 1]; if (n) P.push([x, n.offsetTop - base]); }); void o; return P; };
  const at = ([x, y]) => `translate(${x}px,${y}px) rotate(45deg)`;
  const down = (rate) => { if (still()) return; if (!walk) { const P = path(); let d = 0; const L = P.map((p, i) => (d += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0)); walk = dot.animate(P.map((p, i) => ({ transform: at(p), offset: L[i] / d })), { duration: 620, fill: 'both', easing: 'cubic-bezier(.35,0,.3,1)' }); } walk.playbackRate = rate; walk.play(); };
  const on = () => { if (busy) return; down(1); if (!still()) words.forEach((w, i) => w.animate([{ transform: 'none' }, { transform: 'translateY(-.2em)' }, { transform: 'none' }], { duration: 260, delay: 90 + i * 130, easing: 'ease-out' })); };
  const off = () => { if (!busy && walk && document.activeElement !== btn) down(-1.6); };
  btn.addEventListener('pointerenter', on); btn.addEventListener('focus', () => btn.matches(':focus-visible') && on()); btn.addEventListener('pointerleave', off); btn.addEventListener('blur', () => { if (!btn.matches(':hover')) off(); }); addEventListener('resize', () => { walk?.cancel(); walk = null; });
  btn.onclick = () => {
    if (busy) return; if (still() || !dot.animate) return go(); busy = true; const P = path(), e = P[P.length - 1];
    dot.animate([{ transform: at(e) }, { transform: at([e[0], e[1] + innerHeight]) }], { duration: 420, fill: 'forwards', easing: 'cubic-bezier(.5,0,1,.6)' });
    words.forEach((w, i) => w.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(.25em,${innerHeight * 0.5}px) rotate(${18 + i * 9}deg)`, opacity: 0 }], { duration: 400, delay: (3 - i) * 45, fill: 'both', easing: 'cubic-bezier(.5,0,1,.6)' }));
    setTimeout(() => { go(); busy = false; for (const n of [dot, ...words]) n.getAnimations().forEach((a) => a.cancel()); walk = null; }, 470);
  };
}
