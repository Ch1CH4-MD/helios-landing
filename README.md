# Helios Systems: landinguri

## Fișiere
| Fișier | Ce e |
|---|---|
| `marketing.html` | Landingul pentru Digital Marketing (LP-1, „Economia înainte de reclamă”) |
| `ecommerce.html` | Landing Helios Shop: site de companie, magazin online și integrare 1C |
| `ecommerce.css` / `ecommerce.js` | Stiluri și interacțiuni izolate pentru landingul e-commerce |
| `dev.html` | Landingul pentru Development („Development asumat”, pachete €500 / €1 200 / €2 000) |
| `shared.css` | Sistemul de design preluat de pe ion-roman.vercel.app (neschimbat) |
| `lp.css` | Componentele noi ale landingului (infografic, derulare orizontală, formular…) |
| `lp.js` | Comportament + măsurare (dataLayer) |
| `media/` | Imaginile și clipurile folosite pe landinguri; `media/logos/` = logourile stack-ului (Simple Icons, CC0) |
| `index.html` | Redirecționează spre `marketing.html` |

Se deschide direct: dublu-click pe `marketing.html`.
Documentele interne (research, conținut, concepte A/B) și restul media sunt excluse din repo prin `.gitignore`.

## Înainte de lansare
1. **Videoul.** În `marketing.html`, secțiunea `[ 04 ]`, înlocuiește `.vsl-placeholder` cu `<video src="…" controls playsinline>`. Procentul privit se măsoară automat și se trimite cu formularul.
2. **Unde ajung cererile.** În `lp.js`, `LEAD_ENDPOINT`. Cât timp e gol, butonul final deschide WhatsApp cu toate răspunsurile completate. Ideal: o funcție serverless care salvează cererea (CRM / Google Sheet), trimite alertă în Telegram și trimite evenimentul `Lead` în Meta prin Conversions API.
3. **Meta Pixel + GTM.** Snippet-ul se pune în `<head>`. Evenimentele sunt deja în `window.dataLayer`:
   `lp_view`, `cta_click`, `click_whatsapp`, `click_telegram`, `click_phone`, `infographic_toggle`, `video_play`, `video_progress` (25/50/75/95), `booking_start`, `booking_submit` (consultația gratuită: ziua, ora, canalul de confirmare; acțiunea principală, de trimis în Meta ca `Schedule` sau `Lead`), `form_start`, `form_step`, `lead_submit` (formularul în 5 pași, cu marja, vânzările, bugetul, video), `scroll_depth`.
   Fiecare eveniment are `variant` (din `<meta name="lp-variant">`), ca variantele A/B să se compare pe aceleași evenimente.
4. **Cifrele.** Banda de cifre de sub hero și cazul Robertino sunt de confirmat.
5. **Politica de confidențialitate** și bannerul de cookie-uri.

## Variante noi (A/B)
Fiecare secțiune are `data-block="…"`. O variantă nouă = o copie a fișierului cu alt `lp-variant`, alt titlu și altă ordine a blocurilor.

## Helios Shop

Deschide `ecommerce.html` direct sau servește directorul cu `python3 -m http.server 8080`. Pagina folosește stilurile și interacțiunile comune din `shared.css`, `lp.css` și `lp.js`, plus fișierele `ecommerce.css` și `ecommerce.js` pentru demonstrație. Nu necesită build.

Abonamente lunare: site de companie la 500 MDL, magazin online la 1 000 MDL și magazin cu integrare 1C la 1 500 MDL. Vitrina FORMA și comenzile din panou sunt exemple ilustrative. Fiecare plan pregătește o cerere în WhatsApp cu numele și prețul abonamentului. Activarea conturilor și facturarea nu sunt implementate în această pagină.
