package ir.midas.sarmaye;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import androidx.webkit.WebViewAssetLoader;
import android.widget.FrameLayout;

import com.pos.sdk.printer.POIPrinterManager;
import com.pos.sdk.printer.models.BitmapPrintLine;
import com.pos.sdk.printer.models.PrintLine;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Midas Sarmaye WebView host + KOZEN P3 receipt printer.
 * Receipt HTML is rendered in a dedicated WebView and rasterized to
 * 384-dot-wide bitmap strips. The strips are sent to the documented KOZEN
 * BitmapPrintLine API.
 */
public class MainActivity extends Activity {
    // Standard 58mm / 203dpi thermal head width used by the P3 receipt layout.
    // If the device's printer profile reports another dot width, change this constant.
    private static final int PRINTER_WIDTH_DOTS = 384;
    private static final int BITMAP_STRIP_HEIGHT = 1000;

    private WebViewAssetLoader assetLoader;
    private FrameLayout root;
    private WebView appWebView;
    private WebView receiptWebView;
    private POIPrinterManager printerManager;
    private boolean printing = false;
    private String activeRequestId;
    private final List<Bitmap> queuedBitmaps = new ArrayList<>();

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xFF101820);

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        root = new FrameLayout(this);
        appWebView = new WebView(this);
        appWebView.setBackgroundColor(0xFF101820);
        appWebView.getSettings().setJavaScriptEnabled(true);
        appWebView.getSettings().setDomStorageEnabled(true);
        appWebView.getSettings().setAllowFileAccess(true);
        appWebView.getSettings().setAllowContentAccess(true);
        appWebView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
                Log.d("MidasWebView", message.message() + " (" + message.sourceId() + ":" + message.lineNumber() + ")");
                return true;
            }
        });
        appWebView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return assetLoader.shouldInterceptRequest(android.net.Uri.parse(url));
            }
        });
        appWebView.addJavascriptInterface(new PrinterBridge(), "AndroidPrinter");
        appWebView.addJavascriptInterface(new ApiBridge(), "AndroidApi");
        root.addView(appWebView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        appWebView.loadUrl("https://appassets.androidplatform.net/index.html");
    }

    /** Native HTTP transport for the P3 WebView. This bypasses browser CORS and
     * returns the actual HTTP status and response body to React for diagnostics. */
    private class ApiBridge {
        @JavascriptInterface
        public void requestApi(String requestId, String urlText, String method, String body, String token) {
            new Thread(() -> {
                HttpURLConnection connection = null;
                int status = 0;
                String responseBody = "";
                String errorText = "";
                try {
                    URL url = new URL(urlText);
                    String host = url.getHost() == null ? "" : url.getHost().toLowerCase();
                    if (!"https".equalsIgnoreCase(url.getProtocol()) ||
                            !("arz-yab.ir".equals(host) || "call3.tgju.org".equals(host))) {
                        throw new SecurityException("آدرس API مجاز نیست: " + host);
                    }
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setRequestMethod(method == null ? "GET" : method.toUpperCase());
                    connection.setConnectTimeout(20000);
                    connection.setReadTimeout(25000);
                    connection.setInstanceFollowRedirects(true);
                    connection.setRequestProperty("Accept", "application/json, text/plain, */*");
                    if (token != null && !token.trim().isEmpty()) {
                        connection.setRequestProperty("Authorization", "Bearer " + token.trim());
                    }
                    if (body != null && !body.isEmpty()) {
                        connection.setDoOutput(true);
                        connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                        try (OutputStream output = connection.getOutputStream()) { output.write(bytes); }
                    }
                    status = connection.getResponseCode();
                    InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
                    if (stream != null) {
                        StringBuilder result = new StringBuilder();
                        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                            String line;
                            while ((line = reader.readLine()) != null) result.append(line).append('\n');
                        }
                        responseBody = result.toString().trim();
                    }
                } catch (Throwable error) {
                    errorText = error.getClass().getSimpleName() + ": " + (error.getMessage() == null ? error.toString() : error.getMessage());
                    Log.e("MidasApi", "Native API request failed: " + urlText, error);
                } finally {
                    if (connection != null) connection.disconnect();
                }
                final int finalStatus = status;
                final String finalBody = responseBody;
                final String finalError = errorText;
                runOnUiThread(() -> notifyApiJs(requestId, finalStatus, finalBody, finalError));
            }, "MidasApiRequest").start();
        }
    }

    private void notifyApiJs(String requestId, int status, String responseBody, String errorText) {
        if (appWebView == null || requestId == null) return;
        String js = "window.onNativeApiResult && window.onNativeApiResult(" +
                JSONObject.quote(requestId) + "," + status + "," +
                JSONObject.quote(responseBody == null ? "" : responseBody) + "," +
                JSONObject.quote(errorText == null ? "" : errorText) + ");";
        appWebView.post(() -> appWebView.evaluateJavascript(js, null));
    }

    private class PrinterBridge {
        @JavascriptInterface
        public void printReceipt(String payload, String requestId) {
            runOnUiThread(() -> startReceiptRender(payload, requestId));
        }
    }

    private class ReceiptRenderBridge {
        @JavascriptInterface
        public void onRendered(int cssWidth, int cssHeight) {
            runOnUiThread(() -> captureReceiptAndPrint(cssWidth, cssHeight));
        }
    }

    private void startReceiptRender(String payload, String requestId) {
        if (printing) {
            notifyJs(requestId, false, "یک عملیات چاپ دیگر در حال اجراست.");
            return;
        }
        printing = true;
        activeRequestId = requestId;

        try {
            JSONObject data = new JSONObject(payload);
            String html = data.optString("html", "");
            if (html.trim().isEmpty()) {
                throw new IllegalArgumentException("محتوای HTML رسید خالی است.");
            }

            // Force a predictable paper viewport while keeping the original HTML/CSS.
            String renderCss = "<style>"
                    + "html,body{width:384px!important;min-width:384px!important;max-width:384px!important;"
                    + "margin:0!important;padding:0!important;background:#fff!important;color:#000!important;}"
                    + "body{overflow:visible!important;}#receipt{width:100%!important;max-width:100%!important;}"
                    + "</style>";
            if (html.contains("</head>")) {
                html = html.replace("</head>", renderCss + "</head>");
            } else {
                html = renderCss + html;
            }

            createReceiptWebView();
            receiptWebView.loadDataWithBaseURL(
                    "https://appassets.androidplatform.net/", html, "text/html", "UTF-8", null);
        } catch (Throwable error) {
            finishWithError(requestId, "خطا در آماده‌سازی رسید: " + error.getMessage());
        }
    }

    private void createReceiptWebView() {
        destroyReceiptWebView();
        receiptWebView = new WebView(this);
        receiptWebView.setBackgroundColor(Color.WHITE);
        receiptWebView.getSettings().setJavaScriptEnabled(true);
        receiptWebView.getSettings().setDomStorageEnabled(true);
        receiptWebView.getSettings().setAllowFileAccess(true);
        receiptWebView.getSettings().setAllowContentAccess(true);
        receiptWebView.getSettings().setUseWideViewPort(false);
        receiptWebView.getSettings().setLoadWithOverviewMode(false);
        receiptWebView.getSettings().setTextZoom(100);
        receiptWebView.setInitialScale(100);
        receiptWebView.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        receiptWebView.addJavascriptInterface(new ReceiptRenderBridge(), "NativeReceiptRenderer");
        receiptWebView.setWebChromeClient(new WebChromeClient());
        receiptWebView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return assetLoader.shouldInterceptRequest(android.net.Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                // Wait for fonts, images, layout and two animation frames before measuring.
                String waitForRender = "(function(){var done=false;function finish(){if(done)return;done=true;"
                        + "var e=document.documentElement,b=document.body;"
                        + "var w=Math.max(e.scrollWidth,e.clientWidth,b?b.scrollWidth:0);"
                        + "var h=Math.max(e.scrollHeight,e.clientHeight,b?b.scrollHeight:0);"
                        + "NativeReceiptRenderer.onRendered(w,h);}"
                        + "var imgs=Array.prototype.slice.call(document.images||[]);"
                        + "var waits=imgs.map(function(i){return i.complete?Promise.resolve():new Promise(function(r){"
                        + "i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true});});});"
                        + "if(document.fonts&&document.fonts.ready)waits.push(document.fonts.ready);"
                        + "Promise.all(waits).catch(function(){}).then(function(){requestAnimationFrame(function(){"
                        + "requestAnimationFrame(function(){setTimeout(finish,250);});});});"
                        + "setTimeout(finish,6000);})();";
                view.evaluateJavascript(waitForRender, null);
            }
        });

        float density = getResources().getDisplayMetrics().density;
        int renderWidthPx = Math.round(PRINTER_WIDTH_DOTS * density);
        // Keep the WebView attached and in the visible render tree. Translating it
        // thousands of pixels off-screen can make WebView skip/clip its rendering.
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(renderWidthPx, 2, Gravity.TOP | Gravity.LEFT);
        receiptWebView.setAlpha(0.01f);
        receiptWebView.setTranslationX(0f);
        receiptWebView.setTranslationY(0f);
        receiptWebView.setClickable(false);
        root.addView(receiptWebView, params);
    }

    private void captureReceiptAndPrint(int cssWidth, int cssHeight) {
        if (!printing || receiptWebView == null) return;
        if (cssWidth <= 0 || cssHeight <= 0) {
            finishWithError(activeRequestId, "ابعاد رسید قابل تشخیص نیست: " + cssWidth + "×" + cssHeight);
            return;
        }

        try {
            final float density = getResources().getDisplayMetrics().density;
            final int viewWidthPx = Math.round(PRINTER_WIDTH_DOTS * density);
            // Convert the measured CSS height into Android view pixels. Clamp to avoid OOM.
            final int viewHeightPx = Math.max(1, (int) Math.ceil(cssHeight * density));
            if (viewHeightPx > 24000) {
                throw new IllegalStateException("ارتفاع رسید بیش از حد مجاز است: " + viewHeightPx + "px");
            }

            ViewGroup.LayoutParams params = receiptWebView.getLayoutParams();
            params.width = viewWidthPx;
            params.height = viewHeightPx;
            receiptWebView.setLayoutParams(params);
            receiptWebView.measure(
                    View.MeasureSpec.makeMeasureSpec(viewWidthPx, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(viewHeightPx, View.MeasureSpec.EXACTLY));
            receiptWebView.layout(0, 0, viewWidthPx, viewHeightPx);
            receiptWebView.scrollTo(0, 0);
            receiptWebView.invalidate();
            receiptWebView.requestLayout();

            // WebView layout/drawing is asynchronous. Do not snapshot in the same
            // callback that changes its height; wait until the new layout is committed.
            receiptWebView.postDelayed(() -> drawAndQueueReceipt(cssWidth, cssHeight, viewWidthPx, viewHeightPx), 350);
        } catch (Throwable error) {
            finishWithError(activeRequestId, error.getMessage() == null ? error.toString() : error.getMessage());
        }
    }

    private void drawAndQueueReceipt(int cssWidth, int cssHeight, int viewWidthPx, int viewHeightPx) {
        if (!printing || receiptWebView == null) return;
        try {
            // Read density in this method's scope for diagnostics; the value in
            // captureReceiptAndPrint() is local to that method and is not visible here.
            final float density = getResources().getDisplayMetrics().density;
            if (receiptWebView.getWidth() != viewWidthPx || receiptWebView.getHeight() != viewHeightPx) {
                throw new IllegalStateException("WebView هنوز به اندازه نهایی نرسیده است: "
                        + receiptWebView.getWidth() + "×" + receiptWebView.getHeight());
            }

            Log.i("MidasReceipt", "HTML=" + cssWidth + "x" + cssHeight
                    + " density=" + density + " view=" + viewWidthPx + "x" + viewHeightPx
                    + " bitmapWidth=" + PRINTER_WIDTH_DOTS);
            int targetHeight = Math.max(1, (int) Math.ceil(cssHeight * (PRINTER_WIDTH_DOTS / (double) cssWidth)));
            if (targetHeight > 24000) throw new IllegalStateException("طول رسید بیش از ظرفیت امن چاپ است.");
            float scale = PRINTER_WIDTH_DOTS / (float) viewWidthPx;
            queuedBitmaps.clear();
            int darkPixelCount = 0;

            for (int index = 0; index < (int) Math.ceil(targetHeight / (double) BITMAP_STRIP_HEIGHT); index++) {
                int stripTop = index * BITMAP_STRIP_HEIGHT;
                int stripHeight = Math.min(BITMAP_STRIP_HEIGHT, targetHeight - stripTop);
                Bitmap bitmap = Bitmap.createBitmap(PRINTER_WIDTH_DOTS, stripHeight, Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bitmap);
                canvas.drawColor(Color.WHITE);
                canvas.save();
                canvas.scale(scale, scale);
                canvas.translate(0, -stripTop / scale);
                receiptWebView.draw(canvas);
                canvas.restore();
                queuedBitmaps.add(bitmap);

                // Sample pixels to reject a blank/failed WebView snapshot before printing.
                int stepX = Math.max(1, PRINTER_WIDTH_DOTS / 48);
                int stepY = Math.max(1, stripHeight / 80);
                for (int y = 0; y < stripHeight; y += stepY) {
                    for (int x = 0; x < PRINTER_WIDTH_DOTS; x += stepX) {
                        if (Color.red(bitmap.getPixel(x, y)) < 210
                                || Color.green(bitmap.getPixel(x, y)) < 210
                                || Color.blue(bitmap.getPixel(x, y)) < 210) darkPixelCount++;
                    }
                }
            }

            Log.i("MidasReceipt", "bitmapTarget=" + PRINTER_WIDTH_DOTS + "x" + targetHeight
                    + " strips=" + queuedBitmaps.size() + " sampledDarkPixels=" + darkPixelCount);
            if (darkPixelCount < 8) {
                throw new IllegalStateException("تصویر رسید تقریباً سفید است؛ برای جلوگیری از چاپ برگه خالی، چاپ لغو شد. اندازه HTML: "
                        + cssWidth + "×" + cssHeight + "، اندازه WebView: " + viewWidthPx + "×" + viewHeightPx);
            }

            printerManager = new POIPrinterManager(getApplicationContext());
            printerManager.open();
            int printerState = printerManager.getPrinterState();
            if (printerState == 4) {
                throw new IllegalStateException("پرینتر آماده نیست (state=4). کاغذ و وضعیت دستگاه را بررسی کنید.");
            }
            for (Bitmap bitmap : queuedBitmaps) {
                printerManager.addPrintLine(new BitmapPrintLine(bitmap, PrintLine.CENTER));
            }
            printerManager.addBlankView(4);
            printerManager.beginPrint(new POIPrinterManager.IPrinterListener() {
                @Override public void onStart() { }
                @Override public void onFinish() {
                    runOnUiThread(() -> finishPrint(true, "چاپ رسید پایان یافت."));
                }
                @Override public void onError(int code, String message) {
                    runOnUiThread(() -> finishPrint(false, "خطای چاپگر: " + code + " - " + message));
                }
            });
        } catch (Throwable error) {
            finishWithError(activeRequestId, error.getMessage() == null ? error.toString() : error.getMessage());
        }
    }

    private void finishPrint(boolean success, String message) {
        String requestId = activeRequestId;
        closePrinter();
        recycleQueuedBitmaps();
        destroyReceiptWebView();
        printing = false;
        activeRequestId = null;
        notifyJs(requestId, success, message);
    }

    private void finishWithError(String requestId, String message) {
        closePrinter();
        recycleQueuedBitmaps();
        destroyReceiptWebView();
        printing = false;
        activeRequestId = null;
        notifyJs(requestId, false, message == null ? "خطای نامشخص در چاپ رسید." : message);
    }

    private void notifyJs(String requestId, boolean success, String message) {
        if (appWebView == null || requestId == null) return;
        try {
            String js = "window.onNativePrintResult && window.onNativePrintResult("
                    + JSONObject.quote(requestId) + ","
                    + (success ? "true" : "false") + ","
                    + JSONObject.quote(message) + ");";
            appWebView.post(() -> appWebView.evaluateJavascript(js, null));
        } catch (Throwable ignored) {}
    }

    private void closePrinter() {
        if (printerManager != null) {
            try { printerManager.cleanCache(); } catch (Throwable ignored) {}
            try { printerManager.close(); } catch (Throwable ignored) {}
            printerManager = null;
        }
    }

    private void recycleQueuedBitmaps() {
        for (Bitmap bitmap : queuedBitmaps) {
            try { if (bitmap != null && !bitmap.isRecycled()) bitmap.recycle(); } catch (Throwable ignored) {}
        }
        queuedBitmaps.clear();
    }

    private void destroyReceiptWebView() {
        if (receiptWebView != null) {
            try {
                receiptWebView.removeJavascriptInterface("NativeReceiptRenderer");
                root.removeView(receiptWebView);
                receiptWebView.stopLoading();
                receiptWebView.destroy();
            } catch (Throwable ignored) {}
            receiptWebView = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (appWebView != null && appWebView.canGoBack()) appWebView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        closePrinter();
        recycleQueuedBitmaps();
        destroyReceiptWebView();
        if (appWebView != null) {
            appWebView.removeJavascriptInterface("AndroidPrinter");
            appWebView.removeJavascriptInterface("AndroidApi");
            appWebView.destroy();
            appWebView = null;
        }
        super.onDestroy();
    }
}
