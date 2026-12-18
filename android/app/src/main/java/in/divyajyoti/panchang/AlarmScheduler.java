package in.divyajyoti.panchang;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONObject;

/**
 * Hands the next Planner alarm to AlarmManager. Only one alarm is set at a time; when it rings,
 * AlarmReceiver calls scheduleNext() again for the one after it.
 *
 * With the "Alarms & reminders" permission it uses setAlarmClock(), which rings on time even in
 * Doze and shows the alarm icon in the status bar. Without it, Android only allows an inexact
 * alarm (setAndAllowWhileIdle), which can ring some minutes late; the Planner asks for the
 * permission in that case.
 */
final class AlarmScheduler {
    static final String ACTION_FIRE = "in.divyajyoti.panchang.ALARM_FIRE";
    static final String EXTRA_ALARM_ID = "alarm_id";
    /** An alarm that was missed by more than this (phone off, time changed) is skipped. */
    static final long GRACE_MS = 10 * 60 * 1000L;
    private static final int REQUEST_FIRE = 7101;
    private static final int REQUEST_SHOW = 7102;

    private AlarmScheduler() {}

    static boolean canScheduleExact(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    private static PendingIntent firePendingIntent(Context ctx, String alarmId) {
        Intent i = new Intent(ctx, AlarmReceiver.class);
        i.setAction(ACTION_FIRE);
        if (alarmId != null) i.putExtra(EXTRA_ALARM_ID, alarmId);
        return PendingIntent.getBroadcast(ctx, REQUEST_FIRE, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static synchronized void scheduleNext(Context ctx) {
        Context app = ctx.getApplicationContext();
        AlarmManager am = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long now = System.currentTimeMillis();
        JSONObject next = AlarmStore.next(app, now, GRACE_MS);
        if (next == null) {
            am.cancel(firePendingIntent(app, null));
            return;
        }
        long at = Math.max(next.optLong("at"), now + 1000L);
        PendingIntent fire = firePendingIntent(app, next.optString("id"));
        try {
            if (AlarmStore.isReminder(next)) {
                // A gentle reminder needs no alarm-clock icon and may come a few minutes late.
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
                else am.set(AlarmManager.RTC_WAKEUP, at, fire);
            } else if (canScheduleExact(app)) {
                Intent show = new Intent(app, MainActivity.class);
                show.putExtra(MainActivity.EXTRA_OPEN_TAB, "todo");
                show.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent showPi = PendingIntent.getActivity(app, REQUEST_SHOW, show,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showPi), fire);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, at, fire);
            }
        } catch (SecurityException e) {
            // The exact permission was taken back between the check and the call.
            am.set(AlarmManager.RTC_WAKEUP, at, fire);
        }
    }
}
