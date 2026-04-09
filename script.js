const STORAGE_KEY = "todo-app-items";

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const prioritySelect = document.getElementById("priority-select");
const todoList = document.getElementById("todo-list");
const pendingCount = document.getElementById("pending-count");
const completedCount = document.getElementById("completed-count");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const clearAllBtn = document.getElementById("clear-all-btn");

let todos = loadTodos();
let editingId = null;
let editingText = "";

render();

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = todoInput.value.trim();
  if (!text) return;

  todos.unshift({
    id: createId(),
    text,
    completed: false,
    priority: normalizePriority(prioritySelect.value)
  });

  persistTodos();
  render();
  todoInput.value = "";
  todoInput.focus();
});

todoList.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  if (event.target.type !== "checkbox") return;

  const item = event.target.closest(".todo-item");
  if (!item) return;

  const id = item.dataset.id;
  const targetTodo = todos.find((todo) => todo.id === id);
  if (!targetTodo) return;

  targetTodo.completed = event.target.checked;
  persistTodos();
  render();
});

todoList.addEventListener("click", (event) => {
  const button = event.target;
  if (!(button instanceof HTMLButtonElement)) return;

  const item = button.closest(".todo-item");
  if (!item) return;

  const id = item.dataset.id;

  if (button.classList.contains("delete-btn")) {
    if (editingId === id) {
      editingId = null;
      editingText = "";
    }
    todos = todos.filter((todo) => todo.id !== id);
    persistTodos();
    render();
    return;
  }

  if (button.classList.contains("edit-btn")) {
    const targetTodo = todos.find((todo) => todo.id === id);
    if (!targetTodo) return;
    editingId = id;
    editingText = targetTodo.text;
    render();
    const editInput = todoList.querySelector("input.edit-input");
    if (editInput instanceof HTMLInputElement) editInput.focus();
    return;
  }

  if (button.classList.contains("cancel-btn")) {
    editingId = null;
    editingText = "";
    render();
    return;
  }

  if (button.classList.contains("save-btn")) {
    const nextText = editingText.trim();
    if (!nextText) return;
    const targetTodo = todos.find((todo) => todo.id === id);
    if (!targetTodo) return;
    targetTodo.text = nextText;
    editingId = null;
    editingText = "";
    persistTodos();
    render();
  }
});

todoList.addEventListener("input", (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  if (!event.target.classList.contains("edit-input")) return;
  editingText = event.target.value;
});

todoList.addEventListener("keydown", (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  if (!event.target.classList.contains("edit-input")) return;
  if (!editingId) return;

  const item = event.target.closest(".todo-item");
  if (!item) return;
  const id = item.dataset.id;

  if (event.key === "Escape") {
    editingId = null;
    editingText = "";
    render();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    const nextText = editingText.trim();
    if (!nextText) return;
    const targetTodo = todos.find((todo) => todo.id === id);
    if (!targetTodo) return;
    targetTodo.text = nextText;
    editingId = null;
    editingText = "";
    persistTodos();
    render();
  }
});

clearCompletedBtn.addEventListener("click", () => {
  todos = todos.filter((todo) => !todo.completed);
  persistTodos();
  render();
});

clearAllBtn.addEventListener("click", () => {
  if (todos.length === 0) return;
  const ok = confirm("确定要清空全部任务吗？此操作不可撤销。");
  if (!ok) return;
  todos = [];
  editingId = null;
  editingText = "";
  persistTodos();
  render();
});

function render() {
  todoList.innerHTML = "";

  if (todos.length === 0) {
    const empty = document.createElement("li");
    empty.className = "todo-item empty-state";
    empty.innerHTML = "<p class='todo-text'>空空如也～先写下今天要做的第一件小事吧。</p>";
    todoList.appendChild(empty);
  } else {
    const fragment = document.createDocumentFragment();

    todos.forEach((todo) => {
      const li = document.createElement("li");
      li.className = "todo-item";
      if (todo.completed) li.classList.add("completed");
      li.classList.add(`priority-${normalizePriority(todo.priority)}`);
      li.dataset.id = todo.id;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = todo.completed;
      checkbox.setAttribute("aria-label", `标记任务：${todo.text}`);

      const content = document.createElement("div");
      content.className = "todo-content";

      const meta = document.createElement("div");
      meta.className = "todo-meta";

      const badge = document.createElement("span");
      badge.className = `priority-badge ${normalizePriority(todo.priority)}`;
      badge.textContent = priorityLabel(normalizePriority(todo.priority));

      meta.appendChild(badge);
      content.appendChild(meta);

      let textNode;
      if (todo.id === editingId) {
        const editInput = document.createElement("input");
        editInput.className = "edit-input";
        editInput.value = editingText;
        editInput.setAttribute("aria-label", `编辑任务：${todo.text}`);
        textNode = editInput;
      } else {
        const text = document.createElement("p");
        text.className = "todo-text";
        text.textContent = todo.text;
        textNode = text;
      }

      content.appendChild(textNode);

      const actions = document.createElement("div");
      actions.className = "todo-actions";

      if (todo.id === editingId) {
        const saveBtn = document.createElement("button");
        saveBtn.className = "save-btn";
        saveBtn.type = "button";
        saveBtn.textContent = "保存";
        saveBtn.setAttribute("aria-label", `保存任务：${todo.text}`);

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cancel-btn";
        cancelBtn.type = "button";
        cancelBtn.textContent = "取消";
        cancelBtn.setAttribute("aria-label", `取消编辑：${todo.text}`);

        actions.append(saveBtn, cancelBtn);
      } else {
        const editBtn = document.createElement("button");
        editBtn.className = "edit-btn";
        editBtn.type = "button";
        editBtn.textContent = "编辑";
        editBtn.setAttribute("aria-label", `编辑任务：${todo.text}`);

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.type = "button";
        delBtn.textContent = "删除";
        delBtn.setAttribute("aria-label", `删除任务：${todo.text}`);

        actions.append(editBtn, delBtn);
      }

      li.append(checkbox, content, actions);
      fragment.appendChild(li);
    });

    todoList.appendChild(fragment);
  }

  const done = todos.filter((todo) => todo.completed).length;
  const pending = todos.length - done;
  pendingCount.textContent = `未完成：${pending}`;
  completedCount.textContent = `已完成：${done}`;
  clearCompletedBtn.disabled = done === 0;
  clearAllBtn.disabled = todos.length === 0;
}

function persistTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.text === "string" &&
        typeof item.completed === "boolean"
    ).map((item) => ({
      id: item.id,
      text: item.text,
      completed: item.completed,
      priority: normalizePriority(item.priority)
    }));
  } catch {
    return [];
  }
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizePriority(value) {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "medium";
}

function priorityLabel(value) {
  if (value === "high") return "高优先级";
  if (value === "low") return "低优先级";
  return "中优先级";
}
