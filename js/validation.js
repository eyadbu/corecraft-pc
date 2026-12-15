/*
 * Team Member: Abdullah Al-Subhi - 446007038 (Member 3)
 * Course: CS3810: Web Development - Lab 8 (Course Project: CoreCraft PC)
 * Accessible client-side validation and demo-only submission for both forms.
 * Safely imports booking selections and quote details from URL parameters.
 */
(function () {
  "use strict";

  // Each rule returns an error message, or an empty string for valid input.
  function validateField(field) {
    var value = field.value.trim();
    if (field.validity.badInput) return "Enter a valid number.";
    if (!value) return field.required ? "This field is required." : "";
    if (field.maxLength >= 0 && value.length > field.maxLength) {
      return "Use no more than " + field.maxLength + " characters.";
    }
    if (field.minLength >= 0 && value.length < field.minLength) {
      return "Enter at least " + field.minLength + " characters.";
    }
    if (field.name.endsWith("-name")) {
      // Support names in Arabic and other languages, including marks and spaces.
      if (!/^\p{L}[\p{L}\p{M} .’'\-]*$/u.test(value) || !/\p{L}.*\p{L}/u.test(value)) {
        return "Enter a name using letters, spaces, or standard name punctuation.";
      }
    }
    if (field.type === "email" && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      return "Enter a valid email address, such as name@example.com.";
    }
    if (field.type === "tel") {
      var phone = value.replace(/[\s()-]/g, "");
      if (!/^(05\d{8}|\+9665\d{8}|009665\d{8})$/.test(phone)) {
        return "Enter a Saudi mobile number, such as 05XXXXXXXX or +9665XXXXXXXX.";
      }
    }
    if (field.type === "number") {
      var number = field.valueAsNumber;
      if (!Number.isFinite(number) || !Number.isInteger(number) || number < 1000 || number > 100000) {
        return "Enter a whole budget between 1,000 and 100,000 SAR.";
      }
    }
    if (field.tagName === "SELECT" && !Array.from(field.options).some(function (option) {
      return option.value === value && !option.disabled;
    })) return "Choose an available option.";
    // This demo accepts plain text, not markup. Never render submitted text as HTML.
    if (/[<>]/.test(value)) return "Use plain text without angle brackets (< or >).";
    return "";
  }

  function showFieldResult(field) {
    var error = document.getElementById(field.id + "-error");
    var message = validateField(field);
    error.textContent = message;
    error.hidden = !message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    return !message;
  }

  function setUpForm(form) {
    var fields = Array.from(form.querySelectorAll("input, select, textarea"));
    var status = document.getElementById(form.id.replace("-form", "-status"));
    var submit = form.querySelector('button[type="submit"]');
    var attempted = false;

    function setStatus(message, className) {
      status.className = "form-status" + (className ? " " + className : "");
      status.textContent = message;
    }

    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        if (attempted || field.value.trim()) showFieldResult(field);
      });
      field.addEventListener("input", function () {
        if (attempted || field.hasAttribute("aria-invalid")) showFieldResult(field);
        if (status.classList.contains("is-success")) setStatus("", "");
      });
      field.addEventListener("change", function () {
        if (attempted || field.hasAttribute("aria-invalid")) showFieldResult(field);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault(); // No backend: never transmit or persist personal details.
      attempted = true;
      var firstInvalid = null;
      var count = 0;
      fields.forEach(function (field) {
        if (!showFieldResult(field)) {
          if (!firstInvalid) firstInvalid = field;
          count += 1;
        }
      });
      if (firstInvalid) {
        setStatus("Please correct " + count + (count === 1 ? " field." : " fields."), "is-error");
        firstInvalid.focus();
        return;
      }
      setStatus("Validation successful. This is a demo: no information was sent or stored.", "is-success");
      // Keep values visible for review. No storage, network requests, or HTML injection.
      attempted = false;
    });
    submit.disabled = false;
  }

  function prefillBooking() {
    var field = document.getElementById("booking-build");
    if (!field) return;
    var params = new URLSearchParams(window.location.search);
    var selection = (params.get("build") || params.get("items") || "").trim();
    if (selection && !/[<>]/.test(selection)) {
      if (selection.length > field.maxLength) {
        // Keep the ellipsis within maxlength without splitting a surrogate pair.
        selection = selection.slice(0, field.maxLength - 3).replace(/[\uD800-\uDBFF]$/, "").trimEnd() + "...";
      }
      field.value = selection;
    }
    var ref = params.get("ref") || "";
    var total = params.get("total") || "";
    var details = [];
    if (/^CC-QTE-\d{4}$/.test(ref)) details.push("Reference: " + ref);
    if (/^\d{1,9}$/.test(total) && Number(total) > 0) {
      details.push("Estimated total: SAR " + Number(total).toLocaleString("en-SA"));
    }
    if (details.length) {
      document.getElementById("booking-quote-details").textContent = details.join(" · ");
      document.getElementById("booking-quote").hidden = false;
    }
  }

  prefillBooking();
  document.querySelectorAll(".core-form").forEach(setUpForm);
}());
