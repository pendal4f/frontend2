import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { shopApi } from "../api/shopApi";
import { ROLE_LABELS, canManageUsers } from "../lib/roles";

const ROLE_OPTIONS = ["USER", "SELLER", "ADMIN"];

export default function UsersPage({ user }) {
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");

  const load = async () => {
    setError("");
    setBusy(true);
    try {
      const data = await shopApi.listUsers();
      setUsers(data?.users ?? []);
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось загрузить пользователей");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const update = async (id, patch) => {
    setSavingId(id);
    setError("");
    try {
      const data = await shopApi.updateUser(id, patch);
      const next = data?.user;
      setUsers((prev) => prev.map((u) => (u.id === id ? next : u)));
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось сохранить");
    } finally {
      setSavingId("");
    }
  };

  if (!canManageUsers(user?.role)) {
    return (
      <div className="container">
        <div className="panel" style={{ padding: 16 }}>
          <h2 style={{ margin: 0 }}>Нет доступа</h2>
          <div className="hint">Раздел доступен только роли «Администратор».</div>
          <div className="spacer" />
          <Link className="btn btn--ghost" to="/товары">
            ← К товарам
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="panel" style={{ padding: 16 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>Пользователи</h2>
            <div className="hint">Администратор может менять роли и блокировать пользователей.</div>
          </div>
          <button className="btn btn--ghost" onClick={load} disabled={busy}>
            Обновить
          </button>
        </div>

        {error ? <div className="toast toast--error">{error}</div> : null}

        <div className="spacer" />

        {busy ? (
          <div>Загрузка…</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "10px 8px" }}>Email</th>
                  <th style={{ textAlign: "left", padding: "10px 8px" }}>Имя</th>
                  <th style={{ textAlign: "left", padding: "10px 8px" }}>Роль</th>
                  <th style={{ textAlign: "left", padding: "10px 8px" }}>Статус</th>
                  <th style={{ padding: "10px 8px" }} />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>{u.email}</td>
                    <td style={{ padding: "10px 8px" }}>
                      {u.first_name} {u.last_name}
                    </td>
                    <td style={{ padding: "10px 8px" }}>
                      <select
                        className="input"
                        value={u.role}
                        disabled={savingId === u.id}
                        onChange={(e) => update(u.id, { role: e.target.value })}
                        style={{ maxWidth: 220 }}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r] || r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: "10px 8px" }}>
                      {u.blockedAt ? <span style={{ color: "rgba(255,77,109,0.95)" }}>Заблокирован</span> : "Активен"}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "right" }}>
                      <button
                        className="btn btn--ghost"
                        disabled={savingId === u.id}
                        onClick={() => update(u.id, { blocked: !Boolean(u.blockedAt) })}
                      >
                        {u.blockedAt ? "Разблокировать" : "Заблокировать"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

