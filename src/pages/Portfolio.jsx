import React, { useState, useEffect } from "react";
import {
  Check,
  Save,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  Plus,
  PauseCircle,
  Trash2,
} from "lucide-react";
import { money } from "../data/mock";
const assets = ["ریال", "طلا", "دلار", "کریپتو", "فاندر"];
const colors = {
  ریال: "#34d399",
  طلا: "#06b6d4",
  دلار: "#60a5fa",
  کریپتو: "#f59e0b",
  فاندر: "#818cf8",
};
const monthly = { ریال: 0, طلا: 2.2, دلار: 1, کریپتو: 5, فاندر: 1.8 };
const presets = [
  {
    name: "سبد کم‌ریسک",
    desc: "تمرکز بر حفظ ارزش و نقدشوندگی",
    risk: "کم",
    items: { ریال: 35, طلا: 35, دلار: 20, فاندر: 10 },
  },
  {
    name: "سبد ریسک متوسط",
    desc: "ترکیب متوازن رشد و ثبات",
    risk: "متوسط",
    items: { ریال: 15, طلا: 35, دلار: 20, کریپتو: 10, فاندر: 20 },
  },
  {
    name: "سبد پرریسک",
    desc: "وزن بیشتر دارایی‌های رشد محور",
    risk: "زیاد",
    items: { ریال: 5, طلا: 25, دلار: 15, کریپتو: 35, فاندر: 20 },
  },
  {
    name: "سبد ریسک Free",
    desc: "نرخ سود ثابت سالانه نمونه؛ بدون ترکیب دارایی",
    risk: "ثابت",
    fixed: true,
    rate: 23,
  },
  {
    name: "سبد هم‌وزن",
    desc: "تقسیم مساوی بین پنج دسته دارایی",
    risk: "هم‌وزن",
    items: Object.fromEntries(assets.map((a) => [a, 20])),
  },
];
const initial = {
  mode: "سبد هم‌وزن",
  alloc: Object.fromEntries(assets.map((a) => [a, 20])),
  auto: true,
  rate: 23,
  customPortfolios: [],
};
const faDigits = "۰۱۲۳۴۵۶۷۸۹";
const fa = (n) => String(n ?? "").replace(/[0-9]/g, (d) => faDigits[d]);
const en = (n) =>
  String(n ?? "")
    .replace(/[۰-۹]/g, (d) => String(faDigits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
function estimate(p) {
  if (p.fixed) return Number(p.rate || 0) / 12;
  if (p.name === "بدون سرمایه‌گذاری") return 0;
  const items = p.items || p.alloc || {};
  return Object.entries(items).reduce(
    (s, [a, v]) => s + (Number(v || 0) * monthly[a]) / 100,
    0,
  );
}
function estimateLabel(p) {
  return `${fa(estimate(p).toFixed(2))}٪`;
}
export default function Portfolio() {
  const [saved, setSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("midas_portfolio")) || initial;
    } catch {
      return initial;
    }
  });
  const [mode, setMode] = useState(saved.mode),
    [alloc, setAlloc] = useState(saved.alloc || initial.alloc),
    [auto, setAuto] = useState(saved.auto !== false),
    [rate, setRate] = useState(saved.rate || 23),
    [custom, setCustom] = useState(false),
    [customName, setCustomName] = useState(""),
    [customOpen, setCustomOpen] = useState(false),
    [customPortfolios, setCustomPortfolios] = useState(
      saved.customPortfolios || [],
    ),
    [notice, setNotice] = useState("");
  const total = Object.values(alloc).reduce((a, b) => a + Number(b || 0), 0);
  useEffect(() => {
    localStorage.setItem(
      "midas_portfolio",
      JSON.stringify({ ...saved, mode, alloc, auto, rate, customPortfolios }),
    );
  }, [saved, mode, alloc, auto, rate, customPortfolios]);
  function choose(p) {
    setMode(p.name);
    if (p.fixed) {
      setAlloc({});
      setRate(p.rate || 23);
    } else {
      setAlloc({ ...p.items });
    }
    setCustom(customPortfolios.some((x) => x.name === p.name));
    if (p.name === "بدون سرمایه‌گذاری") setAuto(false);
  }
  function save() {
    const next = { ...saved, mode, alloc, auto, rate, customPortfolios };
    setSaved(next);
    localStorage.setItem("midas_portfolio", JSON.stringify(next));
    setNotice("تنظیمات سبد با موفقیت ذخیره شد.");
    setTimeout(() => setNotice(""), 2500);
  }
  function makeCustom() {
    if (!customName.trim()) {
      alert("نام سبد را وارد کنید");
      return;
    }
    if (
      presets.some((p) => p.name === customName.trim()) ||
      customPortfolios.some((p) => p.name === customName.trim())
    ) {
      alert("این نام قبلاً استفاده شده است");
      return;
    }
    const p = {
      name: customName.trim(),
      desc: "سبد سرمایه‌گذاری اختصاصی شما",
      risk: "اختصاصی",
      items: Object.fromEntries(assets.map((a) => [a, 20])),
    };
    const next = [...customPortfolios, p];
    setCustomPortfolios(next);
    setMode(p.name);
    setAlloc({ ...p.items });
    setCustom(true);
    setCustomOpen(false);
    setCustomName("");
    setNotice("سبد سفارشی ایجاد شد و به فهرست سبدها اضافه شد.");
  }
  function removeCustom(name) {
    setCustomPortfolios((prev) => prev.filter((p) => p.name !== name));
    if (mode === name) {
      choose(presets[4]);
    }
  }
  const allPresets = [...presets, ...customPortfolios];
  const active = allPresets.find((p) => p.name === mode);
  const monthlyEstimate = active
    ? estimateLabel({ ...active, alloc })
    : mode === "بدون سرمایه‌گذاری"
      ? "۰٪"
      : estimateLabel({ alloc });
  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <h2>ترکیب سبد سرمایه‌گذاری</h2>
          <p>سبد خود را انتخاب کنید، بسازید یا سرمایه‌گذاری را متوقف کنید.</p>
        </div>
        <span className="badge-soft">مدیریت تخصیص</span>
      </div>
      <div className="portfolio-banner portfolio-toggle-banner">
        <div>
          <b>سرمایه‌گذاری خودکار پایان روز</b>
          <p>
            {auto
              ? "واریزی‌های روزانه طبق ترکیب ذخیره‌شده تخصیص می‌یابند."
              : "سرمایه‌گذاری خودکار خاموش است؛ واریزی‌ها در کیف پول ریالی باقی می‌مانند."}
          </p>
        </div>
        <button
          className={`toggle ${auto ? "active" : ""}`}
          aria-label="تغییر سرمایه گذاری خودکار"
          onClick={() => setAuto((v) => !v)}
        >
          {auto ? <ToggleRight size={29} /> : <ToggleLeft size={29} />}
        </button>
      </div>
      <div className="portfolio-banner hold-banner">
        <div>
          <b>
            <PauseCircle size={19} /> بدون سرمایه‌گذاری
          </b>
          <p>با انتخاب این گزینه، واریزی‌ها به شکل ریال نگهداری می‌شوند.</p>
        </div>
        <button
          className={`secondary-btn ${mode === "بدون سرمایه‌گذاری" ? "selected" : ""}`}
          onClick={() => {
            setMode("بدون سرمایه‌گذاری");
            setAuto(false);
            setAlloc({});
            setCustom(false);
          }}
        >
          {mode === "بدون سرمایه‌گذاری" ? "انتخاب شده" : "نگهداری ریالی"}
        </button>
      </div>
      <h3 className="section-title">سبدهای پیشنهادی و اختصاصی</h3>
      <div className="suggest-grid five-suggest-grid">
        {allPresets.map((p, i) => (
          <div
            key={p.name}
            className={`suggest-card ${mode === p.name ? "selected" : ""}`}
          >
            <button className="suggest-select" onClick={() => choose(p)}>
              <div className="suggest-top">
                <span className={`risk-chip risk-${i % 5}`}>{p.risk}</span>
                {mode === p.name && <Check size={19} />}
              </div>
              <b>{p.name}</b>
              <p>{p.desc}</p>
              {p.fixed ? (
                <div className="fixed-rate-preview">
                  سود سالانه نمونه <strong>{fa(p.rate)}٪</strong>
                </div>
              ) : (
                <div className="mini-allocation">
                  {Object.entries(p.items || {}).map(([n, v]) => (
                    <div key={n}>
                      <span>{n}</span>
                      <b>{fa(v)}٪</b>
                    </div>
                  ))}
                </div>
              )}
              <div className="monthly-estimate">
                <span>بازده تخمینی ماهانه</span>
                <strong>{estimateLabel(p)}</strong>
              </div>
            </button>
            {customPortfolios.some((x) => x.name === p.name) && (
              <button
                className="remove-custom"
                title="حذف سبد"
                onClick={() => removeCustom(p.name)}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="panel allocation-panel">
        <div className="panel-head">
          <div>
            <h3>سبد فعال / سفارشی</h3>
            <p>
              {mode === "بدون سرمایه‌گذاری"
                ? "در حال حاضر دارایی‌ها در کیف پول ریالی نگهداری می‌شوند."
                : "ترکیب انتخابی خود را مدیریت کنید."}
            </p>
          </div>
          <button
            className="secondary-btn"
            onClick={() => setCustomOpen((v) => !v)}
          >
            <Plus size={16} /> ساخت سبد دلخواه
          </button>
        </div>
        {customOpen && (
          <div className="custom-create">
            <input
              className="field"
              placeholder="نام سبد دلخواه"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
            <button className="primary-btn" onClick={makeCustom}>
              ایجاد سبد
            </button>
          </div>
        )}
        {mode === "بدون سرمایه‌گذاری" ? (
          <div className="no-invest-message">
            واریزی‌ها به صورت ریال در کیف پول نگهداری می‌شوند. برای فعال کردن
            تخصیص، یکی از سبدها را انتخاب کنید.
          </div>
        ) : mode === "سبد ریسک Free" ? (
          <div className="riskfree-editor">
            <label>
              نرخ سود سالانه (نمونه){" "}
              <input
                type="text"
                inputMode="decimal"
                value={fa(rate)}
                onChange={(e) =>
                  setRate(Math.max(0, Number(en(e.target.value) || 0)))
                }
              />
              ٪
            </label>
            <p>
              این سبد ترکیب دارایی ندارد و صرفاً بر مبنای نرخ ثابت نمونه محاسبه
              می‌شود. نرخ در این نمونه تضمین یا پیشنهاد بانکی واقعی نیست.
            </p>
            <div className="monthly-estimate">
              بازده تخمینی ماهانه:{" "}
              <strong>{fa((Number(rate) / 12).toFixed(2))}٪</strong>
            </div>
          </div>
        ) : (
          <>
            <div className="allocation-bars">
              {assets.map((name) => {
                const p = alloc[name] ?? 0;
                return (
                  <div className="alloc-row" key={name}>
                    <div className="alloc-label">
                      <i style={{ background: colors[name] }} />
                      <span>{name}</span>
                      <b>{fa(p)}٪</b>
                    </div>
                    <div className="alloc-track">
                      <div
                        style={{ width: `${p}%`, background: colors[name] }}
                      />
                    </div>
                    {custom && (
                      <input
                        className="alloc-input"
                        type="text"
                        inputMode="numeric"
                        value={fa(p)}
                        onChange={(e) =>
                          setAlloc((a) => ({
                            ...a,
                            [name]: Math.max(
                              0,
                              Math.min(100, Number(en(e.target.value) || 0)),
                            ),
                          }))
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div
              className={`allocation-total ${total === 100 ? "total-ok" : "total-error"}`}
            >
              مجموع تخصیص: <b>{fa(total)}٪</b>
              {total !== 100 && <span> — مجموع درصدها باید ۱۰۰٪ باشد</span>}
            </div>
            <button
              className="secondary-btn"
              onClick={() => setCustom((v) => !v)}
            >
              <SlidersHorizontal size={16} />
              {custom ? "پایان تنظیم" : "ویرایش درصدها"}
            </button>
            <div className="monthly-estimate standalone-estimate">
              بازده تخمینی ماهانه این ترکیب: <strong>{monthlyEstimate}</strong>
              <small>
                برآورد نمایشی با فرض بازده ماهانه نمونه دارایی‌ها؛ بازده واقعی
                متغیر و ممکن است منفی باشد.
              </small>
            </div>
          </>
        )}
        <div className="allocation-actions">
          <button
            className="primary-btn"
            onClick={save}
            disabled={
              mode !== "بدون سرمایه‌گذاری" &&
              mode !== "سبد ریسک Free" &&
              total !== 100
            }
          >
            <Save size={17} /> ذخیره تنظیمات
          </button>
          <small>
            تنظیمات در مرورگر ذخیره می‌شوند و در این نسخه معامله واقعی انجام
            نمی‌شود.
          </small>
        </div>
        {notice && <div className="success-note">{notice}</div>}
      </div>
      <div className="disclaimer">
        بازده‌ها صرفاً برآوردهای نمونه برای نمایش هستند و تضمین سود یا توصیه
        سرمایه‌گذاری محسوب نمی‌شوند.
      </div>
    </div>
  );
}
