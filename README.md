# CoreCraft PC — Bespoke Rigs, Workstations & Desk Hardware

**Course:** CS3810 — Web Development (Course Project / Lab 8)  
**Institution:** Umm Al-Qura University • College of Computing  
**Design System:** *"Warm Obsidian, Alabaster & Brushed Bronze"* (60 / 30 / 10 WCAG AAA/AA Palette)

CoreCraft PC is a 10-page custom PC and boutique desk hardware storefront tailored for the Saudi Arabian market (SAR pricing, 15% VAT support, local 2-year workshop warranty, and GPU-safe KSA shipping).

---

## Project Directory Structure

The repository keeps all 10 agreed HTML entry points at the root so GitHub Pages hosting and cross-member navigation links work seamlessly across branches, while grouping stylesheets, scripts, studio media, and team documentation into dedicated directories:

```text
corecraft-pc/
├── index.html                    # [Member 1] Home storefront landing page
├── about.html                    # [Member 1] Brand story & workshop craft
├── catalog.html                  # [Member 2] Hardware & prebuilt systems catalog
├── pricing.html                  # [Member 2] Build tiers & interactive pricing table
├── gallery.html                  # [Member 4] Completed builds & atelier showcase
├── faq.html                      # [Member 4] Policies & self-service knowledge base
├── news.html                     # [Member 5] Hardware releases & bench notes
├── booking.html                  # [Member 3] Custom PC build request form
├── contact.html                  # [Member 3] Direct inquiries & workshop location
├── support.html                  # [Member 5] Support center & accessibility controls
│
├── css/
│   ├── a11y.css                  # [Member 5] Focus, text sizing, reading controls and guides
│   ├── base.css                  # Core tokens (dark + light theme), typography, header & footer
│   ├── components.css            # [Member 2] Product/tier cards, data tables, badges, buttons & configurator modals
│   ├── forms.css                 # [Member 3] Responsive forms, input states & inline validation messages
│   └── media.css                 # [Member 4] Assurance strips, filter toolbars, gallery & accordions
│
├── js/
│   ├── a11y.js                   # [Member 5] Display preferences shared across pages
│   ├── filter.js                 # [Member 2] Instant search, multi-filter, table sort, VAT, live configurator & quote modal
│   ├── interactive.js            # [Member 4] Gallery filter/sort, accessible lightbox & FAQ accordion
│   ├── nav.js                    # [Member 1] Responsive mobile menu toggle & active-page highlight
│   └── validation.js             # [Member 3] Client-side form validation & safe URL pre-filling
│
├── images/
│   ├── corecraft-logo.svg        # Hexagonal interlocking double-C brushed-bronze emblem
│   ├── build-*.jpg / setup-*.jpg # 3:2 (1200x800) signature build & desk setup studio photos
│   └── catalog/                  # [Member 2] 12 x 3:2 (1200x800) standalone hardware component renders
│       ├── part-gpu-proart.jpg
│       ├── part-gpu-5080.jpg
│       ├── part-cpu-motherboard.jpg
│       ├── part-itx-bundle.jpg
│       ├── part-ddr5-32gb.jpg
│       ├── part-ddr5-nvme.jpg
│       ├── part-ddr5-128gb.jpg
│       ├── part-nvme-4tb.jpg
│       ├── part-aio-psu.jpg
│       ├── part-air-1600w.jpg
│       ├── part-chassis-walnut.jpg
│       └── part-monitor-oled.jpg
│
├── docs/
│   └── DESIGN_GUIDE_FOR_TEAM.txt # Shared color tokens, markup snippets & cross-page integration hooks
│
├── .gitignore                    # Excludes IDE (.idea/, .vscode/) & OS metadata files
└── README.md                     # Repository architecture & team reference
```

---

## Team Modules & Integration Hooks

| Member | Pages | Stylesheet | Script | Key Cross-Page Hooks |
| :--- | :--- | :--- | :--- | :--- |
| **Member 1 (Basil)** | `index.html`, `about.html` | `css/base.css` | `js/nav.js` | Shared 10-page `<header>` and `<footer>` shell, Warm Obsidian/Linen tokens, and responsive mobile menu |
| **Member 2 (Meshal Hakami)** | `catalog.html`, `pricing.html` | `css/components.css` | `js/filter.js` | Deep-links selected parts/tiers to `booking.html?build=...` & `booking.html?items=...` |
| **Member 3 (Abdullah Al-Subhi)** | `booking.html`, `contact.html` | `css/forms.css` | `js/validation.js` | Safely pre-fills build selections from `?build=` or `?items=` and validates imported quote information from `?total=` and `?ref=CC-QTE-XXXX`. Provides accessible inline form validation and demo-only submission handling. |
| **Member 4 (Eyad Bushnaq)** | `gallery.html`, `faq.html` | `css/media.css` | `js/interactive.js` | Split WAI-ARIA lightbox & synonym-aware FAQ search |
| **Member 5 (Aide Nasser Alrefai)** | `news.html`, `support.html` | `css/a11y.css` | `js/a11y.js` | Persists light mode and larger text across all pages |

---
 
## Engineering & Accessibility Highlights

- **Semantic HTML5 & WAI-ARIA:** Landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), skip-to-content link, `<table aria-describedby>` with `<caption>`, `<th scope="col|row">`, `<tfoot>` live summaries, `aria-pressed`, `aria-sort`, and `aria-live="polite"` status regions.
- **Defensive, Zero-Injection JavaScript:** Strict IIFE encapsulation (`"use strict"`), delegated event listeners (`addEventListener`), zero inline handlers, zero `alert()` pop-ups, and zero `innerHTML` mutations (exclusively uses `textContent` and `document.createElement`).
- **Dark & Light Theme Ready:** All component rules in `css/components.css` reference `css/base.css` custom properties with fallbacks, supporting both the default **Warm Obsidian** palette and the **Warm Linen** light theme (`html[data-theme="light"]`).
