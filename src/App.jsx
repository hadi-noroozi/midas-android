import React, { useState, useEffect } from "react";
import { Menu } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import SessionLoader from "./components/SessionLoader";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Portfolio from "./pages/Portfolio";
import WalletPage from "./pages/WalletPage";
import Account from "./pages/Account";

import {
  authApi,
  getToken,
  setToken,
  clearToken,
  getStoredUser,
  setStoredUser,
} from "./services/api";
const titles = {
  dashboard: "داشبورد",
  transactions: "واریزی‌های دستگاه پوز",
  portfolio: "سبد سرمایه‌گذاری",
  wallet: "کیف پول ریالی",
  account: "حساب کاربری",
};
export default function App() {
  const [token, setTokenState] = useState(() => getToken()),
    [user, setUser] = useState(() => getStoredUser()),
    [checking, setChecking] = useState(!!getToken()),
    [page, setPage] = useState("dashboard"),
    [menu, setMenu] = useState(false),
    [dark, setDark] = useState(
      () => localStorage.getItem("midas_theme") !== "light",
    );

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("midas_theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    let active = true;
    if (token) {
      setChecking(true);
      authApi
        .me()
        .then((u) => {
          const profile = u?.data ?? u;
          if (active) {
            setUser(profile);
            setStoredUser(profile);
          }
        })
        .catch(() => {
          clearToken();
          if (active) {
            setTokenState(null);
            setUser(null);
          }
        })
        .finally(() => active && setChecking(false));
    } else {
      setUser(null);
      setChecking(false);
    }
    return () => {
      active = false;
    };
  }, [token]);

  const login = (t) => {
    setToken(t);
    setTokenState(t);
  };

  const logout = async () => {
    try {
      if (getToken()) await authApi.logout();
    } catch (e) {
      console.warn("Logout API:", e.message);
    } finally {
      clearToken();
      setTokenState(null);
      setUser(null);
    }
  };

  if (checking) return <SessionLoader />;
  if (!token) return <Login onLogin={login} />;

  
  const pages = {
    dashboard: <Dashboard setPage={setPage} user={user} />,
    transactions: <Transactions user={user}/>,
    portfolio: <Portfolio />,
    wallet: <WalletPage />,
    account: <Account user={user} />,
  };

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} open={menu} onLogout={logout}  user={user} />
      <div className="main-shell">
        <Header
          title={titles[page]}
          onMenu={() => setMenu(!menu)}
          dark={dark}
          onTheme={() => setDark((d) => !d)}
          onLogout={logout}
        />
        <main className="main-content">{pages[page]}</main>
        <footer className="app-footer">
          <span>© ۱۴۰۵ میداس سرمایه</span>
          <span>نسخه آزمایشی · MIDAS</span>
        </footer>
      </div>
      {menu && (
        <div className="mobile-backdrop" onClick={() => setMenu(false)} />
      )}
    </div>
  );
}
