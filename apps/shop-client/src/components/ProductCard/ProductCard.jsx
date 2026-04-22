import { Link } from "react-router-dom";
import styles from "./ProductCard.module.scss";

function formatPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  return new Intl.NumberFormat("ru-RU").format(n);
}

export default function ProductCard({ product }) {
  return (
    <div className={styles.card}>
      <div className={styles.card__media}>
        <img src={product.imageUrl || "https://picsum.photos/seed/fallback/640/480"} alt={product.title} />
      </div>
      <div className={styles.card__body}>
        <div className={styles.card__titleRow}>
          <div className={styles.card__title}>{product.title}</div>
          <div className={styles.card__price}>{formatPrice(product.price)} ₽</div>
        </div>
        <div className={styles.card__meta}>
          <span>
            Категория: <b>{product.category}</b>
          </span>
          <span>
            На складе: <b>{Number.isFinite(Number(product.stock)) ? product.stock : "—"}</b>
          </span>
        </div>
        <div className={styles.card__desc}>{product.description}</div>
        <div className={styles.card__action}>
          <Link to={`/товары/${product.id}`}>Открыть →</Link>
        </div>
      </div>
    </div>
  );
}

