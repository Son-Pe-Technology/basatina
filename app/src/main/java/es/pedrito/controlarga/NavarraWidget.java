package es.pedrito.controlarga;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * 📰 Widget grande «BasatiNA · Navarra hoy» (8 dic. 2026, lo pidió Pedro).
 * Pensado para ponerlo en la pantalla de la izquierda del móvil (en vez de Samsung Free / Google Discover):
 * el tiempo de tu zona ahora, el río Arga y los últimos titulares. Al tocar cada parte se abre esa pantalla de la app.
 *
 * Los datos los baja RiverJob cada 15 minutos (refresca), los guarda en las preferencias «rio» (claves nw*)
 * y aquí solo se pintan (updateAll). La zona es la que el usuario eligió para los avisos del tiempo o de la lluvia;
 * si no eligió ninguna, Pamplona.
 */
public class NavarraWidget extends AppWidgetProvider {

    static final String RAW = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/";
    static final int[] TIT = {R.id.nwN1, R.id.nwN2, R.id.nwN3, R.id.nwN4, R.id.nwN5};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RiverJob.schedule(c);
        RiverJob.runNow(c);
        updateAll(c);
    }

    /** ¿Hay algún widget grande puesto? (para no bajar nada si no lo usa nadie) */
    static boolean puesto(Context c) {
        try {
            int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, NavarraWidget.class));
            return ids != null && ids.length > 0;
        } catch (Exception e) { return false; }
    }

    /** La zona elegida en los avisos (tiempo o lluvia); si no hay, Pamplona */
    static double[] zona(Context c, String[] nombre) {
        JSONObject cf = RiverJob.cfg(c);
        for (String k : new String[]{"tiempo", "lluvia"}) {
            JSONObject o = cf.optJSONObject(k);
            JSONArray p = o != null ? o.optJSONArray("pos") : null;
            if (p != null && p.length() >= 2) {
                nombre[0] = p.optString(2, "Tu zona");
                return new double[]{p.optDouble(0), p.optDouble(1)};
            }
        }
        nombre[0] = "Pamplona";
        return new double[]{42.8125, -1.6432};
    }

    /** Lo llama RiverJob cada 15 minutos, en su propio hilo */
    static void refresca(Context c) {
        if (!puesto(c)) return;
        SharedPreferences.Editor e = c.getSharedPreferences("rio", Context.MODE_PRIVATE).edit();
        String[] nom = new String[1];
        double[] z = zona(c, nom);
        e.putString("nwSitio", nom[0]);
        // 1 · el tiempo de ahora y de hoy (Open-Meteo)
        try {
            JSONObject o = new JSONObject(RiverJob.get(String.format(Locale.US,
                "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,weather_code,is_day"
                + "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%%2FMadrid&forecast_days=1", z[0], z[1])));
            JSONObject cu = o.getJSONObject("current"), d = o.getJSONObject("daily");
            e.putFloat("nwT", (float) cu.getDouble("temperature_2m"));
            e.putInt("nwW", cu.optInt("weather_code", -1));
            e.putInt("nwDia", cu.optInt("is_day", 1));
            e.putFloat("nwMax", (float) d.getJSONArray("temperature_2m_max").optDouble(0));
            e.putFloat("nwMin", (float) d.getJSONArray("temperature_2m_min").optDouble(0));
            e.putInt("nwLl", d.getJSONArray("precipitation_probability_max").optInt(0, -1));
            e.putLong("nwTt", System.currentTimeMillis());
        } catch (Exception ignored) {}
        // 2 · titulares: primero los de BasatiNA (sin sucesos, que van sin nombres solo dentro de la app), luego los de los medios
        try {
            List<String> L = new ArrayList<>();
            try {
                JSONArray a = new JSONObject(RiverJob.get(RAW + "noticias/ia_publicadas.json")).optJSONArray("items");
                for (int i = 0; a != null && i < a.length() && L.size() < 3; i++) {
                    JSONObject x = a.getJSONObject(i);
                    if ("Sucesos".equals(x.optString("cat"))) continue;
                    String t = x.optString("titulo", "").trim();
                    if (!t.isEmpty()) L.add(t);
                }
            } catch (Exception ignored) {}
            try {
                JSONArray a = new JSONObject(RiverJob.get(RAW + "noticias/noticias.json")).optJSONArray("items");
                for (int i = 0; a != null && i < a.length() && L.size() < TIT.length; i++) {
                    JSONObject x = a.getJSONObject(i);
                    String t = x.optString("t", "").trim(), cat = x.optString("c");
                    if (t.isEmpty() || "Sucesos".equals(cat) || pareceSuceso(t) || L.contains(t)) continue;
                    L.add(t);
                }
            } catch (Exception ignored) {}
            if (!L.isEmpty()) e.putString("nwTit", new JSONArray(L).toString());
        } catch (Exception ignored) {}
        e.apply();
        updateAll(c);
    }

    /** Los titulares de sucesos de los medios pueden llevar nombres: fuera (igual que en la app) */
    static boolean pareceSuceso(String t) {
        return t.toLowerCase(Locale.ROOT).matches(".*\\b(detenid|detenci|arrest|herid|atropell|muer|muri|fallec|cad[aá]ver|agres|robo|robad|apu[ñn]al|tiroteo|disparo|juzgad|condena).*");
    }

    /** El nombre del tiempo según el código WMO de Open-Meteo */
    static String cielo(int w, boolean dia) {
        if (w < 0) return "";
        if (w == 0) return dia ? "Despejado" : "Noche despejada";
        if (w <= 2) return "Algunas nubes";
        if (w == 3) return "Nublado";
        if (w == 45 || w == 48) return "Niebla";
        if (w >= 51 && w <= 57) return "Llovizna";
        if (w >= 61 && w <= 67) return "Lluvia";
        if (w >= 71 && w <= 77) return "Nieve";
        if (w >= 80 && w <= 82) return "Chubascos";
        if (w == 85 || w == 86) return "Chubascos de nieve";
        if (w >= 95) return "Tormenta";
        return "";
    }

    static PendingIntent abre(Context c, String tab, int req) {
        Intent i = new Intent(c, MainActivity.class);
        i.putExtra("pushTab", tab);   // MainActivity ya sabe abrir una pantalla así (lo usan los avisos push)
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 100 + req, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, NavarraWidget.class));
        if (ids == null || ids.length == 0) return;
        SharedPreferences sp = c.getSharedPreferences("rio", Context.MODE_PRIVATE);
        Locale es = Locale.forLanguageTag("es-ES");
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_navarra);

        // cabecera
        v.setTextViewText(R.id.nwSitio, sp.getString("nwSitio", "Pamplona"));
        long tt = sp.getLong("nwTt", 0);
        v.setTextViewText(R.id.nwHora, tt == 0 ? "" : new SimpleDateFormat("HH:mm", es).format(new Date(tt)));

        // tiempo
        float t = sp.getFloat("nwT", Float.NaN);
        v.setTextViewText(R.id.nwTemp, Float.isNaN(t) ? "—" : String.format(es, "%.0f°", t));
        v.setTextViewText(R.id.nwCielo, cielo(sp.getInt("nwW", -1), sp.getInt("nwDia", 1) == 1));
        float mx = sp.getFloat("nwMax", Float.NaN), mn = sp.getFloat("nwMin", Float.NaN);
        int ll = sp.getInt("nwLl", -1);
        String det = (Float.isNaN(mx) ? "" : String.format(es, "Máx %.0f°  ·  Mín %.0f°", mx, mn))
                   + (ll >= 0 ? String.format(es, "\nLluvia hoy: %d %%", ll) : "");
        v.setTextViewText(R.id.nwDet, det.isEmpty() ? "Cargando el tiempo…" : det);

        // río Arga (lo baja RiverJob para el widget pequeño)
        float q = sp.getFloat("q", -1);
        float ama = 150, roj = 300;
        try {
            JSONObject a = new JSONObject(sp.getString("alerts", "{}"));
            ama = (float) a.optDouble("qAma", 150); roj = (float) a.optDouble("qRoj", 300);
        } catch (Exception ignored) {}
        v.setTextViewText(R.id.nwRio, q < 0 ? "Arga en Burlada: sin datos aún"
            : String.format(es, q < 10 ? "Arga en Burlada: %.1f m³/s" : "Arga en Burlada: %.0f m³/s", q));
        v.setTextColor(R.id.nwRioDot, q >= roj ? 0xFFE5484D : q >= ama ? 0xFFF5B400 : 0xFF2FA866);

        // titulares
        JSONArray tit;
        try { tit = new JSONArray(sp.getString("nwTit", "[]")); } catch (Exception ex) { tit = new JSONArray(); }
        for (int i = 0; i < TIT.length; i++) {
            String s = tit.optString(i, "");
            v.setTextViewText(TIT[i], s.isEmpty() ? (i == 0 ? "Cargando las noticias…" : "") : "•  " + s);
            v.setOnClickPendingIntent(TIT[i], abre(c, "noticias", 10 + i));
        }

        // al tocar: cada parte abre su pantalla
        v.setOnClickPendingIntent(R.id.nwCab, abre(c, "mtiempo", 1));
        v.setOnClickPendingIntent(R.id.nwTiempo, abre(c, "tiempo", 2));
        v.setOnClickPendingIntent(R.id.nwRioFila, abre(c, "caudal", 3));
        v.setOnClickPendingIntent(R.id.nwNotCab, abre(c, "noticias", 4));
        for (int id : ids) m.updateAppWidget(id, v);
    }
}
