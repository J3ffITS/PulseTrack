// =========================================================================
// PulseTrack - Lógica Principal del Frontend (app.js)
// Conecta las 4 vistas de Stitch con la API (/api/dashboard y /api/ping)
// =========================================================================

// 1. Cambiar entre las 4 vistas diseñadas en Stitch
function switchView(viewName) {
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.remove('active');
  });

  const targetSection = document.getElementById('view-' + viewName);
  if (targetSection) {
    targetSection.classList.add('active');
  }

  // Actualizar estado activo de la barra inferior
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-primary/12', 'text-primary', 'font-semibold');
    btn.classList.add('text-on-surface-variant');
  });

  const activeNavBtn = document.getElementById('nav-' + viewName);
  if (activeNavBtn) {
    activeNavBtn.classList.remove('text-on-surface-variant');
    activeNavBtn.classList.add('bg-primary/12', 'text-primary', 'font-semibold');
  }

  // Mostrar/ocultar flecha de volver en el header
  const backBtn = document.getElementById('back-btn');
  if (backBtn) {
    backBtn.classList.toggle('hidden', viewName === 'dashboard');
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 2. Desplegar detalle rápido en la vista Línea de Tiempo
function toggleDetails(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const isHidden = el.classList.contains('hidden');

  document.querySelectorAll('[id^="emp-detail-"]').forEach(d => {
    if (d.id !== id) d.classList.add('hidden');
  });

  el.classList.toggle('hidden', !isHidden);
}

// 3. Mostrar notificación Toast en pantalla
function showToast(msg, iconName = 'check_circle', colorClass = 'text-primary') {
  const toast = document.getElementById('actionToast');
  const toastMsg = document.getElementById('toastMessage');
  const toastIcon = document.getElementById('toastIcon');
  if (!toast || !toastMsg || !toastIcon) return;

  toastMsg.textContent = msg;
  toastIcon.textContent = iconName;
  toastIcon.className = `material-symbols-outlined text-[20px] ${colorClass}`;

  toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-3');
  toast.classList.add('opacity-100', 'translate-y-0');

  setTimeout(() => {
    toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-3');
    toast.classList.remove('opacity-100', 'translate-y-0');
  }, 3200);
}

// 4. Enviar Ping de Atención a través de la API
async function sendSupervisorPing(employeeId, employeeName) {
  try {
    const res = await fetch('/api/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId })
    });
    if (res.ok) {
      showToast(`Ping de alerta enviado al PC de ${employeeName}`, 'notifications_active', 'text-primary');
      return;
    }
  } catch (e) {
    // Modo local sin servidor
  }
  showToast(`Ping visual transmitido al puesto de ${employeeName}`, 'notifications_active', 'text-primary');
}

// 5. Buscador y filtros de la vista Línea de Tiempo
function initTimelineFilters() {
  const searchInput = document.getElementById('timeline-search');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const sortButtons = document.querySelectorAll('.sort-btn');
  const container = document.getElementById('timeline-list');
  if (!container) return;

  let currentTeam = 'all';
  let currentSearch = '';
  let currentSort = 'idle';

  function applyFilters() {
    const cards = Array.from(container.querySelectorAll('.employee-card'));

    const filtered = cards.filter(card => {
      const name = (card.dataset.name || '').toLowerCase();
      const role = (card.dataset.role || '').toLowerCase();
      const team = (card.dataset.team || '').toLowerCase();
      const matchesSearch = name.includes(currentSearch) || role.includes(currentSearch);
      const matchesTeam = currentTeam === 'all' || team === currentTeam.toLowerCase();
      return matchesSearch && matchesTeam;
    });

    filtered.sort((a, b) => {
      if (currentSort === 'idle') return parseInt(b.dataset.idle || 0) - parseInt(a.dataset.idle || 0);
      if (currentSort === 'active') return parseInt(b.dataset.active || 0) - parseInt(a.dataset.active || 0);
      return (a.dataset.name || '').localeCompare(b.dataset.name || '');
    });

    cards.forEach(c => (c.style.display = 'none'));
    filtered.forEach(c => {
      c.style.display = 'block';
      container.appendChild(c);
    });
  }

  searchInput?.addEventListener('input', e => {
    currentSearch = e.target.value.toLowerCase().trim();
    applyFilters();
  });

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => {
        b.classList.remove('bg-primary', 'text-white', 'font-semibold', 'shadow-[0_4px_12px_rgba(37,99,235,0.3)]');
        b.classList.add('liquid-inset', 'text-on-surface-variant');
      });
      btn.classList.remove('liquid-inset', 'text-on-surface-variant');
      btn.classList.add('bg-primary', 'text-white', 'font-semibold', 'shadow-[0_4px_12px_rgba(37,99,235,0.3)]');
      currentTeam = btn.dataset.team || 'all';
      applyFilters();
    });
  });

  sortButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sortButtons.forEach(b => {
        b.classList.remove('bg-primary/15', 'text-primary', 'font-semibold');
        b.classList.add('text-on-surface-variant');
      });
      btn.classList.remove('text-on-surface-variant');
      btn.classList.add('bg-primary/15', 'text-primary', 'font-semibold');
      currentSort = btn.dataset.sort || 'idle';
      applyFilters();
    });
  });
}

// 6. Filtros de Gravedad en Centro de Alertas
function initAlertFilters() {
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => {
        t.classList.remove('bg-secondary-container', 'text-white', 'font-semibold', 'shadow-[0_4px_14px_rgba(220,38,38,0.28)]');
        t.classList.add('liquid-inset', 'text-on-surface-variant');
      });
      tab.classList.remove('liquid-inset', 'text-on-surface-variant');
      tab.classList.add('bg-secondary-container', 'text-white', 'font-semibold', 'shadow-[0_4px_14px_rgba(220,38,38,0.28)]');

      const filterVal = tab.getAttribute('data-filter');
      document.querySelectorAll('.incident-card').forEach(card => {
        if (filterVal === 'all') {
          card.style.display = 'block';
        } else {
          card.style.display = card.getAttribute('data-status') === filterVal ? 'block' : 'none';
        }
      });
    });
  });
}

// 7. Detector en Vivo (Monitorea tu propio mouse/teclado y sincroniza con la API)
let localIdleSeconds = 0;
let localInputsCount = 0;
const DEMO_IDLE_LIMIT = 8; // 8 segundos sin mover el mouse = Alerta de 0 Actividad (Modo Demo)

function onUserInputDetected() {
  localIdleSeconds = 0;
  localInputsCount++;
  const counterEl = document.getElementById('live-inputs-counter');
  if (counterEl) counterEl.textContent = localInputsCount;
  renderLiveEmployeeRow(false);

  // Enviar pulso a la API si el servidor Node.js está corriendo
  fetch('/api/pulse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employeeId: 'emp-demo',
      hasActivity: true,
      keysPerMinute: 55,
      clicksPerMinute: 24,
      activeApp: 'Antigravity IDE / Chrome'
    })
  }).catch(() => {});
}

function renderLiveEmployeeRow(isDeadTime) {
  const dot = document.getElementById('live-emp-dot');
  const statusText = document.getElementById('live-emp-status');
  const barSegment = document.getElementById('live-emp-bar');
  const pulseLabel = document.getElementById('live-emp-pulse');
  if (!dot || !statusText || !barSegment || !pulseLabel) return;

  pulseLabel.textContent = `pulso: ${localIdleSeconds}s`;

  if (isDeadTime) {
    dot.className = 'w-2 h-2 rounded-full bg-secondary animate-ping';
    statusText.textContent = `${localIdleSeconds}s Muerto (0 Act.)`;
    statusText.className = 'text-[10px] font-label-caps text-secondary font-semibold truncate';
    barSegment.className = 'liquid-bar-alert h-full rounded-full animate-pulse transition-colors';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-primary';
    statusText.textContent = 'Activo en PC';
    statusText.className = 'text-[10px] font-label-caps text-primary font-semibold truncate';
    barSegment.className = 'liquid-bar-corp h-full rounded-full transition-colors';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTimelineFilters();
  initAlertFilters();

  window.addEventListener('mousemove', onUserInputDetected);
  window.addEventListener('keydown', onUserInputDetected);
  window.addEventListener('click', onUserInputDetected);

  // Temporizador cada segundo para detectar 0 actividad
  setInterval(() => {
    localIdleSeconds++;
    const isDeadTime = localIdleSeconds >= DEMO_IDLE_LIMIT;
    renderLiveEmployeeRow(isDeadTime);
  }, 1000);
});
