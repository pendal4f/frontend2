import { Navigate, Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import ProductEditPage from "./pages/ProductEditPage";
import UsersPage from "./pages/UsersPage";
import { useCurrentUser } from "./lib/useCurrentUser";

function Protected({ user, loading, children }) {
  if (loading) return <div className="container">Загрузка…</div>;
  if (!user) return <Navigate to="/вход" replace />;
  return children;
}

export default function App() {
  const { user, loading, refreshMe, setUser } = useCurrentUser();

  return (
    <>
      <Header
        user={user}
        onLogout={() => {
          setUser(null);
        }}
      />

      <main style={{ padding: "10px 0 28px" }}>
        <Routes>
          <Route path="/" element={<Navigate to="/товары" replace />} />
          <Route path="/вход" element={<LoginPage onLogin={refreshMe} />} />
          <Route path="/регистрация" element={<RegisterPage />} />

          <Route
            path="/товары"
            element={
              <Protected user={user} loading={loading}>
                <ProductsPage user={user} />
              </Protected>
            }
          />
          <Route
            path="/товары/:id"
            element={
              <Protected user={user} loading={loading}>
                <ProductDetailsPage user={user} />
              </Protected>
            }
          />
          <Route
            path="/товары/:id/редактировать"
            element={
              <Protected user={user} loading={loading}>
                <ProductEditPage user={user} mode="edit" />
              </Protected>
            }
          />
          <Route
            path="/товары/создать"
            element={
              <Protected user={user} loading={loading}>
                <ProductEditPage user={user} mode="create" />
              </Protected>
            }
          />
          <Route
            path="/пользователи"
            element={
              <Protected user={user} loading={loading}>
                <UsersPage user={user} />
              </Protected>
            }
          />

          <Route path="*" element={<Navigate to="/товары" replace />} />
        </Routes>
      </main>
    </>
  );
}

