// Landing Helios: comportament și măsurare.
// Fiecare eveniment merge în window.dataLayer (pentru GTM) cu numele variantei de landing,
// ca testele A/B să poată fi comparate pe aceleași evenimente.
(() => {
  // Unde se trimit răspunsurile din formular. Gol = se trimit pe WhatsApp (vezi README.md).
  const LEAD_ENDPOINT = '';
  const WHATSAPP = '37367495211';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const variant = $('meta[name="lp-variant"]')?.content || '';
  const store = {
    get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* mod privat */ } },
  };

  window.dataLayer = window.dataLayer || [];
  const track = (event, data = {}) => window.dataLayer.push({ event, variant, ...data });
  track('lp_view');
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();

  // Sursa traficului: păstrată pe toată vizita, trimisă cu formularul.
  const attr = store.get('attr') || {};
  const qs = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'].forEach((k) => { if (qs.get(k)) attr[k] = qs.get(k); });
  store.set('attr', attr);

  /* ---------- header, meniu mobil, bară mobilă ---------- */
  const hdr = $('#hdr'), hero = $('.hero'), mbar = $('.lp-mbar');
  new IntersectionObserver(([e]) => {
    hdr.classList.toggle('show', !e.isIntersecting);
    mbar?.classList.toggle('show', !e.isIntersecting);
  }).observe(hero);
  const formSection = $('#formular');
  new IntersectionObserver(([e]) => { if (e.isIntersecting) mbar?.classList.remove('show'); }).observe(formSection);
  const mnav = $('.mnav');
  const menu = (open) => { mnav.hidden = !open; document.documentElement.style.overflow = open ? 'hidden' : ''; };
  $$('.burger').forEach((b) => b.addEventListener('click', () => menu(true)));
  $('.mnav-close').addEventListener('click', () => menu(false));
  $$('.mnav a').forEach((a) => a.addEventListener('click', () => menu(false)));

  /* ---------- apariție la derulare ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -60px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- [02] infograficul comenzii ---------- */
  const order = $('#order');
  if (order) {
    const SCALE = 1320; // lățimea barei în lei; linia punctată marchează prețul comenzii, 1 200
    const segs = $$('.seg', order);
    const track_ = $('.order-track', order);
    const loss = document.createElement('i'); loss.className = 'order-loss'; track_.append(loss);
    const legend = document.createElement('ul'); legend.className = 'order-legend'; track_.after(legend);
    const total = $('#order-total'), text = $('#order-text'), result = $('.order-result', order);
    const TEXT = {
      good: 'Cu un produs cu marjă bună, după toate cheltuielile îți rămân 254 de lei din fiecare comandă.',
      bad: 'Aceeași reclamă, același preț. Dar produsul costă cu 274 de lei mai mult, și pierzi 20 de lei la fiecare comandă. Cu cât vinzi mai mult, cu atât pierzi mai mult.',
    };
    const render = (sc) => {
      order.dataset.scenario = sc;
      let profit = 0;
      segs.forEach((s) => {
        const v = +s.dataset[sc];
        if (s.classList.contains('s-profit')) profit = v;
        const w = Math.max(v, 0) / SCALE;
        s.style.width = `${w * 100}%`;
        s.querySelector('b').textContent = v > 0 ? `${v} lei` : '';
        s.classList.toggle('wide', w > 0.1);
        s.classList.toggle('zero', w === 0);
      });
      legend.innerHTML = segs.map((s) => {
        const v = +s.dataset[sc];
        const isProfit = s.classList.contains('s-profit');
        const label = isProfit ? (v < 0 ? 'Pierzi' : 'Îți rămâne') : s.querySelector('em').textContent;
        return `<li class="${isProfit && v < 0 ? 'neg' : ''}"><i class="${s.classList[1]}"></i><span>${label}</span><b>${v < 0 ? '−' : isProfit ? '+' : ''}${Math.abs(v)} lei</b></li>`;
      }).join('');
      total.textContent = `${profit > 0 ? '+' : '−'}${Math.abs(profit)} lei`;
      result.classList.toggle('neg', profit < 0);
      text.textContent = TEXT[sc];
      $$('.order-switch button', order).forEach((b) => b.classList.toggle('on', b.dataset.scenario === sc));
    };
    $$('.order-switch button', order).forEach((b) => b.addEventListener('click', () => {
      render(b.dataset.scenario);
      track('infographic_toggle', { scenario: b.dataset.scenario });
    }));
    // Bara se umple când apare pe ecran.
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      render('good'); obs.disconnect();
    }, { threshold: 0.35 }).observe(order);
  }

  /* ---------- [03] derulare orizontală ---------- */
  const hs = $('.hs');
  if (hs) {
    const trackEl = $('#hs-track'), cards = $$('.hs-card', hs), nowEl = $('#hs-now'), bar = $('#hs-bar');
    $$('.months .gy', hs).forEach((r, i) => r.style.setProperty('--d', `${i * 0.05}s`));
    let maxX = 0, ticking = false;
    const isStatic = reduce;
    const markCards = () => {
      let current = 0, best = Infinity;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const visible = r.left < innerWidth * 0.9 && r.right > innerWidth * 0.1;
        if (visible) c.classList.add('seen');
        const d = Math.abs(r.left + r.width / 2 - innerWidth / 2);
        if (d < best) { best = d; current = i; }
      });
      cards.forEach((c, i) => c.classList.toggle('on', i === current));
      nowEl.textContent = String(current + 1).padStart(2, '0');
    };
    const size = () => {
      if (isStatic) { hs.classList.add('static'); hs.style.height = ''; return; }
      maxX = Math.max(0, trackEl.scrollWidth - trackEl.parentElement.clientWidth);
      hs.style.height = `${innerHeight + maxX}px`;
      paint();
    };
    const paint = () => {
      ticking = false;
      const r = hs.getBoundingClientRect();
      const range = hs.offsetHeight - innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
      trackEl.style.transform = `translate3d(${-p * maxX}px, 0, 0)`;
      bar.style.width = `${p * 100}%`;
      markCards();
    };
    addEventListener('scroll', () => { if (!ticking && !isStatic) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', size);
    if (isStatic) { $('.hs-viewport').addEventListener('scroll', markCards, { passive: true }); markCards(); }
    size();
    if (document.fonts) document.fonts.ready.then(size);
  }

  /* ---------- clipuri: pornesc când sunt pe ecran / la hover ---------- */
  const play = (v) => { if (!reduce) v.play().catch(() => {}); };
  const inView = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { play(v); v.closest('.mc')?.classList.add('on'); }
    else { v.pause(); v.closest('.mc')?.classList.remove('on'); }
  }), { threshold: 0.4 });
  $$('video[data-autoplay]').forEach((v) => inView.observe(v));
  $$('video[data-hover]').forEach((v) => {
    if (touch) { inView.observe(v); return; }
    const card = v.closest('.mc');
    card.addEventListener('mouseenter', () => play(v));
    card.addEventListener('mouseleave', () => v.pause());
  });

  /* ---------- bandă de creative: dublată ca să curgă fără capăt ---------- */
  $$('.marquee-in').forEach((m) => {
    m.insertAdjacentHTML('beforeend', m.innerHTML.replace(/<img /g, '<img aria-hidden="true" '));
  });

  /* ---------- [04] video lung: cât a fost privit ---------- */
  const vsl = $('.vsl-frame video');
  if (vsl) {
    const marks = [25, 50, 75, 95];
    let max = store.get('video_pct') || 0;
    vsl.addEventListener('play', () => track('video_play'));
    vsl.addEventListener('timeupdate', () => {
      if (!vsl.duration) return;
      const pct = Math.floor((vsl.currentTime / vsl.duration) * 100);
      marks.forEach((m) => { if (pct >= m && max < m) track('video_progress', { pct: m }); });
      if (pct > max) { max = pct; store.set('video_pct', max); }
    });
  }

  /* ---------- [10] formularul în pași ---------- */
  const form = $('#apply');
  if (form) {
    const steps = $$('.step', form);
    const back = $('[data-back]', form), next = $('[data-next]', form), submit = $('[data-submit]', form);
    const label = $('#apply-step-label'), fill = $('#apply-bar'), names = $$('.apply-progress li', form);
    let cur = 0, started = false;
    if (!LEAD_ENDPOINT) submit.textContent = 'Trimite răspunsurile pe WhatsApp';

    const show = (i) => {
      cur = i;
      steps.forEach((s, j) => { s.hidden = j !== i; });
      back.hidden = i === 0;
      next.hidden = i === steps.length - 1;
      submit.hidden = i !== steps.length - 1;
      label.textContent = `Pasul ${i + 1} din ${steps.length}`;
      fill.style.width = `${((i + 1) / steps.length) * 100}%`;
      names.forEach((n, j) => n.classList.toggle('on', j <= i));
    };
    const valid = (step) => {
      for (const el of $$('input[required]:not([type=radio]), textarea[required]', step)) {
        if (!el.reportValidity()) return false;
      }
      for (const g of $$('.chips[data-required]', step)) {
        if (!$('input:checked', g)) {
          g.classList.add('err');
          g.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
      }
      return true;
    };
    form.addEventListener('change', (e) => {
      e.target.closest('.chips')?.classList.remove('err');
      if (e.target.name === 'video') $('.video-nudge', form).hidden = e.target.value !== 'Nu încă';
      if (!started) { started = true; track('form_start'); }
    });
    next.addEventListener('click', () => {
      if (!valid(steps[cur])) return;
      track('form_step', { step: cur + 1 });
      show(cur + 1);
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    back.addEventListener('click', () => show(cur - 1));

    const summary = (d) => [
      'Bună ziua! Am completat formularul de pe site-ul Helios Systems.',
      `Magazin: ${d.site} (${d.categorie}, vinde online de ${d.vechime})`,
      `Vânzări pe lună: ${d.vanzari} · Comanda medie: ${d.comanda} · Marja: ${d.marja} · Buget reclamă: ${d.buget}`,
      `Reclama acum: ${d.cine} · Vede sursa comenzilor: ${d.masurare}${d.sezon ? ` · Lunile bune: ${d.sezon}` : ''}`,
      `Obiectiv (6 luni): ${d.obiectiv}`,
      d.obstacol ? `Ce l-a oprit: ${d.obstacol}` : '',
      `Start: ${d.start} · Video: ${d.video}`,
      `Nume: ${d.nume} · Telefon: ${d.telefon} · Contact preferat: ${d.contact}`,
    ].filter(Boolean).join('\n');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!valid(steps[cur]) || !$('[name=acord]', form).reportValidity()) return;
      form.elements.varianta.value = variant;
      Object.entries(attr).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
      form.elements.video_procent.value = store.get('video_pct') || 0;
      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = data[k] ? `${data[k]}, ${v}` : v; });
      // Calificare: ajunge în Meta prin GTM (Pixel + Conversions API) ca parametri ai lead-ului.
      track('lead_submit', { marja: data.marja, vanzari: data.vanzari, buget: data.buget, video: data.video, start: data.start });

      if (LEAD_ENDPOINT) {
        submit.disabled = true; submit.textContent = 'Se trimite…';
        try {
          const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
        } catch {
          submit.disabled = false; submit.textContent = 'Trimite răspunsurile';
          label.textContent = 'Nu s-a putut trimite. Încearcă din nou sau scrie-ne pe WhatsApp.';
          return;
        }
      } else {
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(summary(data))}`, '_blank', 'noopener');
      }
      steps.forEach((s) => { s.hidden = true; });
      $('.apply-nav', form).hidden = true;
      $('.apply-progress', form).hidden = true;
      label.hidden = true;
      $('.apply-done', form).hidden = false;
    });
    show(0);
  }

  /* ---------- click-uri și adâncimea derulării ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    if (a.dataset.track) track(a.dataset.track, { loc: a.dataset.loc || '' });
    else if (a.dataset.cta) track('cta_click', { cta: a.dataset.cta });
  });
  const depth = [50, 75, 100];
  addEventListener('scroll', () => {
    const pct = ((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100;
    while (depth.length && pct >= depth[0] - 0.5) track('scroll_depth', { pct: depth.shift() });
  }, { passive: true });
})();
