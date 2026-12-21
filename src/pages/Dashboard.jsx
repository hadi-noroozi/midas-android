import React, { useEffect, useState } from "react";
import {
  Wallet,
  ChartNoAxesCombined,
  ArrowDownLeft,
  TrendingUp,
  ArrowUpLeft,
  ArrowDown,
  Plus,
  MoveUpRight,
} from "lucide-react";
import StatCard from "../components/StatCard";
import { terminalApi } from "../services/api";
import { money, getMonthRange, toPersianDigits } from "../utils/format";
import { toShamsi } from "../utils/date";

export default function Dashboard({ setPage, user }) {
  const [recent, setRecent] = useState([]);
  const [balance, setBalance] = useState({
    rialAmount: 0,
    rialAvailableAmount: 0,
    goldAmount: 0,
  });
  const [goldPrice, setGoldPrice] = useState(0);
  const [txError, setTxError] = useState("");
  const [gradient, setGradient] = useState("");
  useEffect(() => {
    const r = getMonthRange();
    terminalApi
      .transactions(r.from_date, r.to_date, 100)
      .then((res) => {
        let arr = Array.isArray(res.data.results) ? res.data.results : [];

        if (Array.isArray(arr))
          setRecent(
            arr.slice(0, 4).map((t, i) => ({
              id: t.psp_transaction_id || i,
              merchant:
                t.device_code || t.merchant || t.business_name || "پذیرنده",
              date: t.occurred_at || t.transaction_date || t.created_at || "",
              card: t.masked_pan || "",
              bank: t.card_bank.name || "",
              amount: Number(t.amount_rial || 0),
              status: t.status || "نامشخص",
            })),
          );
      })
      .catch((e) => setTxError(e.message));

    terminalApi
      .goldprice()
      .then((res) => {
        setGoldPrice(res.current.geram18.p.replaceAll(",",""));

      terminalApi
        .balance()
        .then((res) => {
          setBalance({
            rialAmount: Number(res?.data?.balance_rial || 0),
            rialAvailableAmount: Number(res?.data?.available_rial || 0),
            goldAmount: Number(res?.data?.gold_balance_gram || 0),
          });

          const goldPct = (res?.data?.gold_balance_gram  * goldPrice * 100) /
                          (res?.data?.balance_rial + (res?.data?.gold_balance_gram  * goldPrice));
          const rialPct = (res?.data?.balance_rial * 100) /
                          (res?.data?.balance_rial + (res?.data?.gold_balance_gram  * goldPrice));

          setGradient (`conic-gradient(
            #06b6d4 0 ${rialPct}%,
            #f59e0b ${rialPct}% ${rialPct + goldPct}%,
            #60a5fa 100% 100%,
            #818cf8 100% 100%,    
            #34d399 100% 100%
          )`);  



        })
        .catch((e) => setTxError(e.message));

      })
      .catch((e) => setTxError(e.message));

  }, []);
  return (
    <div className="page-stack">
      <div className="welcome-banner">
        <div>
          <div className="banner-kicker">
            {toShamsi(new Date(), {
              format: "long",
              persianDigits: true,
              withTime: false,
            })}
          </div>
          <h2>
            سلام {user?.user?.name} عزیز، روز خوبی داشته باشید <span>✦</span>
          </h2>
          <p>مجموع تراکنش‌ها و دارایی‌هایتان را یک‌جا مدیریت کنید.</p>
          {/* <button className="banner-btn" onClick={() => setPage("portfolio")}>
            مدیریت سرمایه <MoveUpRight size={16} />
          </button> */}
        </div>
        <div className="banner-graphic">
          <div className="banner-ring">
            <div className="banner-inner">
              <img src="/public/images/jewel.svg" className="p-1" alt="Logo" />
            </div>
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <StatCard
          title="ارزش کل دارایی"
          value={
            money(balance.rialAmount + balance.goldAmount * goldPrice) + " ریال"
          }
          icon={ChartNoAxesCombined}
        />
        <StatCard
          title="موجودی ریالی کیف پول"
          value={money(balance.rialAmount) + " ریال"}
          sub={
            "موجودی قابل برداشت: " +
            money(balance.rialAvailableAmount) +
            " ریال"
          }
          icon={Wallet}
          tone="blue"
        />
        <StatCard
          title="موجودی طلای کیف پول"
          value={toPersianDigits(balance.goldAmount) + " گرم"}
          sub={
            "برآورد ارزش ریالی: " +
            money(balance.goldAmount * goldPrice) +
            " ریال"
          }
          icon={ArrowDownLeft}
          tone="purple"
        />
        {/* <StatCard
          title="بازده سبد"
          value="+ ۸.۲٪"
          sub="از ابتدای سرمایه‌گذاری"
          icon={TrendingUp}
          tone="green"
        /> */}
      </div>
      <div className="content-grid">
        {/* <div className="panel">
          <div className="panel-head">
            <div>
              <h3>روند ارزش دارایی</h3>
              <p>تغییرات مجموع دارایی در ماه اخیر</p>
            </div>
            <select>
              <option>۳۰ روز اخیر</option>
              <option>۷ روز اخیر</option>
            </select>
          </div>
          <div className="chart-area">
            <div className="chart-labels">
              <span>۱.۳ میلیارد</span>
              <span>۱ میلیارد</span>
              <span>۷۵۰ میلیون</span>
              <span>۵۰۰ میلیون</span>
            </div>
            <svg
              className="chart-svg"
              viewBox="0 0 600 220"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity=".22" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[40, 90, 140, 190].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="600"
                  y1={y}
                  y2={y}
                  stroke="#e9eef2"
                  strokeDasharray="4 5"
                />
              ))}
              <path
                d="M0 175 L50 155 L100 168 L150 130 L200 144 L250 102 L300 120 L350 85 L400 98 L450 62 L500 80 L550 35 L600 48 L600 220 L0 220Z"
                fill="url(#area)"
              />
              <path
                d="M0 175 L50 155 L100 168 L150 130 L200 144 L250 102 L300 120 L350 85 L400 98 L450 62 L500 80 L550 35 L600 48"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="chart-bottom">
              <span>۱ آبان</span>
              <span>۷ آبان</span>
              <span>۱۴ آبان</span>
              <span>۲۱ آبان</span>
              <span>۲۷ آبان</span>
            </div>
          </div>
        </div> */}

        <div className="panel asset-panel">
          <div className="panel-head">
            <div>
              <h3>ترکیب دارایی</h3>
              <p>تفکیک دارایی‌های سرمایه‌گذاری</p>
            </div>
            <button className="link-btn" onClick={() => setPage("portfolio")}>
              جزئیات سبد
            </button>
          </div>
          <div className="donut-wrap">
            <div className="donut" style={{ background: gradient }}>
              <div>
                <b>
                  {money(
                    Math.ceil(
                      (balance.rialAmount + balance.goldAmount * goldPrice) /
                        1000000,
                    ),
                  )}
                </b>
                <small>میلیون ریال</small>
              </div>
            </div>
          </div>
          <div className="asset-legend">
            {[
              [
                "طلا",
                toPersianDigits(
                  Math.round(
                    (balance.goldAmount * goldPrice * 100) /
                      (balance.rialAmount + balance.goldAmount * goldPrice),
                  ),
                ),
                "#f59e0b",

              ],
              [
                "ریال",
                toPersianDigits(
                  Math.round(
                    (balance.rialAmount * 100) /
                      (balance.rialAmount + balance.goldAmount * goldPrice),
                  ),
                ),
                "#06b6d4",
              ],
            ].map(([n, p, c]) => (
              <div key={n}>
                <i style={{ background: c }}></i>
                <span>{n}</span>
                <b>{p}٪</b>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>آخرین واریزی‌های دستگاه پوز</h3>
              <p>تراکنش‌های ثبت‌شده اخیر</p>
            </div>
            <button
              className="link-btn"
              onClick={() => setPage("transactions")}
            >
              مشاهده همه <ArrowUpLeft size={16} />
            </button>
          </div>
          {txError && (
            <small className="muted-text">اطلاعات تراکنش: {txError}</small>
          )}
          {!recent.length && !txError && (
            <small className="muted-text">
              تراکنشی در بازه دریافت‌شده وجود ندارد.
            </small>
          )}
          <div className="transaction-list">
            {recent.map((t) => (
              <div className="transaction-row" key={t.id}>
                <div className="transaction-icon mr-3">
                  <ArrowDown size={18} />
                </div>
                <div className="transaction-info">
                  <b dir="ltr" className="text-right">
                    {toPersianDigits(t.card)}
                  </b>
                  <small>
                    {toShamsi(t.date, { persianDigits: true })} · {t.bank}
                  </small>
                </div>
                <div className="transaction-value flex items-center gap-x-1 ml-3">
                  <b>{money(t.amount)}</b>
                  <small>ریال</small>
                </div>
                {/* <span className="status-success">{t.status}</span> */}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
