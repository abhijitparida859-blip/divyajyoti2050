package in.divyajyoti.panchang;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Handler;
import android.os.Looper;

/**
 * The phone's own alarm sound, for an alarm that rings while the Planner is open. A web page can
 * only play on the media volume. When that is low, or goes to earphones / Bluetooth, the user's
 * tune would not be heard, so the phone's alarm sound (alarm volume, phone speaker) rings instead.
 */
final class AlarmTone {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final Runnable STOP = AlarmTone::stop;
    private static MediaPlayer player;

    private AlarmTone() {}

    static boolean mediaMayBeUnheard(Context ctx) {
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return false;
        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        if (am.getStreamVolume(AudioManager.STREAM_MUSIC) * 3 < max) return true;
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (d.getType()) {
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case 22: // TYPE_USB_HEADSET (API 26)
                case 26: // TYPE_BLE_HEADSET (API 31)
                    return true;
                default:
                    break;
            }
        }
        return false;
    }

    /** True when the phone's alarm sound is ringing now (the page then keeps its own tune quiet). */
    static synchronized boolean startIfNeeded(Context ctx) {
        stop();
        if (!mediaMayBeUnheard(ctx)) return false;
        MediaPlayer p = new MediaPlayer();
        try {
            p.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            p.setDataSource(ctx.getApplicationContext(), AlarmNotifier.alarmSound());
            p.setLooping(true);
            p.prepare();
            p.start();
            player = p;
            MAIN.postDelayed(STOP, AlarmNotifier.RING_MS);
            return true;
        } catch (Exception e) {
            p.release();
            return false;
        }
    }

    static synchronized void stop() {
        MAIN.removeCallbacks(STOP);
        if (player == null) return;
        try {
            player.stop();
        } catch (IllegalStateException ignored) {}
        player.release();
        player = null;
    }
}
