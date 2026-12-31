package es.verbena.juego;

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

/** Recuerda el reto del día: por la mañana, que ya está; por la noche, que se acaba. Funciona sin internet y con el juego cerrado. */
public class Reto extends BroadcastReceiver {
    static final int TAREA = 42;
    private static final String CANAL = "reto", SUENA = "es.verbena.juego.RETO";

    private static SharedPreferences datos(Context c) {
        return c.getSharedPreferences("reto", 0);
    }

    /** Apagado hasta que la persona dice que sí en el juego. */
    static boolean quiere(Context c) {
        return datos(c).getBoolean("recordar", false);
    }

    private static PendingIntent alarma(Context c) {
        return PendingIntent.getBroadcast(c, TAREA, new Intent(c, Reto.class).setAction(SUENA), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Pone la próxima alarma o la quita. No es exacta: así no hace falta un permiso más, y Android la agrupa para gastar menos. */
    static void programa(Context c) {
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (a == null) return;
        if (quiere(c) && Aviso.permitido(c)) a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Turno.siguiente(System.currentTimeMillis()), alarma(c));
        else a.cancel(alarma(c));
    }

    static void retira(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (m != null) m.cancel(TAREA);
    }

    /** Se ha abierto el juego: el aviso ya no hace falta. */
    static void abierto(Context c) {
        datos(c).edit().putLong("abierto", System.currentTimeMillis()).apply();
        retira(c);
    }

    /** Suena la alarma, o Android avisa de que el móvil ha arrancado, la app se ha actualizado o ha cambiado la hora. */
    @Override
    public void onReceive(Context c, Intent i) {
        if (SUENA.equals(i.getAction()) && !Aviso.delante && quiere(c) && Aviso.permitido(c)) ensena(c, System.currentTimeMillis());
        programa(c);
    }

    /** Los textos los deja el juego en su idioma (Juego.Puente.retoDatos). */
    @SuppressWarnings("deprecation")
    static void ensena(Context c, long t) {
        SharedPreferences p = datos(c);
        String jugado = p.getString("jugado", "");
        int q = Turno.toca(t, jugado, p.getLong("abierto", 0));
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (q == Turno.NADA || m == null) return;
        String k = q == Turno.MANANA ? "manana" : Turno.enJuego(t, jugado, p.getInt("racha", 0)) ? "racha" : "noche", titulo = p.getString("t_" + k, ""), texto = p.getString("x_" + k, "");
        if (titulo.isEmpty()) return;
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            m.createNotificationChannel(new NotificationChannel(CANAL, p.getString("canal", "Reto del día"), NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(c, CANAL);
        } else b = new Notification.Builder(c);
        Intent i = new Intent(c, Juego.class).putExtra("reto", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        b.setSmallIcon(R.drawable.ic_aviso).setColor(0xFFE8486C).setContentTitle(titulo).setContentText(texto).setStyle(new Notification.BigTextStyle().bigText(texto)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, TAREA, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.notify(TAREA, b.build());
    }
}
