package in.divyajyoti.panchang;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.text.DateFormat;
import java.util.Date;

/**
 * Full-screen ringing alarm, also over the lock screen. The sound comes from the alarm
 * notification (AlarmNotifier); the three buttons do the same as the notification's buttons.
 */
public class AlarmActivity extends Activity {
    private static WeakReference<AlarmActivity> showing = new WeakReference<>(null);
    private String alarmId = "";

    static void closeIfShowing(String id) {
        AlarmActivity a = showing.get();
        if (a != null && id != null && id.equals(a.alarmId)) {
            a.runOnUiThread(a::finish);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) km.requestDismissKeyguard(this, null);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        bind(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        bind(intent);
    }

    @Override
    protected void onDestroy() {
        if (showing.get() == this) showing = new WeakReference<>(null);
        super.onDestroy();
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private Button button(String text, int bg, int fg) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(fg);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(bg);
        shape.setCornerRadius(dp(28));
        b.setBackground(shape);
        b.setMinHeight(dp(56));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(12);
        b.setLayoutParams(lp);
        return b;
    }

    private void bind(Intent intent) {
        final JSONObject alarm;
        try {
            alarm = new JSONObject(intent.getStringExtra(AlarmNotifier.EXTRA_ALARM_JSON));
        } catch (Exception e) {
            finish();
            return;
        }
        final int notifId = intent.getIntExtra(AlarmNotifier.EXTRA_NOTIFICATION_ID, 0);
        alarmId = alarm.optString("id");
        showing = new WeakReference<>(this);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(28), dp(72), dp(28), dp(40));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#1E1240"), Color.parseColor("#140927")});
        root.setBackground(bg);

        TextView bell = new TextView(this);
        bell.setText("🔔");
        bell.setTextSize(TypedValue.COMPLEX_UNIT_SP, 56);
        bell.setGravity(Gravity.CENTER);
        root.addView(bell);

        TextView time = new TextView(this);
        time.setText(DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(alarm.optLong("at", System.currentTimeMillis()))));
        time.setTextColor(Color.parseColor("#FCD34D"));
        time.setTextSize(TypedValue.COMPLEX_UNIT_SP, 52);
        time.setTypeface(Typeface.DEFAULT_BOLD);
        time.setGravity(Gravity.CENTER);
        time.setPadding(0, dp(16), 0, 0);
        root.addView(time);

        TextView title = new TextView(this);
        title.setText(alarm.optString("title", AlarmStore.label(this, "alarmTitle", "Planner alarm")));
        title.setTextColor(Color.WHITE);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, dp(16), 0, 0);
        root.addView(title);

        String bodyText = alarm.optString("body", "");
        if (!bodyText.isEmpty()) {
            TextView body = new TextView(this);
            body.setText(bodyText);
            body.setTextColor(Color.parseColor("#CBD5E1"));
            body.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            body.setGravity(Gravity.CENTER);
            body.setPadding(0, dp(8), 0, 0);
            root.addView(body);
        }

        View spacer = new View(this);
        root.addView(spacer, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        Button done = button(AlarmStore.label(this, "done", "Done"), Color.parseColor("#F59E0B"), Color.parseColor("#140927"));
        Button snooze = button(AlarmStore.label(this, "snooze", "Snooze 5 min"), Color.parseColor("#2E2357"), Color.WHITE);
        Button stop = button(AlarmStore.label(this, "stop", "Stop"), Color.parseColor("#2E2357"), Color.parseColor("#FCA5A5"));
        done.setOnClickListener(v -> send(AlarmNotifier.ACTION_DONE, alarm, notifId));
        snooze.setOnClickListener(v -> send(AlarmNotifier.ACTION_SNOOZE, alarm, notifId));
        stop.setOnClickListener(v -> send(AlarmNotifier.ACTION_STOP, alarm, notifId));
        root.addView(done);
        root.addView(snooze);
        root.addView(stop);

        if (Build.VERSION.SDK_INT >= 35) {
            // The window reaches under the system bars: keep the buttons above them.
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(dp(28) + bars.left, dp(72) + bars.top, dp(28) + bars.right, dp(40) + bars.bottom);
                return insets;
            });
        }
        setContentView(root);
    }

    private void send(String action, JSONObject alarm, int notifId) {
        Intent i = new Intent(this, AlarmReceiver.class);
        i.setAction(action);
        i.putExtra(AlarmNotifier.EXTRA_ALARM_JSON, alarm.toString());
        i.putExtra(AlarmNotifier.EXTRA_NOTIFICATION_ID, notifId);
        sendBroadcast(i);
        finish();
    }
}
