// import React from "react";
// import { Bell, Menu, Search, Sun, Moon, LogOut } from "lucide-react";
// export default function Header({ title, onMenu, dark, onTheme, onLogout }) {
//   return (
//     <header className="header">
//       <button className="icon-btn mobile-menu" onClick={onMenu}>
//         <Menu />
//       </button>
//       <div className="header-title">
//         <h1>{title}</h1>
//         <p>به میداس سرمایه خوش آمدید</p>
//       </div>
//       <div className="header-actions">
//         {/* <button className="search-btn">
//           <Search size={17} />
//           <span>جستجو در میداس</span>
//           <kbd>⌘ K</kbd>
//         </button> */}
//         <button
//           className="icon-btn"
//           title={dark ? "حالت روشن" : "حالت تاریک"}
//           onClick={onTheme}
//         >
//           {dark ? <Sun size={19} /> : <Moon size={19} />}
//         </button>
//         <button className="icon-btn notification">
//           <Bell size={19} />
//           <i />
//         </button>
//         <button className="icon-btn" title="خروج" onClick={onLogout}>
//           <LogOut size={18} />
//         </button>
//         {/* <div className="avatar">
//             <img src="/public/images/user.svg" alt="Logo" />
//         </div> */}
//       </div>
//     </header>
//   );
// }


import React, { useState } from "react";
import {
  Bell,
  Menu,
  Sun,
  Moon,
  LogOut,
  CheckCheck,
} from "lucide-react";

export default function Header({
  title,
  onMenu,
  dark,
  onTheme,
  onLogout,
}) {
  const [welcomeSeen, setWelcomeSeen] = useState(
    () => localStorage.getItem("midas_welcome_seen") === "true"
  );

  const [notificationOpen, setNotificationOpen] = useState(false);

  const handleNotificationOpen = () => {
    if (!welcomeSeen) {
      localStorage.setItem("midas_welcome_seen", "true");
      setWelcomeSeen(true);
    }

    setNotificationOpen(true);
  };

  return (
    <header className="header">
      <button className="icon-btn mobile-menu" onClick={onMenu}>
        <Menu />
      </button>

      <div className="header-title">
        <h1>{title}</h1>
        {/* <p>به میداس سرمایه خوش آمدید</p> */}
      </div>

      <div className="header-actions">
        <button
          className="icon-btn"
          title={dark ? "حالت روشن" : "حالت تاریک"}
          onClick={onTheme}
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <div
          className={`notification-wrapper ${
            notificationOpen ? "notification-open" : ""
          }`}
          onMouseEnter={handleNotificationOpen}
          onMouseLeave={() => setNotificationOpen(false)}
        >
          <button
            className="icon-btn notification"
            title="اعلان‌ها"
            onClick={() => {
              if (notificationOpen) {
                setNotificationOpen(false);
              } else {
                handleNotificationOpen();
              }
            }}
          >
            <Bell size={19} />
            {!welcomeSeen && <i />}
          </button>

          {notificationOpen && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <div>
                  <h3>اعلان‌ها</h3>
                  <span>آخرین پیام‌های شما</span>
                </div>

                <div className="notification-header-icon">
                  <Bell size={17} />
                </div>
              </div>

              <div className="notification-list">
                <div className="notification-item">
                  <div className="notification-item-icon">
                    <CheckCheck size={19} />
                  </div>

                  <div className="notification-item-content">
                    <div className="notification-item-title">
                      به میداس سرمایه خوش آمدید
                      <span className="notification-new">خوش‌آمدگویی</span>
                    </div>

                    <p>
                      از اینکه میداس را برای مدیریت سرمایه و تجربه
                      سرمایه‌گذاری هوشمند انتخاب کرده‌اید، خوشحالیم.
                      امیدواریم همراه خوبی در مسیر رشد سرمایه شما باشیم.
                    </p>

                    <span className="notification-time">
                      پیام آغازین میداس
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <button className="icon-btn" title="خروج" onClick={onLogout}>
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
