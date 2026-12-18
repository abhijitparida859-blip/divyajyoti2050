package in.divyajyoti.panchang;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Sets the next Planner alarm again after the phone restarts, the app is updated, the clock or
 * time zone changes, or the "Alarms & reminders" permission is given. AlarmManager forgets alarms
 * on a restart, so without this they would stay silent until the app is opened.
 */
public class AlarmBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        AlarmScheduler.scheduleNext(context.getApplicationContext());
    }
}
