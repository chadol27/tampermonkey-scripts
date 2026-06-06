// ==UserScript==
// @name         Coupang Search Hide Sponsored Products
// @namespace    https://www.coupang.com/
// @version      1.0
// @description  Hide sponsored product cards on Coupang search result pages.
// @author       chadol27
// @match        https://www.coupang.com/np/search*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  const HIDE_CLASS = "tm-coupang-hidden-sponsored-product";
  const STYLE_ID = "tm-coupang-hide-sponsored-style";

  const AD_LINK_SELECTOR = [
    'a[href*="sourceType=srp_product_ads"]',
    'a[href*="sourceType=srp_ads"]',
    'a[href*="isSponsored=true"]'
  ].join(",");

  function isTargetPage() {
    return location.hostname === "www.coupang.com" && location.pathname === "/np/search";
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .${HIDE_CLASS} {
        display: none !important;
      }
    `;
    document.documentElement.appendChild(style);
  }

  function findProductCard(element) {
    let node = element;

    for (let depth = 0; node && node !== document.body && depth < 10; depth++) {
      const productLinks = node.querySelectorAll?.('a[href*="/vp/products/"]') ?? [];
      const rect = node.getBoundingClientRect?.();

      if (
        productLinks.length >= 1 &&
        productLinks.length <= 4 &&
        rect &&
        rect.height >= 60 &&
        rect.height <= 1200
      ) {
        return node;
      }

      node = node.parentElement;
    }

    return element.closest(
      [
        'li',
        'div[class*="ProductUnit"]',
        'div[class*="product"]',
        'div[class*="Product"]',
        '[data-testid*="product"]',
        '[data-item-id]'
      ].join(",")
    );
  }

  function hideSponsoredProducts(root = document) {
    if (!isTargetPage()) return;

    injectStyle();

    const adLinks = root.querySelectorAll?.(AD_LINK_SELECTOR) ?? [];

    for (const link of adLinks) {
      const card = findProductCard(link);

      if (!card || card === document.body || card === document.documentElement) continue;

      card.classList.add(HIDE_CLASS);
    }
  }

  function debounce(callback, delay = 150) {
    let timer = null;

    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => callback(...args), delay);
    };
  }

  const debouncedHide = debounce(() => hideSponsoredProducts(document), 150);

  hideSponsoredProducts(document);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          hideSponsoredProducts(node);
        }
      }
    }

    debouncedHide();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  window.addEventListener("popstate", debouncedHide);
  window.addEventListener("hashchange", debouncedHide);
})();
