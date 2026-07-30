/* ============================================================
   LIFE DASHBOARD — app.js  (Dark Admin UI edition)
   ============================================================ */
'use strict';

/* ==================== STORAGE ==================== */
const Storage = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) { console.warn(e); }
  }
};

/* ==================== TOAST ==================== */
let _toastTimer = null;
function showToast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}

/* ==================== MODAL ==================== */
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  document.getElementById('modal-backdrop').classList.remove('hidden');
}
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  document.getElementById('modal-backdrop').classList.add('hidden');
}

/* ==================== ESCAPE ==================== */
function esc(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

/* ==================== SIDEBAR NAVIGATION ==================== */
function initSidebar() {
  const sidebar   = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebar-toggle');
  const mobileBtn = document.getElementById('mobile-menu-btn');

  // Collapsed state
  const isCollapsed = Storage.get('sidebarCollapsed', false);
  if (isCollapsed) sidebar.classList.add('collapsed');

  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    Storage.set('sidebarCollapsed', sidebar.classList.contains('collapsed'));
  });

  // Mobile overlay
  mobileBtn.addEventListener('click', () => sidebar.classList.toggle('mobile-open'));
  document.addEventListener('click', e => {
    if (window.innerWidth <= 700 &&
        sidebar.classList.contains('mobile-open') &&
        !sidebar.contains(e.target) &&
        e.target !== mobileBtn) {
      sidebar.classList.remove('mobile-open');
    }
  });

  // Nav links → section switching
  document.querySelectorAll('.sidebar__link[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      switchSection(link.dataset.section);
      if (window.innerWidth <= 700) sidebar.classList.remove('mobile-open');
    });
  });

  // Dashboard card "view all" / "manage" actions
  document.querySelectorAll('[data-goto]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      switchSection(el.dataset.goto);
    });
  });
}

function switchSection(name) {
  // Deactivate all
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar__link[data-section]').forEach(l => l.classList.remove('active'));

  // Activate target
  const section = document.getElementById(`section-${name}`);
  const link    = document.querySelector(`.sidebar__link[data-section="${name}"]`);
  if (section) section.classList.add('active');
  if (link)    link.classList.add('active');

  // Update topbar breadcrumb
  const labels = { dashboard: 'Dashboard', tasks: 'To-Do List', timer: 'Focus Timer', links: 'Quick Links' };
  document.getElementById('topbar-section-title').textContent = labels[name] || name;
}

/* ==================== CLOCK & GREETING ==================== */
function initClock() {
  tickClock();
  setInterval(tickClock, 1000);
}

function tickClock() {
  const now  = new Date();
  const h    = String(now.getHours()).padStart(2,'0');
  const m    = String(now.getMinutes()).padStart(2,'0');
  const s    = String(now.getSeconds()).padStart(2,'0');
  document.getElementById('current-time').textContent = `${h}:${m}:${s}`;

  const dateStr = now.toLocaleDateString(undefined, { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  document.getElementById('current-date').textContent = dateStr;
  document.getElementById('greeting-date-big').textContent = dateStr;

  const hour = now.getHours();
  let greet =
    hour < 5  ? 'Good night 🌙' :
    hour < 12 ? 'Good morning ☀️' :
    hour < 17 ? 'Good afternoon 🌤️' :
    hour < 21 ? 'Good evening 🌅' : 'Good night 🌙';
  document.getElementById('greeting-message').textContent = greet;

  const name = Storage.get('userName', '');
  document.getElementById('greeting-name').textContent = name || 'User';
  document.getElementById('sidebar-user-name').textContent = name || 'User';
  document.getElementById('sidebar-avatar').textContent = name ? name[0].toUpperCase() : 'U';
}

/* ==================== NAME EDITOR ==================== */
function initNameEditor() {
  const openFn = () => {
    document.getElementById('name-input').value = Storage.get('userName', '');
    openModal('name-modal');
    setTimeout(() => document.getElementById('name-input').focus(), 80);
  };

  document.getElementById('edit-name-btn').addEventListener('click', e => { e.preventDefault(); openFn(); });

  const save = () => {
    const name = document.getElementById('name-input').value.trim();
    Storage.set('userName', name);
    closeModal('name-modal');
    tickClock();
    showToast(name ? `Hi, ${name}! 👋` : 'Name cleared.');
  };

  document.getElementById('save-name-btn').addEventListener('click', save);
  document.getElementById('name-input').addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
  document.getElementById('cancel-name-btn').addEventListener('click',  () => closeModal('name-modal'));
  document.getElementById('cancel-name-btn2').addEventListener('click', () => closeModal('name-modal'));
}

/* ==================== THEME ==================== */
function initTheme() {
  applyTheme(Storage.get('theme', 'dark'));

  const toggle = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    Storage.set('theme', next);
  };

  document.getElementById('theme-toggle').addEventListener('click', toggle);
  document.getElementById('theme-nav-btn').addEventListener('click', e => { e.preventDefault(); toggle(); });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  document.getElementById('theme-icon').textContent     = isDark ? '☀️' : '🌙';
  document.getElementById('theme-nav-icon').textContent = isDark ? '☀️' : '🌙';
  document.getElementById('theme-nav-text').textContent = isDark ? 'Light Mode' : 'Dark Mode';
}

/* ==================== FOCUS TIMER ==================== */
const Timer = (() => {
  const CIRCUMFERENCE = 2 * Math.PI * 88; // r=88

  let totalSec   = 25 * 60;
  let remainSec  = totalSec;
  let intervalId = null;
  let running    = false;

  const el = {
    display: () => document.getElementById('timer-display'),
    ring:    () => document.getElementById('timer-ring'),
    label:   () => document.getElementById('timer-mode-label'),
    start:   () => document.getElementById('start-btn'),
    stop:    () => document.getElementById('stop-btn'),
    reset:   () => document.getElementById('reset-btn'),
  };

  function setDuration(mins, label = 'Pomodoro') {
    if (running) stop();
    totalSec  = mins * 60;
    remainSec = totalSec;
    el.label().textContent = label;
    render();
  }

  function render() {
    const m = String(Math.floor(remainSec / 60)).padStart(2,'0');
    const s = String(remainSec % 60).padStart(2,'0');
    el.display().textContent = `${m}:${s}`;

    const pct    = totalSec > 0 ? remainSec / totalSec : 0;
    const offset = CIRCUMFERENCE * (1 - pct);
    el.ring().style.strokeDasharray  = CIRCUMFERENCE;
    el.ring().style.strokeDashoffset = offset;
    el.ring().style.stroke =
      pct > 0.5 ? 'var(--accent)' :
      pct > 0.2 ? 'var(--orange)' : 'var(--red)';

    el.start().disabled = running;
    el.stop().disabled  = !running;
  }

  function tick() {
    if (remainSec <= 0) {
      clearInterval(intervalId); intervalId = null; running = false;
      render();
      showToast("⏰ Time's up! Great focus session!", 4000);
      if (Notification.permission === 'granted')
        new Notification('Focus Session Done!', { body: 'Take a well-deserved break.' });
      return;
    }
    remainSec--;
    render();
  }

  function start() {
    if (running || remainSec <= 0) return;
    if (Notification.permission === 'default') Notification.requestPermission();
    running = true;
    intervalId = setInterval(tick, 1000);
    render();
  }

  function stop() {
    clearInterval(intervalId); intervalId = null; running = false; render();
  }

  function reset() { stop(); remainSec = totalSec; render(); }

  function init() {
    render();
    el.start().addEventListener('click', start);
    el.stop().addEventListener('click', stop);
    el.reset().addEventListener('click', reset);

    document.querySelectorAll('.chip[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.chip[data-mode]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mins = parseInt(btn.dataset.minutes, 10);
        setDuration(mins, btn.textContent.trim());
        document.getElementById('custom-minutes').value = mins;
      });
    });

    document.getElementById('apply-duration-btn').addEventListener('click', () => {
      const val = parseInt(document.getElementById('custom-minutes').value, 10);
      if (isNaN(val) || val < 1 || val > 99) { showToast('Enter a value between 1 and 99.'); return; }
      document.querySelectorAll('.chip[data-mode]').forEach(b => b.classList.remove('active'));
      setDuration(val, `Custom (${val}m)`);
      showToast(`Timer set to ${val} min.`);
    });

    document.getElementById('custom-minutes').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('apply-duration-btn').click();
    });
  }

  return { init };
})();

/* ==================== TO-DO LIST ==================== */
const TodoList = (() => {
  let tasks  = [];
  let filter = 'all';
  let sortBy = 'default';
  let editId = null;

  function load()  { tasks = Storage.get('tasks', []); }
  function save()  { Storage.set('tasks', tasks); }

  function getVisible() {
    let list = [...tasks];
    if (filter === 'active')    list = list.filter(t => !t.done);
    if (filter === 'completed') list = list.filter(t =>  t.done);
    if (sortBy === 'az')    list.sort((a,b) => a.text.localeCompare(b.text));
    if (sortBy === 'za')    list.sort((a,b) => b.text.localeCompare(a.text));
    if (sortBy === 'done')  list.sort((a,b) => Number(a.done) - Number(b.done));
    if (sortBy === 'undone') list.sort((a,b) => Number(b.done) - Number(a.done));
    return list;
  }

  function render() {
    const ul = document.getElementById('task-list');
    const visible = getVisible();

    if (visible.length === 0) {
      ul.innerHTML = `<li class="empty-state">${
        filter === 'completed' ? 'No completed tasks yet.' :
        filter === 'active'    ? 'All done! 🎉' :
                                 'Add your first task above ✨'
      }</li>`;
    } else {
      ul.innerHTML = '';
      visible.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item${task.done ? ' task-item--done' : ''}`;
        li.dataset.id = task.id;
        li.innerHTML = `
          <input type="checkbox" class="task-item__check" ${task.done ? 'checked' : ''} />
          <span class="task-item__text">${esc(task.text)}</span>
          <div class="task-item__actions">
            <button class="task-item__btn edit" title="Edit">✏️</button>
            <button class="task-item__btn del"  title="Delete">🗑️</button>
          </div>`;
        li.querySelector('.task-item__check').addEventListener('change', e => toggleDone(task.id, e.target.checked));
        li.querySelector('.task-item__btn.edit').addEventListener('click', () => openEditModal(task.id));
        li.querySelector('.task-item__btn.del').addEventListener('click',  () => deleteTask(task.id));
        ul.appendChild(li);
      });
    }

    const active = tasks.filter(t => !t.done).length;
    document.getElementById('tasks-left').textContent = `${active} task${active !== 1 ? 's' : ''} remaining`;

    // Update sidebar badge & stats
    document.getElementById('sidebar-task-count').textContent = active || '';
    document.getElementById('stat-total').textContent  = tasks.length;
    document.getElementById('stat-done').textContent   = tasks.filter(t => t.done).length;
    document.getElementById('stat-active').textContent = active;

    renderMiniList();
  }

  function renderMiniList() {
    const ul = document.getElementById('mini-task-list');
    const recent = tasks.slice(0, 5);
    if (recent.length === 0) { ul.innerHTML = '<li class="empty-state">No tasks yet.</li>'; return; }
    ul.innerHTML = '';
    recent.forEach(t => {
      const li = document.createElement('li');
      li.className = `mini-task-item ${t.done ? 'mini-task-item--done' : 'mini-task-item--active'}`;
      li.innerHTML = `<span class="mini-task-item__dot"></span>${esc(t.text)}`;
      ul.appendChild(li);
    });
  }

  function addTask(text) {
    const norm = text.trim().toLowerCase();
    if (tasks.some(t => t.text.trim().toLowerCase() === norm)) {
      showToast('⚠️ This task already exists!'); return false;
    }
    tasks.unshift({ id: Date.now().toString(), text: text.trim(), done: false, createdAt: Date.now() });
    save(); render(); return true;
  }

  function toggleDone(id, done) {
    const t = tasks.find(t => t.id === id);
    if (t) { t.done = done; save(); render(); }
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    save(); render(); showToast('Task deleted.');
  }

  function openEditModal(id) {
    const t = tasks.find(t => t.id === id); if (!t) return;
    editId = id;
    document.getElementById('edit-task-input').value = t.text;
    openModal('edit-modal');
    setTimeout(() => document.getElementById('edit-task-input').focus(), 80);
  }

  function saveEdit() {
    const newText = document.getElementById('edit-task-input').value.trim();
    if (!newText) { showToast('Task cannot be empty.'); return; }
    const dup = tasks.find(t => t.id !== editId && t.text.trim().toLowerCase() === newText.toLowerCase());
    if (dup) { showToast('⚠️ A task with this name already exists!'); return; }
    const t = tasks.find(t => t.id === editId);
    if (t) { t.text = newText; save(); render(); }
    closeModal('edit-modal'); editId = null;
  }

  function clearDone() {
    const n = tasks.filter(t => t.done).length;
    if (!n) { showToast('No completed tasks.'); return; }
    tasks = tasks.filter(t => !t.done);
    save(); render(); showToast(`Cleared ${n} task${n !== 1 ? 's' : ''}.`);
  }

  function init() {
    load(); render();

    document.getElementById('add-task-form').addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('task-input');
      if (addTask(inp.value)) { inp.value = ''; inp.focus(); }
    });

    document.querySelectorAll('.todo__filters .chip').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.todo__filters .chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active'); filter = btn.dataset.filter; render();
      });
    });

    document.getElementById('sort-select').addEventListener('change', e => { sortBy = e.target.value; render(); });
    document.getElementById('clear-done-btn').addEventListener('click', clearDone);

    document.getElementById('save-edit-btn').addEventListener('click', saveEdit);
    document.getElementById('cancel-edit-btn').addEventListener('click',  () => { closeModal('edit-modal'); editId = null; });
    document.getElementById('cancel-edit-btn2').addEventListener('click', () => { closeModal('edit-modal'); editId = null; });
    document.getElementById('edit-task-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') saveEdit();
      if (e.key === 'Escape') { closeModal('edit-modal'); editId = null; }
    });

    document.getElementById('modal-backdrop').addEventListener('click', () => {
      closeModal('edit-modal'); closeModal('name-modal'); editId = null;
    });
  }

  return { init };
})();

/* ==================== QUICK LINKS ==================== */
const QuickLinks = (() => {
  let links = [];

  function load() {
    links = Storage.get('quickLinks', [
      { id:'1', name:'Google',  url:'https://google.com' },
      { id:'2', name:'YouTube', url:'https://youtube.com' },
      { id:'3', name:'GitHub',  url:'https://github.com' }
    ]);
  }

  function save() { Storage.set('quickLinks', links); }

  function render() {
    const grid = document.getElementById('links-list');
    const mini = document.getElementById('mini-links-list');

    document.getElementById('stat-links').textContent = links.length;

    if (links.length === 0) {
      grid.innerHTML = '<p class="empty-state">No links yet.</p>';
      mini.innerHTML = '<p class="empty-state">No links yet.</p>';
      return;
    }

    grid.innerHTML = '';
    mini.innerHTML = '';

    links.forEach(link => {
      // Full grid item
      const div = document.createElement('div');
      div.className = 'link-item';
      div.innerHTML = `
        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.name)}</a>
        <button class="link-item__del" data-id="${link.id}" title="Remove">✕</button>`;
      div.querySelector('.link-item__del').addEventListener('click', () => {
        links = links.filter(l => l.id !== link.id);
        save(); render(); showToast('Link removed.');
      });
      grid.appendChild(div);

      // Mini pill on dashboard
      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'mini-link-btn';
      a.textContent = link.name;
      mini.appendChild(a);
    });
  }

  function init() {
    load(); render();

    document.getElementById('add-link-form').addEventListener('submit', e => {
      e.preventDefault();
      const nameEl = document.getElementById('link-name');
      const urlEl  = document.getElementById('link-url');
      const name   = nameEl.value.trim();
      let   url    = urlEl.value.trim();
      if (!url.match(/^https?:\/\//i)) url = 'https://' + url;
      try { new URL(url); } catch { showToast('Please enter a valid URL.'); return; }
      links.push({ id: Date.now().toString(), name, url });
      save(); render();
      nameEl.value = ''; urlEl.value = '';
      showToast(`"${name}" added!`);
    });
  }

  return { init };
})();

/* ==================== BOOT ==================== */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initClock();
  initNameEditor();
  initSidebar();
  Timer.init();
  TodoList.init();
  QuickLinks.init();
});
