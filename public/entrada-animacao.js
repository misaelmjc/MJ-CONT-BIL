const TEMPO = {
  SPLASH_DURACAO:     1300,
  SPLASH_FADE_OUT:    380,
  LOGIN_REVEAL_DELAY: 100,
  BTN_LOADING:        220,
  SLIDE_EXIT:         460,
  OVERLAY_HOLD:       180,
};

/* ══════════════════════════════════════
   HTML INJETADO
══════════════════════════════════════ */
function injectHTML() {
  if (document.getElementById('splash')) return;

  const LOGO_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 24 24" fill="none"
      stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
      <path d="M7 21h10"/>
      <path d="M12 3v18"/>
      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
    </svg>`;

  const html = `
    <div id="splash">
      <div class="splash-center">
        ${LOGO_SVG.replace(/\{SIZE\}/g, '68')}
        <span class="splash-name">MJ CONT</span>
        <span class="splash-tagline">Assessoria Contábil</span>
      </div>
      <div class="splash-progress-track">
        <div class="splash-progress-fill"></div>
      </div>
    </div>

    <div id="overlay-transicao"></div>

    <div id="mjcont-brand-sidebar">
      <div class="brand-geo"></div>
      <div class="brand-geo-2"></div>
      <div class="brand-glow"></div>

      <div class="brand-logo">
        ${LOGO_SVG.replace(/\{SIZE\}/g, '52')}
      </div>

      <div class="brand-name-row">
        <div>
          <div class="brand-name-text">MJ CONT</div>
          <div class="brand-name-sub">Assessoria Contábil</div>
        </div>
      </div>

      <h1 class="brand-title">Transformando<br>Dados em<br>Resultados</h1>

      <div class="brand-gold-line"></div>

      <p class="brand-desc">
        Plataforma inteligente de contabilidade com gestão de folha,
        relatórios fiscais e insights projetados para alavancar seu negócio.
      </p>

      <div class="brand-features">
        <div class="brand-feature-item">
          <div class="brand-feature-icon">💼</div>
          <span class="brand-feature-label">Gestão Fiscal</span>
        </div>
        <div class="brand-feature-item">
          <div class="brand-feature-icon">📊</div>
          <span class="brand-feature-label">Contabilidade</span>
        </div>
        <div class="brand-feature-item">
          <div class="brand-feature-icon">🔒</div>
          <span class="brand-feature-label">Segurança</span>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('afterbegin', html);
}

/* ══════════════════════════════════════
   INJETAR CABEÇALHO NO FORMULÁRIO DE LOGIN
══════════════════════════════════════ */
function injectLoginHeader(loginBox) {
  if (loginBox.querySelector('.mjcont-login-header')) return;

  const header = document.createElement('div');
  header.className = 'mjcont-login-header';
  header.innerHTML = `
    <p class="mjcont-login-title">Bem-vindo de volta 👋</p>
    <p class="mjcont-login-subtitle">Insira suas credenciais para acessar o sistema</p>
  `;

  loginBox.insertBefore(header, loginBox.firstChild);
}

/* ══════════════════════════════════════
   PROCESSAR SPLIT SCREEN LOGIN
══════════════════════════════════════ */
function processSplitScreenLogin() {
  const loginAppContainer = document.querySelector(
    '.min-h-screen.bg-slate-900.flex:not(.mjcont-anim-dash-container)'
  );
  const loginBox = loginAppContainer
    ? loginAppContainer.querySelector('.bg-white.dark\\:bg-slate-800.p-8.animate-fadeIn')
    : null;
  const brandSidebar = document.getElementById('mjcont-brand-sidebar');

  if (loginAppContainer && loginBox && brandSidebar) {
    if (!loginAppContainer.classList.contains('mjcont-login-active-state')) {
      loginAppContainer.classList.add('mjcont-login-active-state');
      loginBox.classList.add('mjcont-login-slot');
      injectLoginHeader(loginBox);
    }

    /* Hook no botão de login */
    const btn = Array.from(loginBox.querySelectorAll('button')).find(b =>
      /Entrar|Acessar|Google/i.test(b.textContent)
    );
    if (btn && !btn.dataset.animBound) {
      btn.dataset.animBound = 'true';
      btn.addEventListener('click', function () {
        const svg = btn.querySelector('svg');
        if (svg) svg.style.display = 'none';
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

/* ══════════════════════════════════════
   PROCESSAR STAGGER DO DASHBOARD
══════════════════════════════════════ */
function processDashboardStagger() {
  const dashContainer = document.querySelector('.flex.h-screen.bg-slate-100');
  const sidebar = document.querySelector('aside');
  const contextSelection = document.querySelector('.min-h-screen.p-4.md\\:p-8');

  if (dashContainer && sidebar) {
    if (!dashContainer.classList.contains('mjcont-anim-dash-container')) {
      dashContainer.classList.add('mjcont-anim-dash-container');
      sidebar.classList.add('mjcont-anim-sidebar');

      const header = dashContainer.querySelector('header');
      if (header) header.classList.add('mjcont-anim-header');

      const metricsGrid = dashContainer.querySelector(
        '.grid.grid-cols-1.sm\\:grid-cols-2.md\\:grid-cols-4'
      );
      if (metricsGrid) {
        Array.from(metricsGrid.children).forEach(c =>
          c.classList.add('mjcont-anim-metric')
        );
      }

      const otherCards = dashContainer.querySelectorAll(
        '.bg-white.dark\\:bg-slate-800.rounded-xl'
      );
      otherCards.forEach(c => {
        if (!c.classList.contains('mjcont-anim-metric') && !c.closest('aside'))
          c.classList.add('mjcont-anim-card');
      });

      if (
        sessionStorage.getItem('mjcont_splash_done') &&
        !document.querySelector('.mjcont-login-active-state')
      ) {
        dashContainer.classList.add('active');
      }
    }
    return true;
  } else if (contextSelection) {
    const overlay = document.getElementById('overlay-transicao');
    if (overlay && overlay.classList.contains('show'))
      overlay.classList.remove('show');
    return false;
  }
  return false;
}

/* ══════════════════════════════════════
   SEQUÊNCIA DE ENTRADA
══════════════════════════════════════ */
function iniciarSequenciaEntrada() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const jaDeuSplash = sessionStorage.getItem('mjcont_splash_done');

  if (reducedMotion || jaDeuSplash) {
    const s = document.getElementById('splash');
    if (s) s.style.display = 'none';
    ativarLogin();
    return;
  }

  setTimeout(sairDoSplash, TEMPO.SPLASH_DURACAO);
}

function sairDoSplash() {
  const splash = document.getElementById('splash');
  if (splash) splash.classList.add('fade-out');

  setTimeout(() => {
    if (splash) splash.style.display = 'none';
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

/* ══════════════════════════════════════
   TRANSIÇÃO LOGIN → DASHBOARD
   (slide para a esquerda + dashboard entra da direita)
══════════════════════════════════════ */
function irParaDashboard() {
  const overlay      = document.getElementById('overlay-transicao');
  const brandSidebar = document.getElementById('mjcont-brand-sidebar');
  const loginPanel   = document.querySelector('.mjcont-login-active-state');

  setTimeout(() => {
    /* 1. Desliza painel de branding para a esquerda */
    if (brandSidebar) {
      brandSidebar.classList.add('slide-exit');
    }

    /* 2. Desliza painel de login para a esquerda ligeiramente depois */
    setTimeout(() => {
      if (loginPanel) {
        loginPanel.classList.remove('active');
        loginPanel.classList.add('slide-exit');
      }
    }, 80);

    /* 3. Após a saída, mostra overlay escuro brevemente */
    setTimeout(() => {
      if (overlay) overlay.classList.add('show');

      setTimeout(() => {
        if (brandSidebar) brandSidebar.style.display = 'none';
        if (loginPanel) loginPanel.style.display = 'none';

        /* 4. Aguarda React montar o dashboard */
        const checkAndShow = setInterval(() => {
          const dash    = document.querySelector('.mjcont-anim-dash-container');
          const context = document.querySelector('.min-h-screen.p-4.md\\:p-8');

          if (dash || context) {
            clearInterval(checkAndShow);
            if (dash) dash.classList.add('active');
            setTimeout(() => {
              if (overlay) overlay.classList.remove('show');
            }, 60);
          }
        }, 40);

        setTimeout(() => clearInterval(checkAndShow), 6000);
      }, TEMPO.OVERLAY_HOLD);
    }, TEMPO.SLIDE_EXIT);
  }, TEMPO.BTN_LOADING);
}

/* ══════════════════════════════════════
   MUTATION OBSERVER
══════════════════════════════════════ */
const observer = new MutationObserver(() => {
  processDashboardStagger();

  const isLogin = processSplitScreenLogin();

  if (isLogin && sessionStorage.getItem('mjcont_splash_done')) {
    const brandSidebar  = document.getElementById('mjcont-brand-sidebar');
    const loginPanel    = document.querySelector('.mjcont-login-active-state');

    if (brandSidebar && !brandSidebar.classList.contains('active') && brandSidebar.style.display !== 'none') {
      brandSidebar.classList.add('active');
      if (loginPanel) loginPanel.classList.add('active');
    }
  }

  if (
    !isLogin &&
    document.getElementById('mjcont-brand-sidebar') &&
    document.getElementById('mjcont-brand-sidebar').classList.contains('active')
  ) {
    const brandSidebar = document.getElementById('mjcont-brand-sidebar');
    brandSidebar.classList.remove('active');
    const overlay = document.getElementById('overlay-transicao');
    if (overlay && overlay.classList.contains('show')) overlay.classList.remove('show');
  }
});

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
injectHTML();
iniciarSequenciaEntrada();
observer.observe(document.body, { childList: true, subtree: true });
