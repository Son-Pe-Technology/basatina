package es.pedrito.controlarga;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import android.net.Uri;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * La app es una "ventana" (WebView) que muestra el simulador, que va guardado dentro de la app.
 * Además le da a la página una herramienta que una web normal no tiene: pedir datos a otras webs
 * (Open-Meteo, SAIH Ebro) directamente desde el móvil, con la conexión de casa.
 */
public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> fileCb;   // para elegir fotos desde la página (editor de pueblos)
    private static final int PICK = 41;
    private static final int GEO = 42;
    private static final int CAM = 43;
    private Uri camUri; private File camFile; private boolean camMulti, pickImg = true;
    private android.webkit.GeolocationPermissions.Callback geoCb;   // «Qué hay cerca de mí»
    private String geoOrigin;

    /** 📲 Si la app se abre desde un aviso push, apunta qué pantalla abrir (la web la pide con takePushTab) */
    private void guardaPushTab(Intent i) {
        try {
            String t = i != null ? i.getStringExtra("pushTab") : null;
            if (t != null && t.matches("[a-z0-9_-]{1,30}")) {
                getSharedPreferences("rio", MODE_PRIVATE).edit().putString("pushTab", t).apply();
                if (web != null) web.post(() -> web.evaluateJavascript("try{window.puAbrir&&puAbrir()}catch(e){}", null));
            }
        } catch (Exception ignored) {}
    }

    /* ---------- 🥾 «Compartir → BasatiNA» y «Abrir con BasatiNA» (2 ene. 2027) ----------
       Strava solo comparte un enlace: se saca el número de la actividad y la página abre su descarga en el navegador.
       Los GPX y TCX se leen aquí y se entregan a la página (comparte-ruta.js, crAbrir). */
    private volatile String compartido = "";
    private static final int MAX_RUTA = 25000000;

    private void guardaCompartido(final Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        final String a = i.getAction();
        final boolean manda = Intent.ACTION_SEND.equals(a);
        if (!manda && !Intent.ACTION_VIEW.equals(a)) return;
        Uri u0 = null; String t0 = null;
        try { u0 = manda ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : i.getData(); t0 = i.getStringExtra(Intent.EXTRA_TEXT); } catch (Exception ignored) {}
        final Uri u = u0; final String texto = t0;
        new Thread(() -> {
            JSONObject o = new JSONObject();
            try {
                if (u != null) leeRuta(u, o);
                else { String id = actividadStrava(texto); o.put("t", id == null ? "nada" : "strava"); if (id != null) o.put("id", id); }
            } catch (Exception e) { try { o.put("t", "error"); } catch (Exception ignored) {} }
            compartido = o.toString();
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript("try{window.crAbrir&&crAbrir()}catch(e){}", null); });
        }).start();
    }

    private void leeRuta(Uri u, JSONObject o) throws Exception {
        if (!"content".equals(u.getScheme())) { o.put("t", "error"); return; }   // nunca rutas internas del móvil
        String n = "";
        try (android.database.Cursor c = getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) n = c.getString(0);
        } catch (Exception ignored) {}
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (InputStream in = getContentResolver().openInputStream(u)) {
            byte[] b = new byte[65536]; int k;
            while ((k = in.read(b)) > 0) { out.write(b, 0, k); if (out.size() > MAX_RUTA) { o.put("t", "grande"); return; } }
        }
        o.put("t", "archivo"); o.put("n", n); o.put("x", out.toString("UTF-8"));
    }

    private static final java.util.regex.Pattern ACTIVIDAD = java.util.regex.Pattern.compile("strava\\.com/activities/(\\d{1,20})");

    /** Número de la actividad. null = no es de Strava; "" = es de Strava pero no se ha podido averiguar cuál */
    private static String actividadStrava(String texto) {
        if (texto == null) return null;
        java.util.regex.Matcher m = ACTIVIDAD.matcher(texto);
        if (m.find()) return m.group(1);
        m = java.util.regex.Pattern.compile("https://(?:[a-z0-9-]+\\.)*strava\\.(?:com|app\\.link)/\\S+").matcher(texto);
        if (!m.find()) return null;
        String url = m.group();
        // enlace corto: solo se sigue hasta ver a qué actividad lleva, sin abrir la actividad
        for (int k = 0; k < 5; k++) {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                c.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) BasatiNA");
                c.getResponseCode();
                String l = c.getHeaderField("Location");
                if (l == null) return "";
                url = new URL(new URL(url), l).toString();
                m = ACTIVIDAD.matcher(Uri.decode(url));
                if (m.find()) return m.group(1);
                if (!url.matches("https://(?:[a-z0-9-]+\\.)*strava\\.(?:com|app\\.link)/.*")) return "";
            } catch (Exception e) { return ""; }
            finally { if (c != null) c.disconnect(); }
        }
        return "";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        guardaPushTab(intent);
        guardaCompartido(intent);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        RiverJob.canales(this);   // 22 nov. 2026: canales de avisos con sonido de BasatiNA
        guardaPushTab(getIntent());
        if (savedInstanceState == null) guardaCompartido(getIntent());
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, ex) -> {
            java.io.StringWriter sw = new java.io.StringWriter(); ex.printStackTrace(new java.io.PrintWriter(sw));
            getSharedPreferences("rio", MODE_PRIVATE).edit().putString("crash", sw.toString()).commit();
            if (prev != null) prev.uncaughtException(t, ex);
        });
        web = new WebView(this);
        // Android 15/16 dibujan la app debajo de la barra de estado y de la de botones (edge-to-edge):
        // la WebView va dentro de un marco que deja libre ese hueco (y el del teclado).
        final android.widget.FrameLayout marco = new android.widget.FrameLayout(this);
        marco.setBackgroundColor(0xFFFFFFFF);
        marco.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        setContentView(marco);
        marco.setOnApplyWindowInsetsListener((v, ins) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
            } else {
                v.setPadding(ins.getSystemWindowInsetLeft(), ins.getSystemWindowInsetTop(), ins.getSystemWindowInsetRight(), ins.getSystemWindowInsetBottom());
            }
            return ins;
        });
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            // iconos oscuros en las barras, que ahora tienen fondo claro
            int claro = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(claro, claro);
        }
        // botón/gesto «atrás»: desde Android 13 (y obligatorio en 16) se avisa así
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    this::atras);
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);          // el simulador está hecho en JavaScript
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);            // leer los archivos guardados en la app
        s.setAllowFileAccessFromFileURLs(true);// necesario para leer los mapas de inundación
        s.setGeolocationEnabled(true);         // «Qué hay cerca de mí»
        // Seguridad: dentro de la app solo se abren las pantallas propias (file://). Cualquier enlace a otra web,
        // teléfono o correo se abre fuera (navegador, marcador...), para que ninguna web ajena use el puente AndroidNet.
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, android.webkit.WebResourceRequest r) {
                return abrirFuera(r.getUrl().toString());
            }
            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) { return abrirFuera(url); }
        });
        // Permite que la página abra la galería o la cámara para elegir fotos (<input type="file">)
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                camMulti = p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;
                // fotos (lo normal) o cualquier archivo (p. ej. la copia de datos .json)
                String[] at = p.getAcceptTypes();
                pickImg = at == null || at.length == 0 || at[0] == null || at[0].isEmpty() || at[0].startsWith("image");
                if (!pickImg) { openPicker(); return true; }
                // primero pedimos permiso de cámara (solo la primera vez); luego se abre el selector
                if (checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{android.Manifest.permission.CAMERA}, CAM);
                    return true;
                }
                openPicker();
                return true;
            }
            // la página pide la ubicación: si Android ya dio permiso, se contesta que sí; si no, se pregunta al usuario
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, android.webkit.GeolocationPermissions.Callback cb) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED
                        || checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    cb.invoke(origin, true, false); return;
                }
                geoOrigin = origin; geoCb = cb;
                requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, GEO);
            }
        });
        web.addJavascriptInterface(new Net(), "AndroidNet");
        // 🧭 GPS (gps.js): voz para las indicaciones y pantalla siempre encendida mientras se conduce
        web.addJavascriptInterface(new Voz(), "AndroidVoz");
        // tamaño de letra elegido en Ajustes
        s.setTextZoom(getSharedPreferences("rio", MODE_PRIVATE).getInt("zoom", 100));
        web.loadUrl(startUrl());
        // comprobación del río en segundo plano (widget y avisos)
        RiverJob.schedule(this);
    }

    /** true si el enlace no es una pantalla propia: se abre con otra app (y nunca dentro de BasatiNA) */
    private boolean abrirFuera(String url) {
        if (url == null || url.startsWith("file://") || url.startsWith("about:") || url.startsWith("javascript:")) return false;
        if (url.matches("(?i)^(https?|mailto|tel|geo):.*")) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {}
        }
        return true;   // cualquier otro tipo de enlace se bloquea
    }

    /** Dirección desde la que se descargan las actualizaciones de la pantalla (repositorio público) */
    static final String BASE = "https://raw.githubusercontent.com/Son-Pe-Technology/basatina/main/web/";

    /** La API de GitHub da el archivo tal cual está en «main» ahora mismo (sin la caché de 5 minutos de raw) */
    static final String API = "https://api.github.com/repos/Son-Pe-Technology/basatina/contents/web/";
    static byte[] readBytes(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close(); return out.toByteArray();
    }
    static byte[] fetchBytes(String url) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setUseCaches(false);
            if (url.startsWith("https://api.github.com/")) {
                c.setRequestProperty("Accept", "application/vnd.github.raw");
                c.setRequestProperty("User-Agent", "BasatiNA");
            }
            if (c.getResponseCode() != 200) return null;
            return readBytes(c.getInputStream());
        } catch (Exception e) { return null; }
    }
    /** Primero la API; si no responde (p. ej. límite de 60 consultas por hora), la dirección de siempre */
    static String fetchText(String api, String raw) {
        byte[] b = fetchBytes(api);
        if (b == null) b = fetchBytes(raw);
        return b == null ? null : new String(b, StandardCharsets.UTF_8);
    }
    static String sha1(byte[] data) {
        try {
            byte[] d = java.security.MessageDigest.getInstance("SHA-1").digest(data);
            StringBuilder sb = new StringBuilder(); for (byte x : d) sb.append(String.format("%02x", x));
            return sb.toString();
        } catch (Exception e) { return ""; }
    }
    static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private int versionOf(InputStream in) {
        try { return new JSONObject(readAll(in)).optInt("version", 0); } catch (Exception e) { return 0; }
    }

    /** Usa la pantalla descargada si es más nueva que la que venía dentro del APK */
    private String startUrl() {
        int bundled = 0, downloaded = 0;
        try { bundled = versionOf(getAssets().open("version.json")); } catch (Exception ignored) {}
        File m = new File(getFilesDir(), "web/version.json");
        if (m.exists()) try { downloaded = versionOf(new FileInputStream(m)); } catch (Exception ignored) {}
        File idx = new File(getFilesDir(), "web/index.html");
        if (downloaded > bundled) {
            if (idx.exists() && idx.length() > 0) return "file://" + idx.getAbsolutePath();
            // 27 nov. 2026: si falta index.html (actualización a medias), se usa la pantalla del APK y se
            // borra la lista local para que la próxima actualización vuelva a bajar lo que falte.
            m.delete();
        }
        return "file:///android_asset/index.html";
    }

    /** 27 nov. 2026: dos actualizaciones a la vez se pisaban los archivos «.part» y podían dejar el móvil sin index.html
     *  («Página web no disponible»). Ahora solo puede haber una a la vez. */
    static final Object UPD_LOCK = new Object();

    /** true si la app se instaló desde Google Play (entonces las versiones nuevas llegan por Play, no por el APK) */
    private boolean fromPlay() {
        try {
            String i = android.os.Build.VERSION.SDK_INT >= 30
                    ? getPackageManager().getInstallSourceInfo(getPackageName()).getInstallingPackageName()
                    : getPackageManager().getInstallerPackageName(getPackageName());
            return "com.android.vending".equals(i);
        } catch (Exception e) { return false; }
    }

    private int apkVersion() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }

    private void callback(String id, int code, String body) {
        final String js = "window.__netCb(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(body) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    // Selector de fotos: galería + «Hacer foto» con la cámara (si hay permiso)
    private void openPicker() {
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType(pickImg ? "image/*" : "*/*");
        pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, camMulti);
        Intent chooser = Intent.createChooser(pick, pickImg ? "Hacer o elegir foto" : "Elegir archivo");
        camUri = null; camFile = null;
        if (pickImg && checkSelfPermission(android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            try {
                File dir = new File(getCacheDir(), "fotos"); dir.mkdirs();
                for (File f : dir.listFiles()) if (System.currentTimeMillis() - f.lastModified() > 86400000L) f.delete();
                camFile = new File(dir, "foto_" + System.currentTimeMillis() + ".jpg");
                camUri = Uri.parse("content://" + getPackageName() + ".fotos/" + camFile.getName());
                Intent cam = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                cam.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, camUri);
                cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                cam.setClipData(android.content.ClipData.newRawUri("foto", camUri));
                if (cam.resolveActivity(getPackageManager()) != null)
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                else { camUri = null; camFile = null; }
            } catch (Exception e) { camUri = null; camFile = null; }
        }
        try { startActivityForResult(chooser, PICK); } catch (Exception e) { if (fileCb != null) fileCb.onReceiveValue(null); fileCb = null; }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == CAM) { if (fileCb != null) openPicker(); return; }
        if (req == GEO && geoCb != null) {
            boolean ok = false;
            for (int r : res) ok |= r == android.content.pm.PackageManager.PERMISSION_GRANTED;
            geoCb.invoke(geoOrigin, ok, false); geoCb = null;
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || fileCb == null) return;
        Uri[] out = null;
        boolean camOk = camFile != null && camFile.exists() && camFile.length() > 0;
        if (res == RESULT_OK && camOk && (data == null || (data.getData() == null && (data.getClipData() == null || camUri.equals(data.getClipData().getItemAt(0).getUri()))))) {
            out = new Uri[]{camUri};
        } else if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount(); out = new Uri[n];
                for (int i = 0; i < n; i++) out[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) out = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    @Override
    public void onBackPressed() { atras(); }

    /** Botón/gesto «atrás»: primero decide la página (basatinaAtras en web/atras.js): cierra ventanas,
     *  el menú o la ficha abierta, o vuelve a la pantalla anterior. Si devuelve false (Inicio sin nada
     *  abierto), la app se va al fondo. Si la página es vieja y no tiene esa función, se usa el historial. */
    private void atras() {
        web.evaluateJavascript("(function(){try{return typeof basatinaAtras==='function'?!!basatinaAtras():null;}catch(e){return null;}})()",
                r -> {
                    if ("true".equals(r)) return;
                    if ("false".equals(r)) { moveTaskToBack(true); return; }
                    if (web.canGoBack()) web.goBack(); else moveTaskToBack(true);
                });
    }

    /** Lo que la página puede llamar como AndroidNet.get(url, id) y AndroidNet.share(texto). */
    public class Net {
        @JavascriptInterface
        public void get(final String url, final String id) {
            // Seguridad: solo direcciones de internet (nunca archivos del propio móvil)
            if (url == null || !url.matches("(?i)^https?://.*")) { callback(id, 0, "ERROR: solo http/https"); return; }
            // Las conexiones se hacen en segundo plano para no congelar la pantalla
            new Thread(() -> {
                int code = 0;
                String body;
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(30000);
                    c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) ControlRioArga/1.0");
                    c.setRequestProperty("Accept", "*/*");
                    code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    if (in != null) {
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        in.close();
                    }
                    body = new String(out.toByteArray(), StandardCharsets.UTF_8);
                } catch (Exception e) {
                    body = "ERROR: " + e;
                }
                // Devolvemos el resultado a la página
                final String js = "window.__netCb(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(body) + ")";
                runOnUiThread(() -> web.evaluateJavascript(js, null));
            }).start();
        }

        /** Descarga solo los archivos de la pantalla que han cambiado y avisa a la página */
        @JavascriptInterface
        public void updateWeb(final String id) {
            new Thread(() -> { synchronized (UPD_LOCK) {
                try {
                    // 20 nov. 2026: raw.githubusercontent.com guarda copias hasta 5 minutos y NO hace caso del «?t=…»,
                    // así que justo después de subir un cambio podía dar la lista vieja o, peor, un archivo viejo
                    // con la huella nueva. Ahora: la lista y los archivos se piden primero a la API de GitHub (sin esa
                    // caché) y cada archivo se comprueba con su huella sha1 antes de usarlo.
                    String vj = fetchText(API + "version.json?ref=main", BASE + "version.json?t=" + System.currentTimeMillis());
                    if (vj == null) { callback(id, 0, "{\"ok\":false}"); return; }
                    JSONObject remote = new JSONObject(vj);
                    File dir = new File(getFilesDir(), "web"); dir.mkdirs();
                    File lm = new File(dir, "version.json");
                    JSONObject local = new JSONObject(), bundled = new JSONObject();
                    if (lm.exists()) try { local = new JSONObject(readAll(new FileInputStream(lm))); } catch (Exception ignored) {}
                    try { bundled = new JSONObject(readAll(getAssets().open("version.json"))); } catch (Exception ignored) {}
                    JSONObject rf = remote.getJSONObject("files");
                    JSONObject lf = local.optJSONObject("files"), bf = bundled.optJSONObject("files");
                    int current = Math.max(local.optInt("version", 0), bundled.optInt("version", 0));
                    int changed = 0;
                    boolean falta = false;   // 27 nov. 2026: si falta algún archivo (actualización a medias), se vuelve a bajar
                    if (lm.exists() && lf != null) { java.util.Iterator<String> k = lf.keys(); while (k.hasNext()) { String n = k.next(); if (n.matches("[A-Za-z0-9._-]+") && !new File(dir, n).exists()) { falta = true; break; } } }
                    if (remote.optInt("version", 0) > current || falta) {
                        // 1) se descarga todo a archivos «.part» y se comprueba la huella; si algo falla, no se toca nada
                        java.util.List<String> nuevos = new java.util.ArrayList<>();
                        java.util.Iterator<String> it = rf.keys();
                        while (it.hasNext()) {
                            String name = it.next(), sha = rf.getString(name);
                            // Seguridad: solo nombres de archivo simples (sin carpetas ni «..»)
                            if (!name.matches("[A-Za-z0-9._-]+") || name.contains("..")) continue;
                            File f = new File(dir, name);
                            if (lm.exists() && lf != null && sha.equals(lf.optString(name)) && f.exists()) continue;
                            byte[] data;
                            if (bf != null && sha.equals(bf.optString(name))) {
                                data = readBytes(getAssets().open(name));     // igual que el que trae el APK: se copia
                            } else {
                                data = fetchBytes(API + name + "?ref=main");  // ha cambiado: se descarga
                                if (data == null || !sha.equals(sha1(data))) data = fetchBytes(BASE + name + "?v=" + sha);
                                if (data == null || !sha.equals(sha1(data))) {   // aún no está bien en el servidor: se reintenta más tarde
                                    for (String n : nuevos) new File(dir, n + ".part").delete();
                                    callback(id, 200, "{\"ok\":true,\"changed\":0,\"later\":true}"); return;
                                }
                                changed++;
                            }
                            FileOutputStream o = new FileOutputStream(new File(dir, name + ".part"));
                            o.write(data); o.close();
                            nuevos.add(name);
                        }
                        // 2) todo bien: se cambian los archivos de golpe y la lista de versiones se guarda al final
                        for (String n : nuevos) { File f = new File(dir, n); f.delete(); new File(dir, n + ".part").renameTo(f); }
                        FileOutputStream o = new FileOutputStream(lm);
                        o.write(remote.toString().getBytes(StandardCharsets.UTF_8)); o.close();
                    }
                    JSONObject res = new JSONObject();
                    res.put("ok", true); res.put("changed", changed);
                    res.put("web", remote.optInt("version", 0));
                    res.put("apk", remote.optInt("apk", 0)); res.put("myApk", apkVersion());
                    res.put("apkUrl", remote.optString("apkUrl", ""));
                    res.put("play", fromPlay());
                    callback(id, 200, res.toString());
                } catch (Exception e) {
                    callback(id, 0, "{\"ok\":false,\"error\":" + JSONObject.quote(e.toString()) + "}");
                }
            } }).start();
        }

        /** Tamaño de letra: 100 normal, 115 grande, 130 muy grande */
        /** Envía una foto (JPEG en base64) a un servicio como «multipart/form-data» (identificar plantas con Pl@ntNet) */
        @JavascriptInterface
        public void postImage(final String url, final String b64, final String field, final String extra, final String id) {
            if (url == null || !url.matches("(?i)^https://.*")) { callback(id, 0, ""); return; }
            new Thread(() -> {
                int code = 0; String body;
                try {
                    byte[] img = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                    String bd = "----BasatiNA" + System.currentTimeMillis();
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setDoOutput(true); c.setRequestMethod("POST");
                    c.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + bd);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) BasatiNA/3.2");
                    java.io.OutputStream o = c.getOutputStream();
                    o.write(("--" + bd + "\r\nContent-Disposition: form-data; name=\"" + field + "\"; filename=\"foto.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n").getBytes("UTF-8"));
                    o.write(img); o.write("\r\n".getBytes("UTF-8"));
                    // campos de texto extra: «nombre=valor&nombre=valor»
                    if (extra != null && !extra.isEmpty()) for (String kv : extra.split("&")) {
                        int i = kv.indexOf('='); if (i < 0) continue;
                        o.write(("--" + bd + "\r\nContent-Disposition: form-data; name=\"" + kv.substring(0, i) + "\"\r\n\r\n" + kv.substring(i + 1) + "\r\n").getBytes("UTF-8"));
                    }
                    o.write(("--" + bd + "--\r\n").getBytes("UTF-8")); o.close();
                    code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    body = in == null ? "" : readAll(in);
                } catch (Exception e) { body = ""; }
                callback(id, code, body);
            }).start();
        }

        /** Abre otra app instalada (Merlin, Google Lens…); si no está, su página en Google Play */
        @JavascriptInterface
        public void openApp(final String pkg) {
            runOnUiThread(() -> {
                try {
                    Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
                    if (i == null) i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://play.google.com/store/apps/details?id=" + pkg));
                    startActivity(i);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void setTextZoom(final int z) {
            getSharedPreferences("rio", MODE_PRIVATE).edit().putInt("zoom", z).apply();
            runOnUiThread(() -> web.getSettings().setTextZoom(z));
        }

        /** 🌊 Ríos de los que quiere avisos de crecida (21 dic. 2026, APK 6.7): ["arga","irati",…] */
        @JavascriptInterface
        public void setRios(final String json) {
            try { new org.json.JSONArray(json); } catch (Exception e) { return; }
            getSharedPreferences("rio", MODE_PRIVATE).edit().putString("rios", json).apply();
            new Thread(() -> RiosPush.aplicar(MainActivity.this)).start();
        }

        /** 🌊 Ríos marcados (para pintar Ajustes) */
        @JavascriptInterface
        public String getRios() { return RiosPush.elegidos(MainActivity.this).toString(); }

        /** Guarda la configuración de avisos y, si se activan, pide permiso para notificar */
        @JavascriptInterface
        public void setAlerts(final String json) {
            getSharedPreferences("rio", MODE_PRIVATE).edit().putString("alerts", json).apply();
            new Thread(() -> LluviaPush.aplicar(MainActivity.this)).start();   // 🌧️⏱️ tema de la celda (17 dic. 2026)
            new Thread(() -> RiosPush.aplicar(MainActivity.this)).start();     // 🌊 temas de los ríos (21 dic. 2026)
            try {
                JSONObject jj = new JSONObject(json);
                JSONObject ll = jj.optJSONObject("lluvia"), vv = jj.optJSONObject("viento"), ti = jj.optJSONObject("tiempo");
                if ((jj.optBoolean("on") || jj.optBoolean("dato") || jj.optBoolean("curiosa") || (ll != null && ll.optBoolean("on")) || (vv != null && vv.optBoolean("on")) || (ti != null && ti.optBoolean("alguno"))) && android.os.Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED)
                    runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7));
            } catch (Exception ignored) {}
            RiverWidget.updateAll(MainActivity.this);
        }

        /** 6 dic. 2026: copia de los ajustes de la web fuera del WebView. Si el WebView pierde su memoria
         *  (localStorage) al actualizar, la web los recupera de aquí y los avisos no se apagan solos. */
        @JavascriptInterface
        public String getPref(String k) { return getSharedPreferences("web_copia", MODE_PRIVATE).getString(k, ""); }
        @JavascriptInterface
        public void setPref(String k, String v) {
            if (k == null || k.length() > 40 || (v != null && v.length() > 200000)) return;
            getSharedPreferences("web_copia", MODE_PRIVATE).edit().putString(k, v == null ? "" : v).apply();
        }
        /** 🔋 17 dic. 2026: ¿tiene BasatiNA la batería «sin restricciones»? (si no, Android puede retrasar los avisos) */
        @JavascriptInterface
        public boolean bateriaLibre() {
            try {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                return pm.isIgnoringBatteryOptimizations(getPackageName());
            } catch (Exception e) { return true; }
        }
        /** Abre la ficha de BasatiNA en los Ajustes de Android (Batería → Sin restricciones). No pide ningún permiso especial. */
        @JavascriptInterface
        public void abreBateria() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            android.net.Uri.parse("package:" + getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception ignored) {}
            });
        }
        /** ¿Está el móvil apuntado al aviso de lluvia del servidor? Devuelve el tema («lluvia_8_9») o "". */
        @JavascriptInterface
        public String lluviaTema() { return getSharedPreferences("rio", MODE_PRIVATE).getString("llTema", ""); }

        /** ¿Deja Android a BasatiNA mandar notificaciones? (en Android 13+ hace falta el permiso) */
        @JavascriptInterface
        public boolean notifOk() {
            if (android.os.Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
            android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            return nm == null || android.os.Build.VERSION.SDK_INT < 24 || nm.areNotificationsEnabled();
        }
        /** Abre los ajustes de notificaciones de BasatiNA en Android */
        @JavascriptInterface
        public void ajustesNotif() {
            runOnUiThread(() -> { try {
                Intent i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                startActivity(i);
            } catch (Exception e) { try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) {} } });
        }

        /** 📲 Avisos push: guarda qué temas quiere el usuario ({"desaparecidos":true,"avisos":false}) y se apunta en Firebase */
        @JavascriptInterface
        public void setPush(final String json) {
            getSharedPreferences("rio", MODE_PRIVATE).edit().putString("push", json).apply();
            try {
                JSONObject jj = new JSONObject(json);
                boolean alguno = false;
                for (String t : PushService.TEMAS) alguno |= jj.optBoolean(t, false);
                if (alguno && android.os.Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED)
                    runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 8));
            } catch (Exception ignored) {}
            PushService.aplicar(MainActivity.this);
        }

        /** 📲 Temas de push que sabe manejar esta versión de la app (26 nov. 2026: para saber si ya tiene «admin») */
        @JavascriptInterface
        public String pushTemas() {
            return new org.json.JSONArray(java.util.Arrays.asList(PushService.TEMAS)).toString();
        }

        /** 📲 Pantalla que hay que abrir porque se ha tocado un aviso push (se entrega una vez) */
        @JavascriptInterface
        public String takePushTab() {
            android.content.SharedPreferences p = getSharedPreferences("rio", MODE_PRIVATE);
            String t = p.getString("pushTab", "");
            if (!t.isEmpty()) p.edit().remove("pushTab").apply();
            return t;
        }

        @JavascriptInterface
        public void testPush() {
            PushService.mostrar(MainActivity.this, "avisos", "📲 Prueba de aviso al momento", "Así te llegarán los avisos de BasatiNA.", "ajustes");
        }

        /** 🔔 Probar avisos (26 nov. 2026): un aviso de prueba de cada tipo, por su canal de verdad (RiverJob.probar) */
        @JavascriptInterface
        public void probarAviso(String tipo) { RiverJob.probar(MainActivity.this, tipo); }

        @JavascriptInterface
        public void testAlert() {
            RiverJob.notify(MainActivity.this, "🔔 Prueba de aviso", "Así te llegarán los avisos del río Arga.", 9);
        }

        /** Versión de la pantalla que se está usando */
        @JavascriptInterface
        public int webVersion() {
            int bundled = 0, downloaded = 0;
            try { bundled = versionOf(getAssets().open("version.json")); } catch (Exception ignored) {}
            File m = new File(getFilesDir(), "web/version.json");
            if (m.exists()) try { downloaded = versionOf(new FileInputStream(m)); } catch (Exception ignored) {}
            return Math.max(bundled, downloaded);
        }

        /** Último fallo de la app (para la zona técnica) */
        @JavascriptInterface
        public String lastCrash() { return getSharedPreferences("rio", MODE_PRIVATE).getString("crash", ""); }

        @JavascriptInterface
        public void reload() { runOnUiThread(() -> { web.clearCache(false); web.loadUrl(startUrl()); }); }

        @JavascriptInterface
        public int appVersion() { return apkVersion(); }


        @JavascriptInterface
        public void openUrl(final String url) {
            // Seguridad: solo webs, correo, teléfono y mapas
            if (url == null || !url.matches("(?i)^(https?|mailto|tel|geo):.*")) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {} });
        }

        /** 🥾 Lo que ha llegado por «Compartir» o «Abrir con» (se entrega una vez) */
        @JavascriptInterface
        public String takeCompartido() { String c = compartido; compartido = ""; return c; }

        /** Abre una web en el navegador y no en la app de ese sitio (la de Strava se queda con sus enlaces) */
        @JavascriptInterface
        public boolean abreNavegador(final String url) {
            if (url == null || !url.matches("https://www\\.strava\\.com/activities/\\d{1,20}/export_tcx")) return false;
            java.util.LinkedHashSet<String> nav = new java.util.LinkedHashSet<>();
            nav.add("com.android.chrome");
            try {
                android.content.pm.ResolveInfo d = getPackageManager().resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com/")), android.content.pm.PackageManager.MATCH_DEFAULT_ONLY);
                if (d != null && d.activityInfo != null && !"android".equals(d.activityInfo.packageName)) nav.add(d.activityInfo.packageName);
            } catch (Exception ignored) {}
            for (String p : nav) try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE).setPackage(p)); return true; } catch (Exception ignored) {}
            return false;
        }

        /** Guarda un archivo que hace la página (p. ej. un PDF) y abre «Compartir» para guardarlo en Drive, enviarlo por correo... */
        @JavascriptInterface
        public void shareFile(final String name, final String b64, final String mime) {
            runOnUiThread(() -> {
                try {
                    String n = name.replaceAll("[^A-Za-z0-9._-]", "_");
                    File dir = new File(getCacheDir(), "fotos");
                    dir.mkdirs();
                    try (FileOutputStream o = new FileOutputStream(new File(dir, n))) {
                        o.write(android.util.Base64.decode(b64, android.util.Base64.DEFAULT));
                    }
                    Uri u = Uri.parse("content://" + getPackageName() + ".fotos/" + n);
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime);
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "Guardar o enviar"));
                } catch (Exception e) {
                    android.widget.Toast.makeText(MainActivity.this, "No se pudo crear el archivo", android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void share(final String text) {
            // Abre el menú de "Compartir" de Android (WhatsApp, Claude, correo...)
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Compartir"));
            });
        }
    }

    /* 🧭 GPS (28 nov. 2026): AndroidVoz.habla(texto) lee en voz alta (castellano) y
       AndroidVoz.pantalla(true/false) mantiene la pantalla encendida mientras se navega. */
    private android.speech.tts.TextToSpeech tts;
    private boolean ttsOk = false;
    /* 29 nov. 2026, Pedro: que la voz del GPS se oiga por los altavoces del coche y no se pise con Spotify.
       1. La voz se marca como «voz de navegación» (USAGE_ASSISTANCE_NAVIGATION_GUIDANCE): Android y el coche
          (por Bluetooth) la tratan como las indicaciones de Google Maps.
       2. Antes de hablar se pide el «foco de audio» de forma pasajera y permitiendo bajar el volumen
          (AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK): Spotify u otra música baja mientras habla y se devuelve al terminar. */
    private android.media.AudioManager am;
    private android.media.AudioFocusRequest foco;   // Android 8+
    private final android.media.AudioManager.OnAudioFocusChangeListener focoL = f -> {};
    private void pideFoco() {
        if (am == null) am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
        if (am == null) return;
        if (android.os.Build.VERSION.SDK_INT >= 26) {
            if (foco == null) foco = new android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrsVoz()).setOnAudioFocusChangeListener(focoL).build();
            am.requestAudioFocus(foco);
        } else {
            am.requestAudioFocus(focoL, android.media.AudioManager.STREAM_MUSIC, android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
        }
    }
    private void sueltaFoco() {
        if (am == null) return;
        if (android.os.Build.VERSION.SDK_INT >= 26) { if (foco != null) am.abandonAudioFocusRequest(foco); }
        else am.abandonAudioFocus(focoL);
    }
    private android.media.AudioAttributes attrsVoz() {
        return new android.media.AudioAttributes.Builder()
                .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }
    private void dice(String t) {
        pideFoco();
        tts.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "gps");
    }

    public class Voz {
        @JavascriptInterface
        public void habla(final String t) {
            if (t == null || t.isEmpty()) return;
            runOnUiThread(() -> {
                if (tts == null) {
                    tts = new android.speech.tts.TextToSpeech(MainActivity.this, st -> {
                        ttsOk = st == android.speech.tts.TextToSpeech.SUCCESS;
                        if (!ttsOk) return;
                        tts.setLanguage(new java.util.Locale("es", "ES"));
                        tts.setAudioAttributes(attrsVoz());
                        // al terminar (o si falla), la música vuelve a su volumen
                        tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                            @Override public void onStart(String id) {}
                            @Override public void onDone(String id) { if (tts == null || !tts.isSpeaking()) sueltaFoco(); }
                            @Override public void onError(String id) { sueltaFoco(); }
                            @Override public void onStop(String id, boolean interrumpido) { if (tts == null || !tts.isSpeaking()) sueltaFoco(); }
                        });
                        dice(t);
                    });
                    return;
                }
                if (ttsOk) dice(t);
            });
        }
        @JavascriptInterface
        public void pantalla(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        /* ⏺️ Grabar salidas con la pantalla apagada (APK 6.4 / código 44): ver Grabacion.java.
           grabaInicia() → true si ha arrancado (false si falta el permiso de ubicación: entonces la pantalla graba como antes) */
        @JavascriptInterface
        public boolean grabaInicia() {
            if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
            Intent i = new Intent(MainActivity.this, Grabacion.class);
            try {
                if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface
        public void grabaPara() { stopService(new Intent(MainActivity.this, Grabacion.class)); }
        @JavascriptInterface
        public boolean grabando() { return Grabacion.activa; }
        /** Los puntos grabados a partir del número «desde» (0 = todos), como [[lat,lon,ms],…] */
        @JavascriptInterface
        public String grabaPuntos(int desde) {
            org.json.JSONArray a = new org.json.JSONArray();
            try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(Grabacion.archivo(MainActivity.this)))) {
                String l; int n = 0;
                while ((l = r.readLine()) != null) {
                    if (l.trim().isEmpty()) continue;
                    if (n++ < desde) continue;
                    String[] q = l.split(",");
                    a.put(new org.json.JSONArray().put(Double.parseDouble(q[0])).put(Double.parseDouble(q[1])).put(Long.parseLong(q[2].trim())));
                }
            } catch (Exception ignored) {}
            return a.toString();
        }
        @JavascriptInterface
        public void grabaBorra() { Grabacion.archivo(MainActivity.this).delete(); }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        sueltaFoco();
        super.onDestroy();
    }
}
