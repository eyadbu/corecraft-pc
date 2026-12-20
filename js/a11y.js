/*
  File: js/a11y.js
  Team Member: Aide Nasser Alrefai - 446000786 (Member 5)
  Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
  Description: Applies and saves the light mode and text size preferences across pages.
*/
// Each preference works even if the browser blocks storage.
(function () {
  "use strict";
  const root = document.documentElement;

  function setupToggle(id, attribute, activeValue, defaultValue) {
    const button = document.getElementById(id);
    if (!button) return;
    const key = "corecraft-" + id;

    function apply(enabled) {
      root.setAttribute(attribute, enabled ? activeValue : defaultValue);
      button.setAttribute("aria-pressed", String(enabled));
    }

    let saved = false;
    try {
      saved = localStorage.getItem(key) === "true";
    } catch {
      // Start with the default appearance.
    }
    apply(saved);

    button.addEventListener("click", function () {
      const enabled = button.getAttribute("aria-pressed") !== "true";
      apply(enabled);
      try {
        localStorage.setItem(key, String(enabled));
      } catch {
        // The change still applies to the open page.
      }
    });
  }

  setupToggle("light-mode", "data-theme", "light", "dark");
  setupToggle("large-text", "data-size", "large", "normal");
})();
