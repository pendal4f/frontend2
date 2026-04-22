import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { shopApi } from "../api/shopApi";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin123");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await shopApi.login({ email, password });
      await onLogin?.();
      navigate("/товары");
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось войти");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="panel" style={{ padding: 18, maxWidth: 520, margin: "0 auto" }}>
        <h2 style={{ margin: 0 }}>Вход</h2>
        <div className="hint">Для теста: `admin@example.com / admin123` или `seller@example.com / seller123`.</div>
        <div className="spacer" />
        <form onSubmit={submit} className="row" style={{ flexDirection: "column" }}>
          <label>
            <div className="hint">Email</div>
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            <div className="hint">Пароль</div>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Входим…" : "Войти"}
          </button>
          {error ? <div className="toast toast--error">{error}</div> : null}
        </form>
      </div>
    </div>
  );
}

