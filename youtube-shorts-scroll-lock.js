// ==UserScript==
// @name         YouTube Shorts Scroll Lock
// @namespace    https://youtube.com/
// @version      1.0
// @description  locks scroll in YouTube Shorts.
// @author       chadol27
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  "use strict";

  if (window.__youtubeShortsScrollLockInstalled) {
    return;
  }

  window.__youtubeShortsScrollLockInstalled = true;

  const STYLE_ID = "shorts-scroll-lock-style";
  const OVERLAY_ID = "shorts-scroll-lock-overlay";
  const LOCK_CLASS = "shorts-scroll-lock";

  const isShortsPage = () => {
    return location.pathname.startsWith("/shorts/");
  };

  function blockEvent(e) {
    if (!isShortsPage()) return;

    // Allow Ctrl + wheel zoom
    if (e.ctrlKey) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  function blockKey(e) {
    if (!isShortsPage()) return;

    const blockedKeys = [
      "ArrowUp",
      "ArrowDown",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ];

    if (blockedKeys.includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html.${LOCK_CLASS},
      body.${LOCK_CLASS} {
        overflow: hidden !important;
        overscroll-behavior: none !important;
      }

      html.${LOCK_CLASS} div.navigation-container {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      a.yt-simple-endpoint[href="/shorts/"] {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      #${OVERLAY_ID} {
        display: none;
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 2147483647;
        padding: 32px 32px;
        border-radius: 8px;
        background: rgba(230, 33, 23, 0.5);
        color: rgba(255, 255, 255, 0.75);
        font-size: 12px;
        font-weight: 600;
        line-height: 1.35;
        letter-spacing: 0.2px;
        text-align: center;
        white-space: pre-line;
        font-family: Arial, sans-serif;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
      }

      html.${LOCK_CLASS} #${OVERLAY_ID} {
        display: block !important;
      }
    `;

    document.documentElement.appendChild(style);
  }

  function ensureOverlay() {
    if (!document.body) return;
    if (document.getElementById(OVERLAY_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.append(
      document.createTextNode("Shorts Lock ON"),
      document.createElement("br"),
      document.createTextNode("click to go back"),
    );
    overlay.title = "Click to go back";

    overlay.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      history.back();
    });

    document.body.appendChild(overlay);
  }

  function applyLock() {
    injectStyle();
    ensureOverlay();

    document.documentElement.classList.add(LOCK_CLASS);

    if (document.body) {
      document.body.classList.add(LOCK_CLASS);
    }
  }

  function removeLock() {
    document.documentElement.classList.remove(LOCK_CLASS);

    if (document.body) {
      document.body.classList.remove(LOCK_CLASS);
    }
  }

  function updateLockState() {
    injectStyle();

    if (isShortsPage()) {
      applyLock();
    } else {
      removeLock();
    }
  }

  window.addEventListener("wheel", blockEvent, {
    passive: false,
    capture: true,
  });

  window.addEventListener("touchmove", blockEvent, {
    passive: false,
    capture: true,
  });

  window.addEventListener("keydown", blockKey, {
    passive: false,
    capture: true,
  });

  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    const result = originalPushState.apply(this, args);
    queueMicrotask(updateLockState);
    return result;
  };

  history.replaceState = function (...args) {
    const result = originalReplaceState.apply(this, args);
    queueMicrotask(updateLockState);
    return result;
  };

  window.addEventListener("popstate", updateLockState);

  const observer = new MutationObserver(updateLockState);

  function startObserver() {
    updateLockState();

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", startObserver, {
      once: true,
    });
  } else {
    startObserver();
  }

  setInterval(updateLockState, 1000);
})();
