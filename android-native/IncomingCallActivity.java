package com.chandragiri.family;

import android.app.Activity;
import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Native Android Lock-Screen Incoming Call Activity.
 * Plays system ringtone (RingtoneManager.TYPE_RINGTONE) + vibrates until Accept or Decline
 * (or 15-second auto-timeout). Tapping Accept wakes Capacitor MainActivity straight into the live call!
 */
public class IncomingCallActivity extends Activity {

    private Ringtone ringtone;
    private Vibrator vibrator;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeoutTask = this::silenceAndClose;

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
                    | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                    | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }

        String callerName = getIntent().getStringExtra("callerName");
        if (callerName == null || callerName.isEmpty()) callerName = "Family Member";
        String callType = getIntent().getStringExtra("callType");
        boolean isVideo = "video".equals(callType);
        String targetUrl = getIntent().getStringExtra("url");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(0xFF0B2E37);
        root.setPadding(64, 120, 64, 120);

        TextView badge = new TextView(this);
        badge.setText(isVideo ? "INCOMING FAMILY VIDEO CALL" : "INCOMING FAMILY VOICE CALL");
        badge.setTextColor(0xFFFDE68A);
        badge.setTextSize(14f);
        badge.setGravity(Gravity.CENTER);

        TextView name = new TextView(this);
        name.setText(callerName);
        name.setTextColor(0xFFFFFFFF);
        name.setTextSize(28f);
        name.setGravity(Gravity.CENTER);
        name.setPadding(0, 32, 0, 80);

        LinearLayout btns = new LinearLayout(this);
        btns.setOrientation(LinearLayout.HORIZONTAL);
        btns.setGravity(Gravity.CENTER);

        Button decline = new Button(this);
        decline.setText("Decline");
        decline.setTextColor(0xFFFFFFFF);
        decline.setBackgroundColor(0xFFDC2626);
        decline.setOnClickListener(v -> silenceAndClose());

        Button accept = new Button(this);
        accept.setText(isVideo ? "Accept Video" : "Accept");
        accept.setTextColor(0xFFFFFFFF);
        accept.setBackgroundColor(0xFF16A34A);
        accept.setOnClickListener(v -> {
            stopAlerts();
            Intent open = new Intent(this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if (targetUrl != null) open.setData(Uri.parse(targetUrl));
            startActivity(open);
            finish();
        });

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 150, 1f);
        lp.setMargins(24, 0, 24, 0);
        btns.addView(decline, lp);
        btns.addView(accept, lp);

        root.addView(badge);
        root.addView(name);
        root.addView(btns);
        setContentView(root);

        startAlerts();
        handler.postDelayed(timeoutTask, 15_000L);
    }

    private void startAlerts() {
        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            ringtone = RingtoneManager.getRingtone(this, uri);
            if (ringtone != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ringtone.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build());
                }
                ringtone.play();
            }
        } catch (Exception ignored) {}

        try {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null && vibrator.hasVibrator()) {
                long[] pattern = new long[]{0, 450, 250, 450};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    vibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}
    }

    private void stopAlerts() {
        handler.removeCallbacks(timeoutTask);
        if (ringtone != null) {
            try { ringtone.stop(); } catch (Exception ignored) {}
            ringtone = null;
        }
        if (vibrator != null) {
            try { vibrator.cancel(); } catch (Exception ignored) {}
        }
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(9001);
    }

    private void silenceAndClose() {
        stopAlerts();
        finish();
    }

    @Override
    protected void onDestroy() {
        stopAlerts();
        super.onDestroy();
    }
}
