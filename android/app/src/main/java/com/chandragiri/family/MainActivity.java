package com.chandragiri.family;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

/**
 * MainActivity configured to wake & display over the lock screen and pass
 * `incomingCall=true` extras directly into the web app immediately on launch.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        enableLockScreenWake();
        super.onCreate(savedInstanceState);
        handleIncomingCallIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        enableLockScreenWake();
        handleIncomingCallIntent(intent);
    }

    private void enableLockScreenWake() {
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
    }

    private void handleIncomingCallIntent(Intent intent) {
        if (intent == null) return;
        if (intent.getBooleanExtra("celebrationAlert", false)) {
            String personName = intent.getStringExtra("personName");
            String eventType = intent.getStringExtra("eventType");
            String photoUrl = intent.getStringExtra("photoUrl");
            String wish = intent.getStringExtra("teluguWish");
            String cardUrl = "https://chandragirifamily.vercel.app/cards.html?mode=app"
                    + "&celebration=1"
                    + "&name=" + Uri.encode(personName != null ? personName : "")
                    + "&type=" + Uri.encode(eventType != null ? eventType : "birthday")
                    + "&photo=" + Uri.encode(photoUrl != null ? photoUrl : "")
                    + "&wish=" + Uri.encode(wish != null ? wish : "")
                    + "&autoplay=true";
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(cardUrl));
            }
            return;
        }
        if (!intent.getBooleanExtra("incomingCall", false)) return;
        CallFirebaseMessagingService.stopRingAndVibrate(this);
        String roomId = intent.getStringExtra("roomId");
        String callId = intent.getStringExtra("callId");
        String callType = intent.getStringExtra("callType");
        String callerName = intent.getStringExtra("callerName");
        String callerPhoto = intent.getStringExtra("callerPhoto");

        String url = "https://chandragirifamily.vercel.app/chat.html?mode=app"
                + "&incomingCall=true"
                + "&roomId=" + Uri.encode(roomId != null ? roomId : "everyone")
                + "&callId=" + Uri.encode(callId != null ? callId : "")
                + "&callType=" + Uri.encode(callType != null ? callType : "video")
                + "&callerName=" + Uri.encode(callerName != null ? callerName : "Family Member")
                + "&callerPhoto=" + Uri.encode(callerPhoto != null ? callerPhoto : "");

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(url));
        }
    }
}
