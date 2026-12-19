// Landing Rendly: comparația înainte / după. Măsurarea comună e în lp.js.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = (event, data = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, variant: document.querySelector('meta[name="lp-variant"]')?.content || '', ...data });
  };

  /* ---------- [02] înainte / după: trage linia ---------- */
  document.querySelectorAll('.ba').forEach((ba) => {
    const range = ba.querySelector('input');
    const set = (v) => { ba.style.setProperty('--p', `${v}%`); range.value = v; };
    let used = false;
    range.addEventListener('input', () => {
      set(range.value);
      if (!used) { used = true; track('compare_use'); }
    });
    // Prima dată pe ecran: linia se plimbă scurt, ca să se vadă că se poate trage.
    if (reduce) return;
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const keys = [[0, 50], [700, 82], [1500, 22], [2200, 50]];
      const t0 = performance.now();
      const step = (now) => {
        if (used) return;
        const t = now - t0;
        const i = keys.findIndex(([k]) => k > t);
        if (i === -1) { set(50); return; }
        const [ka, va] = keys[i - 1], [kb, vb] = keys[i];
        const x = (t - ka) / (kb - ka), ease = x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
        set(Math.round(va + (vb - va) * ease));
        requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 400);
    }, { threshold: 0.6 }).observe(ba);
  });
})();
