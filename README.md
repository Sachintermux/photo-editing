# Easy Photo Editing

A bilingual service menu for photo and document printing. The React app and Android package run the same layout and PDF code. The Android project uses a Kotlin Activity with a local WebView, the system file picker, PDF printing and an optional share action after saving. No web server or internet permission is required in the Android package. Use an up-to-date Android System WebView.

## Run and test

Use Node 22.18+ or 24. From the repository root run `npm ci`, then `npm run dev`. The Netlify build runs `npm run build` and serves `dist`. The generated service worker caches only the built app files. Load the published app online once and allow installation to finish before using offline. The optional web AI tool requires model downloads and is omitted from the Android UI. Plain backdrop removal works locally.

- `npm test` exercises pagination, size, pricing, barcode and validation rules.
- `npm run build` type-checks, bundles and generates the offline worker. Rebuild after changing the web app.
- For browser tests install Chrome and run `npm install --no-save --package-lock=false playwright`, then `npm run smoke`. This tests the production files with synthetic samples, including an encrypted PDF. It simulates the worker cache independently of network access.
- `node tests/offline.cjs` also checks browser service worker registration and offline reload when Chrome can connect to a loopback HTTP server.

## Android

Build the web app first. Open the android folder in Android Studio with SDK 35, Gradle 8.13 and JDK 17 or 21. Build a debug APK or run `gradle -p android assembleDebug` with Gradle installed. The pre-build task copies web assets into the Android build. Keep production keys outside Git. Debug packages are for testing only.

## Counter checks

1. Select Passport photos. Check the requested size with the customer. The 31.5 × 39 mm preset is a shop option. Verify requirements for each application. For a 4 × 6 inch landscape sheet with 5 mm margins and 2 mm gaps, 8 copies fit. Preview both sheets for a 12-copy order. Select actual size or 100% in the system dialog and measure a sample with a ruler.
2. ID services print customer originals. Check edges and every QR code before printing. Use the single-page option for a complete document. Check custom widths against a known measurement. Ask the customer to enter any password. Do not collect OTPs.
3. Documents are rasterized for printing. New PDFs do not preserve selectable text, digital signatures or interactive forms. Preserve the original separately. Choose page ranges before export. Use smaller batches for large files. A job accepts up to 100 input pages, each file below 45 MB. Android exports are limited to 24 MB.
4. Check each design proof, duplex flip direction and alignment with one test sheet. Back artwork is mirrored in placement only. Test barcodes and QR links on paper before a full run.
5. Finish & clear resets the current job. Files saved to Downloads, shared files, clipboard data and the system print queue remain outside the app. The local ledger retains anonymous service totals and payment states along with rates. Use one billing tab per device.
6. Before a production rollout, test camera denial and retry, sharing, cancelled saves, memory on a budget phone, cold start, offline relaunch and the intended physical printers. Check large fonts and both languages on the actual devices.

## Bundled dependencies

PDF.js 5.6.205 legacy modules, worker, standard fonts and WASM are hosted locally under public/pdf with their licenses. Update them together. QR encoder code is bundled from qrcode-terminal's QRCode vendor module. See public/QR-LICENSE.txt.
