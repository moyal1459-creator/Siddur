package com.siddur.edothamizrach;

import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Runs only on a Sunday morning, from four until the phone is first opened: Android tells about the opening only to an app that is running. */
public class Watch extends Service {
    static volatile boolean on;
    private final BroadcastReceiver ear = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { if (Intent.ACTION_USER_PRESENT.equals(i.getAction()) || open(c)) Ring.opened(c); }
    };

    /** the screen is lit and not locked */
    static boolean open(Context c) { return c.getSystemService(PowerManager.class).isInteractive() && !c.getSystemService(KeyguardManager.class).isKeyguardLocked(); }

    static void start(Context c) {
        if (on) return;
        try {
            Intent i = new Intent(c, Watch.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) { android.util.Log.w("Ring", "watch", e); } // the clock looks again by itself
    }

    static void stop(Context c) { if (on) c.stopService(new Intent(c, Watch.class)); }

    @Override public void onCreate() {
        super.onCreate();
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("watch", getString(R.string.quiet), NotificationManager.IMPORTANCE_MIN);
            ch.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(ch);
            b = new Notification.Builder(this, "watch");
        } else b = new Notification.Builder(this).setPriority(Notification.PRIORITY_MIN);
        Notification n = b.setSmallIcon(R.drawable.menorah).setColor(0xFF8F1F30).setContentTitle(getString(R.string.watching)).setShowWhen(false)
            .setContentIntent(PendingIntent.getActivity(this, 7, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(7, n);
        on = true;
        IntentFilter f = new IntentFilter(Intent.ACTION_USER_PRESENT);
        f.addAction(Intent.ACTION_SCREEN_ON);
        registerReceiver(ear, f); // both come only from the system
    }

    @Override public int onStartCommand(Intent i, int flags, int id) { Ring.next(this); return START_STICKY; }
    @Override public void onDestroy() { on = false; unregisterReceiver(ear); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
