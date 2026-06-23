// ============================================================
//  QRR Renault — Módulo compartilhado v6
// ============================================================

const QRR = (() => {
  let _client = null;

  // ── Theme ─────────────────────────────────────────────────
  function initTheme() {
    const saved = localStorage.getItem('qrr_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    const next = cur === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('qrr_theme', next);
    _updateThemeToggleLabel(next);
  }
  function _updateThemeToggleLabel(theme) {
    document.querySelectorAll('.tt-label').forEach(el => {
      el.textContent = theme === 'dark' ? 'Modo escuro' : 'Modo claro';
    });
  }

  function getClient() { return _client; }

  function init() {
    const url = localStorage.getItem('qrr_sb_url');
    const key = localStorage.getItem('qrr_sb_key');
    if (url && key) {
      try { _client = supabase.createClient(url, key); _setConnected(true); return true; }
      catch(e) { return false; }
    }
    return false;
  }

  function connect(url, key) {
    try {
      _client = supabase.createClient(url, key);
      localStorage.setItem('qrr_sb_url', url);
      localStorage.setItem('qrr_sb_key', key);
      _setConnected(true); return true;
    } catch(e) { toast('Erro ao conectar: ' + e.message, 'error'); return false; }
  }

  function _setConnected(on) {
    document.querySelectorAll('.qrr-conn-dot').forEach(el => el.classList.toggle('connected', on));
    document.querySelectorAll('.qrr-conn-label').forEach(el => el.textContent = on ? 'Conectado' : 'Desconectado');
    const banner = document.getElementById('config-banner');
    if (banner && on) banner.style.display = 'none';
  }

  function toast(msg, type = 'success') {
    let el = document.getElementById('qrr-toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'qrr-toast';
      el.style.cssText = 'position:fixed;bottom:2rem;right:2rem;padding:13px 20px;border-radius:11px;font-size:13px;font-weight:600;color:#fff;transform:translateY(140%);opacity:0;transition:transform .35s cubic-bezier(0.22,0.61,0.36,1),opacity .35s;z-index:9999;max-width:360px;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.background = type === 'error' ? '#D2342B' : '#16160F';
    if (type !== 'error') el.style.borderLeft = '3px solid #FFC400';
    else el.style.borderLeft = 'none';
    el.style.transform = 'translateY(0)'; el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.transform = 'translateY(140%)'; el.style.opacity = '0'; }, 3600);
  }

  // ── Projeto ativo ─────────────────────────────────────────
  function setProjetoAtivo(p) { sessionStorage.setItem('qrr_projeto', JSON.stringify(p)); }
  function getProjetoAtivo() { try { return JSON.parse(sessionStorage.getItem('qrr_projeto')); } catch(e) { return null; } }
  function clearProjetoAtivo() { sessionStorage.removeItem('qrr_projeto'); }

  // ── Semana ISO ────────────────────────────────────────────
  function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }
  function weekLabel(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T12:00:00');
    if (isNaN(d)) return '';
    return 'S' + String(getWeekNumber(d)).padStart(2, '0');
  }

  // ── Sidebar ───────────────────────────────────────────────
  const MODULES = [
    { id:'projetos',  label:'Projetos',           icon:'◈', file:'qrr_projetos.html', section:'Início' },
    { id:'dashboard', label:'Dashboard',          icon:'◫', file:'qrr_dashboard.html',section:'Início' },
    { id:'lista',     label:'Auditorias',         icon:'▦', file:'qrr_lista.html',    section:'Trabalho' },
    { id:'auditoria', label:'Novo registro',      icon:'+', file:'qrr_auditoria.html',section:'Trabalho' },
    { id:'importador',label:'Importar planilha',  icon:'⬡', file:'qrr_importador.html',section:'Trabalho' },
  ];

  function renderSidebar(activeId) {
    const sidebar = document.getElementById('qrr-sidebar');
    if (!sidebar) return;
    const connected = !!_client;
    const projeto = getProjetoAtivo();
    const theme = document.documentElement.getAttribute('data-theme') || 'light';

    const projetoBlock = projeto
      ? `<div class="rail-project">
          <div class="rp-label">Projeto ativo</div>
          <div class="rp-name">${projeto.nome}</div>
          <a href="qrr_projetos.html" class="rp-link">Trocar projeto →</a>
        </div>`
      : `<div class="rail-project empty">
          <div class="rp-label">Atenção</div>
          <div class="rp-name">Nenhum projeto ativo</div>
          <a href="qrr_projetos.html" class="rp-link">Selecionar →</a>
        </div>`;

    // Agrupa por seção
    let navHtml = '';
    let lastSection = '';
    MODULES.forEach(m => {
      if (m.section !== lastSection) {
        navHtml += `<div class="nav-section-label">${m.section}</div>`;
        lastSection = m.section;
      }
      navHtml += `<a href="${m.file}" class="nav-item${m.id === activeId ? ' active' : ''}">
        <span class="nav-icon">${m.icon}</span><span class="nav-label">${m.label}</span>
      </a>`;
    });

    sidebar.innerHTML = `
      <div class="sidebar-logo">
        <div class="logo-mark">QR</div>
        <div><div class="logo-title">QRR <span>Renault</span></div><div class="logo-sub">Quality System</div></div>
      </div>
      ${projetoBlock}
      <nav class="sidebar-nav">${navHtml}</nav>
      <div class="sidebar-footer">
        <button class="theme-toggle" onclick="QRR.toggleTheme()">
          <span class="tt-track"><span class="tt-thumb"></span></span>
          <span class="tt-label">${theme === 'dark' ? 'Modo escuro' : 'Modo claro'}</span>
        </button>
        <div class="conn-row">
          <span class="qrr-conn-dot${connected ? ' connected' : ''}"></span>
          <span class="qrr-conn-label">${connected ? 'Conectado' : 'Desconectado'}</span>
          <button class="btn-config" onclick="document.getElementById('config-banner').style.display='flex'" title="Configurar conexão">⚙</button>
        </div>
      </div>`;
  }

  function renderConfigBanner() {
    const url = localStorage.getItem('qrr_sb_url') || '';
    const key = localStorage.getItem('qrr_sb_key') || '';
    const el = document.getElementById('config-banner');
    if (!el) return;
    el.innerHTML = `
      <div style="font-size:18px;margin-top:1px">⚙</div>
      <div style="flex:1">
        <strong style="display:block;margin-bottom:8px;font-size:14px;font-family:var(--font-display)">Conexão Supabase</strong>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div>
            <label style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--warn);display:block;margin-bottom:4px">Project URL</label>
            <input id="sb-url" type="text" value="${url}" placeholder="https://xxxx.supabase.co"
              style="width:100%;padding:8px 11px;border-radius:7px;border:1px solid rgba(178,107,0,0.35);background:var(--surface);font-family:var(--font-mono);font-size:12px;color:var(--ink)"/>
          </div>
          <div>
            <label style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--warn);display:block;margin-bottom:4px">Anon Key</label>
            <input id="sb-key" type="text" value="${key}" placeholder="eyJhbGci..."
              style="width:100%;padding:8px 11px;border-radius:7px;border:1px solid rgba(178,107,0,0.35);background:var(--surface);font-family:var(--font-mono);font-size:12px;color:var(--ink)"/>
          </div>
        </div>
      </div>
      <button onclick="QRR.saveConfig()" class="btn-primary" style="margin-top:20px;align-self:flex-end;white-space:nowrap">Conectar</button>`;
    if (_client) el.style.display = 'none';
  }

  function saveConfig() {
    const url = document.getElementById('sb-url')?.value.trim();
    const key = document.getElementById('sb-key')?.value.trim();
    if (!url || !key) { toast('Preencha URL e Anon Key.', 'error'); return; }
    if (connect(url, key)) {
      toast('Conectado com sucesso');
      document.getElementById('config-banner').style.display = 'none';
      if (typeof onConnected === 'function') onConnected();
    }
  }

  function boot(activeModuleId) {
    initTheme();
    window.addEventListener('DOMContentLoaded', () => {
      init(); renderSidebar(activeModuleId); renderConfigBanner();
      if (_client && typeof onConnected === 'function') onConnected();
    });
  }

  return { getClient, connect, init, toast, boot, saveConfig, renderSidebar,
           weekLabel, setProjetoAtivo, getProjetoAtivo, clearProjetoAtivo,
           toggleTheme, initTheme };
})();