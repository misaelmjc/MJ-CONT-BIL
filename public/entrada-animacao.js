const TEMPO = {
  SPLASH_DURACAO:       1200,
  SPLASH_FADE_OUT:       350,
  LOGIN_REVEAL_DELAY:    120,
  BOTAO_LOADING:         720,
  OVERLAY_FADE:          200,
  OVERLAY_ESPERA:        240,
};

function injectHTML() {
  if (document.getElementById('splash')) return;
  const html = `
    <div id="splash">
      <div class="splash-center">
        <!-- Substitua abaixo pelo seu svg caso deseje -->
        <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="splash-logo"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
        <span class="splash-name">MJ CONT</span>
        <span class="splash-tagline">Assessoria Contábil</span>
      </div>
      <div class="splash-progress-track">
        <div class="splash-progress-fill"></div>
      </div>
    </div>
    <div id="overlay-transicao"></div>
    <div id="mjcont-brand-sidebar" class="login-brand">
        <div class="brand-geo"></div>
        <div class="brand-logo">
           <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
        </div>
        <h1 class="brand-title">Transformando<br>Dados em Resultados</h1>
        <div class="brand-line"></div>
        <p class="brand-desc">Plataforma inteligente de contabilidade com gestão de folha, emissão de relatórios e insights fiscais projetados para alavancar seu negócio.</p>
    </div>
  `;
  document.body.insertAdjacentHTML('afterbegin', html);
}

function processSplitScreenLogin() {
  const loginAppContainer = document.querySelector('.min-h-screen.bg-slate-900.flex:not(.mjcont-anim-dash-container)');
  const loginBox = loginAppContainer ? loginAppContainer.querySelector('.bg-white.dark\\:bg-slate-800.p-8.animate-fadeIn') : null;
  const brandSidebar = document.getElementById('mjcont-brand-sidebar');

  if (loginAppContainer && loginBox && brandSidebar) {
     if (!loginAppContainer.classList.contains('mjcont-login-active-state')) {
         loginAppContainer.classList.add('mjcont-login-active-state');
         loginAppContainer.style.background = 'var(--bg-light)';
         loginBox.classList.add('mjcont-login-slot');
     }
     
     // Hook up button
     const btn = Array.from(loginBox.querySelectorAll('button')).find(b => b.textContent.includes('Entrar') || b.textContent.includes('Acessar') || b.textContent.includes('Google'));
     if (btn && !btn.dataset.animBound) {
         btn.dataset.animBound = 'true';
         btn.addEventListener('click', function(e) {
              const svg = btn.querySelector('svg');
              if(svg) svg.style.display = 'none';
              btn.classList.add('btn-loading');
              irParaDashboard();
         });
     }
     return true;
  } else {
     if (brandSidebar) brandSidebar.classList.remove('active');
     return false;
  }
}

function processDashboardStagger() {
  const dashContainer = document.querySelector('.flex.h-screen.bg-slate-100');
  const sidebar = document.querySelector('aside');
  const contextSelection = document.querySelector('.min-h-screen.p-4.md\\:p-8');
  
  if (dashContainer && sidebar) {
    if (!dashContainer.classList.contains('mjcont-anim-dash-container')) {
        dashContainer.classList.add('mjcont-anim-dash-container');
        sidebar.classList.add('mjcont-anim-sidebar');
        
        const header = dashContainer.querySelector('header');
        if(header) header.classList.add('mjcont-anim-header');
      
        const metricsGrid = dashContainer.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.md\\:grid-cols-4');
        if (metricsGrid) {
          Array.from(metricsGrid.children).forEach(c => c.classList.add('mjcont-anim-metric'));
        }
      
        const otherCards = dashContainer.querySelectorAll('.bg-white.dark\\:bg-slate-800.rounded-xl');
        otherCards.forEach(c => {
           if(!c.classList.contains('mjcont-anim-metric') && !c.closest('aside')) c.classList.add('mjcont-anim-card');
        });
        
        if(dashContainer && sessionStorage.getItem('mjcont_splash_done') && !document.querySelector('.mjcont-login-active-state')) {
           dashContainer.classList.add('active');
        }
    }
    return true;
  } else if (contextSelection) {
    // If we land on context selection
    const overlay = document.getElementById('overlay-transicao');
    if (overlay && overlay.classList.contains('show')) overlay.classList.remove('show');
    return false;
  }
  return false;
}

function iniciarSequenciaEntrada() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || sessionStorage.getItem('mjcont_splash_done')) {
    const s = document.getElementById('splash');
    if (s) s.style.display = 'none';
    ativarLogin();
    return;
  }
  setTimeout(sairDoSplash, TEMPO.SPLASH_DURACAO);
}

function sairDoSplash() {
  const splash = document.getElementById('splash');
  if(splash) splash.classList.add('fade-out');
  setTimeout(() => {
    if(splash) splash.style.display = 'none';
    sessionStorage.setItem('mjcont_splash_done', 'true');
    setTimeout(ativarLogin, TEMPO.LOGIN_REVEAL_DELAY);
  }, TEMPO.SPLASH_FADE_OUT);
}

function ativarLogin() {
  const isLoginPage = processSplitScreenLogin();
  if (isLoginPage) {
      const brandSidebar = document.getElementById('mjcont-brand-sidebar');
      const loginAppContainer = document.querySelector('.mjcont-login-active-state');
      if (brandSidebar) brandSidebar.classList.add('active');
      if (loginAppContainer) loginAppContainer.classList.add('active');
  }
}

function irParaDashboard() {
  const overlay = document.getElementById('overlay-transicao');
  const brandSidebar = document.getElementById('mjcont-brand-sidebar');
  const loginAppContainer = document.querySelector('.mjcont-login-active-state');

  setTimeout(() => {
    if(overlay) overlay.classList.add('show');
    
    setTimeout(() => {
      // Hide login parts visually
      if(brandSidebar) brandSidebar.style.display = 'none';
      if(loginAppContainer) loginAppContainer.style.opacity = '0';
      
      // Wait for React to mount dashboard then remove overlay
      const checkAndShow = setInterval(() => {
          const dash = document.querySelector('.mjcont-anim-dash-container');
          const context = document.querySelector('.min-h-screen.p-4.md\\:p-8');
          if (dash || context) {
              clearInterval(checkAndShow);
              if (dash) dash.classList.add('active');
              setTimeout(() => {
                  if(overlay) overlay.classList.remove('show');
              }, 50);
          }
      }, 50);
      
      // Failsafe
      setTimeout(() => clearInterval(checkAndShow), 5000);
      
    }, TEMPO.OVERLAY_ESPERA);
  }, TEMPO.BOTAO_LOADING);
}

const observer = new MutationObserver((mutations) => {
  processDashboardStagger();
  const isLogin = processSplitScreenLogin();
  
  if (isLogin && sessionStorage.getItem('mjcont_splash_done')) {
      const brandSidebar = document.getElementById('mjcont-brand-sidebar');
      if (brandSidebar && !brandSidebar.classList.contains('active')) {
          brandSidebar.classList.add('active');
          const loginAppContainer = document.querySelector('.mjcont-login-active-state');
          if (loginAppContainer) loginAppContainer.classList.add('active');
      }
  }
  
  // Clean up if we escaped login
  if (!isLogin && document.getElementById('mjcont-brand-sidebar') && document.getElementById('mjcont-brand-sidebar').classList.contains('active')) {
     document.getElementById('mjcont-brand-sidebar').classList.remove('active');
     const overlay = document.getElementById('overlay-transicao');
     if (overlay && overlay.classList.contains('show')) overlay.classList.remove('show');
  }
});

injectHTML();
iniciarSequenciaEntrada();
observer.observe(document.body, { childList: true, subtree: true });
