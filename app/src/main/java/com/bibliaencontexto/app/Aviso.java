package com.bibliaencontexto.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Recordatorio diario del plan de lectura. Todo queda en el celular. */
public class Aviso extends BroadcastReceiver {
    static final String LEER = "com.bibliaencontexto.app.LEER";
    private static final String CANAL = "lectura";

    static SharedPreferences datos(Context c) {
        return c.getSharedPreferences("aviso", Context.MODE_PRIVATE);
    }

    /** Guarda la hora y lo que toca leer. «hecho» es la fecha en que ya se leyó: ese día no se avisa. */
    static void guarda(Context c, int hora, int minuto, String texto, String ruta, String hecho) {
        datos(c).edit().putBoolean("si", true).putInt("h", hora).putInt("m", minuto)
                .putString("texto", texto).putString("ruta", ruta).putString("hecho", hecho).apply();
        programa(c);
    }

    static void quita(Context c) {
        datos(c).edit().putBoolean("si", false).apply();
        c.getSystemService(AlarmManager.class).cancel(alarma(c));
        c.getSystemService(NotificationManager.class).cancel(1);
    }

    private static PendingIntent alarma(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, Aviso.class).setAction(LEER),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Programa el próximo aviso: hoy si la hora no ha pasado, y si no, mañana. */
    static void programa(Context c) {
        SharedPreferences d = datos(c);
        if (!d.getBoolean("si", false)) return;
        Calendar k = Calendar.getInstance();
        k.set(Calendar.HOUR_OF_DAY, d.getInt("h", 8));
        k.set(Calendar.MINUTE, d.getInt("m", 0));
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        if (k.getTimeInMillis() <= System.currentTimeMillis()) k.add(Calendar.DAY_OF_MONTH, 1);
        c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), alarma(c));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        // Al encender el celular, actualizar la app o cambiar la hora solo hay que volver a programarlo.
        if (LEER.equals(i.getAction())) muestra(c);
        programa(c);
    }

    private static void muestra(Context c) {
        SharedPreferences d = datos(c);
        String hoy = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        if (!d.getBoolean("si", false) || hoy.equals(d.getString("hecho", ""))) return;
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel(CANAL, "Lectura diaria", NotificationManager.IMPORTANCE_DEFAULT));
        Intent abre = new Intent(c, MainActivity.class).putExtra("ruta", d.getString("ruta", "plan"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        n.notify(1, new Notification.Builder(c, CANAL)
                .setSmallIcon(R.drawable.aviso)
                .setColor(c.getColor(R.color.granate))
                .setContentTitle("Tu lectura de hoy")
                .setContentText(d.getString("texto", ""))
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, 2, abre, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .build());
    }
}
