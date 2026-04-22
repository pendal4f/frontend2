import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { shopApi } from "../api/shopApi";
import { canDeleteProduct, canManageProducts } from "../lib/roles";

function formatPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  return new Intl.NumberFormat("ru-RU").format(n);
}

export default function ProductDetailsPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setBusy(true);
      setError("");
      try {
        const data = await shopApi.getProduct(id);
        if (alive) setProduct(data?.product ?? null);
      } catch (err) {
        if (alive) setError(err?.response?.data?.error || "Не удалось загрузить товар");
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const del = async () => {
    if (!product) return;
    if (!confirm("Удалить товар без возможности восстановления?")) return;
    setActionBusy(true);
    try {
      await shopApi.deleteProduct(product.id);
      navigate("/товары");
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось удалить товар");
    } finally {
      setActionBusy(false);
    }
  };

  if (busy) return <div className="container">Загрузка…</div>;
  if (error) return <div className="container">{error}</div>;
  if (!product) return <div className="container">Товар не найден</div>;

  return (
    <div className="container">
      <div className="panel" style={{ padding: 16 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>{product.title}</h2>
            <div className="hint">{product.category}</div>
          </div>
          <div className="row" style={{ alignItems: "center" }}>
            <Link className="btn btn--ghost" to="/товары">
              ← К списку
            </Link>
            {canManageProducts(user?.role) ? (
              <Link className="btn" to={`/товары/${product.id}/редактировать`}>
                Редактировать
              </Link>
            ) : null}
            {canDeleteProduct(user?.role) ? (
              <button className="btn btn--danger" onClick={del} disabled={actionBusy}>
                Удалить
              </button>
            ) : null}
          </div>
        </div>

        <div className="spacer" />

        <div className="row">
          <div style={{ flex: 1, minWidth: 280 }}>
            <img
              src={product.imageUrl || "https://picsum.photos/seed/fallback/800/600"}
              alt={product.title}
              style={{
                width: "100%",
                borderRadius: 16,
                border: "1px solid rgba(255,255,255,0.1)",
                objectFit: "cover",
              }}
            />
          </div>
          <div style={{ flex: 1, minWidth: 280 }}>
            <div className="panel" style={{ padding: 14 }}>
              <div style={{ fontSize: 18, fontWeight: 900 }}>{formatPrice(product.price)} ₽</div>
              <div className="hint">На складе: {Number.isFinite(Number(product.stock)) ? product.stock : "—"}</div>
              <div className="spacer" />
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.4 }}>{product.description}</div>
            </div>
          </div>
        </div>

        {error ? <div className="toast toast--error">{error}</div> : null}
      </div>
    </div>
  );
}

