/*
 * File: js/interactive.js
 * Team Member: Eyad Bushnaq - 446001832 (Member 4)
 * Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
 *
 * Modules:
 *   1. initGallery() — Category filter with counts, price/featured sorting,
 *      split accessible lightbox modal with clickable thumbnail strip,
 *      keyboard controls (Escape, ArrowLeft, ArrowRight, Home, End),
 *      dynamic Tab / Shift+Tab focus trap, touch swipe support on mobile,
 *      and exact focus restoration on close.
 *   2. initFaq() — Flat WAI-ARIA accordion with keyboard header navigation
 *      (ArrowDown, ArrowUp, Home, End), Expand All / Collapse All buttons,
 *      topic filtering, popular-search quick chips, multi-word synonym search,
 *      and inline defensive validation (zero browser alert pop-ups).
 *
 * Integration & Safety:
 *   - Wrapped in an IIFE with "use strict" (zero global namespace pollution).
 *   - Uses event delegation via addEventListener (zero inline event attributes).
 *   - Updates DOM exclusively through textContent and document.createElement()
 *     to prevent HTML injection / XSS vulnerabilities.
 *   - Each module returns early if its container element is absent, so linking
 *     this script on all 10 pages produces zero console errors.
 */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    initGallery();
    initFaq();
  });

  function padTwo(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function getFocusableElements(container) {
    var selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';
    return Array.prototype.slice.call(container.querySelectorAll(selector)).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  /* ========================================================================
   * MODULE 1: Gallery Filter, Sort & Accessible Lightbox Modal
   * ======================================================================== */
  function initGallery() {
    var grid = document.getElementById("gallery-grid");
    var lightbox = document.getElementById("lightbox");
    if (!grid || !lightbox) {
      return;
    }

    var filterBar = document.querySelector('[data-filter-group="gallery"]');
    var sortSelect = document.getElementById("gallery-sort");
    var statusEl = document.getElementById("gallery-status");
    var dialogEl = lightbox.querySelector(".lightbox-dialog");
    var mediaStage = lightbox.querySelector(".lightbox-media");

    var lbImg = document.getElementById("lightbox-img");
    var lbTitle = document.getElementById("lightbox-title");
    var lbCategory = document.getElementById("lightbox-category");
    var lbCounter = document.getElementById("lightbox-counter");
    var lbPrice = document.getElementById("lightbox-price");
    var lbAcoustics = document.getElementById("lightbox-acoustics");
    var lbDesc = document.getElementById("lightbox-desc");
    var lbSpecs = document.getElementById("lightbox-specs");
    var lbThumbs = document.getElementById("lightbox-thumbs");
    var lbCta = document.getElementById("lightbox-cta");
    var closeBtn = document.getElementById("lightbox-close");
    var prevBtn = document.getElementById("lightbox-prev");
    var nextBtn = document.getElementById("lightbox-next");

    var allCards = Array.prototype.slice.call(grid.querySelectorAll(".gallery-card"));
    var activeCategory = "all";
    var activeLabel = "All Builds";
    var visibleCards = allCards.slice();
    var currentIndex = 0;
    var lastTrigger = null;
    var touchStartX = null;

    function updateStatus() {
      if (!statusEl) {
        return;
      }
      var count = visibleCards.length;
      var noun = count === 1 ? "build" : "builds";
      var sortText = sortSelect ? sortSelect.options[sortSelect.selectedIndex].text : "Featured";
      statusEl.textContent =
        "Showing " + count + " of " + allCards.length + " " + noun +
        " — " + activeLabel + " (" + sortText + ")";
    }

    function applyFilterAndSort() {
      var mode = sortSelect ? sortSelect.value : "featured";
      var ordered = allCards.slice().sort(function (a, b) {
        if (mode === "price-asc") {
          return Number(a.getAttribute("data-price-num")) - Number(b.getAttribute("data-price-num"));
        }
        if (mode === "price-desc") {
          return Number(b.getAttribute("data-price-num")) - Number(a.getAttribute("data-price-num"));
        }
        return Number(a.getAttribute("data-order")) - Number(b.getAttribute("data-order"));
      });

      visibleCards = [];
      ordered.forEach(function (card) {
        grid.appendChild(card);
        var match = activeCategory === "all" || card.getAttribute("data-category") === activeCategory;
        card.hidden = !match;
        if (match) {
          visibleCards.push(card);
        }
      });

      updateStatus();
    }

    function buildThumbnails() {
      if (!lbThumbs) {
        return;
      }
      while (lbThumbs.firstChild) {
        lbThumbs.removeChild(lbThumbs.firstChild);
      }

      visibleCards.forEach(function (card, idx) {
        var cardImg = card.querySelector("img");
        var title = card.getAttribute("data-title") || "Build " + (idx + 1);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lightbox-thumb-btn";
        btn.setAttribute("data-thumb-index", String(idx));
        btn.setAttribute("aria-label", "Preview " + title + " (" + (idx + 1) + " of " + visibleCards.length + ")");

        var thumbImg = document.createElement("img");
        thumbImg.setAttribute("src", cardImg.getAttribute("src"));
        thumbImg.setAttribute("alt", "");
        thumbImg.setAttribute("width", "1200");
        thumbImg.setAttribute("height", "800");

        btn.appendChild(thumbImg);
        lbThumbs.appendChild(btn);
      });
    }

    function renderLightbox(index) {
      if (visibleCards.length === 0) {
        return;
      }
      currentIndex = (index + visibleCards.length) % visibleCards.length;
      var card = visibleCards[currentIndex];
      var cardImg = card.querySelector("img");

      var title = card.getAttribute("data-title") || "PC Build";
      var categoryLabel = card.getAttribute("data-category-label") || "Showcase";
      var price = card.getAttribute("data-price") || "";
      var acoustics = card.getAttribute("data-acoustics") || "Stress Tested";
      var description = card.getAttribute("data-description") || "";
      var rawSpecs = card.getAttribute("data-specs") || "";

      lbImg.setAttribute("src", cardImg.getAttribute("src"));
      lbImg.setAttribute("alt", cardImg.getAttribute("alt"));
      lbTitle.textContent = title;
      lbCategory.textContent = categoryLabel;
      lbCounter.textContent = padTwo(currentIndex + 1) + " / " + padTwo(visibleCards.length);
      lbPrice.textContent = price;
      lbAcoustics.textContent = acoustics;
      lbDesc.textContent = description;

      if (lbCta) {
        lbCta.setAttribute("href", "booking.html?build=" + encodeURIComponent(title));
      }

      // Rebuild structured key-value spec list safely without HTML strings
      while (lbSpecs.firstChild) {
        lbSpecs.removeChild(lbSpecs.firstChild);
      }
      rawSpecs.split("|").forEach(function (entry) {
        var colonPos = entry.indexOf(":");
        if (colonPos === -1) {
          return;
        }
        var labelText = entry.slice(0, colonPos).trim();
        var valueText = entry.slice(colonPos + 1).trim();
        if (!labelText || !valueText) {
          return;
        }
        var row = document.createElement("div");
        row.className = "spec-row";
        var dt = document.createElement("dt");
        dt.textContent = labelText;
        var dd = document.createElement("dd");
        dd.textContent = valueText;
        row.appendChild(dt);
        row.appendChild(dd);
        lbSpecs.appendChild(row);
      });

      // Sync active thumbnail highlight
      if (lbThumbs) {
        var thumbs = lbThumbs.querySelectorAll(".lightbox-thumb-btn");
        thumbs.forEach(function (btn, idx) {
          var isCurrent = idx === currentIndex;
          btn.classList.toggle("is-current", isCurrent);
          if (isCurrent) {
            btn.setAttribute("aria-current", "true");
          } else {
            btn.removeAttribute("aria-current");
          }
        });
      }

      var single = visibleCards.length <= 1;
      prevBtn.disabled = single;
      nextBtn.disabled = single;
    }

    function openLightbox(card, triggerEl) {
      var idx = visibleCards.indexOf(card);
      if (idx === -1) {
        return;
      }
      lastTrigger = triggerEl;
      buildThumbnails();
      renderLightbox(idx);
      lightbox.hidden = false;
      document.body.classList.add("modal-open");
      closeBtn.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) {
        return;
      }
      lightbox.hidden = true;
      document.body.classList.remove("modal-open");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    }

    if (filterBar) {
      filterBar.addEventListener("click", function (event) {
        var btn = event.target.closest(".filter-btn");
        if (!btn) {
          return;
        }
        filterBar.querySelectorAll(".filter-btn").forEach(function (other) {
          var active = other === btn;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", active ? "true" : "false");
        });
        activeCategory = btn.getAttribute("data-filter");
        activeLabel = btn.getAttribute("data-label") || btn.textContent.trim();
        applyFilterAndSort();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", applyFilterAndSort);
    }

    // Single delegated listener handles both the image trigger and "Inspect Build" button
    grid.addEventListener("click", function (event) {
      var trigger = event.target.closest(".gallery-trigger, .card-inspect-btn");
      if (!trigger) {
        return;
      }
      var card = trigger.closest(".gallery-card");
      if (card) {
        openLightbox(card, trigger);
      }
    });

    if (lbThumbs) {
      lbThumbs.addEventListener("click", function (event) {
        var btn = event.target.closest(".lightbox-thumb-btn");
        if (!btn) {
          return;
        }
        renderLightbox(Number(btn.getAttribute("data-thumb-index")));
      });
    }

    closeBtn.addEventListener("click", closeLightbox);
    prevBtn.addEventListener("click", function () {
      renderLightbox(currentIndex - 1);
    });
    nextBtn.addEventListener("click", function () {
      renderLightbox(currentIndex + 1);
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    // Mobile horizontal swipe gestures inside preview stage
    if (mediaStage) {
      mediaStage.addEventListener("touchstart", function (event) {
        if (event.touches && event.touches.length === 1) {
          touchStartX = event.touches[0].clientX;
        }
      }, { passive: true });

      mediaStage.addEventListener("touchend", function (event) {
        if (touchStartX === null || !event.changedTouches || event.changedTouches.length !== 1) {
          return;
        }
        var deltaX = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(deltaX) >= 45) {
          renderLightbox(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      }, { passive: true });
    }

    // Keyboard shortcuts + dynamic focus trapping inside the modal dialog
    document.addEventListener("keydown", function (event) {
      if (lightbox.hidden) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        renderLightbox(currentIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        renderLightbox(currentIndex - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        renderLightbox(0);
      } else if (event.key === "End") {
        event.preventDefault();
        renderLightbox(visibleCards.length - 1);
      } else if (event.key === "Tab" && dialogEl) {
        var focusables = getFocusableElements(dialogEl);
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
  }

  /* ========================================================================
   * MODULE 2: FAQ Accordion, Topic Filter, Chips & Multi-Term Safe Search
   * ======================================================================== */
  function initFaq() {
    var faqList = document.getElementById("faq-list");
    if (!faqList) {
      return;
    }

    var filterBar = document.querySelector('[data-filter-group="faq"]');
    var suggestionsBar = document.getElementById("faq-suggestions");
    var searchForm = document.getElementById("faq-search-form");
    var searchInput = document.getElementById("faq-search");
    var searchError = document.getElementById("faq-search-error");
    var clearBtn = document.getElementById("faq-clear");
    var emptyResetBtn = document.getElementById("faq-empty-reset");
    var expandAllBtn = document.getElementById("faq-expand-all");
    var collapseAllBtn = document.getElementById("faq-collapse-all");
    var statusEl = document.getElementById("faq-status");
    var emptyState = document.getElementById("faq-empty");
    var emptyQueryEl = document.getElementById("faq-empty-query");

    var items = Array.prototype.slice.call(faqList.querySelectorAll(".accordion-item"));
    var activeCategory = "all";
    var MAX_LEN = 80;

    function setActiveCategoryButton(cat) {
      activeCategory = cat;
      if (!filterBar) {
        return;
      }
      filterBar.querySelectorAll(".filter-btn").forEach(function (btn) {
        var active = btn.getAttribute("data-filter") === cat;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    function setExpanded(item, expand) {
      var trigger = item.querySelector(".accordion-trigger");
      var panel = document.getElementById(trigger.getAttribute("aria-controls"));
      if (!panel) {
        return;
      }
      trigger.setAttribute("aria-expanded", expand ? "true" : "false");
      panel.hidden = !expand;
      item.classList.toggle("is-open", expand);
    }

    function showError(msg) {
      if (!searchError || !searchInput) {
        return;
      }
      searchError.textContent = msg;
      searchError.hidden = false;
      searchInput.setAttribute("aria-invalid", "true");
    }

    function clearError() {
      if (!searchError || !searchInput) {
        return;
      }
      searchError.textContent = "";
      searchError.hidden = true;
      searchInput.removeAttribute("aria-invalid");
    }

    function validateQuery(raw) {
      if (raw.length > MAX_LEN) {
        return "Search query is too long. Please keep it within 80 characters.";
      }
      if (/[<>]/.test(raw)) {
        return "Angle brackets (< and >) are not allowed in the search field.";
      }
      return "";
    }

    function filterFaqs() {
      var raw = searchInput ? searchInput.value.trim() : "";
      var err = validateQuery(raw);
      if (err) {
        showError(err);
        return false;
      }
      clearError();

      var tokens = raw ? raw.toLowerCase().split(/\s+/) : [];
      var visibleCount = 0;

      items.forEach(function (item) {
        var catMatch = activeCategory === "all" || item.getAttribute("data-category") === activeCategory;
        var haystack = (item.textContent + " " + (item.getAttribute("data-keywords") || "")).toLowerCase();
        var textMatch = tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });

        var show = catMatch && textMatch;
        item.hidden = !show;
        if (show) {
          visibleCount += 1;
        }
      });

      if (statusEl) {
        var noun = visibleCount === 1 ? "question" : "questions";
        statusEl.textContent = "Showing " + visibleCount + " of " + items.length + " " + noun;
      }

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
        if (emptyQueryEl) {
          emptyQueryEl.textContent = raw ? ' for "' + raw + '"' : " in this topic";
        }
      }
      return true;
    }

    function resetAll() {
      if (searchInput) {
        searchInput.value = "";
      }
      setActiveCategoryButton("all");
      clearError();
      filterFaqs();
      if (searchInput) {
        searchInput.focus();
      }
    }

    faqList.addEventListener("click", function (event) {
      var trigger = event.target.closest(".accordion-trigger");
      if (!trigger) {
        return;
      }
      var item = trigger.closest(".accordion-item");
      setExpanded(item, trigger.getAttribute("aria-expanded") !== "true");
    });

    // WAI-ARIA Accordion keyboard navigation
    faqList.addEventListener("keydown", function (event) {
      var trigger = event.target.closest(".accordion-trigger");
      if (!trigger) {
        return;
      }
      var visibleTriggers = items
        .filter(function (item) {
          return !item.hidden;
        })
        .map(function (item) {
          return item.querySelector(".accordion-trigger");
        });

      var idx = visibleTriggers.indexOf(trigger);
      if (idx === -1) {
        return;
      }

      var nextIdx = null;
      if (event.key === "ArrowDown") {
        nextIdx = (idx + 1) % visibleTriggers.length;
      } else if (event.key === "ArrowUp") {
        nextIdx = (idx - 1 + visibleTriggers.length) % visibleTriggers.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = visibleTriggers.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        visibleTriggers[nextIdx].focus();
      }
    });

    if (filterBar) {
      filterBar.addEventListener("click", function (event) {
        var btn = event.target.closest(".filter-btn");
        if (!btn) {
          return;
        }
        setActiveCategoryButton(btn.getAttribute("data-filter"));
        filterFaqs();
      });
    }

    if (suggestionsBar && searchInput) {
      suggestionsBar.addEventListener("click", function (event) {
        var chip = event.target.closest(".chip-btn");
        if (!chip) {
          return;
        }
        searchInput.value = chip.getAttribute("data-query") || chip.textContent.trim();
        setActiveCategoryButton("all");
        filterFaqs();
        searchInput.focus();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", filterFaqs);
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (searchInput && !searchInput.value.trim()) {
          showError("Enter a keyword to search the questions.");
          searchInput.focus();
          return;
        }
        if (!filterFaqs() && searchInput) {
          searchInput.focus();
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", resetAll);
    }
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener("click", resetAll);
    }

    if (expandAllBtn) {
      expandAllBtn.addEventListener("click", function () {
        items.forEach(function (item) {
          if (!item.hidden) {
            setExpanded(item, true);
          }
        });
        if (statusEl) {
          statusEl.textContent = "All visible FAQ answers expanded";
        }
      });
    }

    if (collapseAllBtn) {
      collapseAllBtn.addEventListener("click", function () {
        items.forEach(function (item) {
          if (!item.hidden) {
            setExpanded(item, false);
          }
        });
        if (statusEl) {
          statusEl.textContent = "All visible FAQ answers collapsed";
        }
      });
    }
  }
})();
