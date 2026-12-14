/*
 * File: js/filter.js
 * Team Member: Meshal (Member 2)
 * Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
 *
 * Modules:
 *   1. initCatalogFilter() — Real-time multi-word search with inline defensive
 *      validation, quick-search chips, 5-category/stock/budget filters, sorting,
 *      Grid/Spec-List layout toggle, in-place Build Estimate shortlist tray,
 *      deep-spec configurator modal (#item-modal), and quote sheet (#quote-modal).
 *   2. initPricingFilter() — Clickable tier cards with photos, live 20-row
 *      table filtering, tier-to-table deep links, accessible column header
 *      sorting (aria-sort), dynamic zebra-row striping, instant 15% KSA VAT /
 *      Ex-VAT recalculation, interactive multi-row quote builder synced with
 *      <tfoot>, and deep-spec/configurator + quote modals.
 *
 * Integration & Safety:
 *   - Wrapped in an IIFE with "use strict" (zero global namespace pollution).
 *   - Uses delegated event listeners via addEventListener (zero inline handlers).
 *   - Mutates DOM exclusively via textContent, setAttribute, hidden, and
 *     document.createElement() to prevent HTML injection / XSS vulnerabilities
 *     and avoids browser modal pop-up dialogs completely.
 *   - Safely exits early when target containers are absent (0 console errors).
 */

(function () {
  "use strict";

  var MAX_QUERY_LEN = 80;
  var VAT_RATE = 0.15;

  document.addEventListener("DOMContentLoaded", function () {
    initCatalogFilter();
    initPricingFilter();
  });

  function formatNumber(value) {
    var rounded = Math.round(Number(value) || 0);
    return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function formatSar(value) {
    return formatNumber(value) + " SAR";
  }

  function displayPriceForMode(incVatAmount, vatMode) {
    var base = Number(incVatAmount) || 0;
    if (vatMode === "ex") {
      return Math.round(base / (1 + VAT_RATE));
    }
    return Math.round(base);
  }

  function validateSearchQuery(raw, isSubmit) {
    if (isSubmit && !raw) {
      return "Please enter a keyword, model, or SKU before submitting a search.";
    }
    if (raw.length > MAX_QUERY_LEN) {
      return "Search query is too long. Please keep it within 80 characters.";
    }
    if (/[<>]/.test(raw)) {
      return "Angle brackets (< and >) are not allowed in the search field.";
    }
    if (raw && !/[a-zA-Z0-9]/.test(raw)) {
      return "Please include at least one letter or number in your search query.";
    }
    return "";
  }

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) {
      return;
    }
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      inputEl.setAttribute("aria-invalid", "true");
    } else {
      errorEl.textContent = "";
      errorEl.hidden = true;
      inputEl.removeAttribute("aria-invalid");
    }
  }

  function clearElement(el) {
    if (!el) {
      return;
    }
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function padTwo(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function getFocusableElements(container) {
    var selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';
    return Array.prototype.slice.call(container.querySelectorAll(selector)).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  var CATEGORY_SHAPES = {
    grid: [
      ["rect", { x: "2", y: "2", width: "4.8", height: "4.8", rx: "0.8" }],
      ["rect", { x: "9.2", y: "2", width: "4.8", height: "4.8", rx: "0.8" }],
      ["rect", { x: "2", y: "9.2", width: "4.8", height: "4.8", rx: "0.8" }],
      ["rect", { x: "9.2", y: "9.2", width: "4.8", height: "4.8", rx: "0.8" }]
    ],
    system: [
      ["rect", { x: "3.5", y: "1.5", width: "9", height: "13", rx: "1.2" }],
      ["line", { x1: "3.5", y1: "11", x2: "12.5", y2: "11" }],
      ["line", { x1: "6.2", y1: "4.2", x2: "9.8", y2: "4.2" }]
    ],
    gpu: [
      ["rect", { x: "2.5", y: "4", width: "12", height: "8", rx: "1.2" }],
      ["path", { d: "M1.2 2.5h1.3v11" }],
      ["circle", { cx: "6.2", cy: "8", r: "2" }],
      ["circle", { cx: "11", cy: "8", r: "2" }]
    ],
    cpu: [
      ["rect", { x: "4.2", y: "4.2", width: "7.6", height: "7.6", rx: "1" }],
      ["rect", { x: "6.5", y: "6.5", width: "3", height: "3", rx: "0.4" }],
      ["path", { d: "M6.2 1.8v2.4M9.8 1.8v2.4M6.2 11.8v2.4M9.8 11.8v2.4M1.8 6.2h2.4M1.8 9.8h2.4M11.8 6.2h2.4M11.8 9.8h2.4" }]
    ],
    memory: [
      ["rect", { x: "1.5", y: "4.5", width: "13", height: "6", rx: "1" }],
      ["path", { d: "M4 10.5v2.2M6.7 10.5v2.2M9.3 10.5v2.2M12 10.5v2.2M4.2 7.5h1.8M7.1 7.5h1.8M10 7.5h1.8" }]
    ],
    storage: [
      ["rect", { x: "1.5", y: "5", width: "13", height: "6", rx: "1" }],
      ["path", { d: "M4.8 5v6M8 5v6M11.2 5v6M1.5 7.4h1.4" }]
    ],
    cooling: [
      ["rect", { x: "2", y: "2", width: "12", height: "12", rx: "2" }],
      ["circle", { cx: "8", cy: "8", r: "1.8" }],
      ["path", { d: "M8 3.6v2.6M8 9.8v2.6M3.6 8h2.6M9.8 8h2.6" }]
    ],
    chassis: [
      ["rect", { x: "3", y: "1.5", width: "10", height: "13", rx: "1.2" }],
      ["rect", { x: "4.8", y: "3.5", width: "4.4", height: "7.2", rx: "0.5" }],
      ["path", { d: "M11 3.5v9" }]
    ],
    display: [
      ["rect", { x: "1.5", y: "2.2", width: "13", height: "8.6", rx: "1.1" }],
      ["path", { d: "M8 10.8v2.7M5.2 13.5h5.6" }]
    ],
    peripherals: [
      ["rect", { x: "1.5", y: "4.2", width: "13", height: "7.6", rx: "1.2" }],
      ["path", { d: "M4.2 6.8h1.4M7.3 6.8h1.4M10.4 6.8h1.4M4.5 9.4h7" }]
    ],
    service: [
      ["path", { d: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11" }],
      ["circle", { cx: "5.8", cy: "4.5", r: "1.3" }],
      ["circle", { cx: "10.4", cy: "8", r: "1.3" }],
      ["circle", { cx: "6.6", cy: "11.5", r: "1.3" }]
    ],
    quote: [
      ["rect", { x: "3", y: "1.8", width: "10", height: "12.4", rx: "1.1" }],
      ["path", { d: "M5.5 5.2h5M5.5 8h5M5.5 10.8h3.2" }]
    ]
  };

  function createCategorySymbol(iconKey) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "cat-symbol");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    svg.setAttribute("aria-hidden", "true");

    var shapes = CATEGORY_SHAPES[iconKey] || CATEGORY_SHAPES.system;
    shapes.forEach(function (entry) {
      var node = document.createElementNS(ns, entry[0]);
      var attrs = entry[1];
      Object.keys(attrs).forEach(function (attrName) {
        node.setAttribute(attrName, attrs[attrName]);
      });
      svg.appendChild(node);
    });
    return svg;
  }

  function setBadgeWithSymbol(el, iconKey, labelText) {
    if (!el) {
      return;
    }
    clearElement(el);
    el.appendChild(createCategorySymbol(iconKey));
    el.appendChild(document.createTextNode(labelText));
  }

  function getConfiguratorSchema(profile, itemId) {
    if (profile === "system") {
      var isMonolith = itemId === "cc-sys-04" || itemId === "pr-04";
      return [
        {
          key: "ram",
          label: "Memory Capacity (DDR5)",
          options: isMonolith
            ? [
                { label: "128GB Workstation DDR5 Included (Base)", add: 0 },
                { label: "Expand to 192GB (4x48GB) ECC-Ready (+2,600 SAR)", add: 2600 },
                { label: "Upgrade to 256GB Studio AI Kit (+5,400 SAR)", add: 5400 }
              ]
            : [
                { label: "32GB High-Speed DDR5 Included (Base)", add: 0 },
                { label: "Upgrade to 64GB DDR5-6000 CL30 (+1,450 SAR)", add: 1450 },
                { label: "Upgrade to 128GB Workstation DDR5 (+4,100 SAR)", add: 4100 }
              ]
        },
        {
          key: "storage",
          label: "NVMe Storage Capacity",
          options: [
            { label: "Factory Primary NVMe Included (Base)", add: 0 },
            { label: "Add Secondary 2TB PCIe 4.0 Scratch SSD (+1,450 SAR)", add: 1450 },
            { label: "Upgrade Primary to 4TB PCIe 5.0 14.5 GB/s (+2,650 SAR)", add: 2650 }
          ]
        },
        {
          key: "os",
          label: "OS & Bench Commissioning",
          options: [
            { label: "BIOS Tune + 60-Min Burn-In Only (Included)", add: 0 },
            { label: "Windows 11 Pro License + Verified Drivers (+390 SAR)", add: 390 },
            { label: "Dual-Boot Win 11 Pro + Ubuntu AI Stack (+550 SAR)", add: 550 }
          ]
        }
      ];
    }

    if (profile === "gear") {
      return [
        {
          key: "qty",
          label: "Order Quantity",
          options: [
            { label: "1 Unit / Suite (Base)", multiplier: 1, add: 0 },
            { label: "2 Units — Dual-Station Bundle", multiplier: 2, add: 0 }
          ]
        },
        {
          key: "calibration",
          label: "Studio Calibration & Setup",
          options: [
            { label: "Factory Calibration & QA Check (Included)", add: 0 },
            { label: "Custom Dual-Profile ICC Calibration (+180 SAR)", add: 180 }
          ]
        }
      ];
    }

    if (profile === "service") {
      return [
        {
          key: "priority",
          label: "Bench Queue Priority",
          options: [
            { label: "Standard Workshop Queue (Included)", add: 0 },
            { label: "Express Same-Day Priority Bench (+150 SAR)", add: 150 }
          ]
        },
        {
          key: "logistics",
          label: "Pickup & KSA Courier",
          options: [
            { label: "Workshop Drop-Off & Pickup (Included)", add: 0 },
            { label: "Insured Door-to-Door KSA Courier (+140 SAR)", add: 140 }
          ]
        }
      ];
    }

    return [
      {
        key: "qty",
        label: "Component Quantity",
        options: [
          { label: "1 Unit (Sealed Retail Box)", multiplier: 1, add: 0 },
          { label: "2 Units (Matched Pair)", multiplier: 2, add: 0 },
          { label: "4 Units (Studio / Lab Pack)", multiplier: 4, add: 0 }
        ]
      },
      {
        key: "handling",
        label: "Workshop Bench Service",
        options: [
          { label: "Sealed Retail Box — Insured KSA Shipping (Included)", add: 0 },
          { label: "Bench Pre-Test & Firmware / BIOS Update (+120 SAR)", add: 120 },
          { label: "Install & Thermal-Test Inside Client PC (+290 SAR)", add: 290 }
        ]
      }
    ];
  }

  /* ========================================================================
   * SHARED MODAL CONTROLLER: Deep-Spec Configurator (#item-modal) &
   * Interactive Quote Summary Sheet (#quote-modal)
   * ======================================================================== */
  function createModalSuite(hooks) {
    var itemModal = document.getElementById("item-modal");
    var quoteModal = document.getElementById("quote-modal");

    var itemDialog = itemModal ? itemModal.querySelector(".config-dialog") : null;
    var itemCategoryEl = document.getElementById("item-modal-category");
    var itemSkuEl = document.getElementById("item-modal-sku");
    var itemCounterEl = document.getElementById("item-modal-counter");
    var itemCloseBtn = document.getElementById("item-modal-close");
    var itemImgEl = document.getElementById("item-modal-img");
    var itemLeadEl = document.getElementById("item-modal-lead");
    var itemWarrantyEl = document.getElementById("item-modal-warranty");
    var itemStockEl = document.getElementById("item-modal-stock");
    var itemDescEl = document.getElementById("item-modal-desc");
    var itemTitleEl = document.getElementById("item-modal-title");
    var itemPriceEl = document.getElementById("item-modal-price");
    var itemPriceMetaEl = document.getElementById("item-modal-price-meta");
    var itemSpecsEl = document.getElementById("item-modal-specs");
    var itemOptionsEl = document.getElementById("item-modal-options");
    var itemFeedbackEl = document.getElementById("item-modal-feedback");
    var itemAddBtn = document.getElementById("item-modal-add");
    var itemQuoteBtn = document.getElementById("item-modal-quote");
    var itemPrevBtn = document.getElementById("item-modal-prev");
    var itemNextBtn = document.getElementById("item-modal-next");

    var quoteDialog = quoteModal ? quoteModal.querySelector(".config-dialog") : null;
    var quoteCloseBtn = document.getElementById("quote-modal-close");
    var quoteRefEl = document.getElementById("quote-modal-ref");
    var quoteListEl = document.getElementById("quote-modal-list");
    var quoteEmptyEl = document.getElementById("quote-modal-empty");
    var quoteExVatEl = document.getElementById("quote-modal-exvat");
    var quoteVatEl = document.getElementById("quote-modal-vat");
    var quoteTotalEl = document.getElementById("quote-modal-total");
    var quoteFeedbackEl = document.getElementById("quote-modal-feedback");
    var quoteCopyBtn = document.getElementById("quote-modal-copy");
    var quoteDownloadBtn = document.getElementById("quote-modal-download");
    var quoteBookLink = document.getElementById("quote-modal-book");
    var quoteBrowseBtn = document.getElementById("quote-modal-browse");

    var currentSourceList = [];
    var currentIndex = 0;
    var currentItemData = null;
    var currentSelects = [];
    var lastTrigger = null;
    var activeModal = null;
    var quoteRefCode = "CC-QTE-" + String(Math.floor(1000 + Math.random() * 9000));

    function getVatMode() {
      return hooks.getVatMode ? hooks.getVatMode() : "inc";
    }

    function readElementMeta(el) {
      var imgEl = el.querySelector("img");
      return {
        id: el.getAttribute("data-id") || "",
        sku: el.getAttribute("data-sku") || "CC-ITEM",
        title: el.getAttribute("data-title") || "Hardware Configuration",
        categoryLabel: el.getAttribute("data-category-label") || "Hardware",
        iconKey: el.getAttribute("data-cat-icon") || "system",
        profile: el.getAttribute("data-config-profile") || "component",
        stockLabel: el.getAttribute("data-stock-label") || "In Stock",
        leadTime: el.getAttribute("data-lead-time") || "2-3 Business Days",
        warranty: el.getAttribute("data-warranty") || "2-Year Local",
        baseIncPrice: Number(el.getAttribute("data-inc-price") || el.getAttribute("data-price")) || 0,
        imageSrc: el.getAttribute("data-image") || (imgEl ? imgEl.getAttribute("src") : ""),
        imageAlt: el.getAttribute("data-image-alt") || (imgEl ? imgEl.getAttribute("alt") : ""),
        deepDesc: el.getAttribute("data-deep-desc") || "",
        rawSpecs: el.getAttribute("data-specs") || ""
      };
    }

    function computeConfiguredValues() {
      if (!currentItemData) {
        return { totalInc: 0, configNotes: [], selections: {} };
      }
      var multiplier = 1;
      var extrasInc = 0;
      var notes = [];
      var selections = {};

      currentSelects.forEach(function (entry) {
        var selectEl = entry.select;
        var chosenOpt = entry.schema.options[selectEl.selectedIndex] || entry.schema.options[0];
        selections[entry.schema.key] = selectEl.selectedIndex;
        if (chosenOpt.multiplier) {
          multiplier = chosenOpt.multiplier;
          if (multiplier > 1) {
            notes.push("Qty: " + multiplier + "\u00D7");
          }
        }
        if (chosenOpt.add) {
          extrasInc += chosenOpt.add;
          notes.push(chosenOpt.label);
        }
      });

      var totalInc = currentItemData.baseIncPrice * multiplier + extrasInc;
      return {
        totalInc: totalInc,
        configNotes: notes.length ? notes.join(" \u2022 ") : "Standard Factory Configuration",
        selections: selections
      };
    }

    function updateConfiguratorLivePrice() {
      if (!currentItemData) {
        return;
      }
      var vatMode = getVatMode();
      var computed = computeConfiguredValues();
      var shownTotal = displayPriceForMode(computed.totalInc, vatMode);
      var baseShown = displayPriceForMode(currentItemData.baseIncPrice, vatMode);
      var delta = shownTotal - baseShown;

      if (itemPriceEl) {
        itemPriceEl.textContent = formatSar(shownTotal);
      }
      if (itemPriceMetaEl) {
        var vatNote = vatMode === "ex" ? "Ex-VAT Base" : "15% KSA VAT Incl.";
        if (delta > 0) {
          itemPriceMetaEl.textContent = "Base " + formatSar(baseShown) + " + " + formatSar(delta) + " options (" + vatNote + ")";
        } else {
          itemPriceMetaEl.textContent = vatNote + " \u2022 7-Day Price Lock Eligible";
        }
      }
    }

    function renderConfiguratorItem(index) {
      if (!itemModal || currentSourceList.length === 0) {
        return;
      }
      currentIndex = (index + currentSourceList.length) % currentSourceList.length;
      var sourceEl = currentSourceList[currentIndex];
      currentItemData = readElementMeta(sourceEl);

      if (itemCategoryEl) {
        setBadgeWithSymbol(itemCategoryEl, currentItemData.iconKey, currentItemData.categoryLabel);
      }
      if (itemSkuEl) {
        itemSkuEl.textContent = currentItemData.sku;
      }
      if (itemCounterEl) {
        itemCounterEl.textContent = padTwo(currentIndex + 1) + " / " + padTwo(currentSourceList.length);
      }
      if (itemImgEl) {
        itemImgEl.setAttribute("src", currentItemData.imageSrc);
        itemImgEl.setAttribute("alt", currentItemData.imageAlt || currentItemData.title);
      }
      if (itemLeadEl) {
        itemLeadEl.textContent = currentItemData.leadTime;
      }
      if (itemWarrantyEl) {
        itemWarrantyEl.textContent = currentItemData.warranty;
      }
      if (itemStockEl) {
        itemStockEl.textContent = currentItemData.stockLabel;
      }
      if (itemDescEl) {
        itemDescEl.textContent = currentItemData.deepDesc;
      }
      if (itemTitleEl) {
        itemTitleEl.textContent = currentItemData.title;
      }
      if (itemFeedbackEl) {
        itemFeedbackEl.hidden = true;
        itemFeedbackEl.textContent = "";
      }

      // Build structured specification rows safely
      if (itemSpecsEl) {
        clearElement(itemSpecsEl);
        currentItemData.rawSpecs.split("|").forEach(function (pair) {
          var colonIdx = pair.indexOf(":");
          if (colonIdx === -1) {
            return;
          }
          var dtText = pair.slice(0, colonIdx).trim();
          var ddText = pair.slice(colonIdx + 1).trim();
          if (!dtText || !ddText) {
            return;
          }
          var row = document.createElement("div");
          row.className = "spec-row";
          var dt = document.createElement("dt");
          dt.textContent = dtText;
          var dd = document.createElement("dd");
          dd.textContent = ddText;
          row.appendChild(dt);
          row.appendChild(dd);
          itemSpecsEl.appendChild(row);
        });
      }

      // Build interactive configuration options
      currentSelects = [];
      if (itemOptionsEl) {
        clearElement(itemOptionsEl);
        var existingRecord = hooks.getQuoteRecord ? hooks.getQuoteRecord(currentItemData.id) : null;
        var schemas = getConfiguratorSchema(currentItemData.profile, currentItemData.id);

        schemas.forEach(function (schema, idx) {
          var field = document.createElement("div");
          field.className = "config-field";

          var selectId = "cfg-opt-" + schema.key + "-" + idx;
          var label = document.createElement("label");
          label.setAttribute("for", selectId);
          label.textContent = schema.label;

          var select = document.createElement("select");
          select.id = selectId;
          select.className = "sort-select";

          schema.options.forEach(function (opt, optIdx) {
            var optionEl = document.createElement("option");
            optionEl.value = String(optIdx);
            optionEl.textContent = opt.label;
            select.appendChild(optionEl);
          });

          if (existingRecord && existingRecord.selections && typeof existingRecord.selections[schema.key] === "number") {
            select.selectedIndex = existingRecord.selections[schema.key];
          }

          field.appendChild(label);
          field.appendChild(select);
          itemOptionsEl.appendChild(field);

          currentSelects.push({ schema: schema, select: select });
        });
      }

      var isSingle = currentSourceList.length <= 1;
      if (itemPrevBtn) {
        itemPrevBtn.disabled = isSingle;
      }
      if (itemNextBtn) {
        itemNextBtn.disabled = isSingle;
      }

      updateConfiguratorLivePrice();
    }

    function saveCurrentConfigurationToQuote() {
      if (!currentItemData || !hooks.upsertQuoteItem) {
        return;
      }
      var computed = computeConfiguredValues();
      hooks.upsertQuoteItem({
        id: currentItemData.id,
        sku: currentItemData.sku,
        title: currentItemData.title,
        imageSrc: currentItemData.imageSrc,
        configNotes: computed.configNotes,
        incPrice: computed.totalInc,
        selections: computed.selections
      });
    }

    function buildPlainTextQuote() {
      var items = hooks.getQuoteItems ? hooks.getQuoteItems() : [];
      var totalInc = 0;
      var lines = [
        "CORECRAFT PC — OFFICIAL HARDWARE & BUILD QUOTATION",
        "Quote Reference: " + quoteRefCode + " (7-Day SAR Price Lock)",
        "------------------------------------------------------------"
      ];
      items.forEach(function (item, i) {
        totalInc += item.incPrice;
        lines.push((i + 1) + ". " + item.title + " [" + item.sku + "] — " + formatSar(item.incPrice));
        lines.push("   Config: " + item.configNotes);
      });
      var exVat = Math.round(totalInc / (1 + VAT_RATE));
      var vat = totalInc - exVat;
      lines.push("------------------------------------------------------------");
      lines.push("Ex-VAT Subtotal: " + formatSar(exVat));
      lines.push("15% KSA VAT:     " + formatSar(vat));
      lines.push("Grand Total:     " + formatSar(totalInc));
      return lines.join("\n");
    }

    function renderQuoteModalContents() {
      if (!quoteModal) {
        return;
      }
      var items = hooks.getQuoteItems ? hooks.getQuoteItems() : [];
      var vatMode = getVatMode();

      if (quoteRefEl) {
        quoteRefEl.textContent = "Lock Ref: " + quoteRefCode + " (7 Days)";
      }
      if (quoteFeedbackEl) {
        quoteFeedbackEl.hidden = true;
        quoteFeedbackEl.textContent = "";
      }

      clearElement(quoteListEl);

      if (items.length === 0) {
        if (quoteEmptyEl) {
          quoteEmptyEl.hidden = false;
        }
        if (quoteListEl) {
          quoteListEl.hidden = true;
        }
        if (quoteExVatEl) {
          quoteExVatEl.textContent = "0 SAR";
        }
        if (quoteVatEl) {
          quoteVatEl.textContent = "0 SAR";
        }
        if (quoteTotalEl) {
          quoteTotalEl.textContent = "0 SAR";
        }
        if (quoteCopyBtn) {
          quoteCopyBtn.disabled = true;
        }
        if (quoteDownloadBtn) {
          quoteDownloadBtn.disabled = true;
        }
        if (quoteBookLink) {
          quoteBookLink.setAttribute("href", "booking.html");
        }
        return;
      }

      if (quoteEmptyEl) {
        quoteEmptyEl.hidden = true;
      }
      if (quoteListEl) {
        quoteListEl.hidden = false;
      }
      if (quoteCopyBtn) {
        quoteCopyBtn.disabled = false;
      }
      if (quoteDownloadBtn) {
        quoteDownloadBtn.disabled = false;
      }

      var totalInc = 0;
      var summaryNames = [];

      items.forEach(function (item) {
        totalInc += item.incPrice;
        summaryNames.push(item.title + " (" + item.configNotes + ")");

        var li = document.createElement("li");
        li.className = "quote-line";

        var left = document.createElement("div");
        left.className = "quote-line-left";

        if (item.imageSrc) {
          var thumb = document.createElement("img");
          thumb.setAttribute("src", item.imageSrc);
          thumb.setAttribute("alt", "Thumbnail of " + item.title);
          thumb.setAttribute("width", "112");
          thumb.setAttribute("height", "76");
          thumb.className = "quote-line-thumb";
          left.appendChild(thumb);
        }

        var info = document.createElement("div");
        info.className = "quote-line-info";

        var title = document.createElement("p");
        title.className = "quote-line-title";
        title.textContent = item.title;

        var meta = document.createElement("p");
        meta.className = "quote-line-meta";
        meta.textContent = item.sku;

        var cfg = document.createElement("p");
        cfg.className = "quote-line-config";
        cfg.textContent = item.configNotes;

        info.appendChild(title);
        info.appendChild(meta);
        info.appendChild(cfg);
        left.appendChild(info);

        var right = document.createElement("div");
        right.className = "quote-line-right";

        var price = document.createElement("span");
        price.className = "quote-line-price";
        price.textContent = formatSar(displayPriceForMode(item.incPrice, vatMode));

        var removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "estimate-pill-remove";
        removeBtn.setAttribute("data-remove-modal-quote", item.id);
        removeBtn.setAttribute("aria-label", "Remove " + item.title + " from quote");
        removeBtn.textContent = "\u00D7";

        right.appendChild(price);
        right.appendChild(removeBtn);

        li.appendChild(left);
        li.appendChild(right);
        quoteListEl.appendChild(li);
      });

      var exVat = Math.round(totalInc / (1 + VAT_RATE));
      var vatAmt = totalInc - exVat;

      if (quoteExVatEl) {
        quoteExVatEl.textContent = formatSar(exVat);
      }
      if (quoteVatEl) {
        quoteVatEl.textContent = formatSar(vatAmt);
      }
      if (quoteTotalEl) {
        quoteTotalEl.textContent = formatSar(totalInc);
      }
      if (quoteBookLink) {
        quoteBookLink.setAttribute(
          "href",
          "booking.html?build=" + encodeURIComponent(summaryNames.join(" + ")) +
            "&total=" + encodeURIComponent(String(totalInc)) +
            "&ref=" + encodeURIComponent(quoteRefCode)
        );
      }
    }

    function openItemModal(sourceEl, sourceList, triggerEl) {
      if (!itemModal || !sourceEl) {
        return;
      }
      currentSourceList = sourceList && sourceList.length ? sourceList : [sourceEl];
      var idx = currentSourceList.indexOf(sourceEl);
      if (idx === -1) {
        idx = 0;
      }
      if (!activeModal) {
        lastTrigger = triggerEl || document.activeElement;
      }
      if (quoteModal) {
        quoteModal.hidden = true;
      }
      renderConfiguratorItem(idx);
      itemModal.hidden = false;
      activeModal = itemModal;
      document.body.classList.add("modal-open");
      if (itemCloseBtn) {
        itemCloseBtn.focus();
      }
    }

    function openQuoteModal(triggerEl) {
      if (!quoteModal) {
        return;
      }
      if (!activeModal) {
        lastTrigger = triggerEl || document.activeElement;
      }
      if (itemModal) {
        itemModal.hidden = true;
      }
      renderQuoteModalContents();
      quoteModal.hidden = false;
      activeModal = quoteModal;
      document.body.classList.add("modal-open");
      if (quoteCloseBtn) {
        quoteCloseBtn.focus();
      }
    }

    function closeAllModals() {
      if (itemModal) {
        itemModal.hidden = true;
      }
      if (quoteModal) {
        quoteModal.hidden = true;
      }
      activeModal = null;
      document.body.classList.remove("modal-open");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    if (itemOptionsEl) {
      itemOptionsEl.addEventListener("change", updateConfiguratorLivePrice);
    }

    if (itemAddBtn) {
      itemAddBtn.addEventListener("click", function () {
        saveCurrentConfigurationToQuote();
        if (itemFeedbackEl && currentItemData) {
          var computed = computeConfiguredValues();
          itemFeedbackEl.textContent =
            "\u2713 Saved " + currentItemData.title + " (" + formatSar(displayPriceForMode(computed.totalInc, getVatMode())) + ") to your active quote.";
          itemFeedbackEl.hidden = false;
        }
      });
    }

    if (itemQuoteBtn) {
      itemQuoteBtn.addEventListener("click", function () {
        saveCurrentConfigurationToQuote();
        openQuoteModal(lastTrigger);
      });
    }

    if (itemPrevBtn) {
      itemPrevBtn.addEventListener("click", function () {
        renderConfiguratorItem(currentIndex - 1);
      });
    }
    if (itemNextBtn) {
      itemNextBtn.addEventListener("click", function () {
        renderConfiguratorItem(currentIndex + 1);
      });
    }
    if (itemCloseBtn) {
      itemCloseBtn.addEventListener("click", closeAllModals);
    }
    if (itemModal) {
      itemModal.addEventListener("click", function (event) {
        if (event.target === itemModal) {
          closeAllModals();
        }
      });
    }

    if (quoteCloseBtn) {
      quoteCloseBtn.addEventListener("click", closeAllModals);
    }
    if (quoteBrowseBtn) {
      quoteBrowseBtn.addEventListener("click", closeAllModals);
    }
    if (quoteModal) {
      quoteModal.addEventListener("click", function (event) {
        if (event.target === quoteModal) {
          closeAllModals();
        }
      });
    }

    if (quoteListEl) {
      quoteListEl.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-remove-modal-quote]");
        if (!btn) {
          return;
        }
        var id = btn.getAttribute("data-remove-modal-quote");
        if (hooks.removeQuoteItem) {
          hooks.removeQuoteItem(id);
        }
        renderQuoteModalContents();
      });
    }

    if (quoteCopyBtn) {
      quoteCopyBtn.addEventListener("click", function () {
        var text = buildPlainTextQuote();
        var showCopied = function () {
          if (quoteFeedbackEl) {
            quoteFeedbackEl.textContent = "\u2713 Itemized quote (" + quoteRefCode + ") copied to clipboard.";
            quoteFeedbackEl.hidden = false;
          }
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text).then(showCopied, function () {
            showCopied();
          });
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.className = "sr-only";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
          } catch (e) {
            // Ignore restricted clipboard environments
          }
          document.body.removeChild(ta);
          showCopied();
        }
      });
    }

    if (quoteDownloadBtn) {
      quoteDownloadBtn.addEventListener("click", function () {
        var text = buildPlainTextQuote();
        var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "CoreCraft-Quote-" + quoteRefCode + ".txt";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () {
          URL.revokeObjectURL(url);
        }, 1000);
        if (quoteFeedbackEl) {
          quoteFeedbackEl.textContent = "\u2713 Downloaded CoreCraft-Quote-" + quoteRefCode + ".txt";
          quoteFeedbackEl.hidden = false;
        }
      });
    }

    // Keyboard shortcuts + dynamic focus trap for active modal
    document.addEventListener("keydown", function (event) {
      if (!activeModal || activeModal.hidden) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeAllModals();
        return;
      }
      if (activeModal === itemModal) {
        var tag = event.target ? event.target.tagName : "";
        if (tag !== "SELECT" && tag !== "INPUT") {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            renderConfiguratorItem(currentIndex + 1);
            return;
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            renderConfiguratorItem(currentIndex - 1);
            return;
          }
        }
      }
      if (event.key === "Tab") {
        var dialog = activeModal === itemModal ? itemDialog : quoteDialog;
        if (!dialog) {
          return;
        }
        var focusables = getFocusableElements(dialog);
        if (focusables.length === 0) {
          return;
        }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    return {
      openItemModal: openItemModal,
      openQuoteModal: openQuoteModal,
      refreshPriceIfOpen: updateConfiguratorLivePrice
    };
  }

  /* ========================================================================
   * MODULE 1: Hardware Catalog Instant Filter, Sort, View Mode & Modals
   * ======================================================================== */
  function initCatalogFilter() {
    var grid = document.getElementById("catalog-grid");
    if (!grid) {
      return;
    }

    var searchForm = document.getElementById("catalog-search-form");
    var searchInput = document.getElementById("catalog-search");
    var searchError = document.getElementById("catalog-search-error");
    var clearBtn = document.getElementById("catalog-clear");
    var suggestionsBar = document.getElementById("catalog-suggestions");
    var filterBar = document.querySelector('[data-filter-group="catalog"]');
    var stockSelect = document.getElementById("catalog-stock");
    var budgetSelect = document.getElementById("catalog-budget");
    var sortSelect = document.getElementById("catalog-sort");
    var viewToggle = document.getElementById("catalog-view-toggle");
    var statusEl = document.getElementById("catalog-status");
    var emptyState = document.getElementById("catalog-empty");
    var emptyQueryEl = document.getElementById("catalog-empty-query");
    var emptyResetBtn = document.getElementById("catalog-empty-reset");

    var estimateTray = document.getElementById("catalog-estimate");
    var estimateSummary = document.getElementById("catalog-estimate-summary");
    var estimateTotal = document.getElementById("catalog-estimate-total");
    var estimateVat = document.getElementById("catalog-estimate-vat");
    var estimatePills = document.getElementById("catalog-estimate-pills");
    var estimateCta = document.getElementById("catalog-estimate-cta");
    var estimateClearBtn = document.getElementById("catalog-estimate-clear");

    var allCards = Array.prototype.slice.call(grid.querySelectorAll(".product-card"));
    var cardById = {};
    allCards.forEach(function (card) {
      var id = card.getAttribute("data-id");
      if (id) {
        cardById[id] = card;
      }
    });

    var activeCategory = "all";
    var activeCategoryLabel = "All Products";
    var quoteItems = [];

    function findQuoteIndex(id) {
      for (var i = 0; i < quoteItems.length; i += 1) {
        if (quoteItems[i].id === id) {
          return i;
        }
      }
      return -1;
    }

    function renderShortlistEstimate() {
      allCards.forEach(function (card) {
        var id = card.getAttribute("data-id");
        var selected = findQuoteIndex(id) !== -1;
        card.classList.toggle("is-shortlisted", selected);
        var btn = card.querySelector(".js-shortlist-btn");
        if (btn) {
          btn.classList.toggle("is-selected", selected);
          btn.setAttribute("aria-pressed", selected ? "true" : "false");
          btn.textContent = selected ? "\u2713 In Estimate" : "+ Estimate";
        }
      });

      if (!estimateTray) {
        return;
      }

      if (quoteItems.length === 0) {
        estimateTray.hidden = true;
        clearElement(estimatePills);
        return;
      }

      estimateTray.hidden = false;
      clearElement(estimatePills);

      var totalSar = 0;

      quoteItems.forEach(function (record) {
        totalSar += record.incPrice;

        if (estimatePills) {
          var li = document.createElement("li");
          li.className = "estimate-pill";

          var labelSpan = document.createElement("span");
          labelSpan.textContent = record.title + " (" + formatSar(record.incPrice) + ")";

          var removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "estimate-pill-remove";
          removeBtn.setAttribute("data-remove-shortlist", record.id);
          removeBtn.setAttribute("aria-label", "Remove " + record.title + " from estimate");
          removeBtn.textContent = "\u00D7";

          li.appendChild(labelSpan);
          li.appendChild(removeBtn);
          estimatePills.appendChild(li);
        }
      });

      var exVatSar = Math.round(totalSar / (1 + VAT_RATE));
      var vatAmount = totalSar - exVatSar;
      var itemNoun = quoteItems.length === 1 ? "item" : "items";

      if (estimateSummary) {
        estimateSummary.textContent = quoteItems.length + " " + itemNoun + " configured in active SAR estimate";
      }
      if (estimateTotal) {
        estimateTotal.textContent = formatSar(totalSar);
      }
      if (estimateVat) {
        estimateVat.textContent = "Ex-VAT: " + formatSar(exVatSar) + " + 15% VAT: " + formatSar(vatAmount);
      }
    }

    function upsertQuoteItem(record) {
      var idx = findQuoteIndex(record.id);
      if (idx === -1) {
        quoteItems.push(record);
      } else {
        quoteItems[idx] = record;
      }
      renderShortlistEstimate();
    }

    function removeQuoteItem(id) {
      var idx = findQuoteIndex(id);
      if (idx !== -1) {
        quoteItems.splice(idx, 1);
      }
      renderShortlistEstimate();
    }

    function toggleShortlistItem(id) {
      if (!id || !cardById[id]) {
        return;
      }
      var idx = findQuoteIndex(id);
      if (idx === -1) {
        var card = cardById[id];
        upsertQuoteItem({
          id: id,
          sku: card.getAttribute("data-sku") || "CC-ITEM",
          title: card.getAttribute("data-title") || "Item",
          imageSrc: card.getAttribute("data-image") || "",
          configNotes: "Standard Factory Configuration",
          incPrice: Number(card.getAttribute("data-price")) || 0,
          selections: {}
        });
      } else {
        removeQuoteItem(id);
      }
    }

    var modals = createModalSuite({
      getVatMode: function () {
        return "inc";
      },
      getQuoteItems: function () {
        return quoteItems;
      },
      getQuoteRecord: function (id) {
        var idx = findQuoteIndex(id);
        return idx === -1 ? null : quoteItems[idx];
      },
      upsertQuoteItem: upsertQuoteItem,
      removeQuoteItem: removeQuoteItem
    });

    function setActiveCategory(categoryValue) {
      activeCategory = categoryValue;
      if (!filterBar) {
        return;
      }
      filterBar.querySelectorAll(".filter-btn").forEach(function (btn) {
        var isMatch = btn.getAttribute("data-filter") === categoryValue;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
        if (isMatch) {
          activeCategoryLabel = btn.getAttribute("data-label") || btn.textContent.trim();
        }
      });
    }

    function applyCatalogFilters(isSubmit) {
      var raw = searchInput ? searchInput.value.trim() : "";
      var validationError = validateSearchQuery(raw, isSubmit === true);
      if (validationError) {
        setFieldError(searchInput, searchError, validationError);
        return false;
      }
      setFieldError(searchInput, searchError, "");

      var tokens = raw ? raw.toLowerCase().split(/\s+/) : [];
      var stockFilter = stockSelect ? stockSelect.value : "all";
      var budgetValue = budgetSelect ? budgetSelect.value : "all";
      var maxBudget = budgetValue === "all" ? Infinity : Number(budgetValue);
      var sortMode = sortSelect ? sortSelect.value : "featured";

      var ordered = allCards.slice().sort(function (a, b) {
        var priceA = Number(a.getAttribute("data-price")) || 0;
        var priceB = Number(b.getAttribute("data-price")) || 0;
        if (sortMode === "price-asc") {
          return priceA - priceB;
        }
        if (sortMode === "price-desc") {
          return priceB - priceA;
        }
        if (sortMode === "name-asc") {
          var titleA = a.getAttribute("data-title") || "";
          var titleB = b.getAttribute("data-title") || "";
          return titleA.localeCompare(titleB);
        }
        return Number(a.getAttribute("data-order")) - Number(b.getAttribute("data-order"));
      });

      var visibleCount = 0;
      ordered.forEach(function (card) {
        grid.appendChild(card);

        var cardCategory = card.getAttribute("data-category") || "";
        var cardStock = card.getAttribute("data-stock") || "";
        var cardPrice = Number(card.getAttribute("data-price")) || 0;
        var haystack = (
          card.textContent +
          " " +
          (card.getAttribute("data-keywords") || "")
        ).toLowerCase();

        var categoryMatch = activeCategory === "all" || cardCategory === activeCategory;
        var stockMatch =
          stockFilter === "all" ||
          (stockFilter === "in-stock" && cardStock === "in-stock") ||
          (stockFilter === "limited-order" && cardStock !== "in-stock");
        var budgetMatch = cardPrice <= maxBudget;
        var queryMatch = tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });

        var isVisible = categoryMatch && stockMatch && budgetMatch && queryMatch;
        card.hidden = !isVisible;
        if (isVisible) {
          visibleCount += 1;
        }
      });

      if (statusEl) {
        var noun = visibleCount === 1 ? "product" : "products";
        var sortLabel = sortSelect ? sortSelect.options[sortSelect.selectedIndex].text : "Featured Lineup";
        var statusText =
          "Showing " + visibleCount + " of " + allCards.length + " " + noun +
          " \u2014 " + activeCategoryLabel + " (" + sortLabel + ")";
        if (raw) {
          statusText += ' matching "' + raw + '"';
        }
        statusEl.textContent = statusText;
      }

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
        if (emptyQueryEl) {
          emptyQueryEl.textContent = raw ? ' for "' + raw + '"' : " under the selected filters";
        }
      }

      return true;
    }

    function resetCatalogFilters() {
      if (searchInput) {
        searchInput.value = "";
      }
      if (stockSelect) {
        stockSelect.value = "all";
      }
      if (budgetSelect) {
        budgetSelect.value = "all";
      }
      if (sortSelect) {
        sortSelect.value = "featured";
      }
      setActiveCategory("all");
      setFieldError(searchInput, searchError, "");
      applyCatalogFilters();
      if (searchInput) {
        searchInput.focus();
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applyCatalogFilters(false);
      });
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!applyCatalogFilters(true) && searchInput) {
          searchInput.focus();
        }
      });
    }

    if (suggestionsBar && searchInput) {
      suggestionsBar.addEventListener("click", function (event) {
        var chip = event.target.closest(".chip-btn");
        if (!chip) {
          return;
        }
        searchInput.value = chip.getAttribute("data-query") || chip.textContent.trim();
        setActiveCategory("all");
        applyCatalogFilters();
        searchInput.focus();
      });
    }

    if (filterBar) {
      filterBar.addEventListener("click", function (event) {
        var btn = event.target.closest(".filter-btn");
        if (!btn) {
          return;
        }
        setActiveCategory(btn.getAttribute("data-filter") || "all");
        applyCatalogFilters();
      });
    }

    if (stockSelect) {
      stockSelect.addEventListener("change", applyCatalogFilters);
    }
    if (budgetSelect) {
      budgetSelect.addEventListener("change", applyCatalogFilters);
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", applyCatalogFilters);
    }

    if (viewToggle) {
      viewToggle.addEventListener("click", function (event) {
        var btn = event.target.closest(".btn-segment");
        if (!btn) {
          return;
        }
        var mode = btn.getAttribute("data-view");
        var isList = mode === "list";
        grid.classList.toggle("is-list-view", isList);
        viewToggle.querySelectorAll(".btn-segment").forEach(function (seg) {
          var active = seg === btn;
          seg.classList.toggle("is-active", active);
          seg.setAttribute("aria-pressed", active ? "true" : "false");
        });
      });
    }

    grid.addEventListener("click", function (event) {
      var shortlistBtn = event.target.closest(".js-shortlist-btn");
      if (shortlistBtn) {
        toggleShortlistItem(shortlistBtn.getAttribute("data-shortlist-id"));
        return;
      }

      var openBtn = event.target.closest(".js-open-config");
      if (openBtn) {
        var card = openBtn.closest(".product-card");
        if (!card) {
          return;
        }
        var visibleCards = Array.prototype.slice.call(grid.querySelectorAll(".product-card")).filter(function (el) {
          return !el.hidden;
        });
        modals.openItemModal(card, visibleCards, openBtn);
      }
    });

    if (estimatePills) {
      estimatePills.addEventListener("click", function (event) {
        var removeBtn = event.target.closest("[data-remove-shortlist]");
        if (!removeBtn) {
          return;
        }
        removeQuoteItem(removeBtn.getAttribute("data-remove-shortlist"));
      });
    }

    if (estimateCta) {
      estimateCta.addEventListener("click", function () {
        modals.openQuoteModal(estimateCta);
      });
    }

    if (estimateClearBtn) {
      estimateClearBtn.addEventListener("click", function () {
        quoteItems = [];
        renderShortlistEstimate();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", resetCatalogFilters);
    }
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", resetCatalogFilters);
    }
  }

  /* ========================================================================
   * MODULE 2: Pricing Tier Cards, Table Filter, Column Sort, VAT & Modals
   * ======================================================================== */
  function initPricingFilter() {
    var table = document.getElementById("pricing-table");
    var tbody = document.getElementById("pricing-tbody");
    if (!table || !tbody) {
      return;
    }

    var searchForm = document.getElementById("pricing-search-form");
    var searchInput = document.getElementById("pricing-search");
    var searchError = document.getElementById("pricing-search-error");
    var clearBtn = document.getElementById("pricing-clear");
    var suggestionsBar = document.getElementById("pricing-suggestions");
    var filterBar = document.querySelector('[data-filter-group="pricing"]');
    var budgetSelect = document.getElementById("pricing-budget");
    var vatToggle = document.getElementById("pricing-vat-toggle");
    var statusEl = document.getElementById("pricing-status");
    var captionVatEl = document.getElementById("pricing-caption-vat");
    var matrixSection = document.getElementById("pricing-matrix-section");

    var tfootLabel = document.getElementById("pricing-tfoot-label");
    var tfootDetail = document.getElementById("pricing-tfoot-detail");
    var tfootPrice = document.getElementById("pricing-tfoot-price");
    var tfootCta = document.getElementById("pricing-tfoot-cta");

    var emptyState = document.getElementById("pricing-empty");
    var emptyQueryEl = document.getElementById("pricing-empty-query");
    var emptyResetBtn = document.getElementById("pricing-empty-reset");

    var estimateTray = document.getElementById("pricing-estimate");
    var estimateSummary = document.getElementById("pricing-estimate-summary");
    var estimateTotal = document.getElementById("pricing-estimate-total");
    var estimateVat = document.getElementById("pricing-estimate-vat");
    var estimatePills = document.getElementById("pricing-estimate-pills");
    var estimateCta = document.getElementById("pricing-estimate-cta");
    var estimateClearBtn = document.getElementById("pricing-estimate-clear");

    var tierCards = Array.prototype.slice.call(document.querySelectorAll(".tier-card"));
    var allRows = Array.prototype.slice.call(tbody.querySelectorAll(".pricing-row"));
    var rowById = {};
    allRows.forEach(function (row) {
      var id = row.getAttribute("data-id");
      if (id) {
        rowById[id] = row;
      }
    });

    var tierPriceEls = Array.prototype.slice.call(document.querySelectorAll(".js-vat-price"));
    var tierLabelEls = Array.prototype.slice.call(document.querySelectorAll(".js-vat-label"));
    var theadEl = table.querySelector("thead");

    var activeCategory = "all";
    var activeCategoryLabel = "All Line Items";
    var vatMode = "inc";
    var sortKey = "order";
    var sortDir = "asc";
    var quoteItems = [];
    var visibleRows = allRows.slice();

    function findQuoteIndex(id) {
      for (var i = 0; i < quoteItems.length; i += 1) {
        if (quoteItems[i].id === id) {
          return i;
        }
      }
      return -1;
    }

    function updateQuoteAndFooter() {
      allRows.forEach(function (row) {
        var id = row.getAttribute("data-id");
        var selected = findQuoteIndex(id) !== -1;
        row.classList.toggle("is-selected", selected);
        var btn = row.querySelector(".js-quote-row-btn");
        if (btn) {
          btn.classList.toggle("is-selected", selected);
          btn.setAttribute("aria-pressed", selected ? "true" : "false");
          btn.textContent = selected ? "\u2713 Quoted" : "+ Quote";
        }
      });

      if (quoteItems.length > 0) {
        var totalInc = 0;
        var totalShown = 0;
        var titles = [];

        clearElement(estimatePills);

        quoteItems.forEach(function (record) {
          var shown = displayPriceForMode(record.incPrice, vatMode);
          totalInc += record.incPrice;
          totalShown += shown;
          titles.push(record.title);

          if (estimatePills) {
            var li = document.createElement("li");
            li.className = "estimate-pill";

            var span = document.createElement("span");
            span.textContent = record.title + " (" + formatSar(shown) + ")";

            var removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "estimate-pill-remove";
            removeBtn.setAttribute("data-remove-quote", record.id);
            removeBtn.setAttribute("aria-label", "Remove " + record.title + " from quote");
            removeBtn.textContent = "\u00D7";

            li.appendChild(span);
            li.appendChild(removeBtn);
            estimatePills.appendChild(li);
          }
        });

        var exTotal = Math.round(totalInc / (1 + VAT_RATE));
        var vatPortion = totalInc - exTotal;
        var itemNoun = quoteItems.length === 1 ? "line item" : "line items";

        if (estimateTray) {
          estimateTray.hidden = false;
        }
        if (estimateSummary) {
          estimateSummary.textContent = quoteItems.length + " " + itemNoun + " combined in active quote";
        }
        if (estimateTotal) {
          estimateTotal.textContent = formatSar(totalShown);
        }
        if (estimateVat) {
          estimateVat.textContent =
            vatMode === "ex"
              ? "Ex-VAT Subtotal (+ " + formatSar(vatPortion) + " 15% VAT at invoice)"
              : "Includes " + formatSar(vatPortion) + " (15% KSA VAT)";
        }

        if (tfootLabel) {
          tfootLabel.textContent = "Selected Quote (" + quoteItems.length + ")";
        }
        if (tfootDetail) {
          tfootDetail.textContent = titles.join(" + ");
        }
        if (tfootPrice) {
          tfootPrice.textContent = formatSar(totalShown);
        }
        if (tfootCta) {
          tfootCta.textContent = "Review Quote";
        }
        return;
      }

      if (estimateTray) {
        estimateTray.hidden = true;
      }
      clearElement(estimatePills);

      if (tfootLabel) {
        tfootLabel.textContent = "Visible Matrix Summary";
      }
      if (tfootCta) {
        tfootCta.textContent = "Quote Sheet";
      }

      if (visibleRows.length === 0) {
        if (tfootDetail) {
          tfootDetail.textContent = "0 matching line items under current filters.";
        }
        if (tfootPrice) {
          tfootPrice.textContent = "\u2014";
        }
        return;
      }

      var prices = visibleRows.map(function (row) {
        return displayPriceForMode(row.getAttribute("data-inc-price"), vatMode);
      });
      var minPrice = Math.min.apply(null, prices);
      var maxPrice = Math.max.apply(null, prices);
      var rowNoun = visibleRows.length === 1 ? "line item" : "line items";

      if (tfootDetail) {
        tfootDetail.textContent =
          "Showing " + visibleRows.length + " of " + allRows.length + " " + rowNoun +
          ' \u2014 Click any item name to configure or press "+ Quote" to sum rows.';
      }
      if (tfootPrice) {
        tfootPrice.textContent =
          minPrice === maxPrice
            ? formatSar(minPrice)
            : formatNumber(minPrice) + " \u2013 " + formatSar(maxPrice);
      }
    }

    function upsertQuoteItem(record) {
      var idx = findQuoteIndex(record.id);
      if (idx === -1) {
        quoteItems.push(record);
      } else {
        quoteItems[idx] = record;
      }
      updateQuoteAndFooter();
    }

    function removeQuoteItem(id) {
      var idx = findQuoteIndex(id);
      if (idx !== -1) {
        quoteItems.splice(idx, 1);
      }
      updateQuoteAndFooter();
    }

    function toggleQuoteRow(id) {
      if (!id || !rowById[id]) {
        return;
      }
      var idx = findQuoteIndex(id);
      if (idx === -1) {
        var row = rowById[id];
        upsertQuoteItem({
          id: id,
          sku: row.getAttribute("data-sku") || "CC-ITEM",
          title: row.getAttribute("data-title") || "Item",
          imageSrc: row.getAttribute("data-image") || "",
          configNotes: "Standard Factory Configuration",
          incPrice: Number(row.getAttribute("data-inc-price")) || 0,
          selections: {}
        });
      } else {
        removeQuoteItem(id);
      }
    }

    var modals = createModalSuite({
      getVatMode: function () {
        return vatMode;
      },
      getQuoteItems: function () {
        return quoteItems;
      },
      getQuoteRecord: function (id) {
        var idx = findQuoteIndex(id);
        return idx === -1 ? null : quoteItems[idx];
      },
      upsertQuoteItem: upsertQuoteItem,
      removeQuoteItem: removeQuoteItem
    });

    function setActiveCategory(categoryValue) {
      activeCategory = categoryValue;
      if (!filterBar) {
        return;
      }
      filterBar.querySelectorAll(".filter-btn").forEach(function (btn) {
        var isMatch = btn.getAttribute("data-filter") === categoryValue;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
        if (isMatch) {
          activeCategoryLabel = btn.getAttribute("data-label") || btn.textContent.trim();
        }
      });
    }

    function syncVatPricesInDom() {
      var isEx = vatMode === "ex";

      tierPriceEls.forEach(function (el) {
        var inc = Number(el.getAttribute("data-inc-price")) || 0;
        el.textContent = formatSar(displayPriceForMode(inc, vatMode));
      });

      tierLabelEls.forEach(function (el) {
        el.textContent = isEx ? "Ex-VAT Base Rate" : "15% VAT Included";
      });

      allRows.forEach(function (row) {
        var inc = Number(row.getAttribute("data-inc-price")) || 0;
        var priceCell = row.querySelector(".js-row-price");
        var vatCell = row.querySelector(".js-row-vat");
        if (priceCell) {
          priceCell.textContent = formatSar(displayPriceForMode(inc, vatMode));
        }
        if (vatCell) {
          vatCell.textContent = isEx ? "ex. 15% VAT" : "inc. 15% VAT";
        }
      });

      if (captionVatEl) {
        captionVatEl.textContent = isEx
          ? "\u2014 All prices in Saudi Riyals (SAR), excluding 15% KSA VAT."
          : "\u2014 All prices in Saudi Riyals (SAR), 15% VAT included.";
      }

      modals.refreshPriceIfOpen();
    }

    function syncSortHeaders() {
      if (!theadEl) {
        return;
      }
      theadEl.querySelectorAll("th").forEach(function (th) {
        var btn = th.querySelector(".table-sort-btn");
        if (!btn) {
          return;
        }
        var key = btn.getAttribute("data-sort-key");
        var indicator = btn.querySelector(".sort-indicator");
        if (key === sortKey) {
          th.setAttribute("aria-sort", sortDir === "asc" ? "ascending" : "descending");
          if (indicator) {
            indicator.textContent = sortDir === "asc" ? "\u2191" : "\u2193";
          }
        } else {
          th.setAttribute("aria-sort", "none");
          if (indicator) {
            indicator.textContent = "\u2195";
          }
        }
      });
    }

    function applyTableFiltersAndSort(isSubmit) {
      var raw = searchInput ? searchInput.value.trim() : "";
      var validationError = validateSearchQuery(raw, isSubmit === true);
      if (validationError) {
        setFieldError(searchInput, searchError, validationError);
        return false;
      }
      setFieldError(searchInput, searchError, "");

      var tokens = raw ? raw.toLowerCase().split(/\s+/) : [];
      var budgetVal = budgetSelect ? budgetSelect.value : "all";
      var maxBudget = budgetVal === "all" ? Infinity : Number(budgetVal);
      var dirFactor = sortDir === "desc" ? -1 : 1;

      var ordered = allRows.slice().sort(function (a, b) {
        var cmp = 0;
        if (sortKey === "price") {
          cmp = (Number(a.getAttribute("data-inc-price")) || 0) - (Number(b.getAttribute("data-inc-price")) || 0);
        } else if (sortKey === "turnaround") {
          cmp = (Number(a.getAttribute("data-turnaround-days")) || 0) - (Number(b.getAttribute("data-turnaround-days")) || 0);
        } else if (sortKey === "title") {
          cmp = (a.getAttribute("data-title") || "").localeCompare(b.getAttribute("data-title") || "");
        } else if (sortKey === "category") {
          cmp = (a.getAttribute("data-category-label") || "").localeCompare(b.getAttribute("data-category-label") || "");
        }

        if (cmp === 0) {
          cmp = (Number(a.getAttribute("data-order")) || 0) - (Number(b.getAttribute("data-order")) || 0);
        }
        return cmp * dirFactor;
      });

      visibleRows = [];
      ordered.forEach(function (row) {
        tbody.appendChild(row);

        var rowCat = row.getAttribute("data-category") || "";
        var shownPrice = displayPriceForMode(row.getAttribute("data-inc-price"), vatMode);
        var haystack = (
          row.textContent +
          " " +
          (row.getAttribute("data-keywords") || "")
        ).toLowerCase();

        var catMatch = activeCategory === "all" || rowCat === activeCategory;
        var budgetMatch = shownPrice <= maxBudget;
        var textMatch = tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });

        var isVisible = catMatch && budgetMatch && textMatch;
        row.hidden = !isVisible;
        if (isVisible) {
          row.classList.toggle("is-alt-row", visibleRows.length % 2 === 1);
          visibleRows.push(row);
        } else {
          row.classList.remove("is-alt-row");
        }
      });

      if (statusEl) {
        var noun = visibleRows.length === 1 ? "line item" : "line items";
        var vatLabel = vatMode === "ex" ? "Ex-VAT Base" : "15% VAT Included";
        var msg =
          "Showing " + visibleRows.length + " of " + allRows.length + " " + noun +
          " \u2014 " + activeCategoryLabel + " (" + vatLabel + ")";
        if (raw) {
          msg += ' matching "' + raw + '"';
        }
        statusEl.textContent = msg;
      }

      if (emptyState) {
        emptyState.hidden = visibleRows.length > 0;
        if (emptyQueryEl) {
          emptyQueryEl.textContent = raw ? ' for "' + raw + '"' : " under the selected filters";
        }
      }

      syncSortHeaders();
      updateQuoteAndFooter();
      return true;
    }

    function resetPricingFilters() {
      if (searchInput) {
        searchInput.value = "";
      }
      if (budgetSelect) {
        budgetSelect.value = "all";
      }
      sortKey = "order";
      sortDir = "asc";
      setActiveCategory("all");
      setFieldError(searchInput, searchError, "");
      applyTableFiltersAndSort();
      if (searchInput) {
        searchInput.focus();
      }
    }

    applyTableFiltersAndSort();

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applyTableFiltersAndSort(false);
      });
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!applyTableFiltersAndSort(true) && searchInput) {
          searchInput.focus();
        }
      });
    }

    if (suggestionsBar && searchInput) {
      suggestionsBar.addEventListener("click", function (event) {
        var chip = event.target.closest(".chip-btn");
        if (!chip) {
          return;
        }
        searchInput.value = chip.getAttribute("data-query") || chip.textContent.trim();
        setActiveCategory("all");
        applyTableFiltersAndSort();
        searchInput.focus();
      });
    }

    if (filterBar) {
      filterBar.addEventListener("click", function (event) {
        var btn = event.target.closest(".filter-btn");
        if (!btn) {
          return;
        }
        setActiveCategory(btn.getAttribute("data-filter") || "all");
        applyTableFiltersAndSort();
      });
    }

    if (budgetSelect) {
      budgetSelect.addEventListener("change", applyTableFiltersAndSort);
    }

    if (vatToggle) {
      vatToggle.addEventListener("click", function (event) {
        var btn = event.target.closest(".btn-segment");
        if (!btn) {
          return;
        }
        var nextMode = btn.getAttribute("data-vat") === "ex" ? "ex" : "inc";
        if (nextMode === vatMode) {
          return;
        }
        vatMode = nextMode;
        vatToggle.querySelectorAll(".btn-segment").forEach(function (seg) {
          var active = seg === btn;
          seg.classList.toggle("is-active", active);
          seg.setAttribute("aria-pressed", active ? "true" : "false");
        });
        syncVatPricesInDom();
        applyTableFiltersAndSort();
      });
    }

    if (theadEl) {
      theadEl.addEventListener("click", function (event) {
        var btn = event.target.closest(".table-sort-btn");
        if (!btn) {
          return;
        }
        var clickedKey = btn.getAttribute("data-sort-key");
        if (!clickedKey) {
          return;
        }
        if (sortKey === clickedKey) {
          sortDir = sortDir === "asc" ? "desc" : "asc";
        } else {
          sortKey = clickedKey;
          sortDir = "asc";
        }
        applyTableFiltersAndSort();
      });
    }

    // Delegated clicks on Pricing Table rows (+ Quote OR inspect/configure)
    tbody.addEventListener("click", function (event) {
      var quoteBtn = event.target.closest(".js-quote-row-btn");
      if (quoteBtn) {
        toggleQuoteRow(quoteBtn.getAttribute("data-quote-id"));
        return;
      }

      var openBtn = event.target.closest(".js-open-config");
      if (openBtn) {
        var row = openBtn.closest(".pricing-row");
        if (!row) {
          return;
        }
        modals.openItemModal(row, visibleRows, openBtn);
      }
    });

    // Clickable Tier Cards (photo, title, or Configure Tier button) & Show in Table
    document.addEventListener("click", function (event) {
      var tierFilterBtn = event.target.closest(".js-tier-filter-btn");
      if (tierFilterBtn) {
        var tierQuery = tierFilterBtn.getAttribute("data-tier-query") || "";
        if (searchInput) {
          searchInput.value = tierQuery;
        }
        if (budgetSelect) {
          budgetSelect.value = "all";
        }
        setActiveCategory("all");
        applyTableFiltersAndSort();
        if (matrixSection && typeof matrixSection.scrollIntoView === "function") {
          matrixSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      var openTierBtn = event.target.closest(".tier-card .js-open-config");
      if (openTierBtn) {
        var tierCard = openTierBtn.closest(".tier-card");
        if (!tierCard) {
          return;
        }
        var targetRowId = tierCard.getAttribute("data-target-row");
        if (targetRowId && rowById[targetRowId]) {
          var rowNavList = visibleRows.indexOf(rowById[targetRowId]) !== -1 ? visibleRows : allRows;
          modals.openItemModal(rowById[targetRowId], rowNavList, openTierBtn);
        } else {
          modals.openItemModal(tierCard, tierCards, openTierBtn);
        }
      }
    });

    if (estimatePills) {
      estimatePills.addEventListener("click", function (event) {
        var removeBtn = event.target.closest("[data-remove-quote]");
        if (!removeBtn) {
          return;
        }
        removeQuoteItem(removeBtn.getAttribute("data-remove-quote"));
      });
    }

    if (estimateCta) {
      estimateCta.addEventListener("click", function () {
        modals.openQuoteModal(estimateCta);
      });
    }

    if (tfootCta) {
      tfootCta.addEventListener("click", function () {
        modals.openQuoteModal(tfootCta);
      });
    }

    if (estimateClearBtn) {
      estimateClearBtn.addEventListener("click", function () {
        quoteItems = [];
        updateQuoteAndFooter();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", resetPricingFilters);
    }
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", resetPricingFilters);
    }
  }
})();
