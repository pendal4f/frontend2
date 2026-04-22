import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { shopApi } from "../api/shopApi";
import { canManageProducts } from "../lib/roles";

export default function ProductEditPage({ user, mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isCreate = mode === "create";

  const [form, setForm] = useState({
    title: "",
    category: "",
    description: "",
    price: "",
    stock: "",
    imageUrl: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!isCreate);

  const canEdit = useMemo(() => canManageProducts(user?.role), [user?.role]);

  useEffect(() => {
    if (!canEdit) return;
    if (isCreate) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = await shopApi.getProduct(id);
        const p = data?.product;
        if (!p) throw new Error("not found");
        if (!alive) return;
        setForm({
          title: p.title ?? "",
          category: p.category ?? "",
          description: p.description ?? "",
          price: String(p.price ?? ""),
          stock: String(p.stock ?? ""),
          imageUrl: p.imageUrl ?? "",
        });
      } catch (err) {
        if (alive) setError(err?.response?.data?.error || "Не удалось загрузить товар");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [canEdit, id, isCreate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    setBusy(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        category: form.category,
        description: form.description,
        price: Number(form.price),
        stock: form.stock === "" ? 0 : Number(form.stock),
        imageUrl: form.imageUrl || null,
      };
      const data = isCreate ? await shopApi.createProduct(payload) : await shopApi.updateProduct(id, payload);
      const nextId = data?.product?.id || id;
      navigate(`/товары/${nextId}`);
    } catch (err) {
      setError(err?.response?.data?.error || "Не удалось сохранить");
    } finally {
      setBusy(false);
    }
  };

  if (!canEdit) {
    return (
      <div className="container">
        <div className="panel" style={{ padding: 16 }}>
          <h2 style={{ margin: 0 }}>Нет доступа</h2>
          <div className="hint">Редактирование доступно только ролям «Продавец» и «Администратор».</div>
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
      <div className="panel" style={{ padding: 16, maxWidth: 760, margin: "0 auto" }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>{isCreate ? "Новый товар" : "Редактирование"}</h2>
            <div className="hint">Поля отображаются на сайте магазина.</div>
          </div>
          <Link className="btn btn--ghost" to={isCreate ? "/товары" : `/товары/${id}`}>
            Отмена
          </Link>
        </div>

        <div className="spacer" />

        {loading ? (
          <div>Загрузка…</div>
        ) : (
          <form onSubmit={submit} className="row" style={{ flexDirection: "column" }}>
            <label>
              <div className="hint">Название</div>
              <input className="input" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
            </label>
            <div className="row">
              <label style={{ flex: 1, minWidth: 220 }}>
                <div className="hint">Категория</div>
                <input
                  className="input"
                  value={form.category}
                  onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
                />
              </label>
              <label style={{ flex: 1, minWidth: 220 }}>
                <div className="hint">Цена (₽)</div>
                <input
                  className="input"
                  inputMode="numeric"
                  value={form.price}
                  onChange={(e) => setForm((s) => ({ ...s, price: e.target.value }))}
                />
              </label>
              <label style={{ flex: 1, minWidth: 220 }}>
                <div className="hint">На складе</div>
                <input
                  className="input"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={(e) => setForm((s) => ({ ...s, stock: e.target.value }))}
                />
              </label>
            </div>
            <label>
              <div className="hint">Описание</div>
              <textarea
                className="input"
                rows={5}
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                style={{ resize: "vertical" }}
              />
            </label>
            <label>
              <div className="hint">Ссылка на изображение (необязательно)</div>
              <input
                className="input"
                value={form.imageUrl}
                onChange={(e) => setForm((s) => ({ ...s, imageUrl: e.target.value }))}
              />
            </label>

            <button className="btn" disabled={busy}>
              {busy ? "Сохраняю…" : "Сохранить"}
            </button>
            {error ? <div className="toast toast--error">{error}</div> : null}
          </form>
        )}
      </div>
    </div>
  );
}

