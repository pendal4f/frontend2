import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { shopApi } from "../api/shopApi";
import ProductCard from "../components/ProductCard/ProductCard";
import { canManageProducts } from "../lib/roles";

export default function ProductsPage({ user }) {
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return products;
    return products.filter((p) => {
      const hay = `${p.title} ${p.category} ${p.description}`.toLowerCase();
      return hay.includes(query);
    });
  }, [products, q]);

  const load = async () => {
    setError("");
    setBusy(true);
    try {
      const data = await shopApi.listProducts();
      setProducts(data?.products ?? []);
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось загрузить товары");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container">
      <div className="panel" style={{ padding: 16 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>Товары</h2>
            <div className="hint">Список можно фильтровать по названию/категории/описанию.</div>
          </div>
          <div className="row" style={{ alignItems: "center" }}>
            <button className="btn btn--ghost" onClick={load} disabled={busy}>
              Обновить
            </button>
            {canManageProducts(user?.role) ? (
              <Link className="btn" to="/товары/создать">
                + Добавить товар
              </Link>
            ) : null}
          </div>
        </div>

        <div className="spacer" />

        <div className="row" style={{ alignItems: "center" }}>
          <input
            className="input"
            placeholder="Поиск…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: 1, minWidth: 240 }}
          />
        </div>

        {error ? <div className="toast toast--error">{error}</div> : null}
      </div>

      <div className="spacer" />

      {busy ? (
        <div className="container">Загрузка…</div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 14,
          }}
        >
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

