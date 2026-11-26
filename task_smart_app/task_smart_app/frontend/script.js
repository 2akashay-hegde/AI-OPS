const API_BASE =
    window.location.origin.includes("127.0.0.1:8000") ||
        window.location.origin.includes("localhost:8000")
        ? ""
        : "http://127.0.0.1:8000";

const TASKS_URL = `${API_BASE}/api/tasks`;

let tasks = [];
let currentFilter = "all";
let editingId = null;

const createForm = document.getElementById("createForm");
const titleInput = document.getElementById("titleInput");
const descInput = document.getElementById("descInput");
const createBtn = document.getElementById("createBtn");
const taskList = document.getElementById("taskList");
const statsEl = document.getElementById("stats");
const errorBox = document.getElementById("errorBox");
const refreshBtn = document.getElementById("refreshBtn");
const filterBtns = document.querySelectorAll(".filter-btn");

function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add("visible");
}

function clearError() {
    errorBox.textContent = "";
    errorBox.classList.remove("visible");
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        ...options,
    });

    if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
            const data = await response.json();
            if (Array.isArray(data.detail)) {
                message = data.detail.map((err) => err.msg).join("; ");
            } else if (data.detail) {
                message = data.detail;
            }
        } catch (_) {
            // ignore non-JSON error body
        }
        throw new Error(message);
    }

    if (response.status === 204) {
        return null;
    }
    return response.json();
}

async function loadTasks() {
    clearError();
    try {
        tasks = await apiRequest(TASKS_URL);
        render();
    } catch (err) {
        statsEl.textContent = "Offline";
        showError(`Could not load tasks from ${TASKS_URL || "/api/tasks"}: ${err.message}`);
    }
}

function updateStats() {
    const completed = tasks.filter((t) => t.completed).length;
    const active = tasks.length - completed;
    statsEl.textContent = `${active} active · ${completed} completed`;
}

function getFilteredTasks() {
    if (currentFilter === "active") return tasks.filter((t) => !t.completed);
    if (currentFilter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
}

function render() {
    updateStats();
    const visibleTasks = getFilteredTasks();
    taskList.innerHTML = "";

    if (visibleTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent =
            tasks.length === 0
                ? "No tasks yet. Add your first task above!"
                : `No ${currentFilter} tasks.`;
        taskList.appendChild(empty);
        return;
    }

    for (const task of visibleTasks) {
        const item = document.createElement("article");
        item.className = `task-item${task.completed ? " completed" : ""}`;

        if (editingId === task.id) {
            const editForm = document.createElement("form");
            editForm.className = "edit-form";

            const editTitle = document.createElement("input");
            editTitle.type = "text";
            editTitle.value = task.title;
            editTitle.minLength = 5;
            editTitle.maxLength = 100;
            editTitle.required = true;

            const editDesc = document.createElement("textarea");
            editDesc.value = task.description || "";
            editDesc.maxLength = 1000;

            const actions = document.createElement("div");
            actions.className = "form-actions";

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn-secondary btn-sm";
            cancelBtn.textContent = "Cancel";
            cancelBtn.onclick = () => {
                editingId = null;
                render();
            };

            const saveBtn = document.createElement("button");
            saveBtn.type = "submit";
            saveBtn.className = "btn-primary btn-sm";
            saveBtn.textContent = "Save";

            actions.append(cancelBtn, saveBtn);
            editForm.append(editTitle, editDesc, actions);

            editForm.onsubmit = async (e) => {
                e.preventDefault();
                await updateTask(task.id, {
                    title: editTitle.value.trim(),
                    description: editDesc.value.trim(),
                    completed: task.completed,
                });
            };

            item.appendChild(editForm);
        } else {
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "task-checkbox";
            checkbox.checked = task.completed;
            checkbox.ariaLabel = `Mark "${task.title}" as completed`;
            checkbox.onchange = () =>
                updateTask(task.id, {
                    title: task.title,
                    description: task.description,
                    completed: checkbox.checked,
                });

            const body = document.createElement("div");
            body.className = "task-body";

            const titleEl = document.createElement("div");
            titleEl.className = "task-title";
            titleEl.textContent = task.title;
            body.appendChild(titleEl);

            if (task.description) {
                const descEl = document.createElement("div");
                descEl.className = "task-desc";
                descEl.textContent = task.description;
                body.appendChild(descEl);
            }

            const actions = document.createElement("div");
            actions.className = "task-actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn-secondary btn-sm";
            editBtn.textContent = "Edit";
            editBtn.onclick = () => {
                editingId = task.id;
                render();
            };

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn-danger btn-sm";
            delBtn.textContent = "Delete";
            delBtn.onclick = () => deleteTask(task.id);

            actions.append(editBtn, delBtn);
            item.append(checkbox, body, actions);
        }

        taskList.appendChild(item);
    }
}

createForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();
    const title = titleInput.value.trim();
    const description = descInput.value.trim();

    if (title.length < 5) {
        showError("Title must be at least 5 characters.");
        return;
    }

    createBtn.disabled = true;
    try {
        const created = await apiRequest(TASKS_URL, {
            method: "POST",
            body: JSON.stringify({ title, description, completed: false }),
        });
        tasks.push(created);
        createForm.reset();
        render();
    } catch (err) {
        showError(err.message);
    } finally {
        createBtn.disabled = false;
    }
});

async function updateTask(id, payload) {
    clearError();
    try {
        const updated = await apiRequest(`${TASKS_URL}/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
        tasks = tasks.map((t) => (t.id === id ? updated : t));
        editingId = null;
        render();
    } catch (err) {
        showError(err.message);
        await loadTasks();
    }
}

async function deleteTask(id) {
    clearError();
    try {
        await apiRequest(`${TASKS_URL}/${id}`, { method: "DELETE" });
        tasks = tasks.filter((t) => t.id !== id);
        if (editingId === id) editingId = null;
        render();
    } catch (err) {
        showError(err.message);
    }
}

filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        render();
    });
});

refreshBtn.addEventListener("click", loadTasks);

loadTasks();
