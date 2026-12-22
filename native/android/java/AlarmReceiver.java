package in.divyajyoti.panchang;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

/** Rings the alarm that AlarmScheduler set, and handles Done / Snooze / Stop. */
public class AlarmReceiver extends BroadcastReceiver {
    static final long SNOOZE_MS = 5 * 60 * 1000L;

    @Override
    public void onReceive(Context context, Intent intent) {
        Context ctx = context.getApplicationContext();
        String action = intent != null ? intent.getAction() : null;
        if (action == null) return;
        long now = System.currentTimeMillis();

        if (AlarmScheduler.ACTION_FIRE.equals(action)) {
            String id = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID);
            JSONObject alarm = id != null ? AlarmStore.find(ctx, id) : null;
            if (alarm == null) {
                // The list changed after this alarm was set: ring the one that is due now, if any.
                JSONObject next = AlarmStore.next(ctx, now, AlarmScheduler.GRACE_MS);
                if (next != null && next.optLong("at") <= now + 60_000L) alarm = next;
            }
            if (alarm != null && AlarmStore.isReminder(alarm)) {
                AlarmStore.remove(ctx, alarm.optString("id"));
                AlarmNotifier.showReminder(ctx, alarm);
            } else if (alarm != null) {
                AlarmStore.remove(ctx, alarm.optString("id"));
                boolean onPage = MainActivity.offerAlarmToPage(ctx, alarm);
                AlarmStore.noteRing(ctx, alarm, now, onPage || AlarmNotifier.notificationsAllowed(ctx));
                if (!onPage) AlarmNotifier.show(ctx, alarm);
            }
            AlarmScheduler.scheduleNext(ctx);
            return;
        }

        JSONObject alarm;
        try {
            alarm = new JSONObject(intent.getStringExtra(AlarmNotifier.EXTRA_ALARM_JSON));
        } catch (Exception e) {
            return;
        }
        AlarmNotifier.cancel(ctx, intent.getIntExtra(AlarmNotifier.EXTRA_NOTIFICATION_ID, 0));
        AlarmActivity.closeIfShowing(alarm.optString("id"));
        String taskId = alarm.optString("taskId");
        String date = alarm.optString("date");

        try {
            if (AlarmNotifier.ACTION_DONE.equals(action)) {
                JSONObject a = new JSONObject();
                a.put("type", "done");
                a.put("taskId", taskId);
                a.put("date", date);
                a.put("time", now);
                AlarmStore.addPendingAction(ctx, a);
                AlarmStore.removeTaskOnDate(ctx, taskId, date);
                AlarmScheduler.scheduleNext(ctx);
            } else if (AlarmNotifier.ACTION_SNOOZE.equals(action)) {
                long until = now + SNOOZE_MS;
                JSONObject again = new JSONObject(alarm.toString());
                again.put("id", taskId + "@snooze@" + until);
                again.put("at", until);
                AlarmStore.add(ctx, again);
                JSONObject a = new JSONObject();
                a.put("type", "snooze");
                a.put("taskId", taskId);
                a.put("until", until);
                a.put("time", now);
                AlarmStore.addPendingAction(ctx, a);
                AlarmScheduler.scheduleNext(ctx);
            }
            // ACTION_STOP: the notification is closed and nothing else changes.
        } catch (Exception ignored) {}
    }
}
