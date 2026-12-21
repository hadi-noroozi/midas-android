import React from "react";
import {
  LayoutDashboard,
  ArrowDownLeft,
  Wallet,
  ChartPie,
  UserRound,
  Settings,
  Headphones,
  LogOut,
  ChevronLeft,
} from "lucide-react";
const nav = [
  ["dashboard", "داشبورد", LayoutDashboard],
  ["transactions", "واریزی‌های پوز", ArrowDownLeft],
  // ["portfolio", "سبد سرمایه‌گذاری", ChartPie],
  ["wallet", "کیف پول ریالی", Wallet],
  ["account", "حساب کاربری", UserRound],
];
export default function Sidebar({ page, setPage, open, onLogout, user }) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-mark">
           <img src="/public/images/jewel.svg" alt="Logo" />
        </div>
        <div>
          <b>MIDAS</b>
          <small>میداس سرمایه</small>
        </div>
      </div>
      <div className="nav-caption">فضای مالی شما</div>
      {nav.map(([id, label, Icon]) => (
        <button
          key={id}
          className={`nav-item ${page === id ? "active" : ""}`}
          onClick={() => setPage(id)}
        >
          <Icon size={19} />
          <span>{label}</span>
          {page === id && <ChevronLeft size={15} className="mr-auto" />}
        </button>
      ))}
      <div className="sidebar-bottom">
        {/* <button
          className="nav-item"
          onClick={() => alert("درخواست پشتیبانی ثبت نمایشی شد.")}
        >
          <Headphones size={19} />
          <span>پشتیبانی</span>
        </button>
        <button
          className="nav-item"
          onClick={() => alert("تنظیمات در نسخه نمایشی در دسترس است.")}
        >
          <Settings size={19} />
          <span>تنظیمات</span>
        </button> */}
        <div className="side-profile">
          <div className="avatar">
            <img src="/public/images/user.svg" alt="Logo" />
          </div>
          <div>
            <b>{user?.user?.name}</b>
            <small>{user?.user?.shopName}</small>
          </div>
          <button title="خروج" onClick={onLogout}>
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
