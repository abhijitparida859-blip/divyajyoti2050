package in.divyajyoti.panchang;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TimeZone;

/**
 * Home screen widget: the running Tithi with its end, and today's Rahu Kaal, at the user's place.
 *
 * The app works the days out (src/core/widget/homeWidget.ts) and sends about two months of them
 * through AndroidWidgetBridge.setDays(); {@link WidgetMoment} reads what holds now. It draws itself
 * again at the next change (Tithi or Nakshatra ends, sunrise, Indian midnight) with an alarm that
 * never wakes a sleeping phone, after a restart, an update, and a change of the clock or time zone.
 * updatePeriodMillis (every 6 hours) is only the safety net for phones that drop alarms.
 */
public class PanchangWidget extends AppWidgetProvider {
    static final String PREFS = "dj_home_widget";
    static final String KEY_DATA = "data";
    static final String KEY_LOOK = "look";
    static final String ACTION_TICK = "in.divyajyoti.panchang.WIDGET_TICK";
    static final String ACTION_OPEN = "in.divyajyoti.panchang.WIDGET_OPEN";
    private static final long TEN_MINUTES = 600_000L;

    private static final int DATE = 1;
    private static final int EVERYTHING = 2;
    /** From this width on (dp) there is room for the long words of the date and of Rahu Kaal. */
    private static final int WIDE = 300;
    /** The sizes: smallest width and height (dp), layout, and which lines have room besides the main ones. */
    private static final int[][] SIZES = {
        { 110, 40, R.layout.dj_widget_mini, 0 },
        { 110, 56, R.layout.dj_widget_stack, 0 },
        { 150, 50, R.layout.dj_widget_tiny, 0 },
        { 150, 72, R.layout.dj_widget_tiny, DATE },
        { 110, 118, R.layout.dj_widget_square, DATE },
        { WIDE, 50, R.layout.dj_widget_row, 0 },
        { WIDE, 72, R.layout.dj_widget_row, DATE },
        { 230, 104, R.layout.dj_widget, DATE },
        { WIDE, 104, R.layout.dj_widget, DATE },
        { 230, 170, R.layout.dj_widget_large, DATE },
        { WIDE, 170, R.layout.dj_widget_large, DATE },
        { 230, 232, R.layout.dj_widget_large, DATE | EVERYTHING },
        { WIDE, 232, R.layout.dj_widget_large, DATE | EVERYTHING },
    };

    // ---- what the app sends ----

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Keeps the list from the app and redraws every widget. */
    static void saveDays(Context ctx, String json) {
        prefs(ctx).edit().putString(KEY_DATA, json).apply();
        updateAll(ctx);
    }

    /** Keeps the colours and the extra lines the user chose, and redraws. */
    static void saveLook(Context ctx, String json) {
        prefs(ctx).edit().putString(KEY_LOOK, json).apply();
        updateAll(ctx);
    }

    /** "Delete all data" in the app: no place and no times stay on the home screen. */
    static void clear(Context ctx) {
        prefs(ctx).edit().clear().apply();
        updateAll(ctx);
    }

    /** { count, canPin, sig, until }: lets the app skip work the phone does not need. */
    static String info(Context ctx) {
        JSONObject o = new JSONObject();
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, PanchangWidget.class));
            o.put("count", ids == null ? 0 : ids.length);
            o.put("canPin", Build.VERSION.SDK_INT >= 26 && mgr.isRequestPinAppWidgetSupported());
            String raw = prefs(ctx).getString(KEY_DATA, null);
            if (raw != null) {
                JSONObject p = new JSONObject(raw);
                JSONArray days = p.optJSONArray("days");
                JSONObject last = days == null ? null : days.optJSONObject(days.length() - 1);
                if (p.optInt("v") == WidgetMoment.VERSION) o.put("sig", p.optString("sig"));
                if (last != null) o.put("until", last.optString("date"));
            }
        } catch (Exception ignored) {
            // The app then sends the days again.
        }
        return o.toString();
    }

    /** Asks the phone to put the widget on the home screen (the phone shows its own yes / no). */
    static boolean pin(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return false;
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        return mgr.isRequestPinAppWidgetSupported()
            && mgr.requestPinAppWidget(new ComponentName(ctx, PanchangWidget.class), null, null);
    }

    // ---- when it is drawn ----

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, PanchangWidget.class));
        if (ids == null || ids.length == 0) {
            cancelTick(ctx);
            return;
        }
        draw(ctx, mgr, ids);
    }

    private static void draw(Context ctx, AppWidgetManager mgr, int[] ids) {
        long now = System.currentTimeMillis();
        WidgetMoment m = moment(ctx, now);
        for (int id : ids) mgr.updateAppWidget(id, build(ctx, m, mgr.getAppWidgetOptions(id)));
        scheduleTick(ctx, m.changeAt, now);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        draw(ctx, mgr, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle options) {
        // From Android 12 on the home screen itself picks the layout for the new size.
        if (Build.VERSION.SDK_INT < 31) mgr.updateAppWidget(id, build(ctx, moment(ctx, System.currentTimeMillis()), options));
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (ACTION_TICK.equals(a)
            || Intent.ACTION_BOOT_COMPLETED.equals(a)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
            || Intent.ACTION_LOCALE_CHANGED.equals(a)
            || Intent.ACTION_TIME_CHANGED.equals(a)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            updateAll(ctx);
        }
    }

    @Override
    public void onDisabled(Context ctx) {
        cancelTick(ctx);
    }

    private static int immutable() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    }

    private static PendingIntent tickIntent(Context ctx) {
        return PendingIntent.getBroadcast(ctx, 7301, new Intent(ctx, PanchangWidget.class).setAction(ACTION_TICK), immutable());
    }

    private static void cancelTick(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(tickIntent(ctx));
    }

    /**
     * One alarm for the next change. AlarmManager.RTC never wakes the phone: asleep, it waits until
     * the screen goes on. On time where the phone allows it already; no permission is asked for, and
     * without it the change may come up to ten minutes late (the end time on the widget stays true).
     */
    private static void scheduleTick(Context ctx, long at, long now) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = tickIntent(ctx);
        if (at <= 0) {
            am.cancel(pi);
            return;
        }
        long when = Math.max(at, now) + 1000L;
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExact(AlarmManager.RTC, when, pi);
            else am.setWindow(AlarmManager.RTC, when, TEN_MINUTES, pi);
        } catch (SecurityException e) {
            am.setWindow(AlarmManager.RTC, when, TEN_MINUTES, pi);
        }
    }

    // ---- what is drawn ----

    private static WidgetMoment moment(Context ctx, long now) {
        boolean ist = TimeZone.getDefault().getOffset(now) == WidgetMoment.IST_MS;
        return WidgetMoment.at(prefs(ctx).getString(KEY_DATA, null), now, ist, ctx.getString(R.string.dj_widget_open_once));
    }

    private static JSONObject look(Context ctx) {
        try {
            String raw = prefs(ctx).getString(KEY_LOOK, null);
            if (raw != null) return new JSONObject(raw);
        } catch (Exception ignored) {
            // the phone's own light or dark colours
        }
        return new JSONObject();
    }

    static RemoteViews build(Context ctx, WidgetMoment m, Bundle options) {
        JSONObject look = look(ctx);
        if (m.message != null) return note(ctx, m, look);
        Bitmap moon = moon(ctx, m.tithiNo);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> all = new LinkedHashMap<>();
            for (int[] s : SIZES) all.put(new SizeF(s[0], s[1]), fill(ctx, m, look, moon, s, s[0], s[1]));
            return new RemoteViews(all);
        }
        int minW = option(options, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int maxW = Math.max(minW, option(options, AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minW));
        int minH = option(options, AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        int maxH = Math.max(minH, option(options, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minH));
        // Upright a home screen gives the least width and the most height, on its side the other way round.
        return new RemoteViews(
            fill(ctx, m, look, moon, sizeFor(maxW, minH), maxW, minH),
            fill(ctx, m, look, moon, sizeFor(minW, maxH), minW, maxH));
    }

    private static int option(Bundle o, String key, int fallback) {
        int v = o == null ? 0 : o.getInt(key, 0);
        return v > 0 ? v : fallback;
    }

    static int[] sizeFor(int w, int h) {
        int[] best = SIZES[0];
        for (int[] s : SIZES) if (s[0] <= w && s[1] <= h) best = s;
        return best;
    }

    private static RemoteViews base(Context ctx, int layout, JSONObject look) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout);
        Intent open = new Intent(ctx, MainActivity.class).setAction(ACTION_OPEN);
        open.putExtra(MainActivity.EXTRA_OPEN_TAB, "panjika");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.dj_widget_root, PendingIntent.getActivity(ctx, 7300, open, immutable()));
        // The app's theme colours; without them the layout keeps its own light and dark ones.
        JSONObject c = look.optJSONObject("c");
        if (c != null) {
            tint(v, c, "bg", R.id.dj_w_bg);
            tint(v, c, "accent", R.id.dj_w_edge, R.id.dj_w_glow);
            tint(v, c, "bad", R.id.dj_w_rahu_bg, R.id.dj_w_line);
            ink(v, c, "text", R.id.dj_w_tithi, R.id.dj_w_rahu, R.id.dj_w_note);
            ink(v, c, "muted", R.id.dj_w_place, R.id.dj_w_until, R.id.dj_w_udaya, R.id.dj_w_nak, R.id.dj_w_sun);
            ink(v, c, "accent", R.id.dj_w_head, R.id.dj_w_month);
            ink(v, c, "warm", R.id.dj_w_fest);
            ink(v, c, "bad", R.id.dj_w_rahu_label);
        }
        return v;
    }

    private static Integer colour(JSONObject c, String key) {
        try {
            String s = c.optString(key);
            return s.length() == 7 ? (int) (0xFF000000L | Long.parseLong(s.substring(1), 16)) : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static void tint(RemoteViews v, JSONObject c, String key, int... ids) {
        Integer col = colour(c, key);
        if (col != null) for (int id : ids) v.setInt(id, "setColorFilter", col);
    }

    private static void ink(RemoteViews v, JSONObject c, String key, int... ids) {
        Integer col = colour(c, key);
        if (col != null) for (int id : ids) v.setTextColor(id, col);
    }

    private static void line(RemoteViews v, int id, String text) {
        v.setViewVisibility(id, text.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(id, text);
    }

    private static RemoteViews note(Context ctx, WidgetMoment m, JSONObject look) {
        RemoteViews v = base(ctx, R.layout.dj_widget_note, look);
        v.setTextViewText(R.id.dj_w_note, m.message);
        v.setContentDescription(R.id.dj_widget_root, m.message);
        return v;
    }

    private static RemoteViews fill(Context ctx, WidgetMoment m, JSONObject look, Bitmap moon, int[] size, int wDp, int hDp) {
        int layout = size[2];
        boolean date = (size[3] & DATE) != 0;
        boolean everything = (size[3] & EVERYTHING) != 0;
        boolean wide = wDp >= WIDE;
        boolean large = layout == R.layout.dj_widget_large;
        String rahu = wide && layout != R.layout.dj_widget_row ? m.rahu : m.rahuShort;
        if (layout == R.layout.dj_widget_mini && wDp < 150) rahu = m.rahuBare;
        RemoteViews v = base(ctx, layout, look);
        v.setViewVisibility(R.id.dj_w_top, date ? View.VISIBLE : View.GONE);
        line(v, R.id.dj_w_head, !date ? "" : wide ? m.head : m.headShort);
        line(v, R.id.dj_w_place, date ? m.place : "");
        line(v, R.id.dj_w_month, everything ? m.month : "");
        line(v, R.id.dj_w_tithi, m.tithi);
        String until = large && !m.next.isEmpty() ? m.until + ", " + m.next : m.until;
        line(v, R.id.dj_w_until, until);
        line(v, R.id.dj_w_udaya, m.udaya);
        line(v, R.id.dj_w_rahu_label, m.rahuLabel);
        line(v, R.id.dj_w_rahu, rahu);
        line(v, R.id.dj_w_nak, everything && look.optBoolean("nak", true) ? m.nakshatra : "");
        line(v, R.id.dj_w_sun, look.optBoolean("sun", true) ? m.sun : "");
        line(v, R.id.dj_w_fest, look.optBoolean("fest", true) ? m.fest : "");
        if (layout == R.layout.dj_widget || layout == R.layout.dj_widget_row || large) v.setImageViewBitmap(R.id.dj_w_moon, moon);
        v.setContentDescription(R.id.dj_widget_root,
            m.head + ". " + m.tithi + ", " + m.until + ". " + m.rahuLabel + " " + m.rahu + ". " + m.place);
        if (Build.VERSION.SDK_INT < 26) shrink(ctx, v, m, until, rahu, size, wDp, hDp);
        return v;
    }

    /**
     * Android 7 has no text that fits itself (autoSizeTextType): the letters are made small enough here.
     * The numbers are the room of each line in its layout: share of the width and of the height.
     */
    private static void shrink(Context ctx, RemoteViews v, WidgetMoment m, String until, String rahu, int[] size, int wDp, int hDp) {
        int layout = size[2];
        boolean date = (size[3] & DATE) != 0;
        String head = wDp >= WIDE ? m.head : m.headShort;
        if (layout == R.layout.dj_widget || layout == R.layout.dj_widget_large) {
            boolean large = layout == R.layout.dj_widget_large;
            float w = wDp - (large ? 32 : 28);
            float h = hDp - (large ? 24 : 22);
            float text = w - (large ? 68 : 50);
            float unit = h / (large ? 147 : 88);
            fit(ctx, v, R.id.dj_w_head, head, w * 0.54f - 6, unit * (large ? 16 : 18), 13);
            fit(ctx, v, R.id.dj_w_place, m.place, w * 0.45f, unit * (large ? 16 : 18), 12);
            fit(ctx, v, R.id.dj_w_month, m.month, text, unit * 10, 12);
            fit(ctx, v, R.id.dj_w_tithi, m.tithi, text, unit * (large ? 21 : 24), large ? 24 : 21);
            fit(ctx, v, R.id.dj_w_until, until, text, unit * (large ? 17 : 19), 14);
            fit(ctx, v, R.id.dj_w_udaya, m.udaya, text, unit * 10, 12);
            float pill = w - (large ? 24 : 20) - 6;
            fit(ctx, v, R.id.dj_w_rahu_label, m.rahuLabel, pill * 0.28f, unit * 26 - 4, 15);
            fit(ctx, v, R.id.dj_w_rahu, rahu, pill * 0.7f, unit * 26 - 4, 16);
            fit(ctx, v, R.id.dj_w_fest, m.fest, w, unit * 17, 13);
            fit(ctx, v, R.id.dj_w_nak, m.nakshatra, w, unit * 14, 12);
            fit(ctx, v, R.id.dj_w_sun, m.sun, w, unit * 14, 12);
        } else if (layout == R.layout.dj_widget_row) {
            float half = (wDp - 28 - 38 - 19) / 2f;
            float h = (hDp - 8) * (date ? 0.7f : 1f);
            fit(ctx, v, R.id.dj_w_head, head, (wDp - 28) * 0.54f - 6, (hDp - 8) * 0.3f, 13);
            fit(ctx, v, R.id.dj_w_place, m.place, (wDp - 28) * 0.45f, (hDp - 8) * 0.3f, 12);
            fit(ctx, v, R.id.dj_w_tithi, m.tithi, half, h * 0.55f, 18);
            fit(ctx, v, R.id.dj_w_until, until, half, h * 0.44f, 12);
            fit(ctx, v, R.id.dj_w_rahu_label, m.rahuLabel, half, h * 0.44f, 14);
            fit(ctx, v, R.id.dj_w_rahu, rahu, half, h * 0.55f, 16);
        } else if (layout == R.layout.dj_widget_square) {
            float w = wDp - 20;
            float unit = (hDp - 18) / 114f;
            fit(ctx, v, R.id.dj_w_head, head, w, unit * 13, 12);
            fit(ctx, v, R.id.dj_w_place, m.place, w, unit * 12, 11);
            fit(ctx, v, R.id.dj_w_tithi, m.tithi, w, unit * 32, 19);
            fit(ctx, v, R.id.dj_w_until, until, w, unit * 20, 12);
            fit(ctx, v, R.id.dj_w_rahu_label, m.rahuLabel, w - 8, unit * 14, 13);
            fit(ctx, v, R.id.dj_w_rahu, rahu, w - 8, unit * 21, 16);
        } else {
            boolean stack = layout == R.layout.dj_widget_stack;
            boolean mini = layout == R.layout.dj_widget_mini;
            float w = wDp - 18;
            float unit = (hDp - 8) / (stack ? 44f : mini ? 11f : date ? 43f : 34f);
            fit(ctx, v, R.id.dj_w_head, head, w, unit * 9, 11);
            fit(ctx, v, R.id.dj_w_tithi, m.tithi, w, unit * (mini ? 6 : 13), 16);
            fit(ctx, v, R.id.dj_w_until, until, w, unit * 10, 12);
            float line = unit * (mini ? 5 : 10);
            fit(ctx, v, R.id.dj_w_rahu_label, m.rahuLabel, stack ? w : (w - 4) * (mini ? 0.44f : 0.29f), line, 13);
            fit(ctx, v, R.id.dj_w_rahu, rahu, stack ? w : (w - 4) * (mini ? 0.54f : 0.69f), line, 13);
        }
    }

    private static void fit(Context ctx, RemoteViews v, int id, String text, float widthDp, float heightDp, int maxSp) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setFakeBoldText(true);
        float dp = Math.min(maxSp * Math.max(0.5f, ctx.getResources().getConfiguration().fontScale), heightDp / 1.45f);
        for (; dp > 7; dp -= 0.5f) {
            p.setTextSize(dp);
            if (p.measureText(text) <= widthDp) break;
        }
        v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_DIP, dp);
    }

    /** The Moon of the running Tithi, the same picture as on the Calendar (common/MoonPhase.tsx). */
    private static Bitmap moon(Context ctx, int tithi) {
        int px = Math.round(56 * Math.min(3f, ctx.getResources().getDisplayMetrics().density));
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float c = px / 2f;
        float ring = Math.max(1f, px / 40f);
        float r = c - ring;
        p.setColor(0xFF3A2E2A);
        g.drawCircle(c, c, r, p);
        float lit = tithi <= 15 ? tithi / 15f : (30 - tithi) / 15f;
        boolean waxing = tithi <= 15;
        p.setColor(0xFFFBF3DC);
        if (lit > 0.999f) {
            g.drawCircle(c, c, r, p);
        } else if (lit > 0.001f) {
            // The outer half circle, then back along the edge of the shadow
            float rx = Math.abs(1 - 2 * lit) * r;
            Path path = new Path();
            path.addArc(new RectF(c - r, c - r, c + r, c + r), waxing ? -90 : 90, 180);
            boolean bulge = lit > 0.5f;
            path.arcTo(new RectF(c - rx, c - r, c + rx, c + r), waxing ? 90 : -90, bulge ? 180 : -180);
            path.close();
            g.drawPath(path, p);
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(ring);
        p.setColor(0xFFC9A24B);
        g.drawCircle(c, c, r, p);
        return b;
    }
}
