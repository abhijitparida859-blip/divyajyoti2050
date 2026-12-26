const fs = require('fs');
const path = require('path');

// `--out <folder>` writes the same files somewhere else, without the web app: the tests read them there
// (src/tests/fixtures/androidProject.ts), because the copy in android/ is only as new as the last build.
const outAt = process.argv.indexOf('--out');
const outDir = outAt > 0 ? process.argv[outAt + 1] : '';
if (outAt > 0 && !outDir) throw new Error('--out needs a folder');
const base = outDir ? path.resolve(outDir) : path.join(__dirname, 'android');
// Crash reports (Firebase Crashlytics) are on only when the owner's Firebase file is in
// native/android/google-services.json and is made for this package (native/android/firebaseConfig.cjs).
const { readFirebaseConfig } = require('./native/android/firebaseConfig.cjs');
const firebaseFile = path.join(__dirname, 'native/android/google-services.json');
const firebase = readFirebaseConfig(firebaseFile);
// The package was in.kaliapanjika.pro until 18 Dec 2026 (owner's yes to in.divyajyoti.panchang,
// before the first Play upload). Remove the old Java folder so its classes are not built twice.
const oldJavaDir = path.join(base, 'app/src/main/java/in/kaliapanjika');
if (fs.existsSync(oldJavaDir)) fs.rmSync(oldJavaDir, { recursive: true, force: true });
const dirs = [
  'app/src/main/java/in/divyajyoti/panchang',
  'app/src/main/assets/public',
  'app/src/main/res/values',
  'app/src/main/res/mipmap-mdpi',
  'app/src/main/res/mipmap-hdpi',
  'app/src/main/res/mipmap-xhdpi',
  'app/src/main/res/mipmap-xxhdpi',
  'app/src/main/res/mipmap-xxxhdpi',
  'app/src/main/res/mipmap-anydpi-v26',
  'app/src/main/res/xml',
  'app/src/main/res/drawable',
  'app/src/main/res/layout',
  'app/src/main/res/raw'
];

dirs.forEach(d => fs.mkdirSync(path.join(base, d), { recursive: true }));

// AndroidManifest.xml — Google Play API 36 Compliant (Zero cleartext traffic, WebViewAssetLoader HTTPS)
const manifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    android:versionCode="301"
    android:versionName="3.1.0">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="com.android.vending.BILLING" />
    <uses-permission android:name="com.google.android.gms.permission.AD_ID" />
    <!-- Planner alarms that ring when the app is closed (AlarmScheduler / AlarmReceiver) -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.sensor.compass" android:required="false" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Black.NoTitleBar"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="false">
        <!-- Official Google AdMob Test App ID — Replace with your live AdMob App ID before Play Store release -->
        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="ca-app-pub-3940256099942544~3347511713" />${firebase.on ? `
        <!-- Crash reports wait for the user's choice (CrashReports.start reads Settings) -->
        <meta-data
            android:name="firebase_crashlytics_collection_enabled"
            android:value="false" />` : ''}
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:windowSoftInputMode="adjustResize"
            android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|density|keyboard|keyboardHidden|navigation|uiMode">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <activity
            android:name=".AlarmActivity"
            android:exported="false"
            android:launchMode="singleInstance"
            android:excludeFromRecents="true"
            android:taskAffinity=""
            android:showWhenLocked="true"
            android:turnScreenOn="true"
            android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen" />
        <receiver
            android:name=".AlarmReceiver"
            android:exported="false" />
        <!-- Home screen widget: today's Panchang (PanchangWidget.java, days sent by the app) -->
        <receiver
            android:name=".PanchangWidget"
            android:label="@string/dj_widget_label"
            android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.LOCALE_CHANGED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/dj_widget_info" />
        </receiver>
        <receiver
            android:name=".AlarmBootReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />
            </intent-filter>
        </receiver>
        <!-- Lets another app read the one file the user sends from here (cache/shared only) -->
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.share"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/dj_share_paths" />
        </provider>
    </application>
</manifest>`;
fs.writeFileSync(path.join(base, 'app/src/main/AndroidManifest.xml'), manifest);

// AdMobConfig.java
const adMobConfig = `package in.divyajyoti.panchang;

/**
 * Central Google AdMob Unit ID Configuration.
 * Configured with Official Google AdMob Test IDs for 100% policy-safe testing.
 * Swap these 4 IDs (and APPLICATION_ID in AndroidManifest.xml) with your live AdMob IDs before publishing.
 */
public final class AdMobConfig {
    private AdMobConfig() {}

    public static final String APP_OPEN_AD_UNIT_ID = "ca-app-pub-3940256099942544/9257395921";
    public static final String INTERSTITIAL_AD_UNIT_ID = "ca-app-pub-3940256099942544/1033173712";
    public static final String REWARDED_AD_UNIT_ID = "ca-app-pub-3940256099942544/5224354917";
    public static final String BANNER_AD_UNIT_ID = "ca-app-pub-3940256099942544/6300978111";
}`;
fs.writeFileSync(path.join(base, 'app/src/main/java/in/divyajyoti/panchang/AdMobConfig.java'), adMobConfig);

// MainActivity.java — Complete 4-Pillar Google Play Store Native Host:
// 1. WebViewAssetLoader (https://appassets.androidplatform.net — passes Play Console Security scan!)
// 2. Google Play Billing v9.1.0 (Subscriptions, One-Time Unlocks, Consumable Print Packs & Restore Purchases)
// 3. Android PrintManager (Save as A4 PDF / Print Wall Calendar, 29p Kundali & 4p Milan)
// 4. WebChromeClient.onShowFileChooser (Upload Studio/Business Logos, Palm Photos & Custom Mantra Audio)
// Ads switch shared with the web app (src/core/commerce/freeForNow.ts, ADS_OFF): while it is
// true the Android app does not load AdMob at all.
const ADS_OFF_JAVA = /export const ADS_OFF = true;/.test(
  fs.readFileSync(path.join(__dirname, 'src/core/commerce/freeForNow.ts'), 'utf8')
)
  ? 'true'
  : 'false';

const mainActivity = `package in.divyajyoti.panchang;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.drawable.ColorDrawable;
import android.graphics.BitmapFactory;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.OnUserEarnedRewardListener;
import com.google.android.gms.ads.appopen.AppOpenAd;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardItem;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

import org.json.JSONArray;
import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class MainActivity extends Activity implements PurchasesUpdatedListener {
    private static final int LOCATION_PERMISSION_REQUEST_CODE = 1001;
    private static final int FILE_CHOOSER_REQUEST_CODE = 1002;
    private static final int AUDIO_PERMISSION_REQUEST_CODE = 1003;
    private static final String APP_ORIGIN = "https://appassets.androidplatform.net";
    private static final int NOTIFICATION_PERMISSION_REQUEST_CODE = 1004;
    // Backup to the user's own Google Drive (src/core/backup/googleDrive.ts)
    private static final int DRIVE_AUTH_REQUEST_CODE = 1005;
    private static final int VOICE_REQUEST_CODE = 1010;
    private String pendingVoiceRequestId;
    private static final String DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private String pendingDriveRequestId = null;
    /** Intent extra: open this page (hash) of the app, e.g. "todo" from a Planner alarm. */
    static final String EXTRA_OPEN_TAB = "dj_open_tab";
    private static WeakReference<MainActivity> current = new WeakReference<>(null);
    private boolean pageVisible = false;
    private long notificationsAskedAt = 0L;

    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private PermissionRequest pendingWebAudioRequest;
    private String[] pendingWebResources = new String[0];
    private ValueCallback<Uri[]> fileUploadCallback;

    // All ads are switched off for now (freeForNow.ts ADS_OFF): AdMob is not loaded.
    private static final boolean ADS_OFF = ${ADS_OFF_JAVA};

    // AdMob instances
    private AppOpenAd appOpenAd;
    private boolean isLoadingAppOpen = false;
    private InterstitialAd interstitialAd;
    private boolean isLoadingInterstitial = false;
    private RewardedAd rewardedAd;
    private boolean isLoadingRewarded = false;

    // Google Play Billing state
    private BillingClient billingClient;
    private String pendingBillingReqId = null;

    private boolean isSecureScreenActive = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        CrashReports.start(this);
        // Screenshot lock (WindowManager.LayoutParams.FLAG_SECURE) temporarily paused until final Play Store build
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        // Same night colour as the welcome screen (index.html), so the app never flashes white
        // between the phone's own launch screen and the first page.
        getWindow().setBackgroundDrawable(new ColorDrawable(0xFF140927));
        webView = new WebView(this);
        webView.setBackgroundColor(0xFF140927);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF140927);
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) keepClearOfSystemBars(root);
        if (Build.VERSION.SDK_INT >= 36) listenForBack();

        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        // A Planner alarm must be heard even when the screen was not touched since the app opened.
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setGeolocationEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);

        webView.addJavascriptInterface(new AndroidAdBridge(), "AndroidAdBridge");
        webView.addJavascriptInterface(new AndroidPlayBillingBridge(), "AndroidPlayBilling");
        webView.addJavascriptInterface(new AndroidPrintBridge(), "AndroidPrintBridge");
        webView.addJavascriptInterface(new AndroidShareBridge(), "AndroidShareBridge");
        webView.addJavascriptInterface(new AndroidSecurityBridge(), "AndroidSecurityBridge");
        webView.addJavascriptInterface(new AndroidCompassBridge(), "AndroidCompassBridge");
        webView.addJavascriptInterface(new AndroidAlarmBridge(), "AndroidAlarmBridge");
        current = new WeakReference<>(this);
        webView.addJavascriptInterface(new AndroidLocationBridge(), "AndroidLocationBridge");
        webView.addJavascriptInterface(new AndroidDriveBridge(), "AndroidDriveBridge");
        webView.addJavascriptInterface(new AndroidReviewBridge(), "AndroidReviewBridge");
        webView.addJavascriptInterface(new AndroidWidgetBridge(), "AndroidWidgetBridge");
        webView.addJavascriptInterface(new AndroidVoiceBridge(), "AndroidVoiceBridge");
        webView.addJavascriptInterface(new AndroidFaceBridge(), "AndroidFaceBridge");
        webView.addJavascriptInterface(new AndroidScreenBridge(), "AndroidScreenBridge");
        webView.addJavascriptInterface(new AndroidCrashBridge(), "AndroidCrashBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && "appassets.androidplatform.net".equals(uri.getHost())) {
                    String p = uri.getPath() != null ? uri.getPath() : "/";
                    // The web app lives in the APK under assets/public. Vite writes
                    // absolute paths (/assets/index-*.js, /audio/..., /icon-192.png),
                    // so every path that is not already under /assets/public/ is
                    // moved there; /assets/x.js -> /assets/public/assets/x.js.
                    if (!p.startsWith("/")) p = "/" + p;
                    if (!p.startsWith("/assets/public/")) {
                        Uri rewritten = uri.buildUpon().path("/assets/public" + p).build();
                        return assetLoader.shouldInterceptRequest(rewritten);
                    }
                    return assetLoader.shouldInterceptRequest(uri);
                }
                return super.shouldInterceptRequest(view, request);
            }

            private boolean handleExternalUrl(String url) {
                if (url == null) return false;
                if (url.startsWith(APP_ORIGIN)) return false;
                if (url.startsWith("http://") || url.startsWith("https://")
                        || url.startsWith("upi://") || url.startsWith("mailto:")
                        || url.startsWith("tel:") || url.startsWith("geo:")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(intent);
                        return true;
                    } catch (Exception ignored) {
                        return true;
                    }
                }
                return false;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleExternalUrl(request.getUrl().toString());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    boolean hasFine = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                    boolean hasCoarse = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                    if (hasFine || hasCoarse) {
                        callback.invoke(origin, true, false);
                    } else {
                        if (pendingGeoCallback != null) {
                            pendingGeoCallback.invoke(pendingGeoOrigin, false, false);
                        }
                        pendingGeoOrigin = origin;
                        pendingGeoCallback = callback;
                        // Remember that Android was asked once: after a "Don't allow" with no
                        // second chance, status() can then say "denied" instead of "prompt".
                        getSharedPreferences("dj_location", MODE_PRIVATE).edit().putBoolean("asked", true).apply();
                        requestPermissions(
                            new String[]{
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            },
                            LOCATION_PERMISSION_REQUEST_CODE
                        );
                    }
                } else {
                    callback.invoke(origin, true, false);
                }
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    // The page may ask for the microphone (own audio) or the camera (palm scan).
                    // Grant only those two, each after the phone's own permission.
                    java.util.ArrayList<String> want = new java.util.ArrayList<>();
                    java.util.ArrayList<String> need = new java.util.ArrayList<>();
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                            want.add(res);
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                                    && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                                need.add(Manifest.permission.RECORD_AUDIO);
                            }
                        } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            want.add(res);
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                                    && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                                need.add(Manifest.permission.CAMERA);
                            }
                        }
                    }
                    if (want.isEmpty()) {
                        request.deny();
                        return;
                    }
                    if (need.isEmpty()) {
                        request.grant(want.toArray(new String[0]));
                        return;
                    }
                    if (pendingWebAudioRequest != null) {
                        pendingWebAudioRequest.deny();
                    }
                    pendingWebAudioRequest = request;
                    pendingWebResources = want.toArray(new String[0]);
                    requestPermissions(need.toArray(new String[0]), AUDIO_PERMISSION_REQUEST_CODE);
                });
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (fileUploadCallback != null) {
                    fileUploadCallback.onReceiveValue(null);
                }
                fileUploadCallback = filePathCallback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
            }
        });

        webView.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);
        String openTab = getIntent() != null ? getIntent().getStringExtra(EXTRA_OPEN_TAB) : null;
        webView.loadUrl(APP_ORIGIN + "/assets/public/index.html" + (isSafeTab(openTab) ? "#" + openTab : ""));
        AlarmNotifier.ensureChannel(this);
        AlarmScheduler.scheduleNext(this);

        initPlayBilling();

        if (!ADS_OFF) {
            MobileAds.initialize(this, initializationStatus -> {
                preloadAppOpenAd();
                preloadInterstitialAd();
                preloadRewardedAd();
            });
        }
    }

    /**
     * From Android 15 the window reaches under the status bar, the navigation bar and the camera
     * cut-out, and an app can no longer switch that off. The page keeps its old place between
     * them, and above the keyboard; the insets are used up here, so the page adds none itself.
     */
    @TargetApi(30)
    private void keepClearOfSystemBars(View root) {
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    /** Android 16 no longer calls onBackPressed() for an app that targets it. */
    @TargetApi(33)
    private void listenForBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            OnBackInvokedDispatcher.PRIORITY_DEFAULT,
            () -> {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else if (isTaskRoot()) {
                    moveTaskToBack(true);
                } else {
                    finish();
                }
            });
    }

    private void initPlayBilling() {
        if (billingClient != null) {
            // On a slow phone a second tap must not break off the connection that is being made
            if (billingClient.getConnectionState() == BillingClient.ConnectionState.CONNECTING) return;
            billingClient.endConnection();
        }
        billingClient = BillingClient.newBuilder(this)
            .setListener(this)
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
            )
            .enableAutoServiceReconnection()
            .build();
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult billingResult) {}

            @Override
            public void onBillingServiceDisconnected() {}
        });
    }

    private void sendBillingJsonToJs(final String reqId, final JSONObject payload) {
        if (webView == null || reqId == null) return;
        webView.post(() -> {
            String safeId = JSONObject.quote(reqId);
            String safeJson = JSONObject.quote(payload.toString());
            String script = "if (window.__djOnPlayBillingResult) { window.__djOnPlayBillingResult("
                    + safeId + "," + safeJson + "); }";
            webView.evaluateJavascript(script, null);
        });
    }

    private String billingErrorName(int code) {
        if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) return "already_owned";
        if (code == BillingClient.BillingResponseCode.ITEM_UNAVAILABLE) return "product_not_found";
        if (code == BillingClient.BillingResponseCode.NETWORK_ERROR
                || code == BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE) return "no_network";
        if (code == BillingClient.BillingResponseCode.SERVICE_DISCONNECTED) return "billing_connecting";
        return "billing_failed";
    }

    private void sendBillingError(String reqId, String error) {
        try {
            JSONObject err = new JSONObject();
            err.put("success", false);
            err.put("error", error);
            sendBillingJsonToJs(reqId, err);
        } catch (Exception ignored) {}
    }

    // The page first writes down what was bought and then calls finishPurchase. Consuming it here would lose
    // a paid item when the app is closed in between.
    @Override
    public void onPurchasesUpdated(BillingResult billingResult, List<Purchase> purchases) {
        final String reqId = pendingBillingReqId;
        pendingBillingReqId = null;
        try {
            JSONObject out = new JSONObject();
            int code = billingResult.getResponseCode();
            if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
                Purchase p = purchases.get(0);
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    out.put("success", true);
                    out.put("orderId", p.getOrderId());
                    out.put("purchaseToken", p.getPurchaseToken());
                } else {
                    out.put("success", false);
                    out.put("error", "purchase_pending");
                }
            } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                out.put("success", false);
                out.put("cancelled", true);
            } else {
                out.put("success", false);
                out.put("error", billingErrorName(code));
            }
            sendBillingJsonToJs(reqId, out);
        } catch (Exception ignored) {}
    }

    public class AndroidPlayBillingBridge {
        @JavascriptInterface
        public void purchaseProduct(
            final String requestId,
            final String productId,
            final boolean isSubscription,
            final String obfuscatedAccountId,
            final boolean isConsumable
        ) {
            runOnUiThread(() -> {
                if (billingClient == null || !billingClient.isReady()) {
                    initPlayBilling();
                    sendBillingError(requestId, "billing_connecting");
                    return;
                }

                String productType = isSubscription
                    ? BillingClient.ProductType.SUBS
                    : BillingClient.ProductType.INAPP;

                QueryProductDetailsParams.Product prod = QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(productId)
                    .setProductType(productType)
                    .build();

                QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(Collections.singletonList(prod))
                    .build();

                billingClient.queryProductDetailsAsync(params, (billingResult, found) -> {
                    List<ProductDetails> productDetailsList = found.getProductDetailsList();
                    if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK
                            || productDetailsList == null || productDetailsList.isEmpty()) {
                        sendBillingError(requestId, billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK
                            ? "product_not_found"
                            : billingErrorName(billingResult.getResponseCode()));
                        return;
                    }

                    ProductDetails pd = productDetailsList.get(0);
                    BillingFlowParams.ProductDetailsParams.Builder pdBuilder =
                        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd);

                    if (isSubscription && pd.getSubscriptionOfferDetails() != null
                            && !pd.getSubscriptionOfferDetails().isEmpty()) {
                        pdBuilder.setOfferToken(pd.getSubscriptionOfferDetails().get(0).getOfferToken());
                    }

                    BillingFlowParams.Builder flowBuilder = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(pdBuilder.build()));
                    if (obfuscatedAccountId != null && !obfuscatedAccountId.isEmpty()) {
                        flowBuilder.setObfuscatedAccountId(obfuscatedAccountId);
                    }

                    pendingBillingReqId = requestId;
                    runOnUiThread(() -> {
                        BillingResult opened = billingClient.launchBillingFlow(MainActivity.this, flowBuilder.build());
                        if (opened.getResponseCode() == BillingClient.BillingResponseCode.OK) return;
                        // The window did not open: say so, else the button would wait for ever
                        if (requestId.equals(pendingBillingReqId)) pendingBillingReqId = null;
                        sendBillingError(requestId, billingErrorName(opened.getResponseCode()));
                    });
                });
            });
        }

        // One-time purchases Google Play still holds for this account. Without a "purchases" list the page
        // knows that Play could not be asked.
        @JavascriptInterface
        public void restorePurchases(final String requestId) {
            if (billingClient == null || !billingClient.isReady()) {
                runOnUiThread(() -> initPlayBilling());
                sendBillingError(requestId, "billing_connecting");
                return;
            }
            billingClient.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (res, list) -> {
                    if (res.getResponseCode() != BillingClient.BillingResponseCode.OK || list == null) {
                        sendBillingError(requestId, billingErrorName(res.getResponseCode()));
                        return;
                    }
                    try {
                        JSONArray held = new JSONArray();
                        for (Purchase p : list) {
                            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                            for (String id : p.getProducts()) {
                                JSONObject one = new JSONObject();
                                one.put("productId", id);
                                one.put("token", p.getPurchaseToken());
                                one.put("time", p.getPurchaseTime());
                                one.put("orderId", p.getOrderId());
                                held.put(one);
                            }
                        }
                        JSONObject out = new JSONObject();
                        out.put("success", true);
                        out.put("purchases", held);
                        sendBillingJsonToJs(requestId, out);
                    } catch (Exception e) {
                        sendBillingError(requestId, "billing_failed");
                    }
                }
            );
        }

        // Tells Google Play that the buyer has the item: consumed (may be bought again) or only acknowledged
        // (a running pass, so that it comes back after a new installation).
        @JavascriptInterface
        public void finishPurchase(final String requestId, final String purchaseToken, final boolean consume) {
            if (billingClient == null || !billingClient.isReady()) {
                sendBillingError(requestId, "billing_connecting");
                return;
            }
            if (consume) {
                billingClient.consumeAsync(
                    ConsumeParams.newBuilder().setPurchaseToken(purchaseToken).build(),
                    (r, token) -> finished(requestId, r.getResponseCode())
                );
            } else {
                billingClient.acknowledgePurchase(
                    AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchaseToken).build(),
                    r -> finished(requestId, r.getResponseCode())
                );
            }
        }

        private void finished(String requestId, int code) {
            if (code != BillingClient.BillingResponseCode.OK) {
                sendBillingError(requestId, billingErrorName(code));
                return;
            }
            try {
                JSONObject out = new JSONObject();
                out.put("success", true);
                sendBillingJsonToJs(requestId, out);
            } catch (Exception ignored) {}
        }
    }

    public class AndroidSecurityBridge {
        @JavascriptInterface
        public boolean setSecureScreen(final boolean enabled) {
            isSecureScreenActive = enabled;
            runOnUiThread(() -> {
                try {
                    if (enabled) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    }
                } catch (Exception ignored) {}
            });
            return true;
        }

        @JavascriptInterface
        public boolean isSecureScreenEnabled() {
            return isSecureScreenActive;
        }
    }

    public class AndroidPrintBridge {
        @JavascriptInterface
        public void printCurrentPage(final String jobName) {
            runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (pm == null || webView == null) return;
                    String safeName = (jobName != null && !jobName.isEmpty()) ? jobName : "DivyaJyoti_Print";
                    PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(safeName);
                    PrintAttributes attrs = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                        .build();
                    pm.print(safeName, adapter, attrs);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void triggerPrint() {
            printCurrentPage("DivyaJyoti_Kundali_Print");
        }
    }

    public class AndroidShareBridge {
        /** Opens the phone's list of apps. The file stays in the app's cache: "Send" saves nothing on the phone. */
        private boolean sendFile(String base64, String fileName, String ext, String mime, final String caption) {
            try {
                if (base64 == null || base64.isEmpty()) return false;
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                java.io.File dir = new java.io.File(getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) return false;
                java.io.File[] old = dir.listFiles();
                if (old != null) {
                    long dayAgo = System.currentTimeMillis() - 24L * 60 * 60 * 1000;
                    for (java.io.File f : old) if (f.lastModified() < dayAgo) f.delete();
                }
                String name = (fileName != null && !fileName.isEmpty()) ? fileName.replace('/', '_') : ("DivyaJyoti_" + System.currentTimeMillis());
                if (!name.toLowerCase().endsWith(ext)) name = name + ext;
                java.io.File file = new java.io.File(dir, name);
                try (java.io.FileOutputStream out = new java.io.FileOutputStream(file)) {
                    out.write(bytes);
                }
                final Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".share", file);
                final Intent share = new Intent(Intent.ACTION_SEND);
                share.setType(mime);
                share.putExtra(Intent.EXTRA_STREAM, uri);
                if (caption != null && !caption.isEmpty()) share.putExtra(Intent.EXTRA_TEXT, caption);
                share.setClipData(ClipData.newRawUri(null, uri));
                share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> {
                    try {
                        startActivity(Intent.createChooser(share, null));
                    } catch (Exception ignored) {}
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        private Uri insertPngIntoMediaStore(String base64Png, String fileName) {
            try {
                if (base64Png == null || base64Png.isEmpty()) return null;
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bmp == null) return null;
                String cleanName = (fileName != null && !fileName.isEmpty()) ? fileName : ("DivyaJyoti_" + System.currentTimeMillis() + ".png");
                if (!cleanName.toLowerCase().endsWith(".png")) cleanName = cleanName + ".png";

                ContentResolver resolver = getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, cleanName);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/DivyaJyoti");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);
                }
                Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return null;
                try (java.io.OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) return null;
                    bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.Images.Media.IS_PENDING, 0);
                    resolver.update(uri, done, null, null);
                }
                return uri;
            } catch (Exception e) {
                return null;
            }
        }

        private Uri insertPdfIntoDownloads(String base64Pdf, String fileName) {
            try {
                if (base64Pdf == null || base64Pdf.isEmpty()) return null;
                byte[] bytes = Base64.decode(base64Pdf, Base64.DEFAULT);
                if (bytes == null || bytes.length == 0) return null;
                String cleanName = (fileName != null && !fileName.isEmpty()) ? fileName : ("DivyaJyoti_" + System.currentTimeMillis() + ".pdf");
                if (!cleanName.toLowerCase().endsWith(".pdf")) cleanName = cleanName + ".pdf";

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, cleanName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DivyaJyoti");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return null;
                    try (java.io.OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) return null;
                        out.write(bytes);
                        out.flush();
                    }
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(uri, done, null, null);
                    return uri;
                } else {
                    java.io.File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) dir = getCacheDir();
                    java.io.File outFile = new java.io.File(dir, cleanName);
                    try (java.io.FileOutputStream fos = new java.io.FileOutputStream(outFile)) {
                        fos.write(bytes);
                        fos.flush();
                    }
                    return Uri.fromFile(outFile);
                }
            } catch (Exception e) {
                return null;
            }
        }

        @JavascriptInterface
        public boolean savePngToGallery(final String base64Png, final String fileName) {
            final Uri uri = insertPngIntoMediaStore(base64Png, fileName);
            if (uri != null) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Gallery (Pictures/DivyaJyoti)", Toast.LENGTH_SHORT).show());
                return true;
            }
            return false;
        }

        @JavascriptInterface
        public boolean sharePngImage(final String base64Png, final String fileName, final String caption) {
            return sendFile(base64Png, fileName, ".png", "image/png", caption);
        }

        @JavascriptInterface
        public boolean savePdfToDownloads(final String base64Pdf, final String fileName) {
            final Uri uri = insertPdfIntoDownloads(base64Pdf, fileName);
            if (uri != null) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved PDF (Downloads/DivyaJyoti)", Toast.LENGTH_SHORT).show());
                return true;
            }
            return false;
        }

        @JavascriptInterface
        public boolean sharePdfFile(final String base64Pdf, final String fileName, final String caption) {
            return sendFile(base64Pdf, fileName, ".pdf", "application/pdf", caption);
        }

        private Uri insertVideoIntoGallery(String base64Video, String fileName, String mimeType) {
            try {
                if (base64Video == null || base64Video.isEmpty()) return null;
                byte[] bytes = Base64.decode(base64Video, Base64.DEFAULT);
                String safeMime = (mimeType != null && !mimeType.isEmpty()) ? mimeType : "video/webm";
                String ext = safeMime.contains("mp4") ? ".mp4" : ".webm";
                String cleanName = (fileName != null && !fileName.isEmpty()) ? fileName : ("DivyaJyoti_Royal_" + System.currentTimeMillis() + ext);
                if (!cleanName.toLowerCase().endsWith(".mp4") && !cleanName.toLowerCase().endsWith(".webm")) {
                    cleanName = cleanName + ext;
                }
                ContentResolver resolver = getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Video.Media.DISPLAY_NAME, cleanName);
                values.put(MediaStore.Video.Media.MIME_TYPE, safeMime);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/DivyaJyoti");
                    values.put(MediaStore.Video.Media.IS_PENDING, 1);
                }
                Uri uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return null;
                try (java.io.OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) return null;
                    out.write(bytes);
                    out.flush();
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.clear();
                    values.put(MediaStore.Video.Media.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);
                }
                return uri;
            } catch (Exception ignored) {
                return null;
            }
        }

        @JavascriptInterface
        public boolean saveVideoToGallery(final String base64Video, final String fileName, final String mimeType) {
            final Uri uri = insertVideoIntoGallery(base64Video, fileName, mimeType);
            if (uri != null) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved Royal Video (Movies/DivyaJyoti)", Toast.LENGTH_SHORT).show());
                return true;
            }
            return false;
        }

        @JavascriptInterface
        public boolean shareVideoFile(final String base64Video, final String fileName, final String mimeType, final String caption) {
            String mime = (mimeType != null && !mimeType.isEmpty()) ? mimeType : "video/webm";
            return sendFile(base64Video, fileName, mime.contains("mp4") ? ".mp4" : ".webm", mime, caption);
        }
    }

    private void preloadAppOpenAd() {
        if (ADS_OFF) return;
        if (isLoadingAppOpen || appOpenAd != null) return;
        isLoadingAppOpen = true;
        AdRequest request = new AdRequest.Builder().build();
        AppOpenAd.load(
            this,
            AdMobConfig.APP_OPEN_AD_UNIT_ID,
            request,
            new AppOpenAd.AppOpenAdLoadCallback() {
                @Override
                public void onAdLoaded(AppOpenAd ad) {
                    appOpenAd = ad;
                    isLoadingAppOpen = false;
                }

                @Override
                public void onAdFailedToLoad(LoadAdError loadAdError) {
                    appOpenAd = null;
                    isLoadingAppOpen = false;
                }
            }
        );
    }

    private void preloadInterstitialAd() {
        if (ADS_OFF) return;
        if (isLoadingInterstitial || interstitialAd != null) return;
        isLoadingInterstitial = true;
        AdRequest request = new AdRequest.Builder().build();
        InterstitialAd.load(
            this,
            AdMobConfig.INTERSTITIAL_AD_UNIT_ID,
            request,
            new InterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(InterstitialAd ad) {
                    interstitialAd = ad;
                    isLoadingInterstitial = false;
                }

                @Override
                public void onAdFailedToLoad(LoadAdError loadAdError) {
                    interstitialAd = null;
                    isLoadingInterstitial = false;
                }
            }
        );
    }

    private void preloadRewardedAd() {
        if (ADS_OFF) return;
        if (isLoadingRewarded || rewardedAd != null) return;
        isLoadingRewarded = true;
        AdRequest request = new AdRequest.Builder().build();
        RewardedAd.load(
            this,
            AdMobConfig.REWARDED_AD_UNIT_ID,
            request,
            new RewardedAdLoadCallback() {
                @Override
                public void onAdLoaded(RewardedAd ad) {
                    rewardedAd = ad;
                    isLoadingRewarded = false;
                }

                @Override
                public void onAdFailedToLoad(LoadAdError loadAdError) {
                    rewardedAd = null;
                    isLoadingRewarded = false;
                }
            }
        );
    }

    private void notifyJsAdResult(final String requestId, final boolean success, final String error) {
        if (webView == null) return;
        webView.post(() -> {
            String safeId = JSONObject.quote(requestId != null ? requestId : "");
            String safeErr = JSONObject.quote(error != null ? error : "");
            String script = "if (window.__djOnNativeAdResult) { window.__djOnNativeAdResult("
                    + safeId + "," + safeErr.equals("\\"\\"") + "); }";
            String fullScript = "if (window.__djOnNativeAdResult) { window.__djOnNativeAdResult("
                    + safeId + "," + success + "," + safeErr + "); }";
            webView.evaluateJavascript(fullScript, null);
        });
    }

    // ── Compass: azimuth / pitch / roll of the phone for the full-screen compass ──
    private boolean compassWanted = false;
    private boolean compassRunning = false;
    private int compassAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;

    private final SensorEventListener compassListener = new SensorEventListener() {
        private final float[] rotation = new float[9];
        private final float[] angles = new float[3];

        @Override
        public void onSensorChanged(SensorEvent event) {
            if (webView == null || !compassRunning) return;
            SensorManager.getRotationMatrixFromVector(rotation, event.values);
            SensorManager.getOrientation(rotation, angles);
            int azimuth10 = (int) Math.round(Math.toDegrees(angles[0]) * 10);
            int pitch = (int) Math.round(Math.toDegrees(angles[1]));
            int roll = (int) Math.round(Math.toDegrees(angles[2]));
            webView.evaluateJavascript("if (window.__djOnCompass) { window.__djOnCompass("
                    + azimuth10 + " / 10," + pitch + "," + roll + "," + compassAccuracy + "); }", null);
        }

        @Override
        public void onAccuracyChanged(Sensor sensor, int accuracy) {
            compassAccuracy = accuracy;
        }
    };

    /** null when the phone has no magnetometer (it then has no real compass). */
    private Sensor findCompassSensor() {
        SensorManager manager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (manager == null || manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) == null) return null;
        Sensor sensor = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        return sensor != null ? sensor : manager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
    }

    private void updateCompass(boolean resumed) {
        SensorManager manager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (manager == null) return;
        boolean run = compassWanted && resumed;
        if (run == compassRunning) return;
        if (run) {
            Sensor sensor = findCompassSensor();
            compassRunning = sensor != null
                    && manager.registerListener(compassListener, sensor, SensorManager.SENSOR_DELAY_UI);
        } else {
            manager.unregisterListener(compassListener);
            compassRunning = false;
        }
    }

    public class AndroidCompassBridge {
        @JavascriptInterface
        public boolean hasCompass() {
            return findCompassSensor() != null;
        }

        @JavascriptInterface
        public void start() {
            runOnUiThread(() -> {
                compassWanted = true;
                updateCompass(true);
            });
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> {
                compassWanted = false;
                updateCompass(true);
            });
        }
    }

    @Override
    protected void onPause() {
        pageVisible = false;
        updateCompass(false);
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        current = new WeakReference<>(this);
        pageVisible = true;
        updateCompass(true);
        // Back from the phone's settings: let the Planner read the alarm permissions again.
        notifyAlarmStatusChanged();
    }

    private static boolean isSafeTab(String tab) {
        return tab != null && tab.matches("[a-z]{2,16}");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String tab = intent != null ? intent.getStringExtra(EXTRA_OPEN_TAB) : null;
        if (webView != null && isSafeTab(tab)) {
            webView.evaluateJavascript("window.location.hash = '" + tab + "';", null);
        }
    }

    private void notifyAlarmStatusChanged() {
        if (webView == null) return;
        webView.post(() -> webView.evaluateJavascript(
                "window.__djOnAlarmStatus && window.__djOnAlarmStatus();", null));
    }

    /**
     * An alarm is ringing while the app is on screen: give it to the web Planner, which rings it
     * with the user's own tune. Returns false when the app is not on screen (the receiver then
     * shows the notification). If the Planner is not the open page, the notification is shown too.
     */
    static boolean offerAlarmToPage(Context ctx, JSONObject alarm) {
        final MainActivity a = current.get();
        if (a == null || !a.pageVisible || a.webView == null) return false;
        final Context app = ctx.getApplicationContext();
        final String script = "!!(window.__djOnNativeAlarm && window.__djOnNativeAlarm("
                + JSONObject.quote(alarm.toString()) + "))";
        a.runOnUiThread(() -> a.webView.evaluateJavascript(script, value -> {
            if (!"true".equals(value)) AlarmNotifier.show(app, alarm);
        }));
        return true;
    }

    /** Home screen widget: the app sends the coming days of the Panchang (src/core/widget/homeWidget.ts). */
    public class AndroidWidgetBridge {
        @JavascriptInterface
        public boolean setDays(String json) {
            try {
                new JSONObject(json);
                PanchangWidget.saveDays(MainActivity.this, json);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** Colours of the app's theme and the extra lines the user picked (src/core/widget/widgetLook.ts). */
        @JavascriptInterface
        public boolean setLook(String json) {
            try {
                new JSONObject(json);
                PanchangWidget.saveLook(MainActivity.this, json);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String info() {
            return PanchangWidget.info(MainActivity.this);
        }

        /** The phone asks the user itself before the widget lands on the home screen. */
        @JavascriptInterface
        public boolean pin() {
            try {
                return PanchangWidget.pin(MainActivity.this);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void clear() {
            PanchangWidget.clear(MainActivity.this);
        }
    }

    /** Planner alarms on the phone: see AlarmStore / AlarmScheduler / AlarmReceiver. */
    public class AndroidAlarmBridge {
        @JavascriptInterface
        public boolean isSupported() {
            return true;
        }

        /** payload: { labels: {...}, alarms: [{ id, taskId, date, at, title, body }] } */
        @JavascriptInterface
        public boolean setAlarms(String payload) {
            try {
                JSONObject p = new JSONObject(payload);
                JSONArray alarms = p.optJSONArray("alarms");
                if (alarms == null) alarms = new JSONArray();
                JSONObject labels = p.optJSONObject("labels");
                if (labels != null) {
                    // Merged, so the reminder labels sent by setReminders() stay.
                    JSONObject all = AlarmStore.getLabels(MainActivity.this);
                    java.util.Iterator<String> keys = labels.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        all.put(k, labels.optString(k));
                    }
                    AlarmStore.setLabels(MainActivity.this, all);
                    AlarmNotifier.ensureChannel(MainActivity.this);
                }
                AlarmStore.setAlarms(MainActivity.this, alarms);
                AlarmScheduler.scheduleNext(MainActivity.this);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** payload: { labels: {...}, reminders: [{ id, at, title, body, tab }] } (Family Tithi dates, morning note) */
        @JavascriptInterface
        public boolean setReminders(String payload) {
            try {
                JSONObject p = new JSONObject(payload);
                JSONArray list = p.optJSONArray("reminders");
                if (list == null) list = new JSONArray();
                JSONObject labels = p.optJSONObject("labels");
                if (labels != null) {
                    JSONObject all = AlarmStore.getLabels(MainActivity.this);
                    java.util.Iterator<String> keys = labels.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        all.put(k, labels.optString(k));
                    }
                    AlarmStore.setLabels(MainActivity.this, all);
                }
                if (list.length() > 0) AlarmNotifier.ensureReminderChannel(MainActivity.this, list.getJSONObject(0).optString("sound", ""));
                AlarmStore.setReminders(MainActivity.this, list);
                AlarmScheduler.scheduleNext(MainActivity.this);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String getStatus() {
            try {
                JSONObject s = new JSONObject();
                s.put("notifications", AlarmNotifier.notificationsAllowed(MainActivity.this));
                s.put("exact", AlarmScheduler.canScheduleExact(MainActivity.this));
                s.put("fullScreen", AlarmNotifier.fullScreenAllowed(MainActivity.this));
                s.put("scheduled", AlarmStore.getAlarms(MainActivity.this).length());
                s.put("reminders", AlarmStore.getReminders(MainActivity.this).length());
                s.put("maker", String.valueOf(Build.MANUFACTURER).toLowerCase(java.util.Locale.ROOT));
                android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                s.put("restricted", Build.VERSION.SDK_INT >= 28 && am != null && am.isBackgroundRestricted());
                AlarmStore.putChecks(MainActivity.this, s);
                return s.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /** The user's own test: a real alarm in a few seconds, so it can be tried with the app closed. */
        @JavascriptInterface
        public boolean testAlarm(String title, int seconds) {
            try {
                long at = System.currentTimeMillis() + Math.max(5, Math.min(120, seconds)) * 1000L;
                JSONObject a = new JSONObject();
                a.put("id", AlarmStore.TEST_ID + at);
                a.put("taskId", "test");
                a.put("date", "");
                a.put("at", at);
                a.put("title", title == null ? "" : title);
                a.put("body", "");
                AlarmStore.setTest(MainActivity.this, at);
                AlarmStore.add(MainActivity.this, a);
                AlarmScheduler.scheduleNext(MainActivity.this);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void clearMissed() {
            AlarmStore.clearMissed(MainActivity.this);
        }

        /** The phone's "App info" page: there each maker keeps its battery and auto-start switches. */
        @JavascriptInterface
        public void openBackgroundSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public boolean startTone() {
            return AlarmTone.startIfNeeded(MainActivity.this);
        }

        @JavascriptInterface
        public void stopTone() {
            AlarmTone.stop();
        }

        @JavascriptInterface
        public String takePendingActions() {
            return AlarmStore.takePendingActions(MainActivity.this);
        }

        @JavascriptInterface
        public void requestNotifications() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    notificationsAskedAt = System.currentTimeMillis();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},
                            NOTIFICATION_PERMISSION_REQUEST_CODE);
                } else {
                    openAppNotificationSettings();
                }
            });
        }

        @JavascriptInterface
        public void openExactAlarmSettings() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    try {
                        Intent i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                                Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                        return;
                    } catch (Exception ignored) {}
                }
                openAppNotificationSettings();
            });
        }

        @JavascriptInterface
        public void openFullScreenSettings() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 34) {
                    try {
                        Intent i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                                Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                        return;
                    } catch (Exception ignored) {}
                }
                openAppNotificationSettings();
            });
        }
    }

    private void openAppNotificationSettings() {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            } else {
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
            }
            startActivity(i);
        } catch (Exception ignored) {}
    }

    // Location state for the web app (src/core/geo/locationAccess.ts): permission + Location
    // switch, and one-tap links to the phone's Location page / this app's permission page.
    public class AndroidLocationBridge {
        @JavascriptInterface
        public String status() {
            boolean allowed = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                allowed = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            }
            if (!allowed) {
                // Asked before and Android will not show its dialog again: only the app's
                // permission page can turn it on, so the web side shows that button at once.
                boolean asked = getSharedPreferences("dj_location", MODE_PRIVATE).getBoolean("asked", false);
                if (asked && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                        && !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION)
                        && !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_COARSE_LOCATION)) {
                    return "denied";
                }
                return "prompt";
            }
            try {
                android.location.LocationManager lm =
                    (android.location.LocationManager) getSystemService(android.content.Context.LOCATION_SERVICE);
                if (lm == null) return "granted";
                boolean on = lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER)
                    || lm.isProviderEnabled(android.location.LocationManager.NETWORK_PROVIDER);
                if (!on) return "off";
                // Android 12+: the user may allow only "approximate" location (about 2-3 km).
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                        && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                    return "coarse";
                }
                return "granted";
            } catch (Exception e) {
                return "granted";
            }
        }

        @JavascriptInterface
        public void openLocationSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS));
                } catch (Exception e) {
                    // ignore
                }
            });
        }

        @JavascriptInterface
        public void openAppSettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.fromParts("package", getPackageName(), null));
                    startActivity(intent);
                } catch (Exception e) {
                    // ignore
                }
            });
        }
    }

    // Google Drive backup: asks Google Play services for a short access token with the
    // drive.file permission (only files this app made). The web app then reads and writes its
    // one backup file itself. Needs the app's Android OAuth client (package name + SHA-1) in the
    // owner's Google Cloud project; without it Google answers with an error and JS says so.
    public class AndroidDriveBridge {
        @JavascriptInterface
        public boolean available() {
            return true;
        }

        @JavascriptInterface
        public void authorize(final String requestId) {
            runOnUiThread(() -> startDriveAuthorization(requestId));
        }

        // Backup by itself: never shows a window. "needs_tap" when Google wants to ask the user.
        @JavascriptInterface
        public void authorizeQuietly(final String requestId) {
            runOnUiThread(() -> {
                try {
                    List<Scope> scopes = new ArrayList<>();
                    scopes.add(new Scope(DRIVE_SCOPE));
                    AuthorizationRequest request = AuthorizationRequest.builder().setRequestedScopes(scopes).build();
                    Identity.getAuthorizationClient(MainActivity.this)
                        .authorize(request)
                        .addOnSuccessListener(result -> {
                            if (result.hasResolution() || result.getAccessToken() == null) notifyDriveToken(requestId, null, "needs_tap");
                            else notifyDriveToken(requestId, result.getAccessToken(), null);
                        })
                        .addOnFailureListener(e -> notifyDriveToken(requestId, null, "failed"));
                } catch (Exception e) {
                    notifyDriveToken(requestId, null, "unavailable");
                }
            });
        }
    }

    private void startDriveAuthorization(final String requestId) {
        pendingDriveRequestId = requestId;
        try {
            List<Scope> scopes = new ArrayList<>();
            scopes.add(new Scope(DRIVE_SCOPE));
            AuthorizationRequest request = AuthorizationRequest.builder().setRequestedScopes(scopes).build();
            Identity.getAuthorizationClient(this)
                .authorize(request)
                .addOnSuccessListener(result -> {
                    if (result.hasResolution()) {
                        try {
                            startIntentSenderForResult(result.getPendingIntent().getIntentSender(), DRIVE_AUTH_REQUEST_CODE, null, 0, 0, 0);
                        } catch (Exception e) {
                            notifyDriveToken(requestId, null, "failed");
                        }
                    } else {
                        notifyDriveToken(requestId, result.getAccessToken(), null);
                    }
                })
                .addOnFailureListener(e -> notifyDriveToken(requestId, null, "failed"));
        } catch (Exception e) {
            notifyDriveToken(requestId, null, "unavailable");
        }
    }

    private void notifyDriveToken(String requestId, String token, String error) {
        if (requestId == null) return;
        if (requestId.equals(pendingDriveRequestId)) pendingDriveRequestId = null;
        final String script = "if (window.__djOnDriveToken) { window.__djOnDriveToken("
            + JSONObject.quote(requestId) + ", "
            + (token != null ? JSONObject.quote(token) : "null") + ", "
            + (error != null ? JSONObject.quote(error) : "null") + "); }";
        runOnUiThread(() -> webView.evaluateJavascript(script, null));
    }

    // Crash reports (src/core/crash/crashReports.ts): no-op until Firebase is set up.
    public class AndroidCrashBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return CrashReports.isAvailable();
        }

        @JavascriptInterface
        public void setEnabled(boolean on) {
            CrashReports.setEnabled(MainActivity.this, on);
        }

        @JavascriptInterface
        public void reportWebError(String kind, String message, String stack) {
            CrashReports.reportWebError(kind, message, stack);
        }
    }

    // Google Play in-app review: Play decides whether the card shows (it has its own limit),
    // so the page only asks; it never learns whether a rating was given.
    public class AndroidReviewBridge {
        @JavascriptInterface
        public void requestReview(final String requestId) {
            runOnUiThread(() -> {
                try {
                    final ReviewManager manager = ReviewManagerFactory.create(MainActivity.this);
                    manager.requestReviewFlow()
                        .addOnSuccessListener(info -> manager.launchReviewFlow(MainActivity.this, info)
                            .addOnSuccessListener(done -> notifyReview(requestId, "done"))
                            .addOnFailureListener(e -> notifyReview(requestId, "failed")))
                        .addOnFailureListener(e -> notifyReview(requestId, "failed"));
                } catch (Exception e) {
                    notifyReview(requestId, "unavailable");
                }
            });
        }
    }

    private void notifyReview(String requestId, String result) {
        final String script = "if (window.__djOnReview) { window.__djOnReview("
            + JSONObject.quote(requestId == null ? "" : requestId) + ", " + JSONObject.quote(result) + "); }";
        runOnUiThread(() -> webView.evaluateJavascript(script, null));
    }

    // Says a name: the phone's own voice typing window, up to five guesses. That window holds the
    // microphone, so the app needs no microphone permission for it and never gets the sound.
    public class AndroidVoiceBridge {
        @JavascriptInterface
        public void listen(final String requestId, final String languageTag) {
            runOnUiThread(() -> {
                pendingVoiceRequestId = requestId;
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                try {
                    startActivityForResult(intent, VOICE_REQUEST_CODE);
                } catch (Exception e) {
                    notifyVoice(null, "unavailable");
                }
            });
        }
    }

    private void notifyVoice(List<String> results, String error) {
        final String id = pendingVoiceRequestId == null ? "" : pendingVoiceRequestId;
        pendingVoiceRequestId = null;
        final JSONArray list = new JSONArray(results == null ? new ArrayList<String>() : results);
        final String script = "if (window.__djOnVoice) { window.__djOnVoice("
            + JSONObject.quote(id) + ", " + list.toString() + ", " + JSONObject.quote(error) + "); }";
        runOnUiThread(() -> webView.evaluateJavascript(script, null));
    }

    // Where the faces are in a photo picked for a printed calendar (PhotoFaces.java, offline).
    public class AndroidFaceBridge {
        @JavascriptInterface
        public void find(final String requestId, final String dataUrl) {
            new Thread(() -> {
                final String faces = PhotoFaces.find(dataUrl == null ? "" : dataUrl).toString();
                final String script = "if (window.__djOnFaces) { window.__djOnFaces("
                    + JSONObject.quote(requestId == null ? "" : requestId) + ", " + faces + "); }";
                runOnUiThread(() -> webView.evaluateJavascript(script, null));
            }).start();
        }
    }

    // A breath practice or a meditation timer is followed without touching the phone: the screen stays on
    // for that time only.
    public class AndroidScreenBridge {
        @JavascriptInterface
        public void keepOn(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
    public class AndroidAdBridge {
        @JavascriptInterface
        public boolean isLaunchAdReady() {
            return appOpenAd != null || interstitialAd != null;
        }

        @JavascriptInterface
        public void showLaunchAd(final String requestId) {
            runOnUiThread(() -> {
                if (appOpenAd != null) {
                    final AppOpenAd ad = appOpenAd;
                    appOpenAd = null;
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            preloadAppOpenAd();
                            notifyJsAdResult(requestId, true, "");
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(AdError adError) {
                            preloadAppOpenAd();
                            showInterstitialFallbackOrFinish(requestId, adError.getMessage());
                        }
                    });
                    ad.show(MainActivity.this);
                } else {
                    preloadAppOpenAd();
                    showInterstitialFallbackOrFinish(requestId, "app_open_not_ready");
                }
            });
        }

        @JavascriptInterface
        public void showInterstitialAd(final String requestId, final String placement) {
            runOnUiThread(() -> showInterstitialFallbackOrFinish(requestId, "interstitial_not_ready"));
        }

        @JavascriptInterface
        public void showRewardedAd(final String requestId, final String placement) {
            runOnUiThread(() -> {
                if (rewardedAd != null) {
                    final RewardedAd ad = rewardedAd;
                    rewardedAd = null;
                    final boolean[] earned = new boolean[]{false};
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            preloadRewardedAd();
                            notifyJsAdResult(requestId, earned[0], earned[0] ? "" : "ad_dismissed_early");
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(AdError adError) {
                            preloadRewardedAd();
                            notifyJsAdResult(requestId, false, adError.getMessage());
                        }
                    });
                    ad.show(MainActivity.this, new OnUserEarnedRewardListener() {
                        @Override
                        public void onUserEarnedReward(RewardItem rewardItem) {
                            earned[0] = true;
                        }
                    });
                } else {
                    preloadRewardedAd();
                    notifyJsAdResult(requestId, false, "offline_or_not_ready");
                }
            });
        }
    }

    private void showInterstitialFallbackOrFinish(final String requestId, final String prevReason) {
        if (interstitialAd != null) {
            final InterstitialAd ad = interstitialAd;
            interstitialAd = null;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    preloadInterstitialAd();
                    notifyJsAdResult(requestId, true, "");
                }

                @Override
                public void onAdFailedToShowFullScreenContent(AdError adError) {
                    preloadInterstitialAd();
                    notifyJsAdResult(requestId, false, adError.getMessage());
                }
            });
            ad.show(MainActivity.this);
        } else {
            preloadInterstitialAd();
            notifyJsAdResult(requestId, false, prevReason != null ? prevReason : "offline_or_not_ready");
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST_CODE && fileUploadCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileUploadCallback.onReceiveValue(results);
            fileUploadCallback = null;
        } else if (requestCode == VOICE_REQUEST_CODE) {
            if (resultCode == RESULT_OK && data != null) {
                notifyVoice(data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS), "");
            } else {
                notifyVoice(null, resultCode == RESULT_CANCELED ? "cancelled" : "failed");
            }
        } else if (requestCode == DRIVE_AUTH_REQUEST_CODE) {
            String id = pendingDriveRequestId;
            if (resultCode != RESULT_OK || data == null) {
                notifyDriveToken(id, null, "cancelled");
                return;
            }
            try {
                AuthorizationResult r = Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data);
                notifyDriveToken(id, r.getAccessToken(), r.getAccessToken() == null ? "failed" : null);
            } catch (Exception e) {
                notifyDriveToken(id, null, "failed");
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == LOCATION_PERMISSION_REQUEST_CODE && pendingGeoCallback != null) {
            boolean granted = false;
            for (int result : grantResults) {
                if (result == PackageManager.PERMISSION_GRANTED) {
                    granted = true;
                    break;
                }
            }
            pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        } else if (requestCode == AUDIO_PERMISSION_REQUEST_CODE && pendingWebAudioRequest != null) {
            boolean granted = grantResults.length > 0;
            for (int result : grantResults) {
                if (result != PackageManager.PERMISSION_GRANTED) {
                    granted = false;
                    break;
                }
            }
            if (granted && pendingWebResources.length > 0) {
                pendingWebAudioRequest.grant(pendingWebResources);
            } else {
                pendingWebAudioRequest.deny();
            }
            pendingWebAudioRequest = null;
            pendingWebResources = new String[0];
        } else if (requestCode == NOTIFICATION_PERMISSION_REQUEST_CODE) {
            boolean allowed = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            // After two refusals Android shows no window and answers "no" at once: open the setting.
            if (!allowed && System.currentTimeMillis() - notificationsAskedAt < 700L) openAppNotificationSettings();
            notifyAlarmStatusChanged();
        }
    }

    @Override
    protected void onDestroy() {
        AlarmTone.stop();
        if (billingClient != null) {
            billingClient.endConnection();
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}`;
fs.writeFileSync(path.join(base, 'app/src/main/java/in/divyajyoti/panchang/MainActivity.java'), mainActivity);

// Planner alarms (ring when the app is closed): plain Java sources kept in native/android/,
// copied as they are so they can be read and type-checked on their own.
const nativeDir = path.join(__dirname, 'native/android');
for (const f of fs.readdirSync(path.join(nativeDir, 'java'))) {
  if (f.endsWith('.java')) {
    fs.copyFileSync(path.join(nativeDir, 'java', f), path.join(base, 'app/src/main/java/in/divyajyoti/panchang', f));
  }
}
// Crash reports: the Firebase version only with the owner's file, else a no-op class.
fs.copyFileSync(
  path.join(nativeDir, 'crash', firebase.on ? 'CrashReports.on.java' : 'CrashReports.off.java'),
  path.join(base, 'app/src/main/java/in/divyajyoti/panchang/CrashReports.java'),
);
const appFirebaseFile = path.join(base, 'app/google-services.json');
if (firebase.on) fs.copyFileSync(firebaseFile, appFirebaseFile);
else fs.rmSync(appFirebaseFile, { force: true });
if (!firebase.on && firebase.reason !== 'missing') {
  console.warn(`Crash reports stay off: native/android/google-services.json is ${firebase.reason === 'not-json' ? 'not a valid JSON file' : 'made for another app package'}.`);
}
for (const sub of ['res/drawable', 'res/drawable-nodpi', 'res/drawable-hi-nodpi', 'res/drawable-or-nodpi', 'res/layout', 'res/raw', 'res/xml', 'res/values', 'res/values-night', 'res/values-v31', 'res/values-hi', 'res/values-or']) {
  fs.mkdirSync(path.join(base, 'app/src/main', sub), { recursive: true });
  for (const f of fs.readdirSync(path.join(nativeDir, sub))) {
    fs.copyFileSync(path.join(nativeDir, sub, f), path.join(base, 'app/src/main', sub, f));
  }
}

// strings.xml & adaptive launcher icon XMLs
// Android resource strings: write an apostrophe as \' and a double quote as \" (in this JS
// template: \\' and \\"), and & as &amp;, or the Android resource build stops (mergeDebugResources).
const strings = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name" translatable="false">DivyaJyoti Vedic Panchang</string>
    <string name="dj_widget_label">Today\\'s Panchang</string>
    <string name="dj_widget_description">The running Tithi with the time it ends, and today\\'s Rahu Kaal at your place.</string>
</resources>`;
fs.writeFileSync(path.join(base, 'app/src/main/res/values/strings.xml'), strings);

const launcherBgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#140927</color>
</resources>`;
fs.writeFileSync(path.join(base, 'app/src/main/res/values/ic_launcher_background.xml'), launcherBgXml);

const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>`;
fs.writeFileSync(path.join(base, 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'), adaptiveIconXml);
fs.writeFileSync(path.join(base, 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml'), adaptiveIconXml);

// proguard-rules.pro (Keep JavascriptInterface methods safe in minified AAB release builds)
const proguardRules = `-keepattributes JavascriptInterface
# Readable code lines in crash reports (the Crashlytics plugin uploads the mapping file)
-keepattributes SourceFile,LineNumberTable
-keepclassmembers class in.divyajyoti.panchang.MainActivity$* {
    @android.webkit.JavascriptInterface <methods>;
}
`;
fs.writeFileSync(path.join(base, 'app/proguard-rules.pro'), proguardRules);

// build.gradle (project level — AGP 8.9.1 or later for API 36; AGP 8.13 needs Gradle 8.13)
const rootGradle = `// Top-level build file
buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.13.0'${firebase.on ? `
        classpath 'com.google.gms:google-services:4.4.2'
        classpath 'com.google.firebase:firebase-crashlytics-gradle:3.0.2'` : ''}
    }
}
allprojects {
    repositories {
        google()
        mavenCentral()
    }
}`;
fs.writeFileSync(path.join(base, 'build.gradle'), rootGradle);

// The Gradle version that this Android plugin needs (android/ itself is never edited by hand).
const wrapperFile = path.join(base, 'gradle/wrapper/gradle-wrapper.properties');
if (fs.existsSync(wrapperFile)) {
  fs.writeFileSync(wrapperFile, fs.readFileSync(wrapperFile, 'utf8').replace(/gradle-[\d.]+-bin\.zip/, 'gradle-8.13-bin.zip'));
}

// settings.gradle — lets Android Studio / Gradle find the app module (was missing before Dec 2026)
const settingsGradle = `rootProject.name = 'DivyaJyoti'
include ':app'
`;
fs.writeFileSync(path.join(base, 'settings.gradle'), settingsGradle);

// gradle.properties (AndroidX required by androidx.webkit & Play Billing)
const gradleProps = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`;
fs.writeFileSync(path.join(base, 'gradle.properties'), gradleProps);

// build.gradle (app level — Target SDK 36, Play Billing v9.1.0, WebViewAssetLoader, AdMob)
const appGradle = `plugins {
    id 'com.android.application'${firebase.on ? `
    id 'com.google.gms.google-services'
    id 'com.google.firebase.crashlytics'` : ''}
}
// Release signing: android/key.properties (storeFile, storePassword, keyAlias, keyPassword)
// lives only on the owner's PC and is never committed. Without it the build still works
// (debug builds, or an unsigned release).
def keystorePropsFile = rootProject.file('key.properties')
def keystoreProps = new Properties()
if (keystorePropsFile.exists()) {
    keystorePropsFile.withInputStream { keystoreProps.load(it) }
}
android {
    namespace 'in.divyajyoti.panchang'
    compileSdk 36
    defaultConfig {
        applicationId "in.divyajyoti.panchang"
        minSdk 24
        targetSdk 36
        versionCode 301
        versionName "3.1.0"
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
    signingConfigs {
        if (keystorePropsFile.exists()) {
            release {
                storeFile rootProject.file(keystoreProps['storeFile'])
                storePassword keystoreProps['storePassword']
                keyAlias keystoreProps['keyAlias']
                keyPassword keystoreProps['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            if (keystorePropsFile.exists()) {
                signingConfig signingConfigs.release
            }
            minifyEnabled true
            shrinkResources false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
dependencies {
    implementation 'androidx.core:core:1.15.0'
    implementation 'androidx.webkit:webkit:1.12.1'
    implementation 'com.android.billingclient:billing:9.1.0'
    implementation 'com.google.android.gms:play-services-ads:23.6.0'
    implementation 'com.google.android.gms:play-services-auth:21.3.0'
    implementation 'com.google.android.play:review:2.0.2'${firebase.on ? `
    implementation platform('com.google.firebase:firebase-bom:33.7.0')
    implementation 'com.google.firebase:firebase-crashlytics'` : ''}
}`;
fs.writeFileSync(path.join(base, 'app/build.gradle'), appGradle);

// Clean stale assets before copying fresh production dist into assets/public
const distDir = path.join(__dirname, 'dist');
const assetsPublicDir = path.join(base, 'app/src/main/assets/public');
fs.rmSync(assetsPublicDir, { recursive: true, force: true });

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
if (!outDir) copyRecursive(distDir, assetsPublicDir);

console.log(firebase.on ? 'Crash reports: ON (Firebase file found).' : 'Crash reports: off (add native/android/google-services.json to switch them on).');
console.log('Android project setup complete (API 36 + Play Billing v9 + PrintManager + WebViewAssetLoader) and bundled with latest production dist!');
