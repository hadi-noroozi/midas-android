import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, Printer } from "lucide-react";
import { money, toPersianDigits, getMonthRange, toEnglishDigits } from "../utils/format";
import { terminalApi } from "../services/api";
import { toShamsi } from "../utils/date";

const pick = (o, keys, fallback = "—") => {
  for (const key of keys) {
    const value = key.split(".").reduce((acc, part) => acc?.[part], o);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return fallback;
};

function normalize(raw, i) {
  const amount =
    Number(
      pick(
        raw,
        ["amount", "sale_amount", "total_amount", "transaction_amount", "amount_rial"],
        0,
      ),
    ) || 0;

  const status = pick(
    raw,
    ["status", "result", "response_status", "transaction_status"],
    "",
  );

  const successful = /success|successful|موفق|00|approved/i.test(String(status));

  return {
    id: String(pick(raw, ["psp_transaction_id"], `MD-${i + 1}`)),
    date: String(pick(raw, ["occurred_at"], "—")),
    bank: String(pick(pick(raw, ["card_bank"], "—"), ["name"], "_")),
    amount,
    card: String(pick(raw, ["masked_pan"], "—")),
    trace: String(pick(raw, ["trace_number", "trace", "stan"], "—")),
    ref: String(pick(raw, ["reference_id"], "—")),
    terminal: String(
      pick(raw, ["terminal_id", "terminal_number", "terminal.code"], "—"),
    ),
    merchantNo: String(
      pick(raw, ["merchant_id", "merchant_number", "merchant_code"], "—"),
    ),
    merchant: String(pick(raw, ["device_code"], "—")),
    network: String(
      pick(
        raw,
        ["provider", "bank_name", "payment_provider", "switch_name"],
        "به پرداخت ملت",
      ),
    ),
    status: successful ? "موفق" : status || "نامشخص",
    type: String(pick(raw, ["type", "transaction_type"], "خرید")),
    raw,
  };
}

function unwrap(payload) {
  if (Array.isArray(payload)) return payload;

  for (const key of ["data", "items", "results", "sales", "transactions"]) {
    const value = payload?.[key];
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.data)) return value.data;
  }

  return [];
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Builds a standalone receipt document.
 * The same receipt markup is rendered by the native WebView and rasterized for KOZEN printing.
 */
function buildReceiptHtml(tx, user) {
  const shopName = user?.user?.shopName ?? user?.shopName ?? "—";
  const phone = user?.user?.phone ?? user?.phone ?? "—";
  const date = toShamsi(tx.date, { persianDigits: true });
  const terminal = toPersianDigits(tx.terminal);
  const card = toPersianDigits(tx.card);
  const reference = toPersianDigits(tx.ref);
  const merchant = toPersianDigits(tx.merchant);
  const amount = `${money(tx.amount)} ریال`;

  // Copy the app's styles so existing typography and utility classes remain consistent.
  const headStyles = Array.from(
    document.head.querySelectorAll('link[rel="stylesheet"], style'),
  )
    .map((node) => node.outerHTML)
    .join("\n");

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>رسید تراکنش</title>
  ${headStyles}
  <style>
    @page { size: 58mm auto; margin: 0; }
    html, body {

      margin: 0 !important;
      padding: 0px !important;

      color: #000 !important;
      direction: rtl !important;
    }
    body {
      display: block !important;
      visibility: visible !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    #receipt, #receipt * {
      visibility: visible !important;
      box-sizing: border-box !important;
    }
    #receipt {
      display: block !important;
      position: static !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      height: auto !important;
      margin: 0 auto !important;
      padding: 0 !important;
      overflow: visible !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      color: #000 !important;
      font-size: 12px !important;
      line-height: 1.35 !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    #receipt .receipt-line {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 0px !important;
      width: 100% !important;
      color: #000 !important;
      line-height: 1.35 !important;
    }
    #receipt .receipt-line > * { min-width: 0 !important; }
    #receipt .receipt-amount {
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
      padding: 2px 0 !important;
      font-size: 14px !important;
      line-height: 1.4 !important;
      font-weight: 900 !important;
      color: #fff !important;
      background: #111 !important;
      padding: 4px 3px !important;
    }
    #receipt .receipt-foot {
      padding: 0 0 !important;
      text-align: center !important;
      color: #000 !important;
      font-weight: 700 !important;
      font-size: 11px !important;
      line-height: 1.4 !important;
    }
    #receipt img {
      display: block !important;
      max-width: 45% !important;
      object-fit: contain !important;
    }
    #receipt .receipt-line b { color: #000 !important; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  </style>
</head>
<body>
  <div id="receipt" class="receipt">
    <div class="text-center">
      <div class="mx-auto flex items-center justify-between mb-1 relative">
        <img src="images/Shaparak.png" class="w-1/2" alt="Shaparak" />
        <img src="images/BehPardakht.png" class="w-1/2 absolute top-3 left-3" alt="behpardakht" />
        <span dir="ltr" class="font-extrabold text-[10.5px] absolute bottom-0.5 left-3">
          ${toPersianDigits('021-27312731')}
        </span> 
      </div>
    </div>
    <div class="receipt-line">
      <b>${escapeHtml(shopName)}</b>
      <b dir="ltr">${escapeHtml(toPersianDigits(phone))}</b>
    </div>
    <div class="receipt-line">
      <span>پایانه/زمان:</span>
      <b dir="ltr">${escapeHtml(date)}/${escapeHtml(terminal)}</b>
    </div>
    <div class="receipt-line">
      <span>${escapeHtml(tx.bank)}:</span>
      <b dir="ltr">${escapeHtml(card)}</b>
    </div>
    <div class="receipt-line items-center">
      <span class="text-[10px]">کد کارتخوان/مرجع:</span>
      <b dir="ltr" class="text-[10px]">${escapeHtml(reference)}/${escapeHtml(merchant)}</b>
    </div>
    <div class="receipt-amount flex justify-center font-extrabold">
      <span class="mx-1">مبلغ:</span>
      <b class="mx-1">${escapeHtml(amount)}</b>
    </div>
    <div class="receipt-foot">عملیات موفق خرید - رسید مشتری</div>
  </div>
</body>
</html>`;
}

function EventCard({ createdAt }) {
  return <small>{toShamsi(createdAt, { persianDigits: true })}</small>;
}

export default function Transactions({ user }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [printingId, setPrintingId] = useState(null);

  // A ref is used as a synchronous lock: unlike state, it blocks a second
  // click immediately, before React has a chance to render the disabled button.
  const printLockRef = useRef(false);
  const [range] = useState(getMonthRange);

  useEffect(() => {
    let alive = true;

    setLoading(true);
    setError("");

    terminalApi
      .transactions(range.from_date, range.to_date, 100)
      .then((res) => {
        if (alive) setRows(unwrap(res?.data?.results ?? res?.data ?? res).map(normalize));
      })
      .catch((e) => {
        if (alive) setError(e.message || "دریافت تراکنش‌ها ناموفق بود");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [range]);

  useEffect(() => {
    window.onNativePrintResult = (requestId, success, message) => {
      const pending = window.__midasPendingPrint;
      if (!pending || pending.requestId !== requestId) return;
      window.__midasPendingPrint = null;
      printLockRef.current = false;
      setPrintingId(null);
      if (!success) setError(message || "چاپ رسید ناموفق بود");
      else setError("");
    };
    return () => {
      window.onNativePrintResult = undefined;
      window.__midasPendingPrint = null;
      printLockRef.current = false;
    };
  }, []);

  const handlePrint = (tx) => {
    if (!tx || printLockRef.current) return;

    if (!window.AndroidPrinter || typeof window.AndroidPrinter.printReceipt !== "function") {
      setError("چاپگر داخلی در دسترس نیست. این قابلیت فقط در نسخه نصب‌شده روی دستگاه P3 فعال است.");
      return;
    }

    printLockRef.current = true;
    setPrintingId(tx.id);
    setError("");

    const requestId = `${tx.id}-${Date.now()}`;
    // Send the complete receipt HTML (including the app's styles and logos),
    // not simplified text rows. Android renders it off-screen and prints its bitmap.
    const html = buildReceiptHtml(tx, user)
      .replaceAll('href="/assets/', 'href="assets/')
      .replaceAll("href='/assets/", "href='assets/")
      .replaceAll('src="images/', 'src="images/')
      .replaceAll("src='images/", "src='images/");
    const payload = JSON.stringify({ html });
    window.__midasPendingPrint = { requestId, startedAt: Date.now() };

    try {
      window.AndroidPrinter.printReceipt(payload, requestId);
      window.setTimeout(() => {
        const pending = window.__midasPendingPrint;
        if (pending?.requestId === requestId) {
          window.__midasPendingPrint = null;
          printLockRef.current = false;
          setPrintingId(null);
          setError("پاسخی از سرویس چاپگر دریافت نشد. وضعیت دستگاه و چاپگر را بررسی کنید.");
        }
      }, 120000);
    } catch (e) {
      window.__midasPendingPrint = null;
      printLockRef.current = false;
      setPrintingId(null);
      setError(e.message || "ارسال فرمان چاپ ناموفق بود");
    }
  };

  const filtered = useMemo(
    () =>
      rows.filter((t) =>
        [t.merchant, t.id, t.card, t.trace, t.ref].some((value) =>
          String(value).toLowerCase().includes(query.toLowerCase()),
        ),
      ),
    [rows, query],
  );

  const total = rows.reduce((sum, tx) => sum + tx.amount, 0);
  const success = rows.filter((tx) => tx.status === "موفق").length;

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <h2>واریزی‌های دستگاه پوز</h2>
          <p>تراکنش‌های دریافتی از API پایانه‌ها</p>
        </div>
      </div>

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      <div className="stats-grid mini-stats">
        <div className="mini-stat">
          <span>تعداد تراکنش‌ها</span>
          <b>{money(rows.length)}</b>
        </div>
        <div className="mini-stat">
          <span>مجموع مبلغ</span>
          <b>{money(total)} ریال</b>
        </div>
        <div className="mini-stat">
          <span>تراکنش موفق</span>
          <b className="green-text">{money(rows.length)}</b>
        </div>
        <div className="mini-stat">
          <span>سایر وضعیت‌ها</span>
          <b className="orange-text">{money(0)}</b>
        </div>
      </div>

      <div className="panel">
        <div className="table-toolbar items-center">
          <div className="search-input">
            <Search size={17} />
            <input
              placeholder="جستجوی تراکنش، کارت یا شناسه تراکنش ..."
              value={toPersianDigits(query)}
              onChange={(event) => setQuery(toEnglishDigits(event.target.value))}
            />
          </div>
          <span className="muted-text text-xs">
            {toPersianDigits(toShamsi(range.to_date).split("-")[0])} تا{" "}
            {toPersianDigits(toShamsi(range.to_date).split("-")[0])}
          </span>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>شناسه / تاریخ</th>
                <th>پذیرنده</th>
                <th>کارت</th>
                <th>مبلغ</th>
                <th>شبکه</th>
                <th>رسید</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">در حال دریافت اطلاعات...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6">تراکنشی برای نمایش وجود ندارد.</td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={`${tx.id}-${tx.date}`}>
                    <td>
                      <b>{toPersianDigits(tx.id)}</b>
                      <EventCard createdAt={tx.date} />
                    </td>
                    <td>
                      {toPersianDigits(tx.merchant)}
                      <small>پایانه {toPersianDigits(tx.terminal)}</small>
                    </td>
                    <td className="card-number">
                      <span dir="ltr">{tx.card}</span>
                      <small>{tx.bank}</small>
                    </td>
                    <td >
                      <span className="amount-cell">{money(tx.amount)}</span> <span className="text-[8px]">ریال</span> 
                    </td>
                    <td>{tx.network}</td>
                    <td>
                      <button
                        type="button"
                        className="receipt-btn"
                        onClick={() => handlePrint(tx)}
                        disabled={printLockRef.current || printingId !== null}
                        aria-label={`چاپ رسید تراکنش ${tx.id}`}
                      >
                        <Printer size={16} />
                        {printingId === tx.id ? "در حال چاپ..." : "چاپ"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-foot">
          {loading ? "" : `نمایش ${money(filtered.length)} تراکنش`}
        </div>
      </div>
    </div>
  );
}
