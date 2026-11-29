/**
 * TaskFlow — Dynamic Task Manager & Productivity Tracker (Task 2)
 * Core Architecture:
 *  - State array: tasks = []
 *  - Persistence helpers: saveToLocalStorage(), loadFromLocalStorage()
 *  - Complete CRUD: createTask, renderTasks, openEditModal/updateTask, deleteTask
 *  - HTML5 Drag-and-Drop Reordering + Multi-criteria Filtering & Search
 */

const STORAGE_KEY = "datheon_taskflow_tasks_v1";
const THEME_KEY = "datheon_taskflow_theme";

/** @type {Array<{id: string, title: string, category: string, priority: string, dueDate: string, notes: string, completed: boolean, createdAt: number}>} */
let tasks = [];

const filterState = {
  status: "all",
  category: "all",
  search: "",
  sortBy: "manual"
};

let draggedTaskId = null;

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  loadFromLocalStorage();
  bindEvents();
  renderApp();
});

/* --------------------------------------------------------------------------
   localStorage Persistence Helpers
   -------------------------------------------------------------------------- */
function saveToLocalStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Failed to save tasks to localStorage:", error);
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        tasks = parsed;
        return;
      }
    }
  } catch (error) {
    console.warn("Resetting corrupted localStorage task data:", error);
  }
  tasks = getDefaultDemoTasks();
  saveToLocalStorage();
}

function getDefaultDemoTasks() {
  const today = new Date();
  const formatOffset = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  };

  return [
    {
      id: "task-seed-1",
      title: "Finalize responsive portfolio dark/light theme & project modals",
      category: "Coding",
      priority: "High",
      dueDate: formatOffset(0),
      notes: "Verify keyboard accessibility and mobile hamburger navigation.",
      completed: true,
      createdAt: Date.now() - 3600 * 1000 * 6
    },
    {
      id: "task-seed-2",
      title: "Test MongoDB $geoNear clinic query indexes for Dent AI",
      category: "Work",
      priority: "High",
      dueDate: formatOffset(2),
      notes: "Benchmark latency across 5km and 15km Cairo search radii.",
      completed: false,
      createdAt: Date.now() - 3600 * 1000 * 4
    },
    {
      id: "task-seed-3",
      title: "Review EELU Algorithms & Network Security lecture notes",
      category: "Study",
      priority: "Medium",
      dueDate: formatOffset(4),
      notes: "Focus on graph shortest-path algorithms and ACL packet filtering.",
      completed: false,
      createdAt: Date.now() - 3600 * 1000 * 2
    },
    {
      id: "task-seed-4",
      title: "Publish Datheon internship walkthrough post on LinkedIn",
      category: "Personal",
      priority: "Low",
      dueDate: formatOffset(6),
      notes: "Include live GitHub Pages URL and tag @Datheon.",
      completed: false,
      createdAt: Date.now() - 3600 * 1000
    }
  ];
}

/* --------------------------------------------------------------------------
   CRUD Operations
   -------------------------------------------------------------------------- */
function createTask({ title, category, priority, dueDate, notes }) {
  const newTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim(),
    category,
    priority,
    dueDate: dueDate || "",
    notes: notes.trim(),
    completed: false,
    createdAt: Date.now()
  };

  tasks.unshift(newTask);
  saveToLocalStorage();
  renderApp();
}

function toggleTaskCompleted(id) {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;
  target.completed = !target.completed;
  saveToLocalStorage();
  renderApp();
}

function updateTask(id, updates) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return;

  tasks[index] = {
    ...tasks[index],
    title: updates.title.trim(),
    category: updates.category,
    priority: updates.priority,
    dueDate: updates.dueDate || "",
    notes: updates.notes.trim()
  };

  saveToLocalStorage();
  renderApp();
}

function deleteTask(id, listItemEl) {
  const finalizeRemoval = () => {
    tasks = tasks.filter((t) => t.id !== id);
    saveToLocalStorage();
    renderApp();
  };

  if (listItemEl) {
    listItemEl.classList.add("removing");
    setTimeout(finalizeRemoval, 200);
  } else {
    finalizeRemoval();
  }
}

/* --------------------------------------------------------------------------
   Rendering & Telemetry
   -------------------------------------------------------------------------- */
function renderApp() {
  updateTelemetry();
  renderTaskList();
}

function updateTelemetry() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.getElementById("stat-total").textContent = String(total);
  document.getElementById("stat-active").textContent = String(active);
  document.getElementById("stat-completed").textContent = String(completed);
  document.getElementById("stat-percent").textContent = `${pct}%`;

  const fill = document.getElementById("progress-fill");
  const wrap = document.getElementById("progress-bar-wrap");
  if (fill) fill.style.width = `${pct}%`;
  if (wrap) wrap.setAttribute("aria-valuenow", String(pct));
}

function getFilteredAndSortedTasks() {
  const query = filterState.search.toLowerCase().trim();

  const filtered = tasks.filter((task) => {
    if (filterState.status === "active" && task.completed) return false;
    if (filterState.status === "completed" && !task.completed) return false;
    if (filterState.category !== "all" && task.category !== filterState.category) return false;
    if (query) {
      const hay = `${task.title} ${task.notes} ${task.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (filterState.sortBy === "manual") {
    return filtered;
  }

  const priorityRank = { High: 1, Medium: 2, Low: 3 };

  return [...filtered].sort((a, b) => {
    if (filterState.sortBy === "due") {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (filterState.sortBy === "priority") {
      return (priorityRank[a.priority] || 9) - (priorityRank[b.priority] || 9);
    }
    if (filterState.sortBy === "newest") {
      return b.createdAt - a.createdAt;
    }
    return 0;
  });
}

function renderTaskList() {
  const listEl = document.getElementById("task-list");
  const emptyEl = document.getElementById("empty-state");
  const dragHint = document.getElementById("drag-hint");
  if (!listEl || !emptyEl) return;

  const visibleTasks = getFilteredAndSortedTasks();
  const isManualOrder = filterState.sortBy === "manual";

  if (dragHint) {
    dragHint.textContent = isManualOrder
      ? "💡 Drag any task handle (⋮⋮) to reorder manually."
      : "ℹ️ Switch sort back to 'Drag Order (Manual)' to reorder via drag-and-drop.";
  }

  if (visibleTasks.length === 0) {
    listEl.innerHTML = "";
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  const todayStr = new Date().toISOString().split("T")[0];

  listEl.innerHTML = visibleTasks
    .map((task) => {
      const isOverdue = task.dueDate && !task.completed && task.dueDate < todayStr;
      const isToday = task.dueDate && !task.completed && task.dueDate === todayStr;

      return `
      <li
        class="task-item ${task.completed ? "is-completed" : ""}"
        data-id="${escapeHtml(task.id)}"
        draggable="${isManualOrder ? "true" : "false"}"
      >
        <span class="drag-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>

        <input
          type="checkbox"
          class="task-checkbox"
          aria-label="Mark '${escapeHtml(task.title)}' as complete"
          ${task.completed ? "checked" : ""}
        />

        <div class="task-body">
          <div class="task-title-text">${escapeHtml(task.title)}</div>
          ${task.notes ? `<p class="task-notes-text">${escapeHtml(task.notes)}</p>` : ""}

          <div class="task-badges">
            <span class="badge">${escapeHtml(task.category)}</span>
            <span class="badge badge-priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)} Priority</span>
            ${
              task.dueDate
                ? `<span class="badge ${isOverdue ? "badge-overdue" : ""}">
                    ${isOverdue ? "Overdue · " : isToday ? "Due Today · " : "Due: "}${escapeHtml(task.dueDate)}
                   </span>`
                : ""
            }
          </div>
        </div>

        <div class="task-actions">
          <button type="button" class="action-btn edit-btn" aria-label="Edit task">Edit</button>
          <button type="button" class="action-btn delete-btn" aria-label="Delete task">Delete</button>
        </div>
      </li>
    `;
    })
    .join("");

  attachTaskRowListeners(listEl, isManualOrder);
}

function attachTaskRowListeners(listEl, isManualOrder) {
  listEl.querySelectorAll(".task-item").forEach((itemEl) => {
    const taskId = itemEl.dataset.id;

    itemEl.querySelector(".task-checkbox")?.addEventListener("change", () => {
      toggleTaskCompleted(taskId);
    });

    itemEl.querySelector(".edit-btn")?.addEventListener("click", () => {
      openEditModal(taskId);
    });

    itemEl.querySelector(".delete-btn")?.addEventListener("click", () => {
      deleteTask(taskId, itemEl);
    });

    if (isManualOrder) {
      itemEl.addEventListener("dragstart", () => {
        draggedTaskId = taskId;
        itemEl.classList.add("dragging");
      });

      itemEl.addEventListener("dragend", () => {
        draggedTaskId = null;
        itemEl.classList.remove("dragging");
        listEl.querySelectorAll(".task-item").forEach((el) => el.classList.remove("drag-over"));
      });

      itemEl.addEventListener("dragover", (event) => {
        event.preventDefault();
        if (draggedTaskId && draggedTaskId !== taskId) {
          itemEl.classList.add("drag-over");
        }
      });

      itemEl.addEventListener("dragleave", () => {
        itemEl.classList.remove("drag-over");
      });

      itemEl.addEventListener("drop", (event) => {
        event.preventDefault();
        itemEl.classList.remove("drag-over");
        if (!draggedTaskId || draggedTaskId === taskId) return;

        const fromIdx = tasks.findIndex((t) => t.id === draggedTaskId);
        const toIdx = tasks.findIndex((t) => t.id === taskId);
        if (fromIdx === -1 || toIdx === -1) return;

        const [moved] = tasks.splice(fromIdx, 1);
        tasks.splice(toIdx, 0, moved);
        saveToLocalStorage();
        renderTaskList();
      });
    }
  });
}

/* --------------------------------------------------------------------------
   Event Bindings & Edit Modal
   -------------------------------------------------------------------------- */
function bindEvents() {
  const form = document.getElementById("task-form");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const titleInput = document.getElementById("task-title");
    const categoryInput = document.getElementById("task-category");
    const priorityInput = document.getElementById("task-priority");
    const dueInput = document.getElementById("task-due");
    const notesInput = document.getElementById("task-notes");

    if (!titleInput.value.trim()) {
      titleInput.focus();
      return;
    }

    createTask({
      title: titleInput.value,
      category: categoryInput.value,
      priority: priorityInput.value,
      dueDate: dueInput.value,
      notes: notesInput.value
    });

    titleInput.value = "";
    notesInput.value = "";
    dueInput.value = "";
    titleInput.focus();
  });

  document.querySelectorAll(".status-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".status-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      filterState.status = tab.dataset.status;
      renderTaskList();
    });
  });

  document.getElementById("search-input")?.addEventListener("input", (event) => {
    filterState.search = event.target.value;
    renderTaskList();
  });

  document.getElementById("filter-category")?.addEventListener("change", (event) => {
    filterState.category = event.target.value;
    renderTaskList();
  });

  document.getElementById("sort-by")?.addEventListener("change", (event) => {
    filterState.sortBy = event.target.value;
    renderTaskList();
  });

  document.getElementById("clear-completed-btn")?.addEventListener("click", () => {
    tasks = tasks.filter((t) => !t.completed);
    saveToLocalStorage();
    renderApp();
  });

  document.getElementById("reset-demo-btn")?.addEventListener("click", () => {
    tasks = getDefaultDemoTasks();
    saveToLocalStorage();
    renderApp();
  });

  const modal = document.getElementById("edit-modal");
  const closeModal = () => {
    if (modal) modal.hidden = true;
  };

  document.getElementById("close-edit-modal")?.addEventListener("click", closeModal);
  document.getElementById("cancel-edit-btn")?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  document.getElementById("edit-task-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = document.getElementById("edit-task-id").value;
    const title = document.getElementById("edit-title").value;
    if (!title.trim()) return;

    updateTask(id, {
      title,
      category: document.getElementById("edit-category").value,
      priority: document.getElementById("edit-priority").value,
      dueDate: document.getElementById("edit-due").value,
      notes: document.getElementById("edit-notes").value
    });
    closeModal();
  });
}

function openEditModal(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  const modal = document.getElementById("edit-modal");
  if (!task || !modal) return;

  document.getElementById("edit-task-id").value = task.id;
  document.getElementById("edit-title").value = task.title;
  document.getElementById("edit-category").value = task.category;
  document.getElementById("edit-priority").value = task.priority;
  document.getElementById("edit-due").value = task.dueDate || "";
  document.getElementById("edit-notes").value = task.notes || "";

  modal.hidden = false;
  document.getElementById("edit-title").focus();
}

function initTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") {
    root.setAttribute("data-theme", saved);
  }

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
