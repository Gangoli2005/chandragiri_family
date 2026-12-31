package com.chandragiri.family;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Intercepts High-Priority Data-Only FCM messages (`type = "INCOMING_CALL"`)
 * even when the Chandragiri Family APK is completely CLOSED or the screen is LOCKED.
 * Acquires a WakeLock and fires a Full-Screen Intent launching IncomingCallActivity over the lock screen!
 */
public class FamilyFirebaseMessagingService extends FirebaseMessagingService {

    private static final String CHANNEL_ID = "cf_incoming_calls_v1";
    private static final int CALL_NOTIF_ID = 9001;

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        if (data == null || !"INCOMING_CALL".equals(data.get("type"))) {
            super.onMessageReceived(message);
            return;
        }

        // Wake the screen cleanly for 20 seconds so the incoming call UI lights up immediately
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.PARTIAL_WAKE_LOCK
                            | PowerManager.ACQUIRE_CAUSES_WAKEUP
                            | PowerManager.ON_AFTER_RELEASE,
                    "chandragiri:incoming_call_wake"
            );
            wl.acquire(20_000L);
        }

        createCallChannel();

        Intent fullScreenIntent = new Intent(this, IncomingCallActivity.class);
        fullScreenIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        fullScreenIntent.putExtra("callType", data.get("callType"));
        fullScreenIntent.putExtra("roomId", data.get("roomId"));
        fullScreenIntent.putExtra("callId", data.get("callId"));
        fullScreenIntent.putExtra("callerName", data.get("callerName"));
        fullScreenIntent.putExtra("callerPhoto", data.get("callerPhoto"));
        fullScreenIntent.putExtra("url", data.get("url"));

        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent fullScreenPI = PendingIntent.getActivity(this, 0, fullScreenIntent, flags);

        String caller = data.get("callerName") != null ? data.get("callerName") : "Family Member";
        String kind = "video".equals(data.get("callType")) ? "Video" : "Voice";

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.sym_call_incoming)
                .setContentTitle("Incoming Family " + kind + " Call")
                .setContentText(caller + " is calling you…")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setOngoing(true)
                .setAutoCancel(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setFullScreenIntent(fullScreenPI, true)
                .setContentIntent(fullScreenPI);

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            Notification notif = builder.build();
            notif.flags |= Notification.FLAG_INSISTENT;
            nm.notify(CALL_NOTIF_ID, notif);
        }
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
        ch.setDescription("Full-screen WhatsApp-style ringing alerts for family voice & video calls");
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }
}
