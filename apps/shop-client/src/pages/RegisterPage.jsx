import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { shopApi } from "../api/shopApi";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    password: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setOk(false);
    setBusy(true);
    try {
      await shopApi.register(form);
      setOk(true);
      setTimeout(() => navigate("/вход"), 700);
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось зарегистрироваться");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="panel" style={{ padding: 18, maxWidth: 560, margin: "0 auto" }}>
        <h2 style={{ margin: 0 }}>Регистрация</h2>
        <div className="hint">После регистрации роль по умолчанию — «Пользователь».</div>
        <div className="spacer" />
        <form onSubmit={submit} className="row" style={{ flexDirection: "column" }}>
          <label>
            <div className="hint">Email</div>
            <input
              className="input"
              value={form.email}
              onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
            />
          </label>
          <div className="row">
            <label style={{ flex: 1, minWidth: 240 }}>
              <div className="hint">Имя</div>
              <input
                className="input"
                value={form.first_name}
                onChange={(e) => setForm((s) => ({ ...s, first_name: e.target.value }))}
              />
            </label>
            <label style={{ flex: 1, minWidth: 240 }}>
              <div className="hint">Фамилия</div>
              <input
                className="input"
                value={form.last_name}
                onChange={(e) => setForm((s) => ({ ...s, last_name: e.target.value }))}
              />
            </label>
          </div>
          <label>
            <div className="hint">Пароль</div>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
            />
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Создаём…" : "Создать аккаунт"}
          </button>
          {ok ? <div className="toast toast--success">Готово! Перенаправляю на вход…</div> : null}
          {error ? <div className="toast toast--error">{error}</div> : null}
        </form>
      </div>
    </div>
  );
}

