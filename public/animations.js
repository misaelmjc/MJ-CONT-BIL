(function() {
  'use strict';

  // Detect reduced motion preference
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) return;

  // Apply animation to elements
  function animateElements() {
    // Cards and panels - slide up with stagger
    const cards = document.querySelectorAll('.card, .panel, .content-card, [class*="card"]');
    cards.forEach((el, index) => {
      if (!el.classList.contains('anim-slide-up')) {
        el.classList.add('anim-slide-up');
        el.classList.add(`delay-${Math.min(index + 1, 8)}`);
      }
    });

    // Tables and lists - slide right with stagger
    const tables = document.querySelectorAll('table, .table, .list-group');
    tables.forEach((el, index) => {
      if (!el.classList.contains('anim-slide-right')) {
        el.classList.add('anim-slide-right');
        el.classList.add(`delay-${Math.min(index + 1, 8)}`);
      }
    });

    // Main content sections
    const sections = document.querySelectorAll('.content-section, .tab-content, .main-content');
    sections.forEach((el, index) => {
      if (!el.classList.contains('anim-fade')) {
        el.classList.add('anim-fade');
        el.classList.add(`delay-${Math.min(index + 1, 3)}`);
      }
    });

    // Header elements
    const headers = document.querySelectorAll('.page-header, .section-header, h1, h2');
    headers.forEach((el, index) => {
      if (!el.classList.contains('anim-slide-up')) {
        el.classList.add('anim-slide-up');
        el.classList.add('delay-1');
      }
    });
  }

  // Re-apply on route changes (for SPAs)
  function observeMutations() {
    const observer = new MutationObserver((mutations) => {
      let shouldAnimate = false;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          shouldAnimate = true;
        }
      });
      if (shouldAnimate) {
        setTimeout(animateElements, 50);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Initialize
  function init() {
    // Initial animation
    document.body.classList.add('page-transition');
    
    // Animate existing elements
    setTimeout(animateElements, 100);
    
    // Watch for dynamic content
    observeMutations();
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();