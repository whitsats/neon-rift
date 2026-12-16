package com.whitsats.neonrift;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Offline WebView shell for Neon Rift.
 * The whole static site is packed into APK assets and served from
 * https://appassets.androidplatform.net/ through WebViewAssetLoader.
 * The app declares no INTERNET permission, so it never reaches the online site.
 *
 * The shell also injects a small CSS block into index.html (in memory only, the
 * asset file is untouched) so the home screen fits a phone in landscape without
 * scrolling. The game's own responsive rules are kept for the arena and dialogs.
 */
public class MainActivity extends Activity {

    private static final String TAG = "NeonRift";
    private static final String ASSET_DOMAIN = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_DOMAIN + "/index.html";

    /**
     * Landscape phone fit: the site's desktop layout needs about 690px of height
     * for the home screen, but phones in landscape are only ~360-430 CSS px tall.
     * This block keeps the two-column splash, puts the 8 characters in one row and
     * compacts the lobby so everything fits in one screen. It also locks page
     * scrolling and overscroll. Only the shell adds this; site/ is not modified.
     */
    private static final String SHELL_CSS = """
            html, body { height: 100%; overflow: hidden; overscroll-behavior: none; }
            @media (orientation: landscape) and (max-height: 620px), (orientation: landscape) and (max-width: 780px) {
              #home { height: 100dvh; min-height: 0; overflow: hidden; }
              #splash {
                display: grid;
                width: 100%;
                height: 100dvh; min-height: 0;
                padding: 48px max(0px, env(safe-area-inset-right)) 2px max(0px, env(safe-area-inset-left));
                align-items: center;
                grid-template-columns: minmax(0, 1fr) minmax(0, 56vw);
                gap: 1.5%;
              }
              .stage { height: auto; min-height: 0; align-items: center; justify-content: flex-start; }
              #title { margin: 0; width: auto; }
              h1 { font-size: min(8.2vw, 13vh); }
              .subtitle { font-size: clamp(11px, 1.48vw, 21px); }
              .speech { display: none; }
              #art { height: 88%; width: 100%; right: auto; bottom: -6px; }
              nav { position: static; margin-top: auto; gap: 6px; }
              nav button { font-size: 12px; padding: 6px 9px; gap: 4px; }
              .lobby .inner { padding: 6px 12px; gap: 3px; }
              #modeTabs button { padding: 4px; font-size: 13px; }
              #home #roster { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
              .portrait { height: 54px; }
              #home .portrait label { font-size: 9.5px; letter-spacing: 0; }
              #home .portrait span { inset: 2px 0 16px; height: calc(100% - 16px); }
              #detail { gap: 1px; }
              #detail h3 { font-size: 14px; }
              #detail h3 small { font-size: 12px; }
              .stats span { font-size: 11px; }
              .stats b { font-size: 12px; }
              .skillBox { font-size: 11px; padding: 3px 6px; }
              #diff { padding-top: 3px; font-size: 11px; }
              #diff button { padding: 4px; }
              #riftInfo { font-size: 11px; }
              #start { min-height: 34px; font-size: 16px; letter-spacing: 2px; gap: 10px; }
              #resumeRun { padding: 4px; font-size: 12px; }
              header { top: 6px; left: max(2vw, env(safe-area-inset-left)); right: max(2vw, env(safe-area-inset-right)); }
              .currency { font-size: 11px; padding: 4px 8px; }
              .currency b { font-size: 13px; }
              .ico, header button.under { height: 30px; min-width: 30px; font-size: 11px; }
            }
            @media (orientation: landscape) and (max-width: 780px) {
              #splash { grid-template-columns: minmax(0, 1fr) minmax(0, 62vw); }
              nav button { font-size: 11px; padding: 5px 7px; gap: 3px; }
              #home .portrait label { font-size: 9px; }
            }
            """;

    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setBackgroundDrawableResource(R.color.neon_bg);

        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0B0C26"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setTextZoom(100);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_DOMAIN)
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse response = assetLoader.shouldInterceptRequest(request.getUrl());
                if (response != null && isIndexPage(request.getUrl())) {
                    return injectShellCss(response);
                }
                return response;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                // Keep navigation strictly inside the packaged assets.
                return !("https".equals(url.getScheme()) && ASSET_DOMAIN.equals(url.getHost()));
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, message.message() + " @ " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
        });

        setContentView(webView);
        enterImmersiveMode();
        webView.loadUrl(START_URL);
    }

    private static boolean isIndexPage(Uri url) {
        if (url == null || !ASSET_DOMAIN.equals(url.getHost())) {
            return false;
        }
        String path = url.getPath();
        return path == null || path.isEmpty() || "/".equals(path)
                || "/index.html".equals(path) || "/index.htm".equals(path);
    }

    /**
     * Reads the packaged index.html, inserts the shell CSS before </head> and
     * returns the modified HTML. The file in assets is never changed.
     */
    private static WebResourceResponse injectShellCss(WebResourceResponse response) {
        byte[] raw;
        try (InputStream in = response.getData()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
            raw = out.toByteArray();
        } catch (Exception e) {
            Log.w(TAG, "Could not read index.html for CSS injection", e);
            return response;
        }

        String html = new String(raw, StandardCharsets.UTF_8);
        int headEnd = html.indexOf("</head>");
        byte[] body = raw;
        if (headEnd >= 0) {
            String injected = html.substring(0, headEnd)
                    + "<style id=\"neon-shell\">" + SHELL_CSS + "</style>"
                    + html.substring(headEnd);
            body = injected.getBytes(StandardCharsets.UTF_8);
        }

        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers,
                new ByteArrayInputStream(body));
    }

    private void enterImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            View decor = getWindow().getDecorView();
            WindowInsetsController controller = decor == null ? null : decor.getWindowInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        enterImmersiveMode();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
