package com.siddur.edothamizrach;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

/** The siddur itself: the same pages as the website, kept in the phone after the first opening, so updates arrive by themselves. */
public class MainActivity extends ComponentActivity {
    static final String HOST = "moyal1459-creator.github.io", HOME = "https://" + HOST + "/Siddur/";
    private WebView web;
    private GeolocationPermissions.Callback place;
    private String placeFor;
    private final ActivityResultLauncher<String> askRing = registerForActivityResult(new ActivityResultContracts.RequestPermission(), ok -> { });
    private final ActivityResultLauncher<String> askPlace = registerForActivityResult(new ActivityResultContracts.RequestPermission(), ok -> {
        if (place != null) place.invoke(placeFor, ok, false);
        place = null;
    });

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#0C0A07"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0C0A07"));
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        ViewCompat.setOnApplyWindowInsetsListener(frame, (v, all) -> {
            Insets i = all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (ours(r.getUrl())) return false;
                outside(r.getUrl());
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<html dir=rtl><meta name=viewport content='width=device-width'><body style='background:#0c0a07;color:#e8cf95;font:22px/1.6 serif;text-align:center;padding:30vh 24px 0'>בפתיחה הראשונה צריך אינטרנט.<br>אחר כך הסידור עובד גם בלי.<br><br><a href='" + HOME + "' style='color:#0c0a07;background:#d9ab4c;padding:12px 28px;border-radius:12px;text-decoration:none'>לנסות שוב</a>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (!origin.startsWith("https://" + HOST)) { cb.invoke(origin, false, false); return; }
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { cb.invoke(origin, true, false); return; }
                place = cb; placeFor = origin;
                askPlace.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
            }
        });
        web.addJavascriptInterface(new Phone(), "Phone");
        web.loadUrl(HOME + target(getIntent()));
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
        });
        Ring.next(this);
        if (Build.VERSION.SDK_INT >= 33 && !allowed() && state == null) askRing.launch(Manifest.permission.POST_NOTIFICATIONS);
    }

    private static boolean ours(Uri u) { return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/Siddur"); }
    private void outside(Uri u) { try { if ("https".equals(u.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* no browser */ } }
    private static String target(Intent i) { String g = i == null ? null : i.getStringExtra("go"); return "moon".equals(g) || "omer".equals(g) || "letter".equals(g) ? "#r-" + g : ""; }
    private boolean allowed() { return getSystemService(NotificationManager.class).areNotificationsEnabled(); }

    /** what the siddur may ask of the phone */
    private class Phone {
        @JavascriptInterface public void set(String list) { try { Ring.save(getApplicationContext(), list); } catch (Exception e) { android.util.Log.e("Ring", "save", e); } }
        @JavascriptInterface public int version() { return BuildConfig.VERSION_CODE; }
        @JavascriptInterface public boolean allowed() { return MainActivity.this.allowed(); }
        @JavascriptInterface public void test() { runOnUiThread(() -> { if (!MainActivity.this.allowed()) { ask(); return; } Ring.show(MainActivity.this, "test", "תזכורת לניסיון", "ככה ייראו התזכורות לברכת הלבנה ולספירת העומר.", "moon"); }); }
        @JavascriptInterface public void ask() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) askRing.launch(Manifest.permission.POST_NOTIFICATIONS);
                else if (Build.VERSION.SDK_INT >= 26) startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
            });
        }
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); String t = target(i); if (!t.isEmpty()) web.loadUrl(HOME + t); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
