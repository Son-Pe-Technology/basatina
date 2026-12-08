package es.pedrito.controlarga;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * 6 dic. 2026: cuando se actualiza BasatiNA (o se reinicia el móvil) Android avisa aquí y se vuelven a programar
 * la comprobación del río y los avisos y los temas de push, sin esperar a que el usuario abra la app.
 */
public class Arranque extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        try { RiverJob.schedule(c); } catch (Exception ignored) {}
        try { PushService.aplicar(c); } catch (Exception ignored) {}
        try { RutaTrabajo.programa(c); } catch (Exception ignored) {}   // 🚗 la alarma de la ruta al trabajo
    }
}
