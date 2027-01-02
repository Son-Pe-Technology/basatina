package es.pedrito.controlarga;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Map;

/**
 * 🌊 Avisos de crecida de TODOS los ríos desde el servidor de casa (21 dic. 2026, APK 6.7 / código 47).
 *
 * El servidor (raspberry/rios/rios_avisos.py) mira cada 10 minutos todas las estaciones de los ríos de la app con los
 * umbrales oficiales de la Confederación y manda un aviso push por río al tema «rio_<río>» (arga, irati, ega, aragon,
 * ebro, bidasoa). Cada móvil se apunta solo a los ríos que marca en Ajustes (de serie, el Arga). Igual que la lluvia:
 * no mandamos nada del móvil a ningún sitio, Firebase reparte el aviso a quien esté apuntado.
 *
 * Mientras el servidor vigila (rios_avisos.json de hace menos de 30 minutos), el aviso antiguo del Arga en Burlada que
 * calcula el propio móvil (RiverJob.check) se calla, para no repetir. Si el servidor se cae, vuelve a avisar él.
 */
public class RiosPush {
    static final String[] RIOS = {"arga", "irati", "ega", "aragon", "ebro", "bidasoa"};

    /** Los ríos marcados en Ajustes. Si nunca se ha elegido, el Arga (como hasta ahora). */
    static JSONArray elegidos(Context c) {
        try {
            String s = c.getSharedPreferences("rio", Context.MODE_PRIVATE).getString("rios", null);
            if (s != null) return new JSONArray(s);
        } catch (Exception ignored) {}
        return new JSONArray().put("arga");
    }

    static boolean marcado(Context c, String rio) {
        JSONArray a = elegidos(c);
        for (int i = 0; i < a.length(); i++) if (rio.equals(a.optString(i))) return true;
        return false;
    }

    /** Apunta el móvil a los temas de sus ríos y lo da de baja de los demás. Con los avisos del río apagados, de ninguno. */
    static void aplicar(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences("rio", Context.MODE_PRIVATE);
            boolean on = RiverJob.cfg(c).optBoolean("on", false);
            StringBuilder firma = new StringBuilder(on ? "1" : "0");
            for (String r : RIOS) if (on && marcado(c, r)) firma.append(',').append(r);
            // no hace falta repetirlo si nada ha cambiado (salvo una vez a la semana, por si Firebase lo perdió)
            if (firma.toString().equals(sp.getString("riosTemas", "")) && sp.getLong("riosTemasT", 0) > System.currentTimeMillis() - 7 * 86400000L) return;
            FirebaseMessaging fm = FirebaseMessaging.getInstance();
            for (String r : RIOS) {
                if (on && marcado(c, r)) fm.subscribeToTopic("rio_" + r);
                else fm.unsubscribeFromTopic("rio_" + r);
            }
            sp.edit().putString("riosTemas", firma.toString()).putLong("riosTemasT", System.currentTimeMillis()).apply();
        } catch (Exception ignored) {}
    }

    /** Llega un aviso de un río desde el servidor */
    static void recibe(Context c, Map<String, String> d) {
        String rio = d.containsKey("rio") ? d.get("rio") : "";
        boolean prueba = "1".equals(d.get("prueba"));
        // si el usuario lo quitó en Ajustes pero aún no se había dado de baja del tema, no se enseña
        if (!RiverJob.cfg(c).optBoolean("on", false) || !marcado(c, rio)) return;
        String t = d.containsKey("titulo") ? d.get("titulo") : "Aviso del río";
        String x = d.containsKey("texto") ? d.get("texto") : "";
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        RiverJob.canales(c);
        Intent i = new Intent(c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("pushTab", d.containsKey("tab") ? d.get("tab") : "caudal");
        // un aviso por río: el nuevo sustituye al anterior del mismo río en vez de amontonarse
        int n = 0;
        for (int k = 0; k < RIOS.length; k++) if (RIOS[k].equals(rio)) n = k;
        int id = 800 + n;
        PendingIntent pi = PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, RiverJob.CHANNEL) : new android.app.Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat_river).setContentTitle(t).setContentText(x)
                .setStyle(new android.app.Notification.BigTextStyle().bigText(x))
                .setContentIntent(pi).setAutoCancel(true);
        try { nm.notify(id, b.build()); } catch (SecurityException ignored) {}
        if (!prueba) c.getSharedPreferences("rio", Context.MODE_PRIVATE).edit().putLong("riosPushT", System.currentTimeMillis()).apply();
    }

    /** ¿El servidor de casa está vigilando el Arga por este móvil? (apuntado al Arga y rios_avisos.json reciente) */
    static boolean servidorVigilaArga(Context c) {
        try {
            if (!marcado(c, "arga")) return false;
            String base = c.getSharedPreferences("web_copia", Context.MODE_PRIVATE).getString("rutas_casa", "").trim().replaceAll("/+$", "");
            if (!base.startsWith("https://")) return false;
            JSONObject j = new JSONObject(RiverJob.get(base + "/radar/rios_avisos.json"));
            JSONObject est = j.optJSONObject("est");
            return System.currentTimeMillis() / 1000 - j.optLong("gen", 0) < 30 * 60 && est != null && est.has("A313");
        } catch (Exception e) { return false; }
    }
}
