import React, { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpLeft,
  Plus,
  Clock,
  Wallet,
  ChartPie,
  ChartNoAxesCombined,
  ArrowDown,
} from "lucide-react";
import { terminalApi } from "../services/api";
import { money, getMonthRange, toPersianDigits } from "../utils/format";
import { toShamsi } from "../utils/date";
import StatCard from "../components/StatCard";
export default function WalletPage() {

    const [modal, setModal] = useState(""),
        [amount, setAmount] = useState(""),
        [account, setAccount] = useState(""),
        [history, setHistory] = useState([]);
    const [recent, setRecent] = useState([]);
    const [balance2, setBalance] = useState({
        rialAmount: 0,
        rialAvailableAmount: 0,
        goldAmount: 0,
    });
    const [goldPrice, setGoldPrice] = useState(0);
    const [txError, setTxError] = useState("");
    const [gradient, setGradient] = useState("");
    let [balance, setBal] = useState(0);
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

            setBal(res?.data?.balance_rial + (res?.data?.gold_balance_gram  * goldPrice));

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
  
    function submit() {
        const n = Number(amount);
        if (!n || n <= 0) {
        alert("مبلغ معتبر وارد کنید.");
        return;
        }
        if (modal === "برداشت" && n > balance) {
        alert("مبلغ از موجودی قابل برداشت بیشتر است.");
        return;
        }
        setHistory((h) => [
        {
            type: modal,
            amount: n,
            date: new Date().toLocaleDateString("fa-IR"),
            status: "در انتظار بررسی",
        },
        ...h,
        ]);
        alert(`درخواست ${modal} ${money(n)} ریالی ثبت نمایشی شد.`);
        setModal("");
        setAmount("");
        setAccount("");
    }
  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <h2>کیف پول ریالی</h2>
          <p>مدیریت موجودی نقد و گردش حساب</p>
        </div>
      </div>



      <div className="stats-grid2">
        <div className="wallet-hero">
            <div className="wallet-top">
            <span>موجودی قابل برداشت</span>
            <Wallet size={23} />
            </div>
            <h6>
            {money(balance2.rialAvailableAmount)} <small>ریال</small>
            </h6>
			{/*
            <div className="wallet-actions">
			
            <button onClick={() => setModal("برداشت")}>
                <ArrowDownLeft /> برداشت
            </button>
            <button onClick={() => setModal("واریز")}>
                <Plus /> افزایش موجودی
            </button>
			
            </div>
            <div className="wallet-number">
            MIDAS WALLET <span>•••• ۸۴۲۱</span>
            </div>
			*/}
        </div>	  
        <StatCard
          title="ارزش کل دارایی"
          value={
            money(balance2.rialAmount + balance2.goldAmount * goldPrice) + " ریال"
          }
          icon={ChartNoAxesCombined}
        />
        <StatCard
          title="موجودی ریالی کیف پول"
          value={money(balance2.rialAmount) + " ریال"}
			  

			 
          icon={Wallet}
          tone="blue"
        />
        <StatCard
          title="موجودی طلای کیف پول"
          value={toPersianDigits(balance2.goldAmount) + " گرم"}
          sub={
            "برآورد ارزش ریالی: " +
            money(balance2.goldAmount * goldPrice) +
            " ریال"
          }
          icon={ArrowDownLeft}
          tone="purple"
        />

      </div>

		<div className="content-grid2">
			
			<div className="panel asset-panel">
			  <div className="panel-head">
				<div>
				  <h3>ترکیب دارایی</h3>
				  
				</div>
				{/* <button className="link-btn" onClick={() => setPage("portfolio")}>
				  جزئیات سبد
				</button> */}
			  </div>
			  <div className="donut-wrap">
				<div className="donut" style={{ background: gradient }}>
				  <div>
					<b>
					  {money(
						Math.ceil(
						  (balance2.rialAmount + balance2.goldAmount * goldPrice) /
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
						(balance2.goldAmount * goldPrice * 100) /
						  (balance2.rialAmount + balance2.goldAmount * goldPrice),
					  ),
					),
					"#f59e0b",

				  ],
				  [
					"ریال",
					toPersianDigits(
					  Math.round(
						(balance2.rialAmount * 100) /
						  (balance2.rialAmount + balance2.goldAmount * goldPrice),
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

      {modal && (
        <div className="modal-overlay" onClick={() => setModal("")}>
          <div
            className="receipt-modal wallet-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3>درخواست {modal}</h3>
              <button className="close-btn" onClick={() => setModal("")}>
                ×
              </button>
            </div>
            <label>مبلغ (ریال)</label>
            <input
              className="field"
              inputMode="numeric"
              placeholder="مبلغ را وارد کنید"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
            />
            {modal === "برداشت" && (
              <>
                <label>شماره شبای مقصد</label>
                <input
                  className="field"
                  dir="ltr"
                  placeholder="IR..."
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                />
              </>
            )}
            <p className="disclaimer">
              این درخواست صرفاً در نمونه ثبت می‌شود و عملیات بانکی واقعی انجام
              نمی‌شود.
            </p>
            <button className="primary-btn wide" onClick={submit}>
              ثبت درخواست
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
