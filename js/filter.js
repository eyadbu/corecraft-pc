/*
 * File: js/filter.js
 * Team Member: Meshal (Member 2)
 * Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
 *
 * Modules:
 *   1. initCatalogFilter() — Real-time multi-word search with inline defensive
 *      validation, quick-search suggestion chips, category/stock/budget filters,
 *      multi-mode sorting, Grid/List layout toggle, and an in-place Build
 *      Shortlist & SAR Estimate tray on catalog.html.
 *   2. initPricingFilter() — Live table row filtering, quick-filter chips,
 *      tier-card to table deep-filtering, accessible column header sorting
 *      (aria-sort), dynamic zebra-row striping, instant 15% KSA VAT / Ex-VAT
 *      price recalculation, and an interactive multi-row quote builder synced
 *      with <tfoot> on pricing.html.
 *
 * Integration & Safety:
 *   - Wrapped in an IIFE with "use strict" (zero global namespace pollution).
 *   - Uses delegated event listeners via addEventListener (zero inline handlers).
 *   - Mutates DOM exclusively through textContent, setAttribute, hidden, and
 *     document.createElement() to prevent HTML injection / XSS vulnerabilities
 *     (zero browser alert pop-ups).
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

  function validateSearchQuery(raw) {
    if (raw.length > MAX_QUERY_LEN) {
      return "Search query is too long. Please keep it within 80 characters.";
    }
    if (/[<>]/.test(raw)) {
      return "Angle brackets (< and >) are not allowed in the search field.";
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

  /* ========================================================================
   * MODULE 1: Hardware Catalog Instant Filter, Sort, View Mode & Estimate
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
    var shortlistIds = [];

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

    function applyCatalogFilters() {
      var raw = searchInput ? searchInput.value.trim() : "";
      var validationError = validateSearchQuery(raw);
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
          " — " + activeCategoryLabel + " (" + sortLabel + ")";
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

    function renderShortlistEstimate() {
      allCards.forEach(function (card) {
        var id = card.getAttribute("data-id");
        var selected = shortlistIds.indexOf(id) !== -1;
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

      if (shortlistIds.length === 0) {
        estimateTray.hidden = true;
        clearElement(estimatePills);
        return;
      }

      estimateTray.hidden = false;
      clearElement(estimatePills);

      var totalSar = 0;
      var selectedTitles = [];

      shortlistIds.forEach(function (id) {
        var card = cardById[id];
        if (!card) {
          return;
        }
        var title = card.getAttribute("data-title") || "Item";
        var price = Number(card.getAttribute("data-price")) || 0;
        totalSar += price;
        selectedTitles.push(title);

        if (estimatePills) {
          var li = document.createElement("li");
          li.className = "estimate-pill";

          var labelSpan = document.createElement("span");
          labelSpan.textContent = title + " (" + formatSar(price) + ")";

          var removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "estimate-pill-remove";
          removeBtn.setAttribute("data-remove-shortlist", id);
          removeBtn.setAttribute("aria-label", "Remove " + title + " from estimate");
          removeBtn.textContent = "\u00D7";

          li.appendChild(labelSpan);
          li.appendChild(removeBtn);
          estimatePills.appendChild(li);
        }
      });

      var exVatSar = Math.round(totalSar / (1 + VAT_RATE));
      var vatAmount = totalSar - exVatSar;
      var itemNoun = shortlistIds.length === 1 ? "item" : "items";

      if (estimateSummary) {
        estimateSummary.textContent = shortlistIds.length + " " + itemNoun + " shortlisted for custom build or order";
      }
      if (estimateTotal) {
        estimateTotal.textContent = formatSar(totalSar);
      }
      if (estimateVat) {
        estimateVat.textContent = "Ex-VAT: " + formatSar(exVatSar) + " + 15% VAT: " + formatSar(vatAmount);
      }
      if (estimateCta) {
        estimateCta.setAttribute("href", "booking.html?build=" + encodeURIComponent(selectedTitles.join(" + ")));
      }
    }

    function toggleShortlistItem(id) {
      if (!id || !cardById[id]) {
        return;
      }
      var idx = shortlistIds.indexOf(id);
      if (idx === -1) {
        shortlistIds.push(id);
      } else {
        shortlistIds.splice(idx, 1);
      }
      renderShortlistEstimate();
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
      searchInput.addEventListener("input", applyCatalogFilters);
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!applyCatalogFilters() && searchInput) {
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
      var btn = event.target.closest(".js-shortlist-btn");
      if (!btn) {
        return;
      }
      toggleShortlistItem(btn.getAttribute("data-shortlist-id"));
    });

    if (estimatePills) {
      estimatePills.addEventListener("click", function (event) {
        var removeBtn = event.target.closest("[data-remove-shortlist]");
        if (!removeBtn) {
          return;
        }
        toggleShortlistItem(removeBtn.getAttribute("data-remove-shortlist"));
      });
    }

    if (estimateClearBtn) {
      estimateClearBtn.addEventListener("click", function () {
        shortlistIds = [];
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
   * MODULE 2: Pricing Table Filter, Column Sort, VAT Mode & Quote Builder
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
    var quotedIds = [];
    var visibleRows = allRows.slice();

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
          ? "— All prices in Saudi Riyals (SAR), excluding 15% KSA VAT."
          : "— All prices in Saudi Riyals (SAR), 15% VAT included.";
      }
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

    function updateQuoteAndFooter() {
      allRows.forEach(function (row) {
        var id = row.getAttribute("data-id");
        var selected = quotedIds.indexOf(id) !== -1;
        row.classList.toggle("is-selected", selected);
        var btn = row.querySelector(".js-quote-row-btn");
        if (btn) {
          btn.classList.toggle("is-selected", selected);
          btn.setAttribute("aria-pressed", selected ? "true" : "false");
          btn.textContent = selected ? "\u2713 Quoted" : "+ Quote";
        }
      });

      if (quotedIds.length > 0) {
        var totalInc = 0;
        var totalShown = 0;
        var titles = [];

        clearElement(estimatePills);

        quotedIds.forEach(function (id) {
          var row = rowById[id];
          if (!row) {
            return;
          }
          var title = row.getAttribute("data-title") || "Item";
          var inc = Number(row.getAttribute("data-inc-price")) || 0;
          var shown = displayPriceForMode(inc, vatMode);
          totalInc += inc;
          totalShown += shown;
          titles.push(title);

          if (estimatePills) {
            var li = document.createElement("li");
            li.className = "estimate-pill";

            var span = document.createElement("span");
            span.textContent = title + " (" + formatSar(shown) + ")";

            var removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "estimate-pill-remove";
            removeBtn.setAttribute("data-remove-quote", id);
            removeBtn.setAttribute("aria-label", "Remove " + title + " from quote");
            removeBtn.textContent = "\u00D7";

            li.appendChild(span);
            li.appendChild(removeBtn);
            estimatePills.appendChild(li);
          }
        });

        var exTotal = Math.round(totalInc / (1 + VAT_RATE));
        var vatPortion = totalInc - exTotal;
        var quoteHref = "booking.html?build=" + encodeURIComponent(titles.join(" + "));
        var itemNoun = quotedIds.length === 1 ? "line item" : "line items";

        if (estimateTray) {
          estimateTray.hidden = false;
        }
        if (estimateSummary) {
          estimateSummary.textContent = quotedIds.length + " " + itemNoun + " combined in active quote";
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
        if (estimateCta) {
          estimateCta.setAttribute("href", quoteHref);
        }

        if (tfootLabel) {
          tfootLabel.textContent = "Selected Quote (" + quotedIds.length + ")";
        }
        if (tfootDetail) {
          tfootDetail.textContent = titles.join(" + ");
        }
        if (tfootPrice) {
          tfootPrice.textContent = formatSar(totalShown);
        }
        if (tfootCta) {
          tfootCta.textContent = "Book Quote";
          tfootCta.setAttribute("href", quoteHref);
        }
        return;
      }

      // Default summary when no rows are pinned to the quote builder
      if (estimateTray) {
        estimateTray.hidden = true;
      }
      clearElement(estimatePills);

      if (tfootLabel) {
        tfootLabel.textContent = "Visible Matrix Summary";
      }
      if (tfootCta) {
        tfootCta.textContent = "Book Build";
        tfootCta.setAttribute("href", "booking.html");
      }

      if (visibleRows.length === 0) {
        if (tfootDetail) {
          tfootDetail.textContent = "0 matching line items under current filters.";
        }
        if (tfootPrice) {
          tfootPrice.textContent = "—";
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
          ' — Select "+ Quote" on any rows to calculate a combined total.';
      }
      if (tfootPrice) {
        tfootPrice.textContent =
          minPrice === maxPrice
            ? formatSar(minPrice)
            : formatNumber(minPrice) + " \u2013 " + formatSar(maxPrice);
      }
    }

    function applyTableFiltersAndSort() {
      var raw = searchInput ? searchInput.value.trim() : "";
      var validationError = validateSearchQuery(raw);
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
          " — " + activeCategoryLabel + " (" + vatLabel + ")";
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

    function toggleQuoteRow(id) {
      if (!id || !rowById[id]) {
        return;
      }
      var idx = quotedIds.indexOf(id);
      if (idx === -1) {
        quotedIds.push(id);
      } else {
        quotedIds.splice(idx, 1);
      }
      updateQuoteAndFooter();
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

    // Initialize alternating zebra striping on initial load
    applyTableFiltersAndSort();

    if (searchInput) {
      searchInput.addEventListener("input", applyTableFiltersAndSort);
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!applyTableFiltersAndSort() && searchInput) {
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

    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest(".js-quote-row-btn");
      if (!btn) {
        return;
      }
      toggleQuoteRow(btn.getAttribute("data-quote-id"));
    });

    if (estimatePills) {
      estimatePills.addEventListener("click", function (event) {
        var removeBtn = event.target.closest("[data-remove-quote]");
        if (!removeBtn) {
          return;
        }
        toggleQuoteRow(removeBtn.getAttribute("data-remove-quote"));
      });
    }

    if (estimateClearBtn) {
      estimateClearBtn.addEventListener("click", function () {
        quotedIds = [];
        updateQuoteAndFooter();
      });
    }

    // Tier cards "Show in Table" quick-jump buttons
    document.addEventListener("click", function (event) {
      var tierBtn = event.target.closest(".js-tier-filter-btn");
      if (!tierBtn) {
        return;
      }
      var tierQuery = tierBtn.getAttribute("data-tier-query") || "";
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
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", resetPricingFilters);
    }
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", resetPricingFilters);
    }
  }
})();
