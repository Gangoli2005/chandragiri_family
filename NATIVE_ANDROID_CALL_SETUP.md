# Native Android Wake-Up Calling Setup (Capacitor + FCM + Full-Screen Intent)

Because mobile browsers/PWAs cannot legally wake a **locked Android screen** or play through **`AudioManager.STREAM_RING`** when the browser is closed, WhatsApp-style full-screen lock-screen ringing requires wrapping this web app in a **Capacitor Android APK** with **Firebase Cloud Messaging (FCM)** high-priority data push (`android.priority = "high"`, `ttl = 0`).

Everything on the web/app side (Voice & Video calling, WebRTC audio/video, 15-second auto-timeout, Missed Call notifications, `/api/save-device-token`, and `/api/trigger-call` sending high-priority FCM HTTP v1 data-only messages + Web Push VAPID simultaneously) is **already live**.

### Ready-Made Native Android Files Included in This Repo
Copy these directly into your Capacitor Android Studio project (`android/app/src/main/`):
- `android-native/FamilyFirebaseMessagingService.java` → `java/com/chandragiri/family/`
- `android-native/IncomingCallActivity.java` → `java/com/chandragiri/family/`
- `android-native/AndroidManifest.snippet.xml` → merge permissions, `<service>`, and `<activity>` into `AndroidManifest.xml`

## Quick Steps to Build the Native APK (Android Studio)

1. **Create a Capacitor Wrapper (outside Vercel root):**
   ```bash
   npm init -y
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/push-notifications
   npx cap init "Chandragiri Family" "com.chandragiri.family" --web-dir .
   npx cap add android
   ```
   Point `capacitor.config.json` `server.url` to `https://chandragirifamily.vercel.app/?mode=app`.

2. **Add Firebase Cloud Messaging (FCM):**
   - Create a free Firebase project → add Android app `com.chandragiri.family` → download `google-services.json` into `android/app/`.
   - Add `FIREBASE_SERVICE_ACCOUNT_JSON` to Vercel Environment Variables for sending high-priority FCM data messages:
     ```json
     {
       "android": { "priority": "high", "ttl": "0s" },
       "data": { "type": "call", "callerName": "...", "roomUrl": "/chat.html?mode=app&answer=1" }
     }
     ```

3. **Android Permissions (`android/app/src/main/AndroidManifest.xml`):**
   ```xml
   <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />
   <uses-permission android:name="android.permission.WAKE_LOCK" />
   <uses-permission android:name="android.permission.VIBRATE" />
   <uses-permission android:name="android.permission.RECORD_AUDIO" />
   <uses-permission android:name="android.permission.CAMERA" />
   ```

4. **Native Full-Screen Incoming Call Service (`FirebaseMessagingService`):**
   - In `onMessageReceived(remoteMessage)`: when `data["type"] == "call"`, post a `NotificationCompat.Builder` notification on a high-importance channel using:
     - `.setCategory(NotificationCompat.CATEGORY_CALL)`
     - `.setFullScreenIntent(pendingIntent, true)`
     - `.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), AudioManager.STREAM_RING)`
     - `.setTimeoutAfter(15000)` (15-second auto-timeout matching the web call timer!)
     - Action buttons: **Accept** (launches `MainActivity` directly to `/chat.html?mode=app&answer=1` or `/call.html?mode=app&join=1`) and **Decline** (dismisses notification & posts decline signal).

5. **Build & Share APK:** Open `android/` in Android Studio → **Build → Build Bundle(s) / APK(s) → Build APK(s)** and install on family Android phones.
