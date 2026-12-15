# CoreCraft PC: Report Contribution (Member 1: Basil)

## Section 1: Final Site Map

CoreCraft PC is a 10-page static website. Every page shares the same sticky header (logo, tagline and a 10-link primary navigation) and the same 3-column footer. All pages sit in the project root. Stylesheets are in `css/`, scripts are in `js/` and images are in `images/`.

```
CoreCraft PC (root)
├── index.html     Home           (Member 1)
├── about.html     About          (Member 1)
├── catalog.html   Catalog        (Member 2)
├── pricing.html   Pricing        (Member 2)
├── gallery.html   Gallery        (Member 4)
├── faq.html       FAQ            (Member 4)
├── news.html      News           (Member 5)
├── booking.html   Custom Build   (Member 3)
├── contact.html   Contact        (Member 3)
├── support.html   Support        (Member 5)
├── css/
│   ├── base.css        tokens, header, nav, footer, Home/About sections (M1)
│   ├── components.css  cards, tables, buttons (M2)
│   ├── forms.css       fields, input states, error messages (M3)
│   ├── media.css       image grid, lightbox, accordion (M4)
│   └── a11y.css        focus ring, contrast (M5)
├── js/
│   ├── nav.js          mobile menu + active-page link (M1)
│   ├── filter.js       live filter/search (M2)
│   ├── validation.js   form validation (M3)
│   ├── interactive.js  FAQ accordion + gallery lightbox (M4)
│   └── a11y.js         font size + light/dark theme toggle (M5)
└── images/             logo (SVG) + 6 product photos (JPG, 3:2)
```

| # | Page | File | Purpose | Main links out |
|---|------|------|---------|----------------|
| 1 | Home | index.html | Brand intro, assurances, the six signature builds with prices, build process | booking.html, catalog.html, contact.html, faq.html |
| 2 | About | about.html | Store story, values, desk setups, official store policies | gallery.html, booking.html, contact.html |
| 3 | Catalog | catalog.html | Product listing with live filter/search | pricing.html, booking.html |
| 4 | Pricing | pricing.html | Semantic price comparison table (SAR) | booking.html |
| 5 | Gallery | gallery.html | Filterable photo gallery with keyboard lightbox | booking.html?build=… |
| 6 | FAQ | faq.html | Accessible accordion of common questions | contact.html, support.html |
| 7 | News | news.html | Hardware news and store articles | catalog.html |
| 8 | Custom Build | booking.html | Build request form (reads ?build= from URL) | contact.html |
| 9 | Contact | contact.html | Validated contact form | support.html |
| 10 | Support | support.html | Help, warranty and accessibility options | faq.html, contact.html |

**Navigation model:** a flat structure. Every page can be reached in one click from the header nav on any other page, and again from the footer ("Storefront" and "Client Care" groups). On screens up to 900px wide, `nav.js` collapses the nav into a keyboard-accessible "Menu" button.

---

## Page Descriptions (for Section 2 / 6)

**Home (index.html):** The Home page is the store's front door. A two-column hero introduces CoreCraft PC with one `<h1>`, a short lead paragraph, and two calls to action ("Start a Custom Build" and "Browse the Catalog"), next to a photo of the Northline Obsidian build. Below the hero, an assurance strip shows the four store guarantees (60-minute burn-in, 2-year local warranty, insured shipping, 2–3 day assembly). Next is a responsive card grid of all six signature builds with their category, key specs and SAR price, then an ordered four-step "How your build comes together" list. The page ends with a contact call-to-action panel. Every image has descriptive alt text, the headings run in order (h1 → h2 → h3), and the page has no inline CSS or JavaScript.

**About (about.html):** The About page tells the story behind CoreCraft PC and the values that guide every build. Two image-and-text split sections (built with `<figure>` and `<figcaption>`) cover why the workshop started and the desk-setup philosophy. A card grid lists four values: quiet by design, tested not assumed, built to be upgraded, and accessible for everyone. A description list (`<dl>`) presents the official store policies: assembly turnaround, burn-in testing, warranty, returns and shipping. These match the figures used on the Gallery and FAQ pages. The layout collapses to one column on mobile, and every link and button is at least 44px tall with a visible 3px focus ring.

**Shared files:**
- **css/base.css** defines all design tokens (dark palette plus the `html[data-theme="light"]` palette used by Member 5), system font stacks, the skip link, the sticky header and nav, buttons, the footer, the responsive breakpoints, and `prefers-reduced-motion` support.
- **js/nav.js** is an IIFE in `"use strict"` mode. It (1) sets `aria-current="page"` on the link for the current page, and (2) adds a mobile "Menu" button with `aria-expanded` and `aria-controls` that closes on Escape or an outside click. It builds every element with `createElement`/`textContent` (no `innerHTML`) and exits early on any page without the shared header.

**Cross-page compatibility notes:**
- `css/base.css` styles `.btn`, `.btn-primary` and `.btn-secondary` (including a `:disabled` state), so buttons work whether a page uses the `.btn` base class or, like Member 4's pages, uses `.btn-primary` / `.btn-secondary` alone on `<a>` and `<button>` elements.
- All color tokens, dark and `html[data-theme="light"]`, match the team's WCAG 2.1 contrast table (for example, the light-theme CTA button reaches 7.04:1, AAA).
- Every page describes the Atelier Dual 27-Inch Desk the same way: a 27" 1440p 240Hz OLED primary monitor plus a 27" 1440p calibrated IPS secondary monitor.

---

## W3C Validation Evidence (to add)
- [ ] index.html: screenshot from https://validator.w3.org/#validate_by_upload
- [ ] about.html: screenshot from https://validator.w3.org/#validate_by_upload
- [ ] css/base.css: screenshot from https://jigsaw.w3.org/css-validator/#validate_by_upload
- [ ] Page screenshots: desktop + mobile (menu open) for both pages
