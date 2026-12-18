package in.divyajyoti.panchang;

import android.content.Context;
import android.content.SharedPreferences;

import com.google.firebase.crashlytics.FirebaseCrashlytics;

/**
 * Crash reports with Firebase Crashlytics (only crash data: error, code lines, phone model,
 * Android version). The manifest keeps collection off until start() reads the user's choice
 * (Settings -> "Send crash reports", default on). No user id, no custom keys with app data.
 */
public final class CrashReports {
    private static final String PREFS = "dj_crash_reports";
    private static final String KEY_ON = "on";

    private CrashReports() {}

    public static boolean isAvailable() { return true; }

    public static void start(Context context) {
        try {
            FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(isOn(context));
        } catch (Throwable ignored) {
            // Firebase not ready: the app goes on without crash reports.
        }
    }

    public static void setEnabled(Context context, boolean on) {
        prefs(context).edit().putBoolean(KEY_ON, on).apply();
        try {
            FirebaseCrashlytics c = FirebaseCrashlytics.getInstance();
            c.setCrashlyticsCollectionEnabled(on);
            if (!on) c.deleteUnsentReports();
        } catch (Throwable ignored) {
        }
    }

    /** A web error, already cleaned of personal data by the page (src/core/crash/crashReports.ts). */
    public static void reportWebError(String kind, String message, String stack) {
        try {
            String k = cut(kind, 40);
            String m = cut(message, 160);
            String s = cut(stack, 1500);
            FirebaseCrashlytics.getInstance().recordException(new WebAppError(k + ": " + m + "\n" + s));
        } catch (Throwable ignored) {
        }
    }

    private static boolean isOn(Context context) {
        return prefs(context).getBoolean(KEY_ON, true);
    }

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static String cut(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max) : s;
    }

    /** Groups web errors apart from Java crashes in the Firebase console. */
    static final class WebAppError extends Exception {
        WebAppError(String text) {
            super(text);
            setStackTrace(new StackTraceElement[0]);
        }
    }
}
