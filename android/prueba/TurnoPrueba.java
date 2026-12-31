package es.verbena.juego;

import java.util.*;

/** Prueba cuándo sale el recordatorio del reto del día (Turno.java). */
public class TurnoPrueba {
    static int van;
    static void ok(String que, boolean b) { if (!b) throw new AssertionError(que); van++; }
    static long a(int mes, int dia, int h, int min) { Calendar c = new GregorianCalendar(2027, mes - 1, dia, h, min); return c.getTimeInMillis(); }

    public static void main(String[] x) {
        for (String z : new String[]{"Europe/Madrid", "Atlantic/Canary", "America/Mexico_City"}) {
            TimeZone.setDefault(TimeZone.getTimeZone(z)); long ab = a(1, 9, 20, 0);
            ok("de madrugada, a las 10", Turno.siguiente(a(1, 10, 2, 0)) == a(1, 10, 10, 0)); ok("tras el de la mañana, a las 21", Turno.siguiente(a(1, 10, 10, 0)) == a(1, 10, 21, 0)); ok("tras el de la noche, mañana", Turno.siguiente(a(1, 31, 21, 5)) == a(2, 1, 10, 0));
            ok("cambio de hora", Turno.siguiente(a(3, 27, 22, 0)) == a(3, 28, 10, 0));
            ok("mañana sin jugar", Turno.toca(a(1, 10, 10, 20), "2027-01-09", ab) == Turno.MANANA); ok("noche sin jugar", Turno.toca(a(1, 10, 21, 40), "2027-01-09", ab) == Turno.NOCHE);
            ok("jugado hoy, nada", Turno.toca(a(1, 10, 10, 0), "2027-01-10", ab) == 0 && Turno.toca(a(1, 10, 21, 0), "2027-01-10", ab) == 0);
            ok("la alarma llega pasada la medianoche o a media tarde", Turno.toca(a(1, 11, 0, 5), "2027-01-09", ab) == 0 && Turno.toca(a(1, 10, 17, 0), "2027-01-09", ab) == 0);
            ok("nunca ha jugado el reto", Turno.toca(a(1, 10, 10, 0), "", ab) == Turno.MANANA);
            ok("a los siete días sin abrirlo, el último", Turno.toca(a(1, 16, 21, 0), "", ab) == Turno.NOCHE && Turno.toca(a(1, 17, 10, 0), "", ab) == 0);
            ok("racha en juego", Turno.enJuego(a(1, 10, 21, 0), "2027-01-09", 4) && !Turno.enJuego(a(1, 10, 21, 0), "2027-01-08", 4) && !Turno.enJuego(a(1, 10, 21, 0), "2027-01-09", 0)); ok("racha con cambio de mes", Turno.enJuego(a(2, 1, 21, 0), "2027-01-31", 1));
        }
        System.out.println("PASA el recordatorio, " + van + " comprobaciones");
    }
}
