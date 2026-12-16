// Banner de cookie-uri pentru toate paginile landingului (marketing, mulțumire, politica de confidențialitate).
// Până la alegere, totul e „denied” (Google Consent Mode v2). Alegerea se păstrează 6 luni în localStorage.
// Pentru dezvoltator: GTM / Meta Pixel citesc starea din dataLayer (evenimentul `consent_update`)
// sau din window.heliosConsent.get() → { analytics: bool, marketing: bool } | null.
// Meta Pixel: înainte de fbq('init') se apelează fbq('consent', marketing ? 'grant' : 'revoke').
(() => {
  const KEY = 'helios_consent_v1';
  const MAX_AGE = 183 * 24 * 3600 * 1000;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); } // eslint-disable-line prefer-rest-params

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* mod privat */ }
  if (saved && Date.now() - (saved.t || 0) > MAX_AGE) saved = null;

  const state = (c) => {
    const m = c.marketing ? 'granted' : 'denied';
    return { ad_storage: m, ad_user_data: m, ad_personalization: m, analytics_storage: c.analytics ? 'granted' : 'denied' };
  };
  gtag('consent', 'default', { ...state({}), wait_for_update: 500 });
  if (saved) {
    gtag('consent', 'update', state(saved));
    window.dataLayer.push({ event: 'consent_update', consent_analytics: !!saved.analytics, consent_marketing: !!saved.marketing });
  }

  const apply = (c) => {
    saved = { analytics: !!c.analytics, marketing: !!c.marketing, t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* mod privat */ }
    gtag('consent', 'update', state(saved));
    window.dataLayer.push({ event: 'consent_update', consent_analytics: saved.analytics, consent_marketing: saved.marketing });
    if (typeof window.fbq === 'function') window.fbq('consent', saved.marketing ? 'grant' : 'revoke');
    close();
  };

  let box = null;
  const close = () => { box?.remove(); box = null; };
  const show = (details) => {
    if (box) return;
    box = document.createElement('div');
    box.className = 'cookie';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Setări cookie');
    box.innerHTML = `
      <p><b>Cookie-uri.</b> Folosim cookie-uri ca să vedem ce reclame aduc clienți și ce trebuie îmbunătățit pe site. Le pornim doar cu acordul tău. <a href="politica-de-confidentialitate.html#cookie">Detalii</a></p>
      <div class="cookie-opts" hidden>
        <label><input type="checkbox" checked disabled> <span><b>Necesare</b> · păstrează alegerea ta și fac formularele să meargă</span></label>
        <label><input type="checkbox" name="analytics"> <span><b>Analiză</b> · Google Analytics: cum e folosită pagina</span></label>
        <label><input type="checkbox" name="marketing"> <span><b>Marketing</b> · Meta (Facebook, Instagram) și Google Ads: ce reclamă a adus vizita</span></label>
      </div>
      <div class="cookie-acts">
        <button type="button" class="btn btn-primary" data-all>Accept toate</button>
        <button type="button" class="btn btn-ghost" data-min>Doar necesare</button>
        <button type="button" class="cookie-more" data-more>Alege</button>
        <button type="button" class="btn btn-ghost" data-save hidden>Salvează alegerea</button>
      </div>`;
    const opts = box.querySelector('.cookie-opts');
    if (saved) { opts.querySelector('[name=analytics]').checked = saved.analytics; opts.querySelector('[name=marketing]').checked = saved.marketing; }
    const expand = () => { opts.hidden = false; box.querySelector('[data-more]').hidden = true; box.querySelector('[data-save]').hidden = false; };
    if (details) expand();
    box.querySelector('[data-all]').addEventListener('click', () => apply({ analytics: true, marketing: true }));
    box.querySelector('[data-min]').addEventListener('click', () => apply({ analytics: false, marketing: false }));
    box.querySelector('[data-more]').addEventListener('click', expand);
    box.querySelector('[data-save]').addEventListener('click', () => apply({
      analytics: opts.querySelector('[name=analytics]').checked,
      marketing: opts.querySelector('[name=marketing]').checked,
    }));
    document.body.append(box);
  };

  window.heliosConsent = { get: () => (saved ? { analytics: saved.analytics, marketing: saved.marketing } : null), open: () => show(true) };
  const init = () => {
    document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', () => show(true)));
    if (!saved) show(false);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
