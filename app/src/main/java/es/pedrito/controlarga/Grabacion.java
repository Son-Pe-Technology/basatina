package es.pedrito.controlarga;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;

/**
 * ⏺️ Grabar una salida con la PANTALLA APAGADA (APK 6.4 / código 44, 7 dic. 2026).
 *
 * Antes, «Mis salidas» grababa desde la pantalla (navigator.geolocation): al apagar el móvil, Android dormía
 * la pantalla de la app y se perdían los puntos. Ahora graba este servicio «en primer plano» (sale una
 * notificación fija mientras graba, que Android exige y que sirve para saber que está grabando). Solo arranca
 * cuando la persona pulsa «Grabar» con la app abierta: no hace falta el permiso de ubicación «todo el tiempo».
 *
 * Guarda los puntos en el archivo salida_activa.txt («lat,lon,hora en ms» por línea), con el mismo filtro que
 * tenía la pantalla: precisión de 35 m o mejor y 6 m o más desde el punto anterior. La pantalla los va leyendo
 * con AndroidNet.grabaPuntos(desde) y, al terminar, AndroidNet.grabaPara() y grabaBorra().
 */
public class Grabacion extends Service implements LocationListener {
    static final String CH = "grabacion_salida", ARCHIVO = "salida_activa.txt";
    static volatile boolean activa = false;
    private LocationManager lm;
    private double uLa = 999, uLo = 999;

    static File archivo(Context c) { return new File(c.getFilesDir(), ARCHIVO); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Grabando una salida", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Aviso fijo mientras BasatiNA graba una salida con el GPS");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent abre = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 44, abre, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        Notification n = b.setSmallIcon(R.drawable.ic_stat_river)
                .setContentTitle("⏺️ Grabando tu salida")
                .setContentText("BasatiNA sigue grabando aunque apagues la pantalla. Toca para abrir.")
                .setContentIntent(pi).setOngoing(true).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(44, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(44, n);
        } catch (Exception e) {   // sin permiso de ubicación, Android no deja: se para sin romper nada
            stopSelf(); return START_NOT_STICKY;
        }
        if (!activa) {
            activa = true;
            leeUltimo();
            lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            try {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 3, this, Looper.getMainLooper());
            } catch (SecurityException | IllegalArgumentException e) { activa = false; stopSelf(); }
        }
        return START_STICKY;   // si Android lo cierra por falta de memoria, lo vuelve a abrir y sigue grabando
    }

    /** Para seguir el filtro de 6 m tras volver a arrancar (el archivo ya puede tener puntos) */
    private void leeUltimo() {
        try (BufferedReader r = new BufferedReader(new FileReader(archivo(this)))) {
            String l, u = null;
            while ((l = r.readLine()) != null) if (l.trim().length() > 0) u = l;
            if (u != null) { String[] p = u.split(","); uLa = Double.parseDouble(p[0]); uLo = Double.parseDouble(p[1]); }
        } catch (Exception ignored) {}
    }

    @Override public void onLocationChanged(Location l) {
        if (l.hasAccuracy() && l.getAccuracy() > 35) return;
        if (uLa < 900) {
            float[] d = new float[1];
            Location.distanceBetween(uLa, uLo, l.getLatitude(), l.getLongitude(), d);
            if (d[0] < 6) return;
        }
        uLa = l.getLatitude(); uLo = l.getLongitude();
        try (FileWriter w = new FileWriter(archivo(this), true)) {
            w.write(String.format(java.util.Locale.US, "%.6f,%.6f,%d\n", uLa, uLo, System.currentTimeMillis()));
        } catch (Exception ignored) {}
    }

    @Override public void onDestroy() {
        activa = false;
        try { if (lm != null) lm.removeUpdates(this); } catch (Exception ignored) {}
        super.onDestroy();
    }

    // en Android antiguos hacen falta estas tres (en los nuevos ya vienen vacías)
    @Override public void onStatusChanged(String p, int s, android.os.Bundle e) {}
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
}
