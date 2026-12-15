/*
  File: js/nav.js
  Team Member: Basil - 446001842 (Member 1)
  Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
  Description:
    1) Responsive mobile menu: injects an accessible "Menu" toggle button
       (aria-expanded / aria-controls) into the header and opens/closes the
       nav list with click, Escape key, and outside clicks.
    2) Active-link helper: marks the current page's nav link with
       aria-current="page" (bronze highlight) based on the URL.
    No inline handlers, no innerHTML; exits safely if the header is absent.
*/
(function () {
  "use strict";

  function init() {
    var nav = document.querySelector(".site-header nav");
    var list = nav ? nav.querySelector(".nav-list") : null;
    if (!nav || !list) {
      return; // page has no shared header: exit with 0 console errors
    }

    markCurrentPage(list);
    buildMobileToggle(nav, list);
  }

  // ----- Active-link helper -----
  function markCurrentPage(list) {
    var path = window.location.pathname;
    var current = path.substring(path.lastIndexOf("/") + 1) || "index.html";
    var links = list.querySelectorAll("a");

    links.forEach(function (link) {
      var href = link.getAttribute("href");
      if (href === current) {
        link.setAttribute("aria-current", "page");
      } else if (link.getAttribute("aria-current") === "page") {
        link.removeAttribute("aria-current");
      }
    });
  }

  // ----- Mobile menu toggle -----
  function buildMobileToggle(nav, list) {
    if (!list.id) {
      list.id = "primary-nav-list";
    }

    var button = document.createElement("button");
    button.type = "button";
    button.className = "nav-toggle";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", list.id);

    var icon = document.createElement("span");
    icon.className = "nav-toggle-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "☰";

    var label = document.createElement("span");
    label.textContent = "Menu";

    button.appendChild(icon);
    button.appendChild(label);
    nav.insertBefore(button, list);
    document.documentElement.classList.add("js-nav");

    function setOpen(open) {
      list.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", open ? "true" : "false");
      icon.textContent = open ? "✕" : "☰";
      label.textContent = open ? "Close" : "Menu";
    }

    button.addEventListener("click", function () {
      setOpen(button.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && list.classList.contains("is-open")) {
        setOpen(false);
        button.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (list.classList.contains("is-open") && !nav.contains(event.target)) {
        setOpen(false);
      }
    });

    // Reset when resizing back to desktop width
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && list.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
