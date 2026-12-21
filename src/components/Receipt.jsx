import React from "react";
import { money, toPersianDigits } from "../utils/format";
import { toShamsi } from '../utils/date';

export default function Receipt({ tx, user }) {
  if (!tx) return null;
  return (
    <div id="receipt" className="receipt">
      <div className="text-center">
        <div className="mx-auto flex items-center justify-between mb-3">
            <img src="/images/Shaparak.png" className="h-9" alt="Logo" />
            <img src="/images/SEP.png" className="h-7" alt="Logo" />
        </div>
      </div>
      {/* <div className="receipt-merchant">{tx.merchant}</div> */}
      <div className="receipt-line">
        <b>{user.user.shopName}</b>
        <b dir="ltr">{toPersianDigits(user.user.phone)}</b>
      </div>
      <div className="receipt-line">
        <span>پایانه/زمان:</span>
        <b dir="ltr">{toShamsi(tx.date, { persianDigits: true })}/{toPersianDigits(tx.terminal)}</b>
      </div>
      {/* <div className="receipt-line">
        <span>شماره پذیرنده</span>
        <b>{tx.merchantNo}</b>
      </div> */}
      <div className="receipt-line">
        <span>{tx.bank}:</span>
        <b dir="ltr">{toPersianDigits(tx.card)}</b>
      </div>
      {/* <div className="receipt-line">
        <span>شماره پیگیری</span>
        <b>{tx.trace}</b>
      </div> */}
      <div className="receipt-line items-center">
        <span>کد کارتخوان/مرجع:</span>
        <b dir="ltr" className="text-[8px]">{toPersianDigits(tx.ref)}/{toPersianDigits(tx.merchant)}</b>
      </div>
      <div className="receipt-amount flex justify-center">
        <span className="mx-1">مبلغ:</span>
        <b className="mx-1">{money(tx.amount)} ریال</b>
      </div>
      <div className="receipt-foot">
       عملیات موفق خرید
        -
       رسید مشتری
      </div>

    </div>
  );
}
