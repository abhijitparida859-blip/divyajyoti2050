package in.divyajyoti.panchang;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONObject;

/**
 * Shows a ringing Planner alarm as a notification: the phone's own alarm sound, repeating
 * (FLAG_INSISTENT) until the user taps Done / Snooze / Stop or opens it, and stopping by itself
 * after RING_MS. Where Android allows it, the alarm also opens full screen (AlarmActivity), also on
 * the lock screen.
 */
final class AlarmNotifier {
    static final String CHANNEL_ID = "dj_planner_alarm_v1";
    static final String ACTION_DONE = "in.divyajyoti.panchang.ALARM_DONE";
    static final String ACTION_SNOOZE = "in.divyajyoti.panchang.ALARM_SNOOZE";
    static final String ACTION_STOP = "in.divyajyoti.panchang.ALARM_STOP";
    static final String EXTRA_ALARM_JSON = "alarm_json";
    static final String EXTRA_NOTIFICATION_ID = "notification_id";
    static final long RING_MS = 3 * 60 * 1000L;

    private AlarmNotifier() {}

    static int notificationId(JSONObject alarm) {
        return 0x5000 + (alarm.optString("id").hashCode() & 0x0FFFFFFF);
    }

    static Uri alarmSound() {
        Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        return u;
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        // Creating it again only updates the name and description (in the user's language);
        // the sound and importance stay as first set or as the user changed them.
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID,
                AlarmStore.label(ctx, "channel", "Planner alarms"),
                NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(AlarmStore.label(ctx, "channelDesc", "Rings at the time of your Planner tasks"));
        ch.setSound(alarmSound(), new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[]{0, 600, 400, 600, 400, 600});
        ch.setBypassDnd(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    static boolean notificationsAllowed(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && !nm.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = nm.getNotificationChannel(CHANNEL_ID);
            if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    static boolean fullScreenAllowed(Context ctx) {
        if (Build.VERSION.SDK_INT < 34) return true;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        return nm != null && nm.canUseFullScreenIntent();
    }

    static PendingIntent actionIntent(Context ctx, String action, JSONObject alarm, int notifId) {
        Intent i = new Intent(ctx, AlarmReceiver.class);
        i.setAction(action);
        i.putExtra(EXTRA_ALARM_JSON, alarm.toString());
        i.putExtra(EXTRA_NOTIFICATION_ID, notifId);
        int req = (alarm.optString("id") + action).hashCode();
        return PendingIntent.getBroadcast(ctx, req, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Intent fullScreenIntent(Context ctx, JSONObject alarm, int notifId) {
        Intent i = new Intent(ctx, AlarmActivity.class);
        i.putExtra(EXTRA_ALARM_JSON, alarm.toString());
        i.putExtra(EXTRA_NOTIFICATION_ID, notifId);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        return i;
    }

    @SuppressWarnings("deprecation")
    static void show(Context ctx, JSONObject alarm) {
        Context app = ctx.getApplicationContext();
        ensureChannel(app);
        NotificationManager nm = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        int id = notificationId(alarm);

        Intent open = new Intent(app, MainActivity.class);
        open.putExtra(MainActivity.EXTRA_OPEN_TAB, "todo");
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(app, id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent fullPi = PendingIntent.getActivity(app, id + 1, fullScreenIntent(app, alarm, id),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(app, CHANNEL_ID)
                : new Notification.Builder(app);
        b.setSmallIcon(R.drawable.ic_stat_alarm)
                .setContentTitle(alarm.optString("title", AlarmStore.label(app, "alarmTitle", "Planner alarm")))
                .setContentText(alarm.optString("body", ""))
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(openPi)
                .setDeleteIntent(actionIntent(app, ACTION_STOP, alarm, id))
                .setAutoCancel(true)
                .setOngoing(false)
                .setFullScreenIntent(fullPi, true)
                .addAction(new Notification.Action.Builder(null,
                        AlarmStore.label(app, "done", "Done"), actionIntent(app, ACTION_DONE, alarm, id)).build())
                .addAction(new Notification.Action.Builder(null,
                        AlarmStore.label(app, "snooze", "Snooze 5 min"), actionIntent(app, ACTION_SNOOZE, alarm, id)).build())
                .addAction(new Notification.Action.Builder(null,
                        AlarmStore.label(app, "stop", "Stop"), actionIntent(app, ACTION_STOP, alarm, id)).build());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            b.setTimeoutAfter(RING_MS);
        } else {
            b.setPriority(Notification.PRIORITY_MAX)
                    .setSound(alarmSound(), android.media.AudioManager.STREAM_ALARM)
                    .setVibrate(new long[]{0, 600, 400, 600, 400, 600});
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) b.setShowWhen(true).setWhen(alarm.optLong("at"));
        Notification n = b.build();
        n.flags |= Notification.FLAG_INSISTENT;
        try {
            nm.notify(id, n);
        } catch (SecurityException ignored) {
            // Notifications not allowed: the Planner shows the user how to turn them on.
        }
    }

    /** Reminders: one channel for each sound. Android fixes a channel's sound for good, so new bells need a new number here. */
    static final String REMINDER_CHANNEL = "dj_reminders_v2";
    private static final String ANY_REMINDER_CHANNEL = "dj_reminders_";

    /** The sound picked in Settings: res/raw/dj_bell_*.wav, else the phone's notification sound. */
    static Uri reminderSound(Context ctx, String sound) {
        if (sound != null && sound.matches("[a-z0-9_]{1,40}")) {
            int id = ctx.getResources().getIdentifier("dj_bell_" + sound, "raw", ctx.getPackageName());
            // By name: the number of a sound may be another one after an app update, and the channel keeps this address.
            if (id != 0) return Uri.parse("android.resource://" + ctx.getPackageName() + "/raw/dj_bell_" + sound);
        }
        return null;
    }

    /** Family Tithi dates and the morning note: an ordinary notification. Returns its channel. */
    static String ensureReminderChannel(Context ctx, String sound) {
        Uri uri = reminderSound(ctx, sound);
        String channel = uri == null ? REMINDER_CHANNEL : REMINDER_CHANNEL + "_" + sound;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return channel;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return channel;
        for (NotificationChannel old : nm.getNotificationChannels()) {
            if (old.getId().startsWith(ANY_REMINDER_CHANNEL) && !old.getId().equals(channel)) nm.deleteNotificationChannel(old.getId());
        }
        NotificationChannel ch = new NotificationChannel(channel,
                AlarmStore.label(ctx, "reminderChannel", "Reminders"),
                NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(AlarmStore.label(ctx, "reminderChannelDesc", "Family Tithi dates and the morning note"));
        if (uri != null) {
            ch.setSound(uri, new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
        }
        nm.createNotificationChannel(ch);
        return channel;
    }

    @SuppressWarnings("deprecation")
    static void showReminder(Context ctx, JSONObject r) {
        Context app = ctx.getApplicationContext();
        String sound = r.optString("sound", "");
        String channel = ensureReminderChannel(app, sound);
        NotificationManager nm = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        int id = notificationId(r);
        String tab = r.optString("tab", "panjika");
        Intent open = new Intent(app, MainActivity.class);
        open.putExtra(MainActivity.EXTRA_OPEN_TAB, tab);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(app, id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(app, channel)
                : new Notification.Builder(app);
        b.setSmallIcon(R.drawable.ic_stat_alarm)
                .setContentTitle(r.optString("title", ""))
                .setContentText(r.optString("body", ""))
                .setStyle(new Notification.BigTextStyle().bigText(r.optString("body", "")))
                .setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(openPi)
                .setAutoCancel(true);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            Uri uri = reminderSound(app, sound);
            if (uri != null) b.setSound(uri);
            else b.setDefaults(Notification.DEFAULT_SOUND);
        }
        try {
            nm.notify(id, b.build());
        } catch (SecurityException ignored) {
            // Notifications are off; the reminder screen shows how to turn them on.
        }
    }

    static void cancel(Context ctx, int notifId) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && notifId != 0) nm.cancel(notifId);
    }
}
