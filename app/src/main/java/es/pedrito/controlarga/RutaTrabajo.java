package es.pedrito.controlarga;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * 🚗 MI RUTA AL TRABAJO (8 dic. 2026, lo pidió Pedro) · la parte de Android de web/ruta-trabajo.js
 *
 * La web guarda la ruta y la alarma en AndroidNet.setPref("rutaTrabajo", json) (preferencias «web_copia»):
 *   {on, modo, casa:{n,pt}, trabajo:{n,pt}, pts:[[lat,lon]…], dias:[1..7] (1 = lunes), ida:"07:30", vuelta:"17:30" o "", tranquilo}
 *
 * 1. programa(): pone una alarma de Android 10 minutos antes de la próxima salida (ida o vuelta).
 *    Es una alarma «inexacta pero que despierta al móvil» (setAndAllowWhileIdle): no necesita el permiso
 *    especial de alarmas exactas, que Google Play solo deja a las apps de despertador. Puede llegar unos
 *    minutos tarde si el móvil está muy dormido; por eso se avisa 10 minutos antes.
 * 2. onReceive(): a esa hora mira las incidencias del Gobierno de Navarra que caen a menos de 250 m de la ruta
 *    y avisa: «⚠️ 2 incidencias en tu ruta al trabajo…» o, si se ha pedido, «✅ Ruta despejada». Luego programa la siguiente.
 * 3. vigila(): lo llama RiverJob cada ~15 min. Durante la hora siguiente a cada salida, avisa solo de las incidencias NUEVAS.
 */
public class RutaTrabajo extends BroadcastReceiver {
    static final String INC = "https://administracionelectronica.navarra.es/IncCarreteras/api/incidents";
    static final String CH = "aviso_ruta_trabajo";
    static final double RADIO = 250;
    static final int REQ = 4301, NOTIF = 4310;

    static JSONObject cfg(Context c) {
        try {
            String v = c.getSharedPreferences("web_copia", Context.MODE_PRIVATE).getString("rutaTrabajo", "");
            JSONObject o = new JSONObject(v.isEmpty() ? "{}" : v);
            JSONArray p = o.optJSONArray("pts");
            return (o.optBoolean("on") && p != null && p.length() >= 2) ? o : null;
        } catch (Exception e) { return null; }
    }

    /* ---------- 1 · la alarma ---------- */
    static void programa(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = PendingIntent.getBroadcast(c, REQ, new Intent(c, RutaTrabajo.class),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            am.cancel(pi);
            JSONObject o = cfg(c);
            if (o == null) return;
            long t = proxima(o, System.currentTimeMillis());
            if (t <= 0) return;
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
            else am.set(AlarmManager.RTC_WAKEUP, t, pi);
        } catch (Exception ignored) {}
    }

    /** Próximo aviso (10 min antes de la ida o de la vuelta), en milisegundos; 0 si no hay */
    static long proxima(JSONObject o, long ahora) {
        long best = 0;
        for (int d = 0; d <= 7; d++) {
            for (String h : salidas(o)) {
                Calendar k = Calendar.getInstance();
                k.setTimeInMillis(ahora);
                k.add(Calendar.DAY_OF_YEAR, d);
                if (!esDia(o, k)) continue;
                int[] hm = hm(h);
                k.set(Calendar.HOUR_OF_DAY, hm[0]); k.set(Calendar.MINUTE, hm[1]); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
                long t = k.getTimeInMillis() - 10 * 60000L;
                if (t > ahora + 30000 && (best == 0 || t < best)) best = t;
            }
        }
        return best;
    }
    static String[] salidas(JSONObject o) {
        String a = o.optString("ida", ""), b = o.optString("vuelta", "");
        if (!a.matches("\\d{1,2}:\\d\\d")) a = "";
        if (!b.matches("\\d{1,2}:\\d\\d")) b = "";
        if (a.isEmpty() && b.isEmpty()) return new String[0];
        if (a.isEmpty()) return new String[]{b};
        if (b.isEmpty()) return new String[]{a};
        return new String[]{a, b};
    }
    static int[] hm(String h) { String[] p = h.split(":"); return new int[]{Integer.parseInt(p[0]), Integer.parseInt(p[1])}; }
    /** ¿Ese día de la semana está elegido? (1 = lunes … 7 = domingo) */
    static boolean esDia(JSONObject o, Calendar k) {
        int dw = k.get(Calendar.DAY_OF_WEEK);           // domingo = 1 … sábado = 7
        int d = dw == Calendar.SUNDAY ? 7 : dw - 1;
        JSONArray D = o.optJSONArray("dias");
        if (D == null) return d <= 5;
        for (int i = 0; i < D.length(); i++) if (D.optInt(i) == d) return true;
        return false;
    }
    /** ¿Estamos en el rato de vigilar (de 10 min antes a 60 min después de una salida de hoy)? Devuelve «ida», «vuelta» o null */
    static String enViaje(JSONObject o, long ahora) {
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(ahora);
        if (!esDia(o, k)) return null;
        int min = k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE);
        String ida = o.optString("ida", ""), vu = o.optString("vuelta", "");
        for (String h : salidas(o)) {
            int[] x = hm(h);
            int s = x[0] * 60 + x[1];
            if (min >= s - 10 && min <= s + 60) return h.equals(vu) && !h.equals(ida) ? "vuelta" : "ida";
        }
        return null;
    }

    @Override
    public void onReceive(final Context c, Intent i) {
        final PendingResult pr = goAsync();
        new Thread(() -> {
            try {
                JSONObject o = cfg(c);
                if (o != null) {
                    String cual = enViaje(o, System.currentTimeMillis() + 10 * 60000L);
                    comprueba(c, o, cual == null ? "ida" : cual, true);
                }
            } catch (Exception ignored) {}
            programa(c);
            pr.finish();
        }).start();
    }

    /** Lo llama RiverJob cada ~15 minutos: durante el viaje, solo lo nuevo */
    static void vigila(Context c) {
        try {
            JSONObject o = cfg(c);
            if (o == null) return;
            // por si Android ha borrado la alarma (reinicio, actualización, ahorro de batería)
            programa(c);
            String cual = enViaje(o, System.currentTimeMillis());
            if (cual != null) comprueba(c, o, cual, false);
        } catch (Exception ignored) {}
    }

    /* ---------- 2 · las incidencias de la ruta ---------- */
    static void comprueba(Context c, JSONObject o, String cual, boolean resumen) throws Exception {
        JSONArray P = o.getJSONArray("pts");
        double[][] R = new double[P.length()][];
        for (int i = 0; i < P.length(); i++) { JSONArray p = P.getJSONArray(i); R[i] = new double[]{p.getDouble(0), p.getDouble(1)}; }
        JSONArray L = new JSONObject(RiverJob.get(INC + "?t=" + System.currentTimeMillis())).getJSONArray("incidencia");
        SharedPreferences sp = c.getSharedPreferences("rio", Context.MODE_PRIVATE);
        String hoy = new java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US).format(new java.util.Date()) + cual;
        String visto = sp.getString("rtVisto", "");
        if (!visto.startsWith(hoy + "|")) visto = hoy + "|,";   // lo visto se olvida en cada viaje
        StringBuilder txt = new StringBuilder();
        StringBuilder ids = new StringBuilder(visto);
        int n = 0, nuevas = 0;
        for (int i = 0; i < L.length(); i++) {
            JSONObject x = L.getJSONObject(i);
            if (!x.optBoolean("publicable", true)) continue;
            double e = x.optDouble("geo_x", x.optDouble("utm_x", Double.NaN)), no = x.optDouble("geo_y", x.optDouble("utm_y", Double.NaN));
            if (Double.isNaN(e) || Double.isNaN(no)) continue;
            double[] ll = utm2ll(e, no);
            if (aRuta(ll, R) > RADIO) continue;
            n++;
            String id = x.optString("id_incidencia");
            boolean nueva = !visto.contains("," + id + ",");
            if (nueva) { nuevas++; ids.append(id).append(","); }
            if (!resumen && !nueva) continue;
            String tit = x.optString("titulo").trim();
            if (tit.isEmpty()) tit = x.optString("tipo");
            String af = x.optString("afeccion").trim();
            if (txt.length() > 0) txt.append("\n");
            txt.append("• ").append(x.optString("cod_carretera_actual")).append(": ").append(tit).append(af.isEmpty() ? "" : " (" + af + ")");
        }
        sp.edit().putString("rtVisto", ids.toString()).apply();
        String a = "vuelta".equals(cual) ? "a casa" : "al trabajo";
        String bici = "bici".equals(o.optString("modo")) ? "🚲" : "🚗";
        if (resumen) {
            if (n > 0) aviso(c, "⚠️ " + (n == 1 ? "1 incidencia" : n + " incidencias") + " en tu ruta " + a, txt.toString());
            else if (o.optBoolean("tranquilo", true)) aviso(c, bici + " Ruta " + a + " despejada", "Ninguna incidencia en tu camino ahora mismo. ¡Buen viaje!");
        } else if (nuevas > 0) {
            aviso(c, "🚧 " + (nuevas == 1 ? "Nueva incidencia" : nuevas + " incidencias nuevas") + " en tu ruta " + a, txt.toString());
        }
    }

    static void aviso(Context c, String titulo, String texto) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        RiverJob.canal(c, CH, "Ruta al trabajo", "Incidencias en tu ruta al trabajo, antes de salir", NotificationManager.IMPORTANCE_HIGH, R.raw.aviso);
        Intent it = new Intent(c, MainActivity.class).putExtra("pushTab", "rutatrabajo").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, NOTIF, it, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CH) : new android.app.Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat_river).setContentTitle(titulo).setContentText(texto)
                .setStyle(new android.app.Notification.BigTextStyle().bigText(texto))
                .setContentIntent(pi).setAutoCancel(true);
        try { nm.notify(NOTIF, b.build()); } catch (SecurityException ignored) {}
    }

    /* ---------- cuentas ---------- */
    /** Distancia en metros de un punto a la ruta (a cada tramo, no solo a los puntos) */
    static double aRuta(double[] pt, double[][] R) {
        double ky = 110540, kx = 111320 * Math.cos(Math.toRadians(pt[0])), best = 1e9;
        for (int i = 1; i < R.length; i++) {
            double ax = (R[i - 1][1] - pt[1]) * kx, ay = (R[i - 1][0] - pt[0]) * ky, bx = (R[i][1] - pt[1]) * kx, by = (R[i][0] - pt[0]) * ky;
            double dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l > 0 ? -(ax * dx + ay * dy) / l : 0;
            t = Math.max(0, Math.min(1, t));
            best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
        }
        return best;
    }
    /** UTM huso 30 (ETRS89), como vienen las incidencias → latitud y longitud */
    static double[] utm2ll(double E, double N) {
        double a = 6378137, f = 1 / 298.257222101, k0 = .9996, e2 = f * (2 - f), ep = e2 / (1 - e2), x = E - 5e5, M = N / k0;
        double mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * Math.pow(e2, 3) / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
        double p = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) + (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu);
        double C = ep * Math.pow(Math.cos(p), 2), T = Math.pow(Math.tan(p), 2), Nn = a / Math.sqrt(1 - e2 * Math.pow(Math.sin(p), 2));
        double Rr = a * (1 - e2) / Math.pow(1 - e2 * Math.pow(Math.sin(p), 2), 1.5), D = x / (Nn * k0);
        double lat = p - (Nn * Math.tan(p) / Rr) * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * Math.pow(D, 4) / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * ep - 3 * C * C) * Math.pow(D, 6) / 720);
        double lon = (D - (1 + 2 * T + C) * Math.pow(D, 3) / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * Math.pow(D, 5) / 120) / Math.cos(p);
        return new double[]{Math.toDegrees(lat), -3 + Math.toDegrees(lon)};
    }
}
