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

  /* ---------- hero: tunelul de ecrane ---------- */
  // Fiecare ecran pornește mic din centru (departe), vine spre privitor și trece pe lângă el,
  // apoi reapare în fund. Blur de mișcare aproape de cameră, gri în depărtare.
  const warp = $('#warp');
  if (warp) {
    const stage = $('.warp-stage', warp);
    let shots = [];
    try { shots = JSON.parse(warp.dataset.shots); } catch { /* fără ecrane */ }
    const small = innerWidth < 768;
    const N = Math.min(shots.length, small ? 12 : 16);
    const radius = () => (small ? 0.75 : 0.85) + Math.random() * 0.3; // cât de departe de centru trec ecranele
    const FAR = -3600, NEAR = 700, SPAN = NEAR - FAR;
    const SPEED = small ? 950 : 1250; // adâncime parcursă pe secundă
    const GOLDEN = 2.39996; // unghiul de aur: ecranele se împrăștie uniform în jurul centrului
    const TILT = small ? 38 : 50;
    const cards = [];
    for (let i = 0; i < N; i++) {
      const [src, w, h] = shots[i];
      const ratio = h / w;
      const width = (small ? 190 : 280) * (0.8 + Math.random() * 0.45) * (ratio > 1.3 ? 0.65 : 1);
      const el = document.createElement('figure');
      el.className = 'warp-card';
      el.style.cssText = `width:${width}px;height:${width * ratio}px;margin:${-width * ratio / 2}px 0 0 ${-width / 2}px`;
      el.innerHTML = `<img src="${src}" alt="" decoding="async">`;
      stage.append(el);
      cards.push({ el, angle: i * GOLDEN, rad: radius(), z: FAR + (i / N) * SPAN });
    }

    let last = 0, raf = 0, boost = 0, lastY = scrollY;
    const frame = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const v = SPEED * (1 + boost);
      boost *= 0.93;
      const W = innerWidth * 0.5, H = innerHeight * 0.5;
      for (const c of cards) {
        c.z += v * dt;
        if (c.z > NEAR) { c.z -= SPAN; c.angle += GOLDEN * 5; c.rad = radius(); }
        const cx = Math.cos(c.angle), cy = Math.sin(c.angle);
        const t = (c.z - FAR) / SPAN; // 0 = în fund, 1 = a trecut de privitor
        // ecranele se înclină spre centru, ca pereții unui tunel
        const ry = -Math.sign(cx) * TILT * Math.abs(cx);
        const rx = Math.sign(cy) * TILT * Math.abs(cy);
        const blur = c.z > -250 ? Math.min(12, (c.z + 250) / 70) : t < 0.22 ? (1 - t / 0.22) * 3 : 0;
        c.el.style.transform = `translate3d(${cx * c.rad * W}px, ${cy * c.rad * H}px, ${c.z}px) rotateY(${ry}deg) rotateX(${rx}deg)`;
        c.el.style.opacity = Math.min(1, t / 0.16).toFixed(3);
        c.el.style.filter = `blur(${blur.toFixed(1)}px) grayscale(${Math.max(0, 1 - t * 1.7).toFixed(2)})`;
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    frame(0); // poziția inițială (și imaginea statică dacă mișcarea e redusă)
    // Rulează doar cât hero-ul e pe ecran și tab-ul e deschis.
    let heroVisible = true;
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; heroVisible && !document.hidden ? start() : stop(); }).observe(warp);
    document.addEventListener('visibilitychange', () => (document.hidden || !heroVisible ? stop() : start()));
    // La derulare, tunelul accelerează scurt.
    addEventListener('scroll', () => {
      boost = Math.min(4, boost + Math.abs(scrollY - lastY) / 90);
      lastY = scrollY;
    }, { passive: true });
  }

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
      const nudge = $('.video-nudge', form);
      if (e.target.name === 'video' && nudge) nudge.hidden = e.target.value !== 'Nu încă';
      if (!started) { started = true; track('form_start'); }
    });
    next.addEventListener('click', () => {
      if (!valid(steps[cur])) return;
      track('form_step', { step: cur + 1 });
      show(cur + 1);
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    back.addEventListener('click', () => show(cur - 1));

    // Mesajul pentru WhatsApp se construiește din întrebările de pe pagină, deci merge pe orice landing.
    const summary = () => {
      const lines = ['Bună ziua! Am completat formularul de pe site-ul Helios Systems.'];
      steps.forEach((s) => {
        $$('.fld', s).forEach((f) => {
          const input = $('input, textarea', f);
          if (input?.value.trim()) lines.push(`${f.firstChild.textContent.trim()}: ${input.value.trim()}`);
        });
        $$('.q', s).forEach((q) => {
          const group = q.nextElementSibling;
          const picked = group ? $$('input:checked', group).map((i) => i.value) : [];
          if (picked.length) lines.push(`${q.firstChild.textContent.trim()}: ${picked.join(', ')}`);
        });
      });
      return lines.join('\n');
    };

    // Butoanele „Alege pachetul” bifează răspunsul în formular.
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
      const [name, value] = a.dataset.pick.split('=');
      const input = $$(`input[name="${name}"]`, form).find((i) => i.value === value);
      if (input) { input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }
      track('package_pick', { package: value });
    }));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!valid(steps[cur]) || !$('[name=acord]', form).reportValidity()) return;
      form.elements.varianta.value = variant;
      Object.entries(attr).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
      form.elements.video_procent.value = store.get('video_pct') || 0;
      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = data[k] ? `${data[k]}, ${v}` : v; });
      // Calificare: ajunge în Meta prin GTM (Pixel + Conversions API) ca parametri ai lead-ului.
      const QUALIFY = ['marja', 'vanzari', 'buget', 'video', 'start', 'pachet', 'proiect', 'termen'];
      track('lead_submit', Object.fromEntries(QUALIFY.filter((k) => data[k]).map((k) => [k, data[k]])));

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
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(summary())}`, '_blank', 'noopener');
      }
      steps.forEach((s) => { s.hidden = true; });
      $('.apply-nav', form).hidden = true;
      $('.apply-progress', form).hidden = true;
      label.hidden = true;
      $('.apply-done', form).hidden = false;
    });
    show(0);
  }

  /* ---------- [10] programarea consultației gratuite (acțiunea principală) ---------- */
  const book = $('#book');
  if (book) {
    // Următoarele 5 zile lucrătoare, de la mâine.
    const days = $('[data-days]', book);
    const fmt = new Intl.DateTimeFormat('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' });
    const d = new Date();
    for (let n = 0; n < 5;) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const txt = fmt.format(d).replace(/\./g, '').replace(/^./, (c) => c.toUpperCase());
      const lbl = document.createElement('label');
      lbl.innerHTML = '<input type="radio" name="zi"><span></span>';
      lbl.firstChild.value = txt; lbl.lastChild.textContent = txt;
      days.append(lbl);
      n += 1;
    }
    const send = $('[type=submit]', book);
    if (!LEAD_ENDPOINT) $('.book-note', book).hidden = false;
    let started = false;
    book.addEventListener('change', (e) => {
      e.target.closest('.chips')?.classList.remove('err');
      if (!started) { started = true; track('booking_start'); }
    });
    book.addEventListener('submit', async (e) => {
      e.preventDefault();
      for (const g of $$('.chips[data-required]', book)) {
        if (!$('input:checked', g)) { g.classList.add('err'); g.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      }
      for (const el of $$('input[required]:not([type=radio])', book)) { if (!el.reportValidity()) return; }
      book.elements.varianta.value = variant;
      Object.entries(attr).forEach(([k, v]) => { if (book.elements[k]) book.elements[k].value = v; });
      book.elements.video_procent.value = store.get('video_pct') || 0;
      const data = Object.fromEntries(new FormData(book));
      track('booking_submit', { zi: data.zi, ora: data.ora, confirmare: data.confirmare });

      if (LEAD_ENDPOINT) {
        send.disabled = true; send.textContent = 'Se trimite…';
        try {
          const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
        } catch {
          send.disabled = false; send.textContent = 'Programează consultația';
          $('.book-note', book).hidden = false;
          $('.book-note', book).textContent = 'Nu s-a putut trimite. Încearcă din nou sau scrie-ne pe Telegram.';
          return;
        }
      } else {
        const msg = [
          'Bună ziua! Vreau să programez o consultație gratuită de 30 de minute, online.',
          `Ziua: ${data.zi}`, `Ora: ${data.ora}`, `Nume: ${data.nume}`, `Telefon: ${data.telefon}`,
          data.site ? `Site: ${data.site}` : '', `Confirmare pe: ${data.confirmare}`,
        ].filter(Boolean).join('\n');
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      }
      $('fieldset', book).hidden = true;
      $('.apply-nav', book).hidden = true;
      $('.apply-done', book).hidden = false;
    });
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
