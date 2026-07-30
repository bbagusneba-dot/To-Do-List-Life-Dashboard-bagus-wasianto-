/* ============================================================
   LIFE DASHBOARD — app.js
   Vanilla JavaScript. No frameworks. One file.
   Features:
     - Clock & greeting (with custom name)
     - Focus Timer (Pomodoro) with adjustable duration
     - To-Do List (add, edit, mark done, delete, sort, filter)
       + duplicate prevention
     - Quick Links (add, delete, open)
     - Light / Dark mode
     - All data in localStorage
   ============================================================ */

'use strict';

/* ==================== STORAGE HELPERS ==================== */

const Storage = {
  get(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('localStorage write failed:', e);
    }
  }
};

/* ==================== TOAST ==================== */

let _toastTimer = null;

function showToast(msg, duration = 2400) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
}

/* ==================== MODAL HELPERS ==================== */

function openModal(modalId) {
  document.getElementById(modalId).classList.remove('hidden');
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
  document.getElementById('modal-backdrop').classList.add('hidden');
}

/* ==================== CLOCK & GREETING ==================== */

function initClock() {
  tickClock();
  setInterval(tickClock, 1000);
}

function tickClock() {
  const now = new Date();

  // Time
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('current-time').textContent = `${h}:${m}:${s}`;

  // Date
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').textContent = now.toLocaleDateString(undefined, opts);

  // Greeting
  const hour = now.getHours();
  let greet;
  if (hour < 5)        greet = 'Good night 🌙';
  else if (hour < 12)  greet = 'Good morning ☀️';
  else if (hour < 17)  greet = 'Good afternoon 🌤️';
  else if (hour < 21)  greet = 'Good evening 🌅';
  else                 greet = 'Good night 🌙';

  const name = Storage.get('userName', '');
  document.getElementById('greeting-message').textContent = greet;
  document.getElementById('greeting-name-display').textContent =
    name ? `, ${name}!` : '';
}

/* ---------- Custom Name ---------- */

function initNameEditor() {
  const editBtn    = document.getElementById('edit-name-btn');
  const saveBtn    = document.getElementById('save-name-btn');
  const cancelBtn  = document.getElementById('cancel-name-btn');
  const nameInput  = document.getElementById('name-input');

  editBtn.addEventListener('click', () => {
    nameInput.value = Storage.get('userName', '');
    openModal('name-modal');
    setTimeout(() => nameInput.focus(), 80);
  });

  saveBtn.addEventListener('click', saveName);
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });

  cancelBtn.addEventListener('click', () => closeModal('name-modal'));

  function saveName() {
    const name = nameInput.value.trim();
    Storage.set('userName', name);
    closeModal('name-modal');
    tickClock(); // refresh greeting immediately
    showToast(name ? `Hi, ${name}! 👋` : 'Name cleared.');
  }
}

/* ==================== FOCUS TIMER ==================== */

const Timer = (() => {
  let totalSeconds   = 25 * 60;
  let remainSeconds  = totalSeconds;
  let intervalId     = null;
  let isRunning      = false;

  const display   = () => document.getElementById('timer-display');
  const bar       = () => document.getElementById('timer-progress-bar');
  const startBtn  = () => document.getElementById('start-btn');
  const stopBtn   = () => document.getElementById('stop-btn');
  const resetBtn  = () => document.getElementById('reset-btn');
  const modeLabel = () => document.getElementById('timer-mode-label');

  function setDuration(minutes, label = 'Pomodoro') {
    if (isRunning) stop();
    totalSeconds = minutes * 60;
    remainSeconds = totalSeconds;
    modeLabel().textContent = label;
    render();
  }

  function render() {
    const m = String(Math.floor(remainSeconds / 60)).padStart(2, '0');
    const s = String(remainSeconds % 60).padStart(2, '0');
    display().textContent = `${m}:${s}`;

    const pct = totalSeconds > 0 ? (remainSeconds / totalSeconds) * 100 : 0;
    bar().style.width = `${pct}%`;
    // colour: green when almost done, red when low
    bar().style.background =
      pct > 50 ? 'var(--accent)'  :
      pct > 20 ? 'var(--warning)' :
                 'var(--danger)';

    startBtn().disabled  = isRunning;
    stopBtn().disabled   = !isRunning;
  }

  function tick() {
    if (remainSeconds <= 0) {
      clearInterval(intervalId);
      intervalId = null;
      isRunning = false;
      render();
      showToast('⏰ Time\'s up! Great focus session!', 4000);
      // Try to notify (requires page permission)
      if (Notification.permission === 'granted') {
        new Notification('Focus Session Complete!', {
          body: 'Take a break – you earned it.',
          icon: ''
        });
      }
      return;
    }
    remainSeconds--;
    render();
  }

  function start() {
    if (isRunning || remainSeconds <= 0) return;
    if (Notification.permission === 'default') Notification.requestPermission();
    isRunning = true;
    intervalId = setInterval(tick, 1000);
    render();
  }

  function stop() {
    if (!isRunning) return;
    clearInterval(intervalId);
    intervalId = null;
    isRunning = false;
    render();
  }

  function reset() {
    stop();
    remainSeconds = totalSeconds;
    render();
  }

  function init() {
    render();

    document.getElementById('start-btn').addEventListener('click', start);
    document.getElementById('stop-btn').addEventListener('click', stop);
    document.getElementById('reset-btn').addEventListener('click', reset);

    // Mode chips (Pomodoro / Short / Long)
    document.querySelectorAll('.btn--chip[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.btn--chip[data-mode]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mins = parseInt(btn.dataset.minutes, 10);
        const label = btn.textContent.trim();
        setDuration(mins, label);
        document.getElementById('custom-minutes').value = mins;
      });
    });

    // Custom duration input
    document.getElementById('apply-duration-btn').addEventListener('click', () => {
      const val = parseInt(document.getElementById('custom-minutes').value, 10);
      if (isNaN(val) || val < 1 || val > 99) {
        showToast('Please enter a value between 1 and 99 minutes.');
        return;
      }
      // Deselect mode chips
      document.querySelectorAll('.btn--chip[data-mode]').forEach(b => b.classList.remove('active'));
      setDuration(val, `Custom (${val}m)`);
      showToast(`Timer set to ${val} minute${val !== 1 ? 's' : ''}.`);
    });

    // Also apply on Enter key
    document.getElementById('custom-minutes').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('apply-duration-btn').click();
    });
  }

  return { init };
})();

/* ==================== TO-DO LIST ==================== */

const TodoList = (() => {
  let tasks   = [];   // [{ id, text, done, createdAt }]
  let filter  = 'all';
  let sortBy  = 'default';
  let editId  = null;

  function load() {
    tasks = Storage.get('tasks', []);
  }

  function save() {
    Storage.set('tasks', tasks);
  }

  /* -- Derived list based on filter + sort -- */
  function getVisible() {
    let list = [...tasks];

    // Filter
    if (filter === 'active')    list = list.filter(t => !t.done);
    if (filter === 'completed') list = list.filter(t => t.done);

    // Sort
    if (sortBy === 'az')     list.sort((a, b) => a.text.localeCompare(b.text));
    if (sortBy === 'za')     list.sort((a, b) => b.text.localeCompare(a.text));
    if (sortBy === 'done')   list.sort((a, b) => Number(a.done) - Number(b.done));
    if (sortBy === 'undone') list.sort((a, b) => Number(b.done) - Number(a.done));

    return list;
  }

  /* -- Render -- */
  function render() {
    const ul = document.getElementById('task-list');
    const visible = getVisible();

    if (visible.length === 0) {
      ul.innerHTML = `<li class="empty-state">${
        filter === 'completed' ? 'No completed tasks yet.' :
        filter === 'active'    ? 'Nothing left to do!' :
                                 'Add your first task above ✨'
      }</li>`;
    } else {
      ul.innerHTML = '';
      visible.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item${task.done ? ' task-item--done' : ''}`;
        li.dataset.id = task.id;
        li.innerHTML = `
          <input
            type="checkbox"
            class="task-item__check"
            aria-label="Mark '${escapeHtml(task.text)}' as done"
            ${task.done ? 'checked' : ''}
          />
          <span class="task-item__text">${escapeHtml(task.text)}</span>
          <div class="task-item__actions">
            <button class="task-item__btn edit" title="Edit task" aria-label="Edit task">✏️</button>
            <button class="task-item__btn del"  title="Delete task" aria-label="Delete task">🗑️</button>
          </div>
        `;

        // Toggle done
        li.querySelector('.task-item__check').addEventListener('change', e => {
          toggleDone(task.id, e.target.checked);
        });

        // Edit
        li.querySelector('.task-item__btn.edit').addEventListener('click', () => {
          openEditModal(task.id);
        });

        // Delete
        li.querySelector('.task-item__btn.del').addEventListener('click', () => {
          deleteTask(task.id);
        });

        ul.appendChild(li);
      });
    }

    // Footer counter
    const activeCount = tasks.filter(t => !t.done).length;
    document.getElementById('tasks-left').textContent =
      `${activeCount} task${activeCount !== 1 ? 's' : ''} remaining`;
  }

  /* -- Actions -- */
  function addTask(text) {
    // Prevent duplicates (case-insensitive, trimmed)
    const normalised = text.trim().toLowerCase();
    if (tasks.some(t => t.text.trim().toLowerCase() === normalised)) {
      showToast('⚠️ This task already exists!');
      return false;
    }
    tasks.unshift({
      id: Date.now().toString(),
      text: text.trim(),
      done: false,
      createdAt: Date.now()
    });
    save();
    render();
    return true;
  }

  function toggleDone(id, done) {
    const task = tasks.find(t => t.id === id);
    if (task) { task.done = done; save(); render(); }
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    save();
    render();
    showToast('Task deleted.');
  }

  function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    editId = id;
    document.getElementById('edit-task-input').value = task.text;
    openModal('edit-modal');
    setTimeout(() => document.getElementById('edit-task-input').focus(), 80);
  }

  function saveEdit() {
    const newText = document.getElementById('edit-task-input').value.trim();
    if (!newText) { showToast('Task text cannot be empty.'); return; }

    // Prevent duplicate during edit (allow same text for the same task)
    const normalised = newText.toLowerCase();
    const duplicate = tasks.find(
      t => t.id !== editId && t.text.trim().toLowerCase() === normalised
    );
    if (duplicate) { showToast('⚠️ A task with this name already exists!'); return; }

    const task = tasks.find(t => t.id === editId);
    if (task) { task.text = newText; save(); render(); }
    closeModal('edit-modal');
    editId = null;
  }

  function clearCompleted() {
    const count = tasks.filter(t => t.done).length;
    if (count === 0) { showToast('No completed tasks to clear.'); return; }
    tasks = tasks.filter(t => !t.done);
    save();
    render();
    showToast(`Cleared ${count} completed task${count !== 1 ? 's' : ''}.`);
  }

  /* -- Init -- */
  function init() {
    load();
    render();

    // Add task form
    document.getElementById('add-task-form').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('task-input');
      const text = input.value.trim();
      if (!text) return;
      if (addTask(text)) {
        input.value = '';
        input.focus();
      }
    });

    // Filter chips
    document.querySelectorAll('.todo__filters .btn--chip').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.todo__filters .btn--chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filter = btn.dataset.filter;
        render();
      });
    });

    // Sort select
    document.getElementById('sort-select').addEventListener('change', e => {
      sortBy = e.target.value;
      render();
    });

    // Clear completed
    document.getElementById('clear-done-btn').addEventListener('click', clearCompleted);

    // Edit modal save/cancel
    document.getElementById('save-edit-btn').addEventListener('click', saveEdit);
    document.getElementById('cancel-edit-btn').addEventListener('click', () => {
      closeModal('edit-modal');
      editId = null;
    });
    document.getElementById('edit-task-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') saveEdit();
      if (e.key === 'Escape') { closeModal('edit-modal'); editId = null; }
    });

    // Backdrop click closes modals
    document.getElementById('modal-backdrop').addEventListener('click', () => {
      closeModal('edit-modal');
      closeModal('name-modal');
      editId = null;
    });
  }

  return { init };
})();

/* ==================== QUICK LINKS ==================== */

const QuickLinks = (() => {
  let links = []; // [{ id, name, url }]

  function load() {
    links = Storage.get('quickLinks', [
      { id: '1', name: 'Google',   url: 'https://google.com' },
      { id: '2', name: 'YouTube',  url: 'https://youtube.com' },
      { id: '3', name: 'GitHub',   url: 'https://github.com' }
    ]);
  }

  function save() {
    Storage.set('quickLinks', links);
  }

  function render() {
    const container = document.getElementById('links-list');

    if (links.length === 0) {
      container.innerHTML = '<p class="empty-state">No links yet. Add one below!</p>';
      return;
    }

    container.innerHTML = '';
    links.forEach(link => {
      const div = document.createElement('div');
      div.className = 'link-item';
      div.innerHTML = `
        <a href="${escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer"
           title="${escapeAttr(link.url)}">
          ${escapeHtml(link.name)}
        </a>
        <button class="link-item__del" data-id="${link.id}" title="Remove link" aria-label="Remove ${escapeAttr(link.name)}">✕</button>
      `;
      div.querySelector('.link-item__del').addEventListener('click', () => {
        links = links.filter(l => l.id !== link.id);
        save();
        render();
        showToast('Link removed.');
      });
      container.appendChild(div);
    });
  }

  function init() {
    load();
    render();

    document.getElementById('add-link-form').addEventListener('submit', e => {
      e.preventDefault();
      const nameEl = document.getElementById('link-name');
      const urlEl  = document.getElementById('link-url');
      const name   = nameEl.value.trim();
      let   url    = urlEl.value.trim();

      // Auto-prepend https:// if missing
      if (url && !url.match(/^https?:\/\//i)) url = 'https://' + url;

      try { new URL(url); } catch {
        showToast('Please enter a valid URL.');
        return;
      }

      links.push({ id: Date.now().toString(), name, url });
      save();
      render();
      nameEl.value = '';
      urlEl.value  = '';
      showToast(`"${name}" added to quick links.`);
    });
  }

  return { init };
})();

/* ==================== THEME TOGGLE ==================== */

function initTheme() {
  const saved = Storage.get('theme', 'light');
  applyTheme(saved);

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    Storage.set('theme', next);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('theme-icon').textContent = theme === 'dark' ? '☀️' : '🌙';
}

/* ==================== UTILITY ==================== */

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

/* ==================== BOOT ==================== */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initClock();
  initNameEditor();
  Timer.init();
  TodoList.init();
  QuickLinks.init();
});
