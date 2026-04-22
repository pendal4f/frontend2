import { Link, NavLink, useNavigate } from "react-router-dom";
import { clearTokens } from "../lib/tokens";
import { ROLE_LABELS } from "../lib/roles";

export default function Header({ user, onLogout }) {
  const navigate = useNavigate();

  const logout = () => {
    clearTokens();
    onLogout?.();
    navigate("/вход");
  };

  return (
    <header style={{ padding: "18px 0 10px" }}>
      <div className="container row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <Link to="/товары" style={{ fontWeight: 900, letterSpacing: "0.2px" }}>
          Учебный магазин
        </Link>

        <nav className="row" style={{ alignItems: "center" }}>
          <NavLink to="/товары" className="btn btn--ghost">
            Товары
          </NavLink>
          {user?.role === "ADMIN" ? (
            <NavLink to="/пользователи" className="btn btn--ghost">
              Пользователи
            </NavLink>
          ) : null}
          {!user ? (
            <>
              <NavLink to="/вход" className="btn">
                Вход
              </NavLink>
              <NavLink to="/регистрация" className="btn btn--ghost">
                Регистрация
              </NavLink>
            </>
          ) : (
            <>
              <div className="hint" style={{ textAlign: "right" }}>
                {user.email}
                <br />
                {ROLE_LABELS[user.role] || user.role}
              </div>
              <button className="btn btn--ghost" onClick={logout}>
                Выйти
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

