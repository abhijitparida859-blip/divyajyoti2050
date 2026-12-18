package in.divyajyoti.panchang;

import android.content.Context;

/**
 * Crash reports are off: no Firebase file (native/android/google-services.json) yet.
 * setup_android.cjs writes this version until the owner adds the file.
 */
public final class CrashReports {
    private CrashReports() {}

    public static boolean isAvailable() { return false; }

    public static void start(Context context) {}

    public static void setEnabled(Context context, boolean on) {}

    public static void reportWebError(String kind, String message, String stack) {}
}
