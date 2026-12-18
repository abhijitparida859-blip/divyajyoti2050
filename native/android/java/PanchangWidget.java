package in.divyajyoti.panchang;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;

/**
 * Home screen widget: today's Tithi, Nakshatra, sunrise / sunset, Rahu Kaal and festival.
 *
 * The app works the days out (src/core/widget/homeWidget.ts) and sends a list of about 8 days
 * through AndroidWidgetBridge.setDays(). The widget shows the entry of the phone's own date, so it
 * changes by itself after midnight (a quiet alarm at the next midnight, plus updatePeriodMillis).
 * Nothing is worked out here; when the list has run out it asks to open the app.
 */
public class PanchangWidget extends AppWidgetProvider {
    static final String PREFS = "dj_home_widget";
    static final String KEY_DATA = "data";
    static final String ACTION_TICK = "in.divyajyoti.panchang.WIDGET_TICK";

    /** Keeps the list from the app and redraws every widget. */
    static void saveDays(Context ctx, String json) {
        ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_DATA, json).apply();
        updateAll(ctx);
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, PanchangWidget.class));
        if (ids == null || ids.length == 0) return;
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        scheduleMidnight(ctx);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        scheduleMidnight(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (ACTION_TICK.equals(a)
            || Intent.ACTION_DATE_CHANGED.equals(a)
            || Intent.ACTION_TIME_CHANGED.equals(a)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            updateAll(ctx);
        }
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(tickIntent(ctx));
    }

    private static PendingIntent tickIntent(Context ctx) {
        Intent i = new Intent(ctx, PanchangWidget.class).setAction(ACTION_TICK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, 7301, i, flags);
    }

    /** A quiet (inexact) alarm a minute after the next midnight: no exact-alarm permission needed. */
    private static void scheduleMidnight(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 1);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        am.set(AlarmManager.RTC, c.getTimeInMillis(), tickIntent(ctx));
    }

    private static String today() {
        Calendar c = Calendar.getInstance();
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static void line(RemoteViews v, int id, String text) {
        if (text == null || text.isEmpty()) {
            v.setViewVisibility(id, View.GONE);
        } else {
            v.setViewVisibility(id, View.VISIBLE);
            v.setTextViewText(id, text);
        }
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.dj_widget);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        v.setOnClickPendingIntent(R.id.dj_widget_root, PendingIntent.getActivity(ctx, 7300, open, flags));

        String raw = ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DATA, null);
        JSONObject day = null;
        String title = "DivyaJyoti Panchang";
        String place = "";
        String stale = "Open the app for today's Panchang";
        try {
            if (raw != null) {
                JSONObject p = new JSONObject(raw);
                title = p.optString("title", title);
                place = p.optString("place", "");
                stale = p.optString("stale", stale);
                JSONArray days = p.optJSONArray("days");
                String key = today();
                for (int i = 0; days != null && i < days.length(); i++) {
                    JSONObject d = days.optJSONObject(i);
                    if (d != null && key.equals(d.optString("date"))) {
                        day = d;
                        break;
                    }
                }
            }
        } catch (Exception ignored) {
            day = null;
        }
        line(v, R.id.dj_widget_title, place.isEmpty() ? title : title + " · " + place);
        if (day == null) {
            line(v, R.id.dj_widget_head, stale);
            line(v, R.id.dj_widget_tithi, "");
            line(v, R.id.dj_widget_nakshatra, "");
            line(v, R.id.dj_widget_sun, "");
            line(v, R.id.dj_widget_rahu, "");
            line(v, R.id.dj_widget_fest, "");
            return v;
        }
        line(v, R.id.dj_widget_head, day.optString("head"));
        line(v, R.id.dj_widget_tithi, day.optString("tithi"));
        line(v, R.id.dj_widget_nakshatra, day.optString("nakshatra"));
        line(v, R.id.dj_widget_sun, day.optString("sun"));
        line(v, R.id.dj_widget_rahu, day.optString("rahu"));
        line(v, R.id.dj_widget_fest, day.optString("fest"));
        return v;
    }
}
