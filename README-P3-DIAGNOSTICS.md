# Midas P3 – API and asset diagnostics

## Changes in this revision

- Login and verification API requests on the P3 use the Android `HttpURLConnection` bridge (`window.AndroidApi`) instead of WebView `fetch`. This avoids browser CORS enforcement and exposes the actual HTTP status and response body.
- The login screen displays a collapsible **جزئیات فنی درخواست** panel after a failed request. It includes transport, method, URL, HTTP status, response body, and native network/TLS error when available. It does not include the Authorization token.
- Browser preview still uses `fetch`; if it fails, the diagnostic panel labels it as WebView fetch and notes that browser CORS details may be hidden.
- Corrected Vite public asset URLs from `/public/images/...` to `images/...`. Vite copies `public/images` to the root `images/` folder in the build output; `public` is not part of the served URL.
- Native HTTP bridge only permits HTTPS requests to `arz-yab.ir` and `call3.tgju.org`.

## Build

GitHub Actions runs `npm ci`, `npm run build`, copies `dist/` into `android/app/src/main/assets/`, and assembles the Android APK.

## How to report a login failure

On the P3, tap **دریافت کد تأیید**. If it fails, open **جزئیات فنی درخواست** and share the displayed JSON. Interpret the status as follows:

- `status: 0` with `UnknownHostException`: DNS/host resolution issue.
- `status: 0` with `SSLHandshakeException` or certificate error: TLS/certificate chain issue.
- `status: 0` with `ConnectException` or timeout: connection/firewall/server reachability issue.
- `status: 4xx` or `5xx`: the request reached an HTTP server; inspect the response body for the API/application/proxy error.
- `status: 2xx`: the server responded successfully; if the UI still fails, inspect the response schema.

Native HTTP is not subject to WebView CORS. Therefore, a nonzero HTTP status is direct evidence that an HTTP response was received, rather than a CORS-hidden fetch failure.
