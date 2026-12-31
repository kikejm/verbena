package es.verbena.juego;

import java.util.Calendar;

/** Cuándo toca recordar el reto del día. Solo cuentas, sin nada de Android, para poder probarlo en un ordenador. */
final class Turno {
    static final int NADA = 0, MANANA = 1, NOCHE = 2;
    /** Hora de cada aviso, en la del móvil. El reto cambia a medianoche. */
    static final int H_MANANA = 10, H_NOCHE = 21;
    /** Días sin abrir el juego tras los que se deja de insistir. */
    static final int PACIENCIA = 7;

    private Turno() {
    }

    /** Día en la forma del juego, AAAA-MM-DD, con «mas» días de diferencia. */
    static String dia(long t, int mas) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        c.add(Calendar.DAY_OF_MONTH, mas);
        return String.format(java.util.Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    /** El próximo aviso después de «t»: a las 10 o a las 21. */
    static long siguiente(long t) {
        for (int d = 0; ; d++)
            for (int h : new int[]{H_MANANA, H_NOCHE}) {
                Calendar c = Calendar.getInstance();
                c.setTimeInMillis(t);
                c.add(Calendar.DAY_OF_MONTH, d);
                c.set(Calendar.HOUR_OF_DAY, h);
                c.set(Calendar.MINUTE, 0);
                c.set(Calendar.SECOND, 0);
                c.set(Calendar.MILLISECOND, 0);
                if (c.getTimeInMillis() > t) return c.getTimeInMillis();
            }
    }

    /**
     * Qué aviso corresponde al sonar en «t». La alarma puede llegar tarde (móvil apagado o en reposo): si ya se ha pasado su rato, nada.
     * jugado: último día con el reto hecho. abierto: última vez que se abrió el juego.
     */
    static int toca(long t, String jugado, long abierto) {
        if (dia(t, 0).equals(jugado) || dia(abierto, PACIENCIA).compareTo(dia(t, 0)) < 0) return NADA;
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        int h = c.get(Calendar.HOUR_OF_DAY);
        return h >= H_NOCHE ? NOCHE : h >= H_MANANA && h < 14 ? MANANA : NADA;
    }

    /** La racha sigue viva y se pierde esta medianoche. */
    static boolean enJuego(long t, String jugado, int racha) {
        return racha > 0 && dia(t, -1).equals(jugado);
    }
}
