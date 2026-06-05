document.addEventListener('DOMContentLoaded', () => {

  // --- 1. Entrada de Páginas & Stagger Containers ---
  const mainContentObserver = new MutationObserver((mutations) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    mutations.forEach(mutation => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          
          // Toast Notifications Logic
          if (node.className && typeof node.className === 'string' && (node.className.toLowerCase().includes('toast') || node.className.toLowerCase().includes('notification') || node.classList.contains('fixed'))) {
             // If it looks like a toast in the corner
             const rect = node.getBoundingClientRect();
             if (rect.right > window.innerWidth / 2 || node.style.right) {
                node.classList.add('mj-toast-enter');
             }
          }

          // Page and Stagger logic
          if (node.parentElement && node.parentElement.tagName === 'MAIN' || (node.parentElement && node.parentElement.classList.contains('flex-1') && node.parentElement.tagName === 'DIV')) {
             node.classList.add('mj-page-enter');
             
             const cards = node.querySelectorAll('.bg-white, .dark\\:bg-slate-800');
             Array.from(cards).forEach((card, index) => {
               if (!card.classList.contains('mj-stagger-enter') && !card.closest('header') && !card.closest('aside')) {
                 card.classList.add('mj-stagger-enter');
                 card.style.animationDelay = `${index * 60}ms`;
               }
             });
          }
        }
      });
    });
  });

  const attachObserver = () => {
    const mainArea = document.querySelector('main .flex-1');
    if (mainArea) {
      mainContentObserver.observe(document.body, { childList: true, subtree: true });
    } else {
      setTimeout(attachObserver, 500);
    }
  };
  attachObserver();

  // --- 2. Tooltip na Sidebar ---
  const tooltip = document.createElement('div');
  tooltip.className = 'mj-sidebar-tooltip';
  document.body.appendChild(tooltip);

  document.addEventListener('mouseover', (e) => {
    const button = e.target.closest('aside nav > div > button');
    const aside = document.querySelector('aside');
    if (button && aside && !aside.classList.contains('md:w-64')) {
      const rect = button.getBoundingClientRect();
      const title = button.getAttribute('title') || 
                    (button.querySelector('span:not(.opacity-0)') ? button.querySelector('span:not(.opacity-0)').textContent : null) || 
                    button.textContent.trim();
      
      let cleanTitle = title ? title.replace(/^.*?(\n|\r)/, "").trim() : '';
      if(cleanTitle) {
         tooltip.textContent = cleanTitle;
         tooltip.style.top = `${rect.top + (rect.height / 2) - 14}px`;
         tooltip.classList.add('show');
      }
    } else {
      tooltip.classList.remove('show');
    }
  });

  document.addEventListener('mouseout', (e) => {
    const button = e.target.closest('aside nav > div > button');
    if (button) {
      tooltip.classList.remove('show');
    }
  });

  // --- 5. Theme Toggle Rotation ---
  document.addEventListener('click', (e) => {
    const themeBtn = e.target.closest('header button[title="Alternar Tema (Claro/Escuro)"]');
    if (themeBtn) {
      const svg = themeBtn.querySelector('svg');
      if(svg) {
        svg.classList.remove('mj-theme-icon-rotate');
        void svg.offsetWidth;
        svg.classList.add('mj-theme-icon-rotate');
      }
    }
  });
  
  // --- Loading Spinner Replacement ---
  const spinnerObserver = new MutationObserver((mutations) => {
     document.querySelectorAll('.animate-spin:not(.spinner-gold)').forEach(spin => {
        if (!spin.classList.contains('lucide') && spin.tagName !== 'svg') {
            spin.classList.add('spinner-gold');
            spin.style.borderWidth = '3px';
        }
     });
  });
  spinnerObserver.observe(document.body, { childList: true, subtree: true });

});

// --- Funções Globais (API de UI) ---
window.showToast = function(type, message) {
  let container = document.getElementById('mj-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'mj-toast-container';
    container.style.position = 'fixed';
    container.style.bottom = '24px';
    container.style.right = '24px';
    container.style.zIndex = '999999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '10px';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'mj-toast-enter flex items-center px-4 py-3 rounded shadow-lg text-white font-medium text-sm';
  
  let bgColor = '#3B82F6'; // info azul
  if (type === 'success') bgColor = '#10B981';
  if (type === 'error') bgColor = '#EF4444';
  if (type === 'warning') bgColor = '#C9A84C';
  
  // Create content
  toast.style.backgroundColor = bgColor;
  toast.innerHTML = '<span>' + message + '</span>';

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('mj-toast-enter');
    toast.classList.add('mj-toast-exit');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300); // 300ms fade + slide out animation
  }, 4000);
};

window.showSkeleton = function(containerElementOrSelector) {
  const container = typeof containerElementOrSelector === 'string' 
    ? document.querySelector(containerElementOrSelector) 
    : containerElementOrSelector;
    
  if (!container) return;

  // Se o container estiver vazio ou formos aplicar diretamente nele
  if (container.children.length === 0) {
    container.classList.add('mj-skeleton');
    if (!container.style.minHeight) container.style.minHeight = '100px';
    container.classList.add('rounded-md');
  } else {
    // Esconde os filhos e aplica skeleton no container root
    Array.from(container.children).forEach(child => {
      if (!child.hasAttribute('data-original-opacity')) {
         child.setAttribute('data-original-opacity', window.getComputedStyle(child).opacity);
      }
      child.style.opacity = '0';
      child.style.pointerEvents = 'none';
    });
    container.classList.add('mj-skeleton');
    container.dataset.hasSkeletonChildren = 'true';
  }
};

window.hideSkeleton = function(containerElementOrSelector) {
  const container = typeof containerElementOrSelector === 'string' 
    ? document.querySelector(containerElementOrSelector) 
    : containerElementOrSelector;
    
  if (!container) return;

  container.classList.remove('mj-skeleton');
  
  if (container.dataset.hasSkeletonChildren === 'true') {
     Array.from(container.children).forEach(child => {
        child.style.transition = 'opacity 300ms ease';
        child.style.opacity = child.getAttribute('data-original-opacity') || '1';
        child.style.pointerEvents = '';
     });
     delete container.dataset.hasSkeletonChildren;
  }
};

// --- Top Progress Bar ---
const progressBar = document.createElement('div');
progressBar.className = 'mj-top-progress';
document.body.appendChild(progressBar);

let progressTimeout;

window.startProgress = function() {
   progressBar.classList.remove('done');
   // Force reflow
   void progressBar.offsetWidth;
   progressBar.classList.add('loading');
};

window.finishProgress = function() {
   progressBar.classList.remove('loading');
   progressBar.classList.add('done');
   clearTimeout(progressTimeout);
   progressTimeout = setTimeout(() => {
       progressBar.classList.remove('done');
   }, 450); // wait for opactity transition
};

document.addEventListener('click', (e) => {
   const navBtn = e.target.closest('aside nav button');
   if (navBtn) {
       window.startProgress();
       // Auto finish to avoid hanging if the click doesn't trigger a DOM change
       setTimeout(() => {
          if (progressBar.classList.contains('loading')) {
             window.finishProgress();
          }
       }, 800);
   }
});

const progressObserver = new MutationObserver(() => {
   if (progressBar.classList.contains('loading')) {
      window.finishProgress();
   }
});
progressObserver.observe(document.body, { childList: true, subtree: true });

// --- Spotlight Tracking ---
document.addEventListener('mousemove', (e) => {
   // Intercept apenas elementos importantes clicáveis ou cards
   const target = e.target.closest('main .bg-white:not(header), main .dark\\:bg-slate-800:not(header), main button, div[role="dialog"] .bg-white, div[role="dialog"] .dark\\:bg-slate-800');
   if (target && !target.closest('header')) {
       if (!target.classList.contains('mj-spotlight')) {
           target.classList.add('mj-spotlight');
       }
       const rect = target.getBoundingClientRect();
       const x = e.clientX - rect.left;
       const y = e.clientY - rect.top;
       target.style.setProperty('--x', `${x}px`);
       target.style.setProperty('--y', `${y}px`);
   }
});

// --- Badge Notifications Pop / Slot Machine ---
const badgeObserver = new MutationObserver((mutations) => {
   mutations.forEach(mutation => {
      // Deteção se um badge é adicionado ou modificado
      let badge = mutation.target;
      if (badge.nodeType !== Node.ELEMENT_NODE) badge = badge.parentElement;
      
      if (badge && badge.classList && badge.classList.contains('bg-red-500') && badge.closest('aside')) {
          // Wrap content em slot machine se mudar e já existia
          if (mutation.type === 'characterData' || (mutation.type === 'childList' && badge.textContent.trim() !== '')) {
              const textContent = badge.textContent.trim();
              if (textContent && !badge.querySelector('.mj-slot-number')) {
                 badge.innerHTML = `<span class="mj-slot-number">${textContent}</span>`;
              }
          }
          
          // Pop animation
          badge.classList.remove('mj-badge-new');
          void badge.offsetWidth; // force reflow
          badge.classList.add('mj-badge-new');
      }
   });
});

document.addEventListener('DOMContentLoaded', () => {
    badgeObserver.observe(document.querySelector('aside') || document.body, { 
       childList: true, 
       characterData: true, 
       subtree: true 
    });
});

// --- Global Tooltip System ---
let globalTooltip = null;
let tooltipTimeout = null;

document.addEventListener('mouseover', (e) => {
   const target = e.target.closest('[data-tooltip]');
   if (target) {
       clearTimeout(tooltipTimeout);
       tooltipTimeout = setTimeout(() => {
           if (!globalTooltip) {
               globalTooltip = document.createElement('div');
               globalTooltip.className = 'mj-global-tooltip';
               document.body.appendChild(globalTooltip);
           }
           
           const text = target.getAttribute('data-tooltip') || '';
           const shortcut = target.getAttribute('data-tooltip-shortcut');
           
           let innerHTML = `<span>${text}</span>`;
           if (shortcut) {
               innerHTML += `<span class="mj-tooltip-shortcut">${shortcut}</span>`;
           }
           
           globalTooltip.innerHTML = innerHTML;
           globalTooltip.setAttribute('data-side', 'top'); // Default top
           
           const rect = target.getBoundingClientRect();
           
           // Simple positioning
           let top = rect.top - globalTooltip.offsetHeight - 8;
           let left = rect.left + (rect.width / 2) - (globalTooltip.offsetWidth / 2);
           
           if (top < 0) {
               top = rect.bottom + 8;
               globalTooltip.setAttribute('data-side', 'bottom');
           }
           
           globalTooltip.style.top = `${top}px`;
           globalTooltip.style.left = `${left}px`;
           
           void globalTooltip.offsetWidth; // Force reflow
           globalTooltip.classList.add('mj-tooltip-visible');
       }, 400); // 400ms delay requested
   }
});

document.addEventListener('mouseout', (e) => {
    const target = e.target.closest('[data-tooltip]');
    if (target) {
        clearTimeout(tooltipTimeout);
        if (globalTooltip) {
            globalTooltip.classList.remove('mj-tooltip-visible');
        }
    }
});

// --- Typewriter Effect & Parallax Scroll ---
const typeWriterObserver = new MutationObserver(() => {
    document.querySelectorAll('.animate-fadeIn h1:not([data-typed]), .animate-fadeIn h2:not([data-typed]), main header h1:not([data-typed]), .animate-slideUp h1:not([data-typed])').forEach(el => {
        if (el.children.length === 0 && el.textContent.trim().length > 0) {
            el.dataset.typed = 'true';
            const text = el.textContent.trim();
            el.textContent = '';
            el.classList.add('mj-typing-container');
            
            let i = 0;
            function type() {
                if (i < text.length) {
                    el.textContent += text.charAt(i);
                    i++;
                    setTimeout(type, 30);
                } else {
                    el.classList.add('mj-typing-done');
                }
            }
            setTimeout(type, 100);
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    typeWriterObserver.observe(document.body, { childList: true, subtree: true });

    // Parallax
    const initParallax = () => {
        const scrollers = document.querySelectorAll('.overflow-auto, .overflow-y-auto');
        scrollers.forEach(scroller => {
            if (!scroller.dataset.parallaxActive) {
                scroller.dataset.parallaxActive = 'true';
                scroller.addEventListener('scroll', () => {
                    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                    
                    const y = scroller.scrollTop;
                    const cards = scroller.querySelectorAll('.bg-white:not(header), .dark\\:bg-slate-800:not(header)');
                    cards.forEach((card, index) => {
                        // Subtle translate between 0 and 10px depending on scroll
                        const speed = ((index % 3) + 1) * 0.05;
                        card.style.setProperty('--scroll-parallax', `${-y * speed}px`);
                    });
                });
            }
        });
    };
    
    // Check periodically for new scrollers
    setInterval(initParallax, 500);
});

