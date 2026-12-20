(function initGuapMd3() {
  "use strict";

  var STORAGE_KEY = "guap-color-scheme";
  var metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  var metaThemeColor = document.querySelector('meta[name="theme-color"]');
  var darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function systemScheme() {
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }

  function readStoredScheme() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      return val === "light" || val === "dark" ? val : null;
    } catch (_err) {
      return null;
    }
  }

  function writeStoredScheme(scheme) {
    try {
      if (scheme === "light" || scheme === "dark") {
        localStorage.setItem(STORAGE_KEY, scheme);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_err) {
      /* Storage disabled; apply scheme for current document only */
    }
  }

  function renderedScheme() {
    return readStoredScheme() || systemScheme();
  }

  function syncThemeMeta(override) {
    var effective = override === "light" || override === "dark" ? override : systemScheme();
    if (metaColorScheme) {
      metaColorScheme.setAttribute("content", override || "light dark");
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", effective === "dark" ? "#111318" : "#F8F9FA");
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var target = effective === "dark" ? "light" : "dark";
      btn.setAttribute("aria-label", "Switch to " + target + " theme");
      btn.setAttribute("title", "Switch to " + target + " theme");
      // The label names the action ("Switch to ..."), so no aria-pressed: a toggle state on top of
      // a changing label gives screen readers a contradictory announcement.
      btn.removeAttribute("aria-pressed");
    });
  }

  function toggleScheme() {
    var target = renderedScheme() === "dark" ? "light" : "dark";
    var nextStored = target === systemScheme() ? null : target;
    writeStoredScheme(nextStored);
    syncThemeMeta(nextStored);
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", toggleScheme);
  });

  if (darkQuery) {
    var onSystemChange = function () {
      syncThemeMeta(readStoredScheme());
    };
    if (typeof darkQuery.addEventListener === "function") {
      darkQuery.addEventListener("change", onSystemChange);
    }
  }

  window.addEventListener("storage", function (ev) {
    if (ev.key === STORAGE_KEY) {
      syncThemeMeta(ev.newValue === "light" || ev.newValue === "dark" ? ev.newValue : null);
    }
  });

  syncThemeMeta(readStoredScheme());

  if (window.location.protocol === "file:") {
    document.querySelectorAll("[data-local-href]").forEach(function (el) {
      var localTarget = el.getAttribute("data-local-href");
      if (localTarget) el.setAttribute("href", localTarget);
    });
    document.querySelectorAll("[data-local-src]").forEach(function (el) {
      var localSrc = el.getAttribute("data-local-src");
      if (localSrc) el.setAttribute("src", localSrc);
    });
  }
})();
