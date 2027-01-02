package com.chandragiri.family;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;

/**
 * Native Android FCM handler for:
 *   1. Closed-app / lock-screen wake-up calling (`type = "INCOMING_CALL"`)
 *   2. Rich Midnight Telugu Celebration alerts with BigPicture photo (`type = "CELEBRATION_ALERT"`)
 */
public class CallFirebaseMessagingService extends FirebaseMessagingService {

    private static final String CHANNEL_ID = "cf_incoming_calls_high_v2";
    private static final String CELEB_CHANNEL_ID = "celebrations_channel";
    private static final int CALL_NOTIF_ID = 9001;
    private static final int CELEB_NOTIF_ID = 9101;
    public static Ringtone activeRingtone;
    public static Vibrator activeVibrator;

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        if (data != null && "CELEBRATION_ALERT".equals(data.get("type"))) {
            showRichCelebrationNotification(data);
            return;
        }
        if (data == null || !"INCOMING_CALL".equals(data.get("type"))) {
            super.onMessageReceived(remoteMessage);
            return;
        }

        String roomId = data.get("roomId") != null ? data.get("roomId") : "everyone";
        String callType = "video".equals(data.get("callType")) ? "video" : "voice";
        String callId = data.get("callId") != null ? data.get("callId") : ("c_" + System.currentTimeMillis());
        String callerName = data.get("callerName") != null ? data.get("callerName") : "Family Member";
        String callerPhoto = data.get("callerPhoto") != null ? data.get("callerPhoto") : "";

        // 1. Acquire WakeLock (30s timeout) to turn on screen immediately over lock screen
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            @SuppressWarnings("deprecation")
            PowerManager.WakeLock wakeLock = pm.newWakeLock(
                    PowerManager.FULL_WAKE_LOCK
                            | PowerManager.ACQUIRE_CAUSES_WAKEUP
                            | PowerManager.ON_AFTER_RELEASE,
                    "chandragiri:call_wakeup"
            );
            wakeLock.acquire(30_000L);
        }

        // 2. Start looping default ringtone & continuous vibration immediately
        startRingAndVibrate(this);

        // 3. Build high-importance notification channel (IMPORTANCE_HIGH + Bypass DND + Public)
        createCallChannel();

        Intent fullScreenIntent = new Intent(this, MainActivity.class);
        fullScreenIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        fullScreenIntent.putExtra("incomingCall", true);
        fullScreenIntent.putExtra("roomId", roomId);
        fullScreenIntent.putExtra("callId", callId);
        fullScreenIntent.putExtra("callType", callType);
        fullScreenIntent.putExtra("callerName", callerName);
        fullScreenIntent.putExtra("callerPhoto", callerPhoto);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent fullScreenPI = PendingIntent.getActivity(this, 0, fullScreenIntent, piFlags);

        String kindLabel = "video".equals(callType) ? "Video" : "Voice";
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.sym_call_incoming)
                .setContentTitle("Incoming Family " + kindLabel + " Call")
                .setContentText(callerName + " is calling you…")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(true)
                .setFullScreenIntent(fullScreenPI, true)
                .setContentIntent(fullScreenPI);

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            Notification notif = builder.build();
            notif.flags |= Notification.FLAG_INSISTENT;
            nm.notify(CALL_NOTIF_ID, notif);
        }

        // 4. Directly launch MainActivity immediately over the lock screen
        try {
            startActivity(fullScreenIntent);
        } catch (Exception ignored) {}
    }

    private Bitmap fetchBitmap(String imageUrl) {
        if (imageUrl == null || imageUrl.isEmpty() || !imageUrl.startsWith("http")) return null;
        HttpURLConnection conn = null;
        try {
            URL url = new URL(imageUrl);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(8000);
            conn.setDoInput(true);
            conn.connect();
            try (InputStream is = conn.getInputStream()) {
                return BitmapFactory.decodeStream(is);
            }
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void showRichCelebrationNotification(Map<String, String> data) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CELEB_CHANNEL_ID,
                    "Family Celebrations & Birthdays",
                    NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("12:00 AM IST birthday, anniversary & festival alerts with photos");
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }

        String title = data.get("teluguTitle") != null ? data.get("teluguTitle") : "🎉 చంద్రగిరి కుటుంబ శుభాకాంక్షలు!";
        String wish = data.get("teluguWish") != null ? data.get("teluguWish") : "శుభాకాంక్షలు! కార్డ్ చూడటానికి ట్యాప్ చేయండి.";
        String photoUrl = data.get("photoUrl") != null ? data.get("photoUrl") : "";
        String personName = data.get("personName") != null ? data.get("personName") : "Family";
        String eventType = data.get("eventType") != null ? data.get("eventType") : "birthday";

        Intent tapIntent = new Intent(this, MainActivity.class);
        tapIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        tapIntent.putExtra("celebrationAlert", true);
        tapIntent.putExtra("personName", personName);
        tapIntent.putExtra("eventType", eventType);
        tapIntent.putExtra("photoUrl", photoUrl);
        tapIntent.putExtra("teluguWish", wish);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent tapPI = PendingIntent.getActivity(this, 101, tapIntent, piFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CELEB_CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_menu_gallery)
                .setContentTitle(title)
                .setContentText(wish)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setContentIntent(tapPI);

        Bitmap photo = fetchBitmap(photoUrl);
        if (photo != null) {
            builder.setLargeIcon(photo)
                    .setStyle(new NotificationCompat.BigPictureStyle()
                            .bigPicture(photo)
                            .bigLargeIcon((Bitmap) null)
                            .setBigContentTitle(title)
                            .setSummaryText(wish));
        } else {
            builder.setStyle(new NotificationCompat.BigTextStyle()
                    .setBigContentTitle(title)
                    .bigText(wish));
        }

        nm.notify(CELEB_NOTIF_ID, builder.build());
    }

    public static void startRingAndVibrate(Context ctx) {
        stopRingAndVibrate(ctx);
        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            activeRingtone = RingtoneManager.getRingtone(ctx, uri);
            if (activeRingtone != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    activeRingtone.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build());
                }
                activeRingtone.play();
            }
        } catch (Exception ignored) {}

        try {
            activeVibrator = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (activeVibrator != null && activeVibrator.hasVibrator()) {
                long[] pattern = new long[]{0, 450, 250, 450};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    activeVibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    activeVibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}
    }

    public static void stopRingAndVibrate(Context ctx) {
        if (activeRingtone != null) {
            try { activeRingtone.stop(); } catch (Exception ignored) {}
            activeRingtone = null;
        }
        if (activeVibrator != null) {
            try { activeVibrator.cancel(); } catch (Exception ignored) {}
            activeVibrator = null;
        }
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(CALL_NOTIF_ID);
    }

    private void createCallChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Chandragiri Family Incoming Calls",
                NotificationManager.IMPORTANCE_HIGH
        );
        ch.setDescription("High-priority lock-screen ringing for family voice & video calls");
        ch.setBypassDnd(true);
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }
}
