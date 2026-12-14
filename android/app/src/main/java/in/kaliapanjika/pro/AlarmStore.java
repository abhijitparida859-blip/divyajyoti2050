package in.kaliapanjika.pro;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Planner alarms kept on the phone, so they ring even when the app is closed and after a restart.
 *
 * The web Planner sends the whole list of coming alarms (about 30 days ahead) through
 * AndroidAlarmBridge.setAlarms(). Each entry: { id, taskId, date (YYYY-MM-DD), at (epoch ms),
 * title, body }. Only the next one is handed to AlarmManager at a time (AlarmScheduler), so the
 * list can be long without hitting Android's limit on alarms per app.
 *
 * What the user does on a ringing alarm while the app is closed (done / snooze) is kept in
 * "pending actions" until the Planner opens again and reads them with takePendingActions().
 */
final class AlarmStore {
    private static final String PREFS = "dj_planner_alarms";
    private static final String KEY_ALARMS = "alarms";
    private static final String KEY_LABELS = "labels";
    private static final String KEY_ACTIONS = "pending_actions";

    private AlarmStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static synchronized JSONArray getAlarms(Context ctx) {
        try {
            return new JSONArray(prefs(ctx).getString(KEY_ALARMS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static synchronized void setAlarms(Context ctx, JSONArray alarms) {
        prefs(ctx).edit().putString(KEY_ALARMS, alarms.toString()).apply();
    }

    static synchronized JSONObject getLabels(Context ctx) {
        try {
            return new JSONObject(prefs(ctx).getString(KEY_LABELS, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static synchronized void setLabels(Context ctx, JSONObject labels) {
        prefs(ctx).edit().putString(KEY_LABELS, labels.toString()).apply();
    }

    static String label(Context ctx, String key, String fallback) {
        String v = getLabels(ctx).optString(key, "");
        return v.isEmpty() ? fallback : v;
    }

    static synchronized JSONObject find(Context ctx, String alarmId) {
        JSONArray all = getAlarms(ctx);
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.optJSONObject(i);
            if (a != null && alarmId.equals(a.optString("id"))) return a;
        }
        return null;
    }

    /** Removes the alarm with this id (it has rung). */
    static synchronized void remove(Context ctx, String alarmId) {
        JSONArray all = getAlarms(ctx);
        JSONArray keep = new JSONArray();
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.optJSONObject(i);
            if (a != null && !alarmId.equals(a.optString("id"))) keep.put(a);
        }
        setAlarms(ctx, keep);
    }

    /** Removes every other alarm of this task on this date (after "done"). */
    static synchronized void removeTaskOnDate(Context ctx, String taskId, String date) {
        JSONArray all = getAlarms(ctx);
        JSONArray keep = new JSONArray();
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.optJSONObject(i);
            if (a == null) continue;
            if (taskId.equals(a.optString("taskId")) && date.equals(a.optString("date"))) continue;
            keep.put(a);
        }
        setAlarms(ctx, keep);
    }

    static synchronized void add(Context ctx, JSONObject alarm) {
        JSONArray all = getAlarms(ctx);
        all.put(alarm);
        setAlarms(ctx, all);
    }

    /** The coming alarm with the earliest time, or null. Alarms older than the grace time are dropped. */
    static synchronized JSONObject next(Context ctx, long now, long graceMs) {
        JSONArray all = getAlarms(ctx);
        JSONArray keep = new JSONArray();
        JSONObject best = null;
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.optJSONObject(i);
            if (a == null) continue;
            long at = a.optLong("at", 0);
            if (at <= 0 || at < now - graceMs) continue;
            keep.put(a);
            if (best == null || at < best.optLong("at")) best = a;
        }
        if (keep.length() != all.length()) setAlarms(ctx, keep);
        return best;
    }

    static synchronized void addPendingAction(Context ctx, JSONObject action) {
        try {
            JSONArray list = new JSONArray(prefs(ctx).getString(KEY_ACTIONS, "[]"));
            list.put(action);
            prefs(ctx).edit().putString(KEY_ACTIONS, list.toString()).apply();
        } catch (Exception ignored) {}
    }

    static synchronized String takePendingActions(Context ctx) {
        String raw = prefs(ctx).getString(KEY_ACTIONS, "[]");
        prefs(ctx).edit().putString(KEY_ACTIONS, "[]").apply();
        return raw;
    }
}
