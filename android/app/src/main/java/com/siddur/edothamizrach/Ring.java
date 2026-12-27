package com.siddur.edothamizrach;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Rings the reminders. The siddur hands over a list for more than a year ahead; only the next one is set in the phone's clock, and each sets the one after it. */
public class Ring extends BroadcastReceiver {
    static final long LATE = 5 * 3600_000L; // a phone that was off: older than this is not worth ringing

    static SharedPreferences box(Context c) { return c.getSharedPreferences("ring", Context.MODE_PRIVATE); }

    static void save(Context c, String list) throws Exception {
        new JSONArray(list); // must be readable
        box(c).edit().putString("list", list).apply();
        next(c);
    }

    /** shows what has come due since the last time, and sets the clock for the next */
    static synchronized void next(Context c) {
        try {
            JSONArray l = new JSONArray(box(c).getString("list", "[]"));
            long now = System.currentTimeMillis(), done = Math.min(box(c).getLong("done", now), now), at = 0;
            for (int i = 0; i < l.length(); i++) {
                JSONObject o = l.getJSONObject(i);
                long t = o.getLong("t");
                if (t <= now) { if (t > done && now - t < LATE) show(c, o.getString("id"), o.getString("a"), o.getString("b"), o.getString("go")); }
                else if (at == 0 || t < at) at = t;
            }
            box(c).edit().putLong("done", now).apply();
            AlarmManager m = c.getSystemService(AlarmManager.class);
            PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Ring.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (at == 0) { m.cancel(p); return; }
            if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        } catch (Exception e) { android.util.Log.e("Ring", "list", e); }
    }

    static void show(Context c, String id, String title, String body, String go) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("times", c.getString(R.string.channel), NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            n.createNotificationChannel(ch);
            b = new Notification.Builder(c, "times");
        } else b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        Intent open = new Intent(c, MainActivity.class).putExtra("go", go).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        b.setSmallIcon(R.drawable.menorah).setColor(0xFF8F1F30).setContentTitle(title).setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true).setShowWhen(true)
            .setContentIntent(PendingIntent.getActivity(c, id.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        n.notify(id.hashCode(), b.build());
    }

    @Override public void onReceive(Context c, Intent i) { next(c); }
}
