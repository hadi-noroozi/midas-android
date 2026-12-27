# Midas Sarmaye — KOZEN P3 integrated build

This project combines the supplied Midas React/Vite application with the supplied KOZEN P3 printer test project's Android/Gradle setup.

## Printing path

- React creates a list of receipt text rows from the selected transaction.
- React calls `AndroidPrinter.printReceipt(payload, requestId)` through the Android WebView bridge.
- Android uses the same KOZEN POI sequence as the proven digit-1 test:
  `POIPrinterManager -> open() -> getPrinterState() -> addPrintLine(TextPrintLine(...)) -> beginPrint(...)`.
- Native completion/error is returned to React using `window.onNativePrintResult(...)`.
- Browser/Chrome printing and the hidden iframe flow are removed.

## Build with GitHub Actions

Push the repository to GitHub and open Actions. Run **Build Midas P3 Kozen APK**. Download the `midas-p3-kozen-debug` artifact and extract `app-debug.apk`.

The workflow:
1. Runs `npm ci` and `npm run build`.
2. Copies Vite `dist` into Android assets.
3. Uses Java 17 and Gradle 8.6, matching the supplied working printer test project.
4. Downloads and validates the KOZEN printer SDK JAR.
5. Builds and uploads the debug APK.

## Important testing notes

- This is based on the supplied project that printed digit `1`, but the integrated receipt APK has not yet been built or tested on the physical P3 in this environment.
- The supplied known-good test uses `TextPrintLine` and the integrated receipt therefore prints text rows. The original Shaparak/BehPardakht bitmap logos are not yet printed; image-print API support must be confirmed from the exact SDK before adding logo rasterization.
- A successful GitHub Actions build does not prove physical printing. Install and test on the P3.
- The app id is `ir.midas.sarmaye`. If another app with this same id but a different signing key is already installed, Android may require uninstalling that previous Midas test build first. Do not uninstall POS vendor/system apps.
- API base URL is inherited from `src/services/api.js` (`https://arz-yab.ir/api` unless changed through `.env`).


## چاپ رسید کامل HTML با تصویر (نسخه فعلی سورس)

- صفحه تراکنش‌ها HTML کامل رسید موجود در `buildReceiptHtml` را به پل Native ارسال می‌کند؛ تبدیل رسید به خطوط متن حذف شده است.
- Android یک WebView جداگانه برای رندر رسید ایجاد می‌کند؛ آن را در درخت نمایش متصل نگه می‌دارد تا رندر ناقص WebView رخ ندهد، سپس بعد از آماده‌شدن تصویرها/فونت‌ها و تثبیت اندازه صفحه، محتوای HTML را به Bitmap تبدیل می‌کند.
- برای رول ۵۸ میلی‌متری، عرض خروجی فعلاً ۳۸۴ نقطه در نظر گرفته شده است (`PRINTER_WIDTH_DOTS` در `MainActivity.java`)؛ این مقدار عرض چاپِ قابل استفاده را هدف می‌گیرد، نه لزوماً تمام عرض فیزیکی رول. مقدار دقیق هد دستگاه هنوز از پروفایل سخت‌افزاری تأیید نشده است.
- تصویر به قطعه‌های ۱۰۰۰ پیکسلی تقسیم و با `BitmapPrintLine(Bitmap, PrintLine.CENTER)` به صف چاپ Kozen اضافه می‌شود. API این کلاس و متد `addPrintLine` در مستندات کتابخانه Kozen آمده است.
- این تغییر هنوز روی دستگاه واقعی P3 آزمایش نشده است. Build موفق نیز به‌تنهایی اثبات چاپ صحیح، وضوح مناسب، نبود برش یا صحت بارگذاری فونت‌ها و لوگوها نیست. پس از نصب باید یک رسید کوتاه و یک رسید بلند تست شود.

### محدودیت اعتبارسنجی فعلی

در محیط فعلی دسترسی شبکه برای دریافت npm packages و فایل SDK از GitHub وجود نداشت؛ بنابراین اجرای Build محلی ممکن نشد. GitHub Actions در زمان Build فایل SDK را دریافت می‌کند. تا زمان موفقیت Workflow و تست فیزیکی روی P3، این سورس را نسخه آماده‌تست بدانید، نه نسخه تأییدشده چاپ.


## WebView asset loading fix (December 2026)

The React production bundle is built with Vite `base: '/'`. Android serves the APK assets through AndroidX `WebViewAssetLoader` at `https://appassets.androidplatform.net/`, rather than `file:///android_asset/`. This avoids the local-file origin restrictions that can prevent ES-module scripts and stylesheets from loading in Android WebView. The app entry page is `index.html`, with `/assets/...` and `/images/...` resources resolved from the APK assets root. The receipt WebView uses the same asset-loader origin so its relative logo paths resolve too.


### بهبود خوانایی رسید

- اندازه متن اصلی رسید از ۹ به ۱۲ پیکسل CSS افزایش یافته و فاصله خطوط متناسب‌تر شده است.
- کد کارتخوان/مرجع از ۸ به ۱۰ پیکسل افزایش یافته است.
- مبلغ با متن سفید روی زمینه مشکی چاپ می‌شود تا به دلیل نداشتن پس‌زمینه، محو یا نامرئی نشود.
- WebView پس از آماده‌شدن فونت‌ها و لوگوها، دو فریم و یک مکث کوتاه برای تثبیت اندازه صبر می‌کند؛ سپس Bitmap ساخته می‌شود.
- لاگ ابعاد HTML، چگالی نمایشگر، اندازه WebView و Bitmap برای عیب‌یابی چاپ اضافه شده است.

این نسخه سورس اصلاح‌شده برای تست روی دستگاه است؛ APK در این محیط ساخته یا روی P3 آزمایش نشده است. عرض ۳۸۴ نقطه نیز مقدار هدف فعلی است و با یک چاپ تستی باید از نبود حاشیه غیرعادی/برش تأیید شود.
