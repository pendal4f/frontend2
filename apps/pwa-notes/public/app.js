const STORAGE_KEY = "pwa_tasks_v1";

function qs(id) {
  return document.getElementById(id);
}

function now() {
  return Date.now();
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString("ru-RU");
  } catch {
    return "";
  }
}

function toast(msg) {
  const el = qs("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function render() {
  const view = qs("view");
  const isAbout = location.pathname.endsWith("/about.html") || location.pathname.endsWith("about.html");

  if (isAbout) {
    view.innerHTML = `
      <div class="task">
        <div>
          <div class="task__text">О приложении</div>
          <div class="task__meta">
            Это учебное PWA: офлайн‑работа, Service Worker, манифест, WebSocket и push‑уведомления.
          </div>
        </div>
      </div>
    `;
    return;
  }

  const tasks = loadTasks().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (tasks.length === 0) {
    view.innerHTML = `<div class="hint">Пока нет задач. Добавьте первую — она сохранится локально.</div>`;
    return;
  }

  view.innerHTML = tasks
    .map((t) => {
      const reminder = t.reminder
        ? `<div class="task__meta">Напоминание: <b>${formatDate(t.reminder)}</b></div>`
        : `<div class="task__meta">Без напоминания</div>`;
      return `
        <div class="task" data-id="${t.id}">
          <div>
            <div class="task__text">${escapeHtml(t.text)}</div>
            <div class="task__meta">Создано: ${formatDate(t.createdAt)}</div>
            ${reminder}
          </div>
          <div class="task__right">
            <button class="btn btn--ghost" data-action="delete" type="button">Удалить</button>
          </div>
        </div>
      `;
    })
    .join('<div class="spacer"></div>');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch (err) {
    console.warn("SW error", err);
  }
}

function urlB64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

async function subscribeToPush() {
  if (!("serviceWorker" in navigator)) throw new Error("Service Worker не поддерживается");
  const reg = await navigator.serviceWorker.ready;

  const keyResp = await fetch("/api/push/public-key");
  const { publicKey } = await keyResp.json();

  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlB64ToUint8Array(publicKey),
  });

  await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub),
  });

  localStorage.setItem("push_endpoint", sub.endpoint);
  toast("Уведомления включены");
}

async function unsubscribeFromPush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) {
    toast("Подписка не найдена");
    return;
  }

  await fetch("/api/push/unsubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });

  await sub.unsubscribe();
  localStorage.removeItem("push_endpoint");
  toast("Уведомления отключены");
}

function bindUi() {
  const form = qs("taskForm");
  const textEl = qs("taskText");
  const reminderEl = qs("taskReminder");

  const socket = window.io ? window.io() : null;
  if (socket) {
    socket.on("taskAdded", (payload) => {
      const text = payload?.text ? String(payload.text) : "";
      if (text) toast(`Добавлено: ${text}`);
    });
  }

  if (form && textEl && reminderEl) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = String(textEl.value || "").trim();
      if (!text) return;

    const id = crypto.randomUUID ? crypto.randomUUID() : `${now()}_${Math.random().toString(16).slice(2)}`;
    const createdAt = now();
    const reminder = reminderEl.value ? Number(new Date(reminderEl.value).getTime()) : null;

    const tasks = loadTasks();
    const task = { id, text, createdAt, reminder: reminder && reminder > now() ? reminder : null };
    tasks.push(task);
    saveTasks(tasks);
    render();

    textEl.value = "";
    reminderEl.value = "";

    if (socket) socket.emit("newTask", { id, text, reminder: task.reminder });

    if (task.reminder) {
      try {
        await fetch("/api/reminders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, text, reminder: task.reminder }),
        });
      } catch {
        // локально задача уже сохранена — просто игнорируем сетевую ошибку
      }
    }
    });

    qs("view").addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button[data-action]");
      if (!btn) return;
    const action = btn.getAttribute("data-action");
    const card = btn.closest?.(".task");
    const id = card?.getAttribute("data-id");
    if (!id) return;

    if (action === "delete") {
      const tasks = loadTasks().filter((t) => t.id !== id);
      saveTasks(tasks);
      render();
      toast("Удалено");
      }
    });
  }

  const btnSub = qs("btnSub");
  if (btnSub) {
    btnSub.addEventListener("click", async () => {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast("Необходимо разрешить уведомления.");
          return;
        }
        await subscribeToPush();
      } catch {
        toast("Не удалось включить уведомления");
      }
    });
  }

  const btnUnsub = qs("btnUnsub");
  if (btnUnsub) {
    btnUnsub.addEventListener("click", async () => {
      try {
        await unsubscribeFromPush();
      } catch {
        toast("Не удалось отключить уведомления");
      }
    });
  }
}

registerServiceWorker().finally(() => {
  bindUi();
  render();
});
