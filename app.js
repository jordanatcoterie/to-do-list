/* ---------------------------------------------------------------
   覚書 — to-do logic. Plain JS, persisted to localStorage.
----------------------------------------------------------------- */

const STORAGE_KEY = "techo.todos.v1";

/** @type {Array<{id:string,text:string,description:string,createdAt:string,dueDate:string|null,completed:boolean,completedAt:string|null}>} */
let todos = [];

// Which task the edit dialog is currently editing, and the control to
// return focus to when it closes.
let editingId = null;
let editReturnFocus = null;

/* ---- Persistence ------------------------------------------------ */

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch (e) {
    todos = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

/* ---- Helpers ---------------------------------------------------- */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// "Jul 21" from a full ISO timestamp (created / completed)
function fmtStamp(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// "Jul 25" from a YYYY-MM-DD date string, parsed in local time
function fmtDue(dateStr) {
  return parseLocalDate(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function isOverdue(todo) {
  if (!todo.dueDate || todo.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parseLocalDate(todo.dueDate) < today;
}

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path class="tick" d="M5 12.5 L10 17.5 L19 6.5" />' +
  "</svg>";

const EDIT_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M4 20 L4 16 L14.5 5.5 L18.5 9.5 L8 20 Z" />' +
  '<path d="M12.5 7.5 L16.5 11.5" />' +
  "</svg>";

/* ---- Rendering -------------------------------------------------- */

function renderItem(todo) {
  const li = document.createElement("li");
  li.className = "todo" + (todo.completed ? " completed" : "");
  li.dataset.id = todo.id;

  // checkbox
  const check = document.createElement("button");
  check.type = "button";
  check.className = "check";
  check.setAttribute("role", "checkbox");
  check.setAttribute("aria-checked", String(todo.completed));
  check.setAttribute("aria-label", todo.text);
  check.innerHTML = CHECK_SVG;
  check.addEventListener("click", () => toggle(todo.id));

  // text + metadata
  const content = document.createElement("div");
  content.className = "content";

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = todo.text;
  content.appendChild(text);

  if (todo.description) {
    const desc = document.createElement("div");
    desc.className = "desc";
    desc.textContent = todo.description;
    content.appendChild(desc);
  }

  const meta = document.createElement("div");
  meta.className = "meta";

  const added = document.createElement("span");
  added.className = "added";
  added.textContent = "added " + fmtStamp(todo.createdAt);
  meta.appendChild(added);

  if (todo.dueDate) {
    const due = document.createElement("span");
    due.className = "due" + (isOverdue(todo) ? " overdue" : "");
    due.textContent = "due " + fmtDue(todo.dueDate);
    meta.appendChild(due);
  }

  const done = document.createElement("span");
  done.className = "done";
  done.textContent = todo.completedAt ? "done " + fmtStamp(todo.completedAt) : "";
  meta.appendChild(done);

  content.appendChild(meta);

  // edit affordance
  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "edit";
  edit.setAttribute("aria-label", "Edit task");
  edit.innerHTML = EDIT_SVG;
  edit.addEventListener("click", () => openEditor(todo.id, edit));

  li.appendChild(check);
  li.appendChild(content);
  li.appendChild(edit);
  return li;
}

function render() {
  const list = document.getElementById("list");
  list.innerHTML = "";
  for (const todo of todos) list.appendChild(renderItem(todo));
  refreshChrome();
}

// summary line + empty-state visibility
function refreshChrome() {
  const summary = document.getElementById("summary");
  const empty = document.getElementById("empty");

  if (todos.length === 0) {
    empty.hidden = false;
    summary.hidden = true;
    return;
  }

  empty.hidden = true;
  summary.hidden = false;
  const open = todos.filter((t) => !t.completed).length;
  const done = todos.length - open;
  summary.textContent = `${open} open · ${done} done`;
}

/* ---- Actions ---------------------------------------------------- */

function addTodo(text, dueDate, description) {
  const todo = {
    id: uid(),
    text: text.trim(),
    description: (description || "").trim(),
    createdAt: new Date().toISOString(),
    dueDate: dueDate || null,
    completed: false,
    completedAt: null,
  };
  todos.push(todo);
  save();

  const el = renderItem(todo);
  el.classList.add("entering");
  document.getElementById("list").appendChild(el);
  // next frame: drop the entering class so it eases in
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("entering")));

  refreshChrome();
}

function toggle(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  todo.completed = !todo.completed;
  todo.completedAt = todo.completed ? new Date().toISOString() : null;
  save();

  const li = document.querySelector('.todo[data-id="' + id + '"]');
  if (li) {
    li.classList.toggle("completed", todo.completed);
    const check = li.querySelector(".check");
    check.setAttribute("aria-checked", String(todo.completed));
    const done = li.querySelector(".meta .done");
    if (done) done.textContent = todo.completed ? "done " + fmtStamp(todo.completedAt) : "";
  }

  refreshChrome();
}

/* ---- Editing ---------------------------------------------------- */

// Open the edit dialog for a task, prefilled with its current values.
function openEditor(id, trigger) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  editingId = id;
  editReturnFocus = trigger || null;

  document.getElementById("edit-title").value = todo.text;
  document.getElementById("edit-desc").value = todo.description || "";
  document.getElementById("edit-due").value = todo.dueDate || "";

  document.getElementById("editor").showModal();
  const title = document.getElementById("edit-title");
  title.focus();
  title.select();
}

// Commit the dialog's fields back to the task being edited.
function saveEdit() {
  const todo = todos.find((t) => t.id === editingId);
  if (!todo) return;

  const title = document.getElementById("edit-title").value.trim();
  if (!title) {
    document.getElementById("edit-title").focus();
    return;
  }

  todo.text = title;
  todo.description = document.getElementById("edit-desc").value.trim();
  todo.dueDate = document.getElementById("edit-due").value || null;
  save();
  render();

  // return focus to the (freshly re-rendered) row's edit button
  const btn = document.querySelector('.todo[data-id="' + editingId + '"] .edit');
  if (btn) editReturnFocus = btn;

  document.getElementById("editor").close();
}

/* ---- Backup: export / import ------------------------------------ */

// Download the current list as a JSON file.
function exportTodos() {
  const blob = new Blob([JSON.stringify(todos, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "techo-todos-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Shape check so a bad/foreign file can't corrupt the list.
function isValidTodo(t) {
  return (
    t && typeof t === "object" &&
    typeof t.id === "string" &&
    typeof t.text === "string" &&
    (t.description === undefined || t.description === null || typeof t.description === "string") &&
    typeof t.createdAt === "string" &&
    (t.dueDate === null || typeof t.dueDate === "string") &&
    typeof t.completed === "boolean" &&
    (t.completedAt === null || typeof t.completedAt === "string")
  );
}

function importTodosFromFile(file, msgEl) {
  const reader = new FileReader();
  reader.onerror = () => { if (msgEl) msgEl.textContent = "couldn't read that file"; };
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(reader.result);
    } catch (e) {
      if (msgEl) msgEl.textContent = "couldn't read that file";
      return;
    }
    if (!Array.isArray(parsed) || !parsed.every(isValidTodo)) {
      if (msgEl) msgEl.textContent = "not a valid backup";
      return;
    }
    const n = parsed.length;
    if (!window.confirm("Replace your current list with " + n + " task" + (n === 1 ? "" : "s") + " from this backup?")) return;
    todos = parsed;
    save();
    render();
    if (msgEl) msgEl.textContent = "imported " + n + " task" + (n === 1 ? "" : "s");
  };
  reader.readAsText(file);
}

/* ---- Masthead date ---------------------------------------------- */

function fillMasthead() {
  const now = new Date();
  document.getElementById("dow").textContent = now
    .toLocaleDateString("en-US", { weekday: "long" })
    .toUpperCase();
  document.getElementById("month").textContent = now.toLocaleDateString("en-US", { month: "long" });
  document.getElementById("day").textContent = now.getDate();
  document.getElementById("year").textContent = now.getFullYear();
  renderMiniCalendar();
}

// Mini month calendar in the masthead — current month, today highlighted.
function renderMiniCalendar() {
  const el = document.getElementById("mini-cal");
  if (!el) return;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const firstWeekday = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = ["S", "M", "T", "W", "T", "F", "S"].map(
    (d) => '<span class="cal-dow">' + d + "</span>"
  );
  for (let i = 0; i < firstWeekday; i++) cells.push('<span class="cal-day"></span>');
  for (let d = 1; d <= daysInMonth; d++) {
    let cls = "cal-day";
    if (d === today) cls += " is-today";
    else if (d < today) cls += " is-past";
    cells.push('<span class="' + cls + '">' + d + "</span>");
  }
  el.innerHTML = '<div class="mini-cal-grid">' + cells.join("") + "</div>";
}

/* ---- Grid alignment --------------------------------------------- */

// Shift the page's background grid so a vertical line falls exactly on the
// content column's left edge. Vertical rhythm is handled in CSS (whole
// cells); this only fixes the horizontal phase, which shifts as the
// centred column moves with the viewport width.
function alignGrid() {
  const cell =
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell")) || 26;
  const wrap = document.querySelector(".wrap");
  if (!wrap) return;
  const padLeft = parseFloat(getComputedStyle(wrap).paddingLeft) || 0;
  const contentLeft = wrap.getBoundingClientRect().left + padLeft;
  const x = ((contentLeft % cell) + cell) % cell;
  document.body.style.backgroundPosition = x + "px -1px";
}

/* ---- Wire up ---------------------------------------------------- */

function init() {
  fillMasthead();
  load();
  render();
  alignGrid();
  window.addEventListener("resize", alignGrid);

  const form = document.getElementById("add-form");
  const input = document.getElementById("task-input");
  const desc = document.getElementById("desc-input");
  const due = document.getElementById("due-input");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    addTodo(text, due.value || null, desc.value);
    input.value = "";
    desc.value = "";
    due.value = "";
    input.focus();
  });

  // progressive disclosure: keep the form to just the title until the user
  // engages, then reveal the description + due + add button on a card.
  const addHasContent = () =>
    input.value.trim() !== "" || desc.value.trim() !== "" || due.value !== "";

  form.addEventListener("focusin", () => form.classList.add("is-writing"));
  form.addEventListener("focusout", (e) => {
    // stay open while focus is still somewhere inside the form
    if (e.relatedTarget && form.contains(e.relatedTarget)) return;
    // otherwise collapse back to the minimal state, unless a task is in progress
    if (!addHasContent()) form.classList.remove("is-writing");
  });

  // edit dialog
  const editor = document.getElementById("editor");
  document.getElementById("editor-form").addEventListener("submit", (e) => {
    e.preventDefault();
    saveEdit();
  });
  document.getElementById("edit-cancel").addEventListener("click", () => editor.close());
  // click on the backdrop (the dialog element itself) dismisses
  editor.addEventListener("click", (e) => {
    if (e.target === editor) editor.close();
  });
  editor.addEventListener("close", () => {
    editingId = null;
    if (editReturnFocus && document.contains(editReturnFocus)) editReturnFocus.focus();
    editReturnFocus = null;
  });

  // backup: export / import
  const importInput = document.getElementById("import-input");
  const toolMsg = document.getElementById("tool-msg");
  document.getElementById("export-btn").addEventListener("click", exportTodos);
  document.getElementById("import-btn").addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files && importInput.files[0];
    if (file) importTodosFromFile(file, toolMsg);
    importInput.value = ""; // allow re-selecting the same file
  });

  // the title is intentionally not auto-focused, so the add form stays
  // collapsed (title only) until the user engages with it.

  // progressive enhancement: offline + installable.
  // On a new deploy the updated worker activates (skipWaiting + clients.claim)
  // and takes control of this page; reload once so it swaps to the fresh
  // assets instead of showing the previously cached version. Guarded so the
  // first-ever install (no prior controller) doesn't reload, and so it can't loop.
  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || !hadController) return;
      reloading = true;
      window.location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
}

document.addEventListener("DOMContentLoaded", init);
