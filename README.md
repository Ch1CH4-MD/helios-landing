# Helios Systems: landinguri

## Fișiere
| Fișier | Ce e |
|---|---|
| `marketing.html` | Landingul pentru Digital Marketing (LP-1, „Economia înainte de reclamă”) |
| `ecommerce.html` | Landing Helios Shop: site de companie, magazin online și integrare 1C |
| `ecommerce.css` / `ecommerce.js` | Stiluri și interacțiuni izolate pentru landingul e-commerce |
| `dev.html` | Landingul pentru Development („Development asumat”, pachete €500 / €1 200 / €2 000) |
| `rendly.html` | Landing Rendly (LP-3): reclame de catalog cu brand, preț și reducere. Înainte/după, prețuri, consultație gratuită |
| `rendly.css` / `rendly.js` | Stiluri și interacțiuni doar pentru landingul Rendly (comparația înainte/după) |
| `multumim-rendly.html` | Pagina de mulțumire după programarea consultației Rendly (`Schedule`) |
| `shared.css` | Sistemul de design preluat de pe ion-roman.vercel.app (neschimbat) |
| `lp.css` | Componentele noi ale landingului (infografic, derulare orizontală, formular…) |
| `lp.js` | Comportament + măsurare (dataLayer) |
| `media/` | Imaginile și clipurile folosite pe landinguri; `media/logos/` = logourile stack-ului (Simple Icons, CC0) |
| `index.html` | Redirecționează spre `marketing.html` |

Se deschide direct: dublu-click pe `marketing.html`.
Documentele interne (research, conținut, concepte A/B) și restul media sunt excluse din repo prin `.gitignore`.

## Înainte de lansare
1. **Videoul** e scos deocamdată; în locul lui, secțiunea `[ 04 ]` arată ce se întâmplă la consultația gratuită. Codul de măsurare a videoului din `lp.js` a rămas: dacă videoul revine, se pune un `<div class="vsl-frame"><video …></video></div>`.
2. **Unde ajung cererile.** În `lp.js`, `LEAD_ENDPOINT`. Cât timp e gol, butonul final deschide WhatsApp cu toate răspunsurile completate. Ideal: o funcție serverless care salvează cererea (CRM / Google Sheet), trimite alertă în Telegram și trimite evenimentul `Lead` în Meta prin Conversions API.
3. **Meta Pixel + GTM.** Snippet-ul se pune în `<head>`. Evenimentele sunt deja în `window.dataLayer`:
   `lp_view`, `cta_click`, `click_whatsapp`, `click_telegram`, `click_phone`, `infographic_toggle`, `video_play`, `video_progress` (25/50/75/95), `popup_open` (ce fereastră s-a deschis), `booking_start`, `booking_submit` (consultația gratuită: ziua, ora, canalul de confirmare), `form_start`, `form_step`, `form_answer` (fiecare răspuns din chestionar), `lead_submit` (formularul în 4 pași: marja, vânzările, bugetul, `sub_prag`), `thank_you_view` (pe paginile de mulțumire, cu `form`), `scroll_depth`.
   **Conversiile în Meta se trimit pe paginile de mulțumire:** `multumim-consultatie.html` → `Schedule`, `multumim-proiect.html` → `Lead`.
   Fiecare eveniment are `variant` (din `<meta name="lp-variant">`), ca variantele A/B să se compare pe aceleași evenimente.
4. **Cifrele.** Banda de cifre de sub hero și cazul Robertino sunt de confirmat.
5. **Politica de confidențialitate** (`politica-de-confidentialitate.html`) și bannerul de cookie-uri (`consent.js`) sunt gata. Textul politicii trebuie verificat de un jurist (termene de păstrare, furnizori).

## Variante noi (A/B)
Fiecare secțiune are `data-block="…"`. O variantă nouă = o copie a fișierului cu alt `lp-variant`, alt titlu și altă ordine a blocurilor.

## Helios Shop

Deschide `ecommerce.html` direct sau servește directorul cu `python3 -m http.server 8080`. Pagina folosește stilurile și interacțiunile comune din `shared.css`, `lp.css` și `lp.js`, plus fișierele `ecommerce.css` și `ecommerce.js` pentru demonstrație. Nu necesită build.

Abonamente lunare: site de companie la 500 MDL, magazin online la 1 000 MDL și magazin cu integrare 1C la 1 500 MDL. Vitrina FORMA și comenzile din panou sunt exemple ilustrative. Fiecare plan pregătește o cerere în WhatsApp cu numele și prețul abonamentului. Activarea conturilor și facturarea nu sunt implementate în această pagină.

## Formularele (ferestre) și paginile de mulțumire

- Orice link spre `#consultatie` sau `#formular` deschide fereastra corespunzătoare peste pagină (`<dialog class="pop">`). Merge și din reclamă: `marketing.html#consultatie`.
- După trimitere: `multumim-consultatie.html` sau `multumim-proiect.html`. Datele cererii trec prin `sessionStorage` (`ty`), ca pagina să arate numele, ziua, ora și butonul „Deschide din nou WhatsApp”.

### Chestionarul „Despre proiectul tău”: întrebăm și, în același timp, spunem cine suntem

Metoda e cunoscută ca *quiz funnel* / *survey funnel* (Ask Method, Ryan Levesque) sau *formular conversațional cu reacții*. Regulile pe care le urmăm:
1. **Un motiv pentru fiecare întrebare sensibilă** (`<span class="why">` în `.q`): oamenii răspund mai ușor când știu de ce întrebăm.
2. **O reacție după fiecare răspuns** (`data-say` pe variantă sau pe grup): o frază scurtă, adevărată, despre cum lucrăm sau un caz real (Robertino, Malath). Fără promisiuni noi.
3. **Pragul spus deschis** (`data-warn` + `data-say-warn` la buget): cine e sub prag află din formular, nu la telefon. Pragul e scris într-un singur loc în `marketing.html` și pe `multumim-proiect.html`.
4. **Contactul la final**, după ce omul a investit deja în răspunsuri.
5. **Puține întrebări**: 4 pași. Pentru întrebările la care oamenii renunță, ne uităm la `form_step` / `form_answer`.

## Pentru dezvoltator: trimiterea datelor (LEAD_ENDPOINT)

Formularele se trimit **după ultimul pas**. Când `LEAD_ENDPOINT` din `lp.js` are o adresă, formularul face `POST` JSON acolo; dacă răspunsul e OK, merge pe pagina de mulțumire (`data-thanks` pe `<form>`). Dacă e gol, se deschide WhatsApp cu mesajul completat (situația de acum).

- **Consultația (`#book`):** `tip=consultatie`, `zi` (text, ex. „Mie, 16 dec”), `zi_iso` (2026-12-16), `ora`, `nume`, `telefon`, `site`, `buget`, `acord`, `varianta`, `utm_source/medium/campaign/content`, `fbclid`. Sub prag (`sub_prag`) = buget sub 1 000 €/lună (variantele cu `data-warn`).
- **Despre proiect (`#apply`):** `site`, `categorie`, `vechime`, `vanzari`, `marja`, `buget`, `cine`, `masurare`, `start`, `obiectiv`, `nume`, `telefon`, `contact`, `acord`, `varianta`, UTM, `fbclid`.
- Confirmarea consultației: Ion sună personal și trimite linkul prin SMS (nu există remindere automate).
- Zilele oferite: următoarele 5 zile lucrătoare, fără sărbătorile legale din Moldova (inclusiv Paștele ortodox, calculat).

## Cookie-uri și consimțământ (`consent.js`)

- Încărcat pe toate paginile. Până la alegere, Consent Mode v2 e `denied`; alegerea stă 6 luni în `localStorage` (`helios_consent_v1`).
- În `dataLayer`: comenzi `consent default/update` + evenimentul `consent_update` (`consent_analytics`, `consent_marketing`).
- `window.heliosConsent.get()` → `{ analytics, marketing }` sau `null`; `heliosConsent.open()` redeschide setările (butonul „Setări cookie” din subsol).
- Meta Pixel: înainte de `fbq('init')`, `fbq('consent', marketing ? 'grant' : 'revoke')`. La alegere, `consent.js` apelează singur `fbq('consent', …)` dacă Pixelul e deja încărcat.
- `thank_you_view` se trimite **o singură dată** pe trimitere (nu la reîncărcare sau vizită directă) și poartă `variant` din formular.

## Rendly (`rendly.html`)

- Același sistem de design (`shared.css`, `lp.css`, `lp.js`); în plus doar `rendly.css` și `rendly.js`.
- Fără video pe pagină: reel-ul Rendly e pentru reclamă (targetare), nu pentru landing.
- Înainte/după: `media/rendly/robertino-before.webp` / `robertino-after.webp`. Evenimentul `compare_use` la prima tragere a liniei.
- Programarea: același `#book` din `lp.js`. Mesajul pentru WhatsApp începe cu `data-intro` din formular și conține răspunsurile din `.chips[data-label]` (produse în catalog, reclame de catalog). Fără `data-intro` / `data-label` (marketing.html), mesajul rămâne ca înainte.
- Prețurile (29 € / 79 € / Business la cerere, prima lună gratuită) sunt cele de pe rendly.md.
