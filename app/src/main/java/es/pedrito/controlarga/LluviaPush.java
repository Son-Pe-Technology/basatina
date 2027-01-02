package es.pedrito.controlarga;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.service.notification.StatusBarNotification;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;
import java.util.Map;

/**
 * 🌧️⏱️ «Llueve en X minutos» desde el servidor de casa (17 dic. 2026, APK 6.5 / código 45).
 *
 * El servidor (raspberry/radar/lluvia_llega.py) mira el radar cada 5 minutos, calcula hacia dónde se mueve la lluvia
 * y a qué hora llega a cada celda de 0,1° × 0,1° de Navarra, y manda un aviso push de prioridad alta al tema de esa celda
 * («lluvia_<fila>_<columna>»). Un push de prioridad alta despierta el móvil aunque esté en reposo o con la batería
 * restringida: por eso llega a tiempo, al contrario que la tarea de cada 15 minutos (RiverJob.checkLluvia), que ahora
 * solo trabaja si el servidor no responde.
 *
 * Privacidad: el móvil se apunta solo al tema de SU celda (la de donde se abrió la app por última vez, o el pueblo de
 * El tiempo). No mandamos la ubicación a ningún sitio y no guardamos ningún identificador del móvil.
 *
 * El aviso trae la HORA de llegada; aquí se corrige unos minutos según en qué parte de la celda está el móvil (con la
 * velocidad y la dirección de la lluvia) y se pinta con cuenta atrás en directo (cronómetro de Android). Solo suena una
 * vez por episodio (o si va a más); el resto de mensajes actualizan el mismo aviso en silencio.
 */
public class LluviaPush {
    static final double LAT0 = 41.9, LON0 = -2.6, PASO = 0.1;   // = lluvia_llega.py
    static final int FILAS = 15, COLS = 20, ID = 610;
    static final String[] RUMBO = {"norte", "nordeste", "este", "sudeste", "sur", "sudoeste", "oeste", "noroeste"};

    /** Tema de la celda de una posición, o null si queda fuera de la zona vigilada */
    static String tema(double la, double lo) {
        int i = (int) Math.floor((la - LAT0) / PASO), j = (int) Math.floor((lo - LON0) / PASO);
        return (i >= 0 && i < FILAS && j >= 0 && j < COLS) ? "lluvia_" + i + "_" + j : null;
    }

    /** Apunta el móvil al tema de su celda (y lo da de baja del anterior). Se llama al guardar los ajustes de avisos. */
    static void aplicar(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences("rio", Context.MODE_PRIVATE);
            String antes = sp.getString("llTema", ""), ahora = null;
            JSONObject l = RiverJob.cfg(c).optJSONObject("lluvia");
            if (l != null && l.optBoolean("on", false) && l.optBoolean("radar", true)) {
                JSONArray pos = l.optJSONArray("pos");
                if (pos != null && pos.length() >= 2) ahora = tema(pos.optDouble(0), pos.optDouble(1));
            }
            if (ahora == null) ahora = "";
            if (ahora.equals(antes) && sp.getLong("llTemaT", 0) > System.currentTimeMillis() - 7 * 86400000L) return;
            FirebaseMessaging fm = FirebaseMessaging.getInstance();
            if (!antes.isEmpty() && !antes.equals(ahora)) fm.unsubscribeFromTopic(antes);
            if (!ahora.isEmpty()) fm.subscribeToTopic(ahora);
            sp.edit().putString("llTema", ahora).putLong("llTemaT", System.currentTimeMillis()).apply();
        } catch (Exception ignored) {}
    }

    /** ¿Está el móvil apuntado al servidor? (lo mira RiverJob para no repetir el aviso con la tarea antigua) */
    static boolean apuntado(Context c) {
        return !c.getSharedPreferences("rio", Context.MODE_PRIVATE).getString("llTema", "").isEmpty();
    }

    /** ⏳ «Durará entre 20 y 40 min; lo fuerte, unos 10 min.» (18 dic. 2026). Lo calcula el servidor HP
     *  (lluvia_llega.py, duracion()): d1–d2 es el margen en minutos (d2 = 999: más de 3 horas) y df los minutos de
     *  lluvia fuerte. Si el aviso no lo trae (servidor viejo o lluvia casi quieta), no se dice nada. */
    static String duracion(Map<String, String> d, boolean yaLlueve) {
        int d1 = (int) num(d, "d1", -1), d2 = (int) num(d, "d2", -1), df = (int) num(d, "df", 0);
        if (d1 <= 0 || d2 <= 0) return "";
        StringBuilder t = new StringBuilder();
        if (d2 >= 999) t.append(yaLlueve ? "Para rato: seguirá más de 3 horas" : "Para rato: durará más de 3 horas");
        else t.append(yaLlueve ? "Seguirá entre " : "Durará entre ").append(d2 < 60 ? d1 + " y " + d2 + " min" : tiempo(d1) + " y " + tiempo(d2));
        if (df >= 5) t.append("; lo fuerte, unos ").append(tiempo(df));
        return t.append(". ").toString();
    }

    static String tiempo(int m) {
        if (m < 60) return m + " min";
        return (m / 60) + " h" + (m % 60 > 0 ? " " + (m % 60) + " min" : "");
    }

    static double num(Map<String, String> d, String k, double def) {
        try { return Double.parseDouble(d.get(k)); } catch (Exception e) { return def; }
    }

    /** Llega un aviso del servidor: decide si se enseña, si suena o si solo se actualiza */
    static void recibe(Context c, Map<String, String> d) {
        JSONObject l = RiverJob.cfg(c).optJSONObject("lluvia");
        if (l == null || !l.optBoolean("on", false)) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        SharedPreferences sp = c.getSharedPreferences("rio", Context.MODE_PRIVATE);
        String tipo = d.containsKey("tipo") ? d.get("tipo") : "llega";
        boolean prueba = "1".equals(d.get("prueba"));
        if ("fin".equals(tipo)) {                       // la lluvia que se esperaba se ha deshecho: se quita sin ruido
            nm.cancel(ID);
            sp.edit().putLong("llEpi", 0).putInt("llEpiN", 0).apply();
            return;
        }
        long now = System.currentTimeMillis();
        long ll = (long) (num(d, "ll", now / 1000.0) * 1000);
        int n = (int) num(d, "n", 1);
        boolean nieve = "1".equals(d.get("nv"));
        JSONArray pos = l.optJSONArray("pos");
        String sitio = pos != null ? pos.optString(2, "tu zona") : "tu zona";

        // 📍 corregir la hora según en qué parte de la celda está el móvil (la lluvia avanza a velocidad v)
        double ve = num(d, "ve", 0), vn = num(d, "vn", 0), v = Math.hypot(ve, vn);   // km por minuto
        if (pos != null && pos.length() >= 2 && v > 0.05 && !"empieza".equals(tipo)) {
            double la0 = num(d, "la", pos.optDouble(0)), lo0 = num(d, "lo", pos.optDouble(1));
            double de = (pos.optDouble(1) - lo0) * 111.32 * Math.cos(Math.toRadians(la0)), dn = (pos.optDouble(0) - la0) * 111.32;
            double s = Math.max(-8, Math.min(8, (de * ve + dn * vn) / v));   // km «río abajo» del centro de la celda
            ll += (long) (s / v * 60000);
        }
        double eta = (ll - now) / 60000.0;

        // ajustes de cada usuario
        int ant = l.optInt("ant", 30), min = l.optInt("min", 1);
        if (n < min) return;
        if ("llega".equals(tipo) && eta > ant) return;      // aún falta más de lo que ha pedido: ya llegará otro aviso
        JSONArray sil = l.optJSONArray("sil");
        if (sil != null && sil.length() == 2 && !prueba) {
            int h = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY), a = sil.optInt(0), b = sil.optInt(1);
            if (a != b && (a < b ? (h >= a && h < b) : (h >= a || h < b))) return;
        }

        // ¿es el mismo episodio que ya se avisó? (entonces solo se actualiza, sin sonar, salvo que vaya a más)
        long epi = sp.getLong("llEpi", 0);
        int epiN = sp.getInt("llEpiN", 0);
        boolean mismo = epi > 0 && Math.abs(ll - epi) < 45 * 60000L && now < epi + 60 * 60000L;
        boolean activo = false;
        if (Build.VERSION.SDK_INT >= 23) try {
            for (StatusBarNotification sb : nm.getActiveNotifications()) if (sb.getId() == ID) { activo = true; break; }
        } catch (Exception ignored) {}
        boolean suena = !mismo || n > epiN || prueba;
        if (mismo && !activo && !suena) return;              // el usuario ya lo quitó: no se insiste
        sp.edit().putLong("llEpi", ll).putInt("llEpiN", Math.max(n, mismo ? epiN : 0)).apply();

        // textos
        Locale ES = Locale.forLanguageTag("es-ES");
        String[] nom = nieve ? new String[]{"", "Nieve débil", "Nieve moderada", "Nieve fuerte", "Nieve muy fuerte"}
                             : new String[]{"", "Lluvia débil", "Lluvia moderada", "Lluvia fuerte", "Lluvia muy fuerte"};
        String[] ico = nieve ? new String[]{"", "🌨️", "🌨️", "❄️", "❄️"} : new String[]{"", "🌦️", "🌧️", "🌧️", "⛈️"};
        n = Math.max(1, Math.min(4, n));
        String hora = String.format(ES, "%1$tH:%1$tM", new java.util.Date(ll));
        int mins = (int) Math.round(eta);
        String tit;
        if ("empieza".equals(tipo) || mins < 1) tit = ico[n] + " " + (nieve ? "Empieza a nevar" : "Empieza a llover") + " en " + sitio;
        else if ("masfuerte".equals(tipo)) tit = ico[n] + " " + nom[n] + " a las " + hora + " (en unos " + mins + " min)";
        else tit = ico[n] + " " + nom[n] + " en unos " + mins + " min · " + hora;
        if (prueba) tit = "[Prueba] " + tit;
        int rb = (int) num(d, "rb", -1), kmh = (int) num(d, "kmh", 0);
        StringBuilder tx = new StringBuilder();
        if ("masfuerte".equals(tipo)) tx.append("Ya llueve en ").append(sitio).append(" y va a ir a más. ");
        else if (!"empieza".equals(tipo) && mins >= 1) tx.append("En ").append(sitio).append(". ");
        if (kmh >= 5 && rb >= 0 && rb < 8) tx.append("Viene del ").append(RUMBO[rb]).append(" a unos ").append(kmh).append(" km/h. ");
        else if ("empieza".equals(tipo)) tx.append("Se ha formado encima, sin venir de otro sitio. ");
        tx.append(duracion(d, !"llega".equals(tipo) || mins < 1));
        tx.append("Radar en directo (RainViewer) · previsión de BasatiNA.");

        // aviso
        RiverJob.canales(c);
        String ch = (n >= 3 && !nieve) ? RiverJob.CH_TORMENTA : RiverJob.CH_LLUVIA_S;
        int raw = (n >= 3 && !nieve) ? R.raw.tormenta : R.raw.lluvia;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(ch) == null) {
            NotificationChannel nc = new NotificationChannel(ch, n >= 3 && !nieve ? "Aviso de lluvia fuerte" : "Aviso de lluvia", NotificationManager.IMPORTANCE_HIGH);
            nc.setDescription(n >= 3 && !nieve ? "Lluvia fuerte o muy fuerte en la zona que eliges (suena a tormenta)" : "Cuando va a llover en la zona que eliges (suena a lluvia)");
            nc.setSound(android.net.Uri.parse("android.resource://" + c.getPackageName() + "/" + raw), new android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            nm.createNotificationChannel(nc);
        }
        Intent i = new Intent(c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("pushTab", "radar");
        PendingIntent pi = PendingIntent.getActivity(c, ID, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, ch) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat_river).setContentTitle(tit).setContentText(tx)
                .setStyle(new Notification.BigTextStyle().bigText(tx))
                .setContentIntent(pi).setAutoCancel(true)
                .setOnlyAlertOnce(!suena)
                .setCategory(Notification.CATEGORY_EVENT);
        if (mins >= 1) {                                   // ⏱️ cuenta atrás en directo hasta que llegue
            b.setWhen(ll).setShowWhen(true).setUsesChronometer(true);
            if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true);
        }
        if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter((long) (Math.max(0, eta) + 25) * 60000L);   // se quita solo
        if (suena && Build.VERSION.SDK_INT < 26) b.setSound(android.net.Uri.parse("android.resource://" + c.getPackageName() + "/" + raw));
        try { nm.notify(ID, b.build()); } catch (SecurityException ignored) {}
    }
}
