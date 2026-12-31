package es.verbena.juego;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONObject;

/** Con la app cerrada, mira de vez en cuando si hay versión nueva y lo cuenta en una notificación, una sola vez por versión. */
public class Aviso extends JobService {
    static final int TAREA = 41;
    /** Cada tres horas; Android lo espacia si el juego se abre poco. */
    private static final long CADA = 3 * 3600000L;
    static final String CANAL = "novedades";
    /** La app está a la vista: ya avisa ella. */
    static volatile boolean delante;

    /** Quiere avisos (de serie, sí) y Android los deja pasar. */
    static boolean activo(Context c) {
        return c.getSharedPreferences("novedades", 0).getBoolean("avisar", true) && permitido(c);
    }

    static boolean permitido(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return m != null && m.areNotificationsEnabled();
    }

    /** Deja la tarea puesta o la quita, según lo que se haya elegido. */
    static void programa(Context c) {
        JobScheduler s = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (s == null) return;
        if (!activo(c)) s.cancel(TAREA);
        else if (s.getPendingJob(TAREA) == null) s.schedule(new JobInfo.Builder(TAREA, new ComponentName(c, Aviso.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(CADA).setPersisted(true).build());
    }

    /** Un solo canal para todos los avisos: también en los ajustes de Android es todo o nada. */
    @android.annotation.TargetApi(26)
    static void canal(Context c, NotificationManager m) {
        m.createNotificationChannel(new NotificationChannel(CANAL, c.getSharedPreferences("novedades", 0).getString("canal", "Notificaciones"), NotificationManager.IMPORTANCE_DEFAULT));
    }

    static void retira(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (m != null) m.cancel(TAREA);
    }

    @Override
    public boolean onStartJob(final JobParameters p) {
        if (delante || !activo(this)) return false;
        new Thread(new Runnable() {
            @Override
            public void run() {
                boolean otra = false;
                try {
                    JSONObject n = Novedades.asoma(Aviso.this);
                    if (n != null && !delante) ensena(Aviso.this, n);
                } catch (Exception e) {
                    otra = e instanceof java.io.IOException;
                }
                jobFinished(p, otra);
            }
        }, "aviso").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }

    /** Los textos los deja el juego en su idioma (Juego.Puente.textosAviso). */
    @SuppressWarnings("deprecation")
    static void ensena(Context c, JSONObject n) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (m == null || !m.areNotificationsEnabled()) return;
        SharedPreferences p = c.getSharedPreferences("novedades", 0);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            canal(c, m);
            b = new Notification.Builder(c, CANAL);
        } else b = new Notification.Builder(c);
        String texto = p.getString("texto", "Toca para actualizar."), notas = p.getBoolean("en_es", true) ? n.optString("notas", "") : "";
        Intent i = new Intent(c, Juego.class).putExtra("actualiza", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        b.setSmallIcon(R.drawable.ic_aviso).setColor(0xFFE8486C).setContentTitle(p.getString("titulo", "Hay una versión nueva")).setContentText(texto).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, TAREA, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (!notas.isEmpty()) b.setStyle(new Notification.BigTextStyle().bigText(notas + "\n" + texto));
        m.notify(TAREA, b.build());
        p.edit().putString("avisada", n.optString("clave")).apply();
    }
}
