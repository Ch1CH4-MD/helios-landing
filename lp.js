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
  let heroOut = false, finalIn = false;
  const syncBar = () => mbar?.classList.toggle('show', heroOut && !finalIn);
  new IntersectionObserver(([e]) => {
    heroOut = !e.isIntersecting;
    hdr.classList.toggle('show', heroOut);
    syncBar();
  }).observe(hero);
  const finalSection = $('#final');
  if (finalSection) new IntersectionObserver(([e]) => { finalIn = e.isIntersecting; syncBar(); }).observe(finalSection);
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
    // Telefon sau desktop: urmărim breakpoint-ul din CSS, nu îl citim o singură dată.
    // Browserul din Instagram raportează la încărcare o lățime de desktop, apoi se corectează;
    // fără asta, pe telefon apăreau ecranele mari de desktop peste text.
    const mq = matchMedia('(max-width: 767px)');
    let small, N, SPEED, TILT;
    const radius = () => (small ? 0.75 : 0.85) + Math.random() * 0.3; // cât de departe de centru trec ecranele
    const FAR = -3600, NEAR = 700, SPAN = NEAR - FAR;
    const GOLDEN = 2.39996; // unghiul de aur: ecranele se împrăștie uniform în jurul centrului
    const cards = shots.slice(0, 16).map(([src, w, h], i) => {
      const el = document.createElement('figure');
      el.className = 'warp-card';
      el.innerHTML = `<img src="${src}" alt="" decoding="async">`;
      stage.append(el);
      return { el, ratio: h / w, k: 0.8 + Math.random() * 0.45, angle: i * GOLDEN, rad: 0, z: 0 };
    });
    const fit = () => {
      small = mq.matches;
      N = Math.min(cards.length, small ? 12 : 16);
      SPEED = small ? 950 : 1250; // adâncime parcursă pe secundă
      TILT = small ? 38 : 50;
      cards.forEach((c, i) => {
        const width = (small ? 190 : 280) * c.k * (c.ratio > 1.3 ? 0.65 : 1);
        c.el.style.cssText = `width:${width}px;height:${width * c.ratio}px;margin:${-width * c.ratio / 2}px 0 0 ${-width / 2}px` + (i < N ? '' : ';display:none');
        c.rad = radius();
        c.z = FAR + (i / N) * SPAN;
      });
    };
    fit();

    let last = 0, raf = 0, boost = 0, lastY = scrollY;
    const frame = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const v = SPEED * (1 + boost);
      boost *= 0.93;
      const W = innerWidth * 0.5, H = innerHeight * 0.5;
      for (let i = 0; i < N; i++) {
        const c = cards[i];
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
    // La schimbarea breakpoint-ului (Instagram după încărcare, rotirea ecranului) refacem ecranele.
    mq.addEventListener?.('change', () => { fit(); if (!raf) { last = 0; frame(0); stop(); } });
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
      maxX = Math.max(0, trackEl.scrollWidth - trackEl.clientWidth);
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

  /* ---------- ferestre: consultația și formularul se deschid peste pagină ---------- */
  // Orice link spre #consultatie sau #formular deschide fereastra în loc să deruleze pagina.
  // Merge și din reclamă: marketing.html#consultatie deschide direct programarea.
  const pops = $$('dialog.pop');
  const toTop = (el) => {
    const body = el.closest('.pop-body');
    if (body) body.scrollTo({ top: 0, behavior: 'smooth' }); else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const openPop = (id) => {
    const d = document.getElementById(id);
    if (!d?.showModal || d.open) return;
    pops.forEach((p) => { if (p.open) p.close(); });
    d.showModal();
    document.documentElement.classList.add('pop-open');
    $('.pop-body', d).scrollTop = 0;
    track('popup_open', { popup: id });
  };
  pops.forEach((d) => {
    $('.pop-x', d).addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // click pe fundal
    d.addEventListener('close', () => {
      if (!pops.some((p) => p.open)) document.documentElement.classList.remove('pop-open');
      if (location.hash === `#${d.id}`) history.replaceState(null, '', location.pathname + location.search);
    });
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#consultatie"], a[href="#formular"]');
    if (!a || !pops.length) return;
    e.preventDefault();
    openPop(a.getAttribute('href').slice(1));
  });
  const fromHash = () => { if (/^#(consultatie|formular)$/.test(location.hash)) openPop(location.hash.slice(1)); };
  addEventListener('hashchange', fromHash);
  fromHash();

  // După trimitere: pagina de mulțumire, dacă formularul o are în data-thanks (marketing.html);
  // altfel (dev.html) se arată mesajul .apply-done din formular, ca înainte.
  // Hash-ul ferestrei iese din istoric, ca „Înapoi” să nu redeschidă formularul completat.
  const thanks = (f, info) => {
    if (!f.dataset.thanks) return false;
    store.set('ty', { ...info, variant });
    history.replaceState(null, '', location.pathname + location.search);
    location.href = f.dataset.thanks;
    return true;
  };
  // Întors cu „Înapoi” din pagina de mulțumire (pagina vine din cache): formularele trimise se golesc.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    $$('dialog.pop').forEach((d) => { if (d.open) d.close(); });
    $$('form[data-sent]').forEach((f) => { delete f.dataset.sent; f.reset(); $$('button', f).forEach((btn) => { btn.disabled = false; }); });
  });
  // Sursa traficului, pe scurt, pentru mesaj (până există LEAD_ENDPOINT, singurul loc unde ajunge la noi).
  const source = () => {
    const parts = [attr.utm_source, attr.utm_medium, attr.utm_campaign, attr.utm_content].filter(Boolean);
    if (attr.fbclid) parts.push('fbclid');
    return parts.length ? `Sursa: ${parts.join(' / ')}` : '';
  };
  // Câmpuri text: nu acceptăm doar spații; telefonul are cel puțin 8 cifre.
  const fieldsOk = (scope) => {
    for (const el of $$('input[required]:not([type=radio]):not([type=checkbox]), textarea[required]', scope)) {
      let msg = '';
      if (!el.value.trim()) msg = 'Completează acest câmp.';
      else if (el.type === 'tel' && el.value.replace(/\D/g, '').length < 8) msg = 'Scrie un număr de telefon, de exemplu +373 67 000 000.';
      el.setCustomValidity(msg);
      if (!el.reportValidity()) { el.addEventListener('input', () => el.setCustomValidity(''), { once: true }); return false; }
    }
    return true;
  };
  // Chestionar cu reacții (ambele formulare): după un răspuns, o frază scurtă despre cum lucrăm.
  // Textul vine din data-say al variantei, altfel din data-say al grupului; data-warn = sub pragul de buget (data-say-warn).
  const withReactions = (f) => {
    $$('.chips', f).forEach((g) => {
      if (!g.dataset.say && !$('[data-say]', g)) return;
      const say = document.createElement('p');
      say.className = 'say'; say.hidden = true; say.setAttribute('aria-live', 'polite');
      g.after(say);
    });
    f.addEventListener('change', (e) => {
      const g = e.target.closest('.chips');
      if (!g) return;
      g.classList.remove('err');
      track('form_answer', { form: f.id, question: g.dataset.name, answer: e.target.value });
      const say = g.nextElementSibling;
      if (!say?.classList.contains('say')) return;
      const opt = e.target.closest('label');
      const warn = opt.hasAttribute('data-warn');
      const text = opt.dataset.say || (warn ? g.dataset.sayWarn : g.dataset.say);
      say.hidden = !text;
      if (!text) return;
      say.classList.toggle('warn', warn);
      say.innerHTML = '<b>Helios</b><span></span>';
      say.lastChild.textContent = text.replace(/&nbsp;/g, ' ');
      say.classList.remove('in'); void say.offsetWidth; say.classList.add('in');
    });
    f.addEventListener('reset', () => $$('.say', f).forEach((x) => { x.hidden = true; }));
  };
  // Sărbătorile legale din Moldova (zile fără consultații). Paștele ortodox se calculează.
  const holidays = (y) => {
    const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
    const easter = new Date(y, Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 1 + 13); // iulian → gregorian
    const shift = (n) => { const x = new Date(easter); x.setDate(x.getDate() + n); return `${x.getMonth() + 1}-${x.getDate()}`; };
    return new Set(['1-1', '1-7', '1-8', '3-8', '5-1', '5-9', '6-1', '8-27', '8-31', '12-25', shift(1), shift(8)]);
  };

  /* ---------- formularul în pași ---------- */
  const form = $('#apply');
  if (form) {
    const steps = $$('.step', form);
    const back = $('[data-back]', form), next = $('[data-next]', form), submit = $('[data-submit]', form);
    const label = $('#apply-step-label'), fill = $('#apply-bar'), names = $$('.apply-progress li', form);
    let cur = 0, started = false;
    if (!LEAD_ENDPOINT) submit.textContent = 'Trimite pe WhatsApp';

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
      if (!fieldsOk(step)) return false;
      for (const g of $$('.chips[data-required]', step)) {
        if (!$('input:checked', g)) {
          g.classList.add('err');
          g.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
      }
      return true;
    };
    withReactions(form);
    form.addEventListener('change', () => { if (!started) { started = true; track('form_start'); } });
    form.addEventListener('reset', () => show(0));
    next.addEventListener('click', () => {
      if (!valid(steps[cur])) return;
      track('form_step', { step: cur + 1 });
      show(cur + 1);
      toTop(form);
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
      if (source()) lines.push(source());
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
      if (cur < steps.length - 1) { next.click(); return; } // Enter într-un câmp = „Mai departe”
      if (form.dataset.sent || !valid(steps[cur]) || !$('[name=acord]', form).reportValidity()) return;
      form.dataset.sent = '1'; submit.disabled = true;
      form.elements.varianta.value = variant;
      Object.entries(attr).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
      form.elements.video_procent.value = store.get('video_pct') || 0;
      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = data[k] ? `${data[k]}, ${v}` : v; });
      // Calificare: ajunge în Meta prin GTM (Pixel + Conversions API) ca parametri ai lead-ului.
      const QUALIFY = ['marja', 'vanzari', 'buget', 'start', 'pachet', 'proiect', 'termen'];
      const subPrag = !!$('[name=buget]:checked', form)?.closest('[data-warn]');
      track('lead_submit', { ...Object.fromEntries(QUALIFY.filter((k) => data[k]).map((k) => [k, data[k]])), sub_prag: subPrag });
      const msg = summary();

      if (LEAD_ENDPOINT) {
        submit.disabled = true; submit.textContent = 'Se trimite…';
        try {
          const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
        } catch {
          delete form.dataset.sent; submit.disabled = false; submit.textContent = 'Trimite răspunsurile';
          label.textContent = 'Nu s-a putut trimite. Încearcă din nou sau scrie-ne pe WhatsApp.';
          return;
        }
      } else {
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      }
      if (thanks(form, { form: 'proiect', nume: data.nume, contact: data.contact, sub_prag: subPrag, wa: LEAD_ENDPOINT ? '' : msg })) return;
      steps.forEach((x) => { x.hidden = true; });
      $('.apply-nav', form).hidden = true;
      $('.apply-progress', form).hidden = true;
      label.hidden = true;
      $('.apply-done', form).hidden = false;
    });
    show(0);
  }

  /* ---------- programarea consultației gratuite (acțiunea principală) ---------- */
  const book = $('#book');
  if (book) {
    // Următoarele 5 zile lucrătoare, de la mâine (fără weekend și sărbători legale).
    const days = $('[data-days]', book);
    const fmt = new Intl.DateTimeFormat('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' });
    const d = new Date();
    for (let n = 0, guard = 0; n < 5 && guard < 30; guard += 1) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6 || holidays(d.getFullYear()).has(`${d.getMonth() + 1}-${d.getDate()}`)) continue;
      const txt = fmt.format(d).replace(/\./g, '').replace(/^./, (c) => c.toUpperCase());
      const lbl = document.createElement('label');
      lbl.innerHTML = '<input type="radio" name="zi"><span></span>';
      lbl.firstChild.value = txt; lbl.firstChild.dataset.iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      lbl.lastChild.textContent = txt;
      days.append(lbl);
      n += 1;
    }
    const send = $('[type=submit]', book);
    if (!LEAD_ENDPOINT) $('.book-note', book).hidden = false;
    withReactions(book);
    let started = false;
    book.addEventListener('change', () => { if (!started) { started = true; track('booking_start'); } });
    book.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (book.dataset.sent) return;
      for (const g of $$('.chips[data-required]', book)) {
        if (!$('input:checked', g)) { g.classList.add('err'); g.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      }
      if (!fieldsOk(book) || !book.elements.acord.reportValidity()) return;
      book.dataset.sent = '1'; send.disabled = true;
      book.elements.varianta.value = variant;
      Object.entries(attr).forEach(([k, v]) => { if (book.elements[k]) book.elements[k].value = v; });
      book.elements.video_procent.value = store.get('video_pct') || 0;
      const data = Object.fromEntries(new FormData(book));
      data.zi_iso = $('[name=zi]:checked', book)?.dataset.iso || '';
      const subPrag = !!$('[name=buget]:checked', book)?.closest('[data-warn]');
      track('booking_submit', { zi: data.zi_iso, ora: data.ora, buget: data.buget, sub_prag: subPrag });
      let msg = '';

      if (LEAD_ENDPOINT) {
        send.textContent = 'Se trimite…';
        try {
          const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
        } catch {
          delete book.dataset.sent; send.disabled = false; send.textContent = 'Programează consultația';
          $('.book-note', book).hidden = false;
          $('.book-note', book).textContent = 'Nu s-a putut trimite. Încearcă din nou sau scrie-ne pe Telegram.';
          return;
        }
      } else {
        // Alt landing (ex. rendly.html) își pune propriul început (data-intro) și propriile întrebări (.chips[data-label]).
        const asked = $$('.chips[data-label]', book).map((g) => {
          const v = $('input:checked', g)?.value;
          return v ? `${g.dataset.label}: ${v}` : '';
        });
        msg = [
          book.dataset.intro || 'Bună ziua! Vreau să programez o consultație gratuită de 30 de minute, online.',
          `Ziua: ${data.zi}`, `Ora: ${data.ora}`, `Nume: ${data.nume.trim()}`, `Telefon: ${data.telefon.trim()}`,
          data.site?.trim() ? `Site: ${data.site.trim()}` : '',
          ...(asked.length ? asked : [`Buget de reclamă pe lună: ${data.buget}`]), source(),
        ].filter(Boolean).join('\n');
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      }
      thanks(book, { form: 'consultatie', nume: data.nume, zi: data.zi, ora: data.ora, sub_prag: subPrag, wa: msg });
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
