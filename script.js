const STORAGE_KEY = "todo-pwa-tasks-v1";
const MAX_LENGTH = 200;

const el = {
    form: document.getElementById("add-form"),
    input: document.getElementById("task-input"),
    list: document.getElementById("task-list"),
    empty: document.getElementById("empty-tip"),
    storageTip: document.getElementById("storage-tip"),
    total: document.getElementById("total-count"),
    active: document.getElementById("active-count"),
    done: document.getElementById("done-count"),
    today: document.getElementById("today-count"),
};

let storageOk = true;

function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
}

function newId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadTasks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data
            .filter(item => item && typeof item.text === "string" && item.text.trim())
            .map(item => ({
                id: typeof item.id === "string" ? item.id : newId(),
                text: item.text.slice(0, MAX_LENGTH),
                done: Boolean(item.done),
                createdAt: typeof item.createdAt === "string" ? item.createdAt : todayKey(),
            }));
    } catch (e) {
        storageOk = false;
        el.storageTip.hidden = false;
        return [];
    }
}

let tasks = loadTasks();

function saveTasks() {
    if (!storageOk) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
        storageOk = false;
        el.storageTip.hidden = false;
    }
}

function updateCounts() {
    const today = todayKey();
    el.total.textContent = tasks.length;
    el.active.textContent = tasks.filter(t => !t.done).length;
    el.done.textContent = tasks.filter(t => t.done).length;
    el.today.textContent = tasks.filter(t => t.createdAt === today).length;
    el.empty.hidden = tasks.length > 0;
}

function startEdit(task, textSpan) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "task-edit-input";
    input.value = task.text;
    input.maxLength = MAX_LENGTH;
    let finished = false;

    const finish = save => {
        if (finished) return;
        finished = true;
        const next = input.value.trim();
        if (save && next) {
            task.text = next;
            saveTasks();
        }
        render();
    };

    input.addEventListener("keydown", e => {
        if (e.key === "Enter") finish(true);
        if (e.key === "Escape") finish(false);
    });
    input.addEventListener("blur", () => finish(true));

    textSpan.replaceWith(input);
    input.focus();
    input.select();
}

function createItem(task) {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " is-done" : "");

    const main = document.createElement("div");
    main.className = "task-main";

    const check = document.createElement("button");
    check.type = "button";
    check.className = "task-check";
    check.textContent = "✓";
    check.setAttribute("aria-label", task.done ? "标记未完成" : "标记完成");
    check.onclick = () => {
        task.done = !task.done;
        saveTasks();
        render();
    };

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    main.append(check, text);

    const btns = document.createElement("div");
    btns.className = "task-buttons";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "✎";
    edit.setAttribute("aria-label", "编辑");
    edit.onclick = () => startEdit(task, text);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete";
    del.textContent = "✕";
    del.setAttribute("aria-label", "删除");
    del.onclick = () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        render();
    };

    btns.append(edit, del);
    li.append(main, btns);
    return li;
}

function render() {
    el.list.replaceChildren();
    for (const task of tasks) {
        el.list.appendChild(createItem(task));
    }
    updateCounts();
}

el.form.addEventListener("submit", e => {
    e.preventDefault();
    const value = el.input.value.trim();
    if (!value) return;
    tasks.push({
        id: newId(),
        text: value.slice(0, MAX_LENGTH),
        done: false,
        createdAt: todayKey(),
    });
    el.input.value = "";
    saveTasks();
    render();
    el.input.focus();
});

render();
