const TEMPO = {
  SPLASH_DURACAO:    1250,
  SPLASH_FADE_OUT:    360,
  LOGIN_REVEAL_DELAY: 100,
  BOTAO_LOADING:      680,
  OVERLAY_FADE:       220,
  OVERLAY_ESPERA:     260,
  REACT_POLL_MS:       60,
  REACT_POLL_MAX:    5000,
};

/* ─── Ocultar conteúdo React até a animação estar pronta ─── */
const _hideStyle = document.createElement('style');
_hideStyle.id = 'mjcont-hide-init';
_hideStyle.textContent = `
  #root > * {
    opacity: 0 !important;
    transition: opacity 380ms cubic-bezier(0.22,1,0.36,1);
  }
  #root > *.mjcont-ready {
    opacity: 1 !important;
  }
`;
document.head.appendChild(_hideStyle);

/* ─── Injetar splash + overlay + brand sidebar ─── */
function injectHTML() {
  if (document.getElementById('splash')) return;
  const html = `
    <div id="splash">
      <div class="splash-center">
        <svg xmlns="http://www.w3.org/2000/svg" width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="splash-logo">
          <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
          <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
          <path d="M7 21h10"/><path d="M12 3v18"/>
          <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
        </svg>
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
        <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
          <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
          <path d="M7 21h10"/><path d="M12 3v18"/>
          <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
        </svg>
      </div>
      <div class="brand-name-row">
        <div>
          <div class="brand-name-text">MJ CONT</div>
          <div class="brand-name-sub">Assessoria Contábil</div>
        </div>
      </div>
      <h1 class="brand-title">Transformando<br>Dados em Resultados</h1>
      <div class="brand-gold-line"></div>
      <p class="brand-desc">Plataforma inteligente de contabilidade com gestão de folha, emissão de relatórios e insights fiscais projetados para alavancar seu negócio.</p>
      <div class="brand-features">
        <div class="brand-feature-item">
          <div class="brand-feature-icon">📊</div>
          <span class="brand-feature-label">Relatórios</span>
        </div>
        <div class="brand-feature-item">
          <div class="brand-feature-icon">👥</div>
          <span class="brand-feature-label">Folha</span>
        </div>
        <div class="brand-feature-item">
          <div class="brand-feature-icon">🏛️</div>
          <span class="brand-feature-label">Fiscal</span>
        </div>
        <div class="brand-feature-item">
          <div class="brand-feature-icon">🔒</div>
          <span class="brand-feature-label">Seguro</span>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('afterbegin', html);
}

/* ─── Aguardar React montar o Login com polling ─── */
function esperarLoginReact(callback) {
  let elapsed = 0;
  const poll = setInterval(() => {
    const container = document.querySelector('.min-h-screen.bg-slate-900.flex:not(.mjcont-anim-dash-container)');
    const box       = container && container.querySelector('.bg-white.dark\\:bg-slate-800.p-8.animate-fadeIn');
    if (container && box) {
      clearInterval(poll);
      callback(container, box);
      return;
    }
    elapsed += TEMPO.REACT_POLL_MS;
    if (elapsed >= TEMPO.REACT_POLL_MAX) {
      clearInterval(poll);
      revelarReactRoot();
    }
  }, TEMPO.REACT_POLL_MS);
}

/* ─── Mostrar root do React (fallback seguro) ─── */
function revelarReactRoot() {
  const root = document.querySelector('#root > *');
  if (root) root.classList.add('mjcont-ready');
}

/* ─── Aplicar layout split-screen ─── */
function aplicarSplitScreen(container, box) {
  if (container.classList.contains('mjcont-login-active-state')) return true;

  container.classList.add('mjcont-login-active-state');
  container.style.background = 'var(--bg-light)';
  box.classList.add('mjcont-login-slot');

  const root = document.querySelector('#root > *');
  if (root) root.classList.add('mjcont-ready');

  /* Vincular botão Acessar */
  const btn = Array.from(box.querySelectorAll('button')).find(b =>
    /Entrar|Acessar/i.test(b.textContent)
  );
  if (btn && !btn.dataset.animBound) {
    btn.dataset.animBound = 'true';
    btn.addEventListener('click', () => {
      const svgEl = btn.querySelector('svg');
      if (svgEl) svgEl.style.display = 'none';
      btn.classList.add('btn-loading');
      irParaDashboard();
    });
  }
  return true;
}

/* ─── Ativar split-screen login ─── */
function ativarLogin() {
  const brandSidebar = document.getElementById('mjcont-brand-sidebar');
  esperarLoginReact((container, box) => {
    aplicarSplitScreen(container, box);
    if (brandSidebar) brandSidebar.classList.add('active');
    container.classList.add('active');
  });
}

/* ─── Dashboard stagger ─── */
function processDashboardStagger() {
  const dashContainer = document.querySelector('.flex.h-screen.bg-slate-100');
  const sidebar       = document.querySelector('aside');
  if (!dashContainer || !sidebar) return false;

  if (!dashContainer.classList.contains('mjcont-anim-dash-container')) {
    dashContainer.classList.add('mjcont-anim-dash-container');
    sidebar.classList.add('mjcont-anim-sidebar');

    const header = dashContainer.querySelector('header');
    if (header) header.classList.add('mjcont-anim-header');

    const metricsGrid = dashContainer.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.md\\:grid-cols-4');
    if (metricsGrid) {
      Array.from(metricsGrid.children).forEach(c => c.classList.add('mjcont-anim-metric'));
    }

    dashContainer.querySelectorAll('.bg-white.dark\\:bg-slate-800.rounded-xl').forEach(c => {
      if (!c.classList.contains('mjcont-anim-metric') && !c.closest('aside')) {
        c.classList.add('mjcont-anim-card');
      }
    });

    if (sessionStorage.getItem('mjcont_splash_done')) {
      requestAnimationFrame(() => dashContainer.classList.add('active'));
    }
  }
  return true;
}

/* ─── Transição para o dashboard ─── */
function irParaDashboard() {
  const overlay        = document.getElementById('overlay-transicao');
  const brandSidebar   = document.getElementById('mjcont-brand-sidebar');
  const loginContainer = document.querySelector('.mjcont-login-active-state');

  setTimeout(() => {
    if (overlay) overlay.classList.add('show');

    setTimeout(() => {
      if (brandSidebar)   brandSidebar.classList.add('slide-exit');
      if (loginContainer) loginContainer.classList.add('slide-exit');

      let attempts = 0;
      const check = setInterval(() => {
        attempts++;
        const dash    = document.querySelector('.mjcont-anim-dash-container');
        const context = document.querySelector('.min-h-screen.p-4.md\\:p-8');

        if (dash || context) {
          clearInterval(check);
          if (dash) requestAnimationFrame(() => dash.classList.add('active'));
          setTimeout(() => {
            if (overlay) overlay.classList.remove('show');
            if (brandSidebar) brandSidebar.style.display = 'none';
          }, 80);
        } else if (attempts > 80) {
          clearInterval(check);
          if (overlay) overlay.classList.remove('show');
        }
      }, 60);
    }, TEMPO.OVERLAY_ESPERA);
  }, TEMPO.BOTAO_LOADING);
}

/* ─── Sequência inicial ─── */
function iniciarSequenciaEntrada() {
  const splash = document.getElementById('splash');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      sessionStorage.getItem('mjcont_splash_done')) {
    if (splash) splash.style.display = 'none';
    ativarLogin();
    return;
  }

  setTimeout(() => {
    if (splash) splash.classList.add('fade-out');
    setTimeout(() => {
      if (splash) splash.style.display = 'none';
      sessionStorage.setItem('mjcont_splash_done', 'true');
      setTimeout(ativarLogin, TEMPO.LOGIN_REVEAL_DELAY);
    }, TEMPO.SPLASH_FADE_OUT);
  }, TEMPO.SPLASH_DURACAO);
}

/* ─── MutationObserver — reagir a mudanças do React ─── */
const observer = new MutationObserver(() => {
  processDashboardStagger();

  const container = document.querySelector('.min-h-screen.bg-slate-900.flex:not(.mjcont-anim-dash-container)');
  const box = container && container.querySelector('.bg-white.dark\\:bg-slate-800.p-8.animate-fadeIn');

  if (container && box) {
    const aplicado = aplicarSplitScreen(container, box);
    if (aplicado) {
      const sidebar = document.getElementById('mjcont-brand-sidebar');
      if (sidebar && !sidebar.classList.contains('active')) {
        sidebar.classList.add('active');
        container.classList.add('active');
      }
    }
  } else if (!container) {
    const sidebar = document.getElementById('mjcont-brand-sidebar');
    if (sidebar && sidebar.classList.contains('active')) {
      sidebar.classList.remove('active');
      sidebar.style.display = '';
    }
    const overlay = document.getElementById('overlay-transicao');
    if (overlay && overlay.classList.contains('show')) overlay.classList.remove('show');
  }
});

injectHTML();
iniciarSequenciaEntrada();
observer.observe(document.body, { childList: true, subtree: true });
