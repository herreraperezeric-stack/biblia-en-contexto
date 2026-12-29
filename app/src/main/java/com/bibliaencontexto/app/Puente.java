package com.bibliaencontexto.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;

/** Lo que la página puede pedirle al celular, con el nombre «Android»: voz, aviso diario y compartir. */
class Puente {
    private final MainActivity a;
    private TextToSpeech tts;
    private boolean lista;
    private volatile int turno;

    Puente(MainActivity a) {
        this.a = a;
    }

    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public int version() {
        try {
            return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode;
        } catch (PackageManager.NameNotFoundException e) {
            return 0;
        }
    }

    // ---- Aviso diario ----

    @JavascriptInterface
    public void aviso(int hora, int minuto, String texto, String ruta, String hecho) {
        if (hora < 0 || hora > 23 || minuto < 0 || minuto > 59) return;
        Aviso.guarda(a, hora, minuto, texto, ruta, hecho);
    }

    @JavascriptInterface
    public void sinAviso() {
        Aviso.quita(a);
    }

    @JavascriptInterface
    public boolean puede() {
        return a.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    @JavascriptInterface
    public boolean permiso() {
        if (puede()) return true;
        if (Build.VERSION.SDK_INT >= 33) a.runOnUiThread(() -> a.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1));
        return false;
    }

    // ---- Lectura en voz alta ----

    /** Lee los trozos desde el número «desde». Avisa a la página de cada trozo que empieza y del final. */
    @JavascriptInterface
    public void habla(String trozos, int desde, float velocidad) {
        a.runOnUiThread(() -> {
            final int t = ++turno;
            final JSONArray textos;
            try {
                textos = new JSONArray(trozos);
            } catch (JSONException e) {
                return;
            }
            if (tts != null && lista) {
                lee(textos, desde, velocidad, t);
                return;
            }
            if (tts != null) tts.shutdown();
            tts = new TextToSpeech(a, estado -> a.runOnUiThread(() -> {
                lista = estado == TextToSpeech.SUCCESS && ponIdioma();
                if (t != turno) return;
                if (lista) lee(textos, desde, velocidad, t);
                else a.js("Voz.falla()");
            }));
        });
    }

    private boolean ponIdioma() {
        for (String pais : new String[] {"MX", "US", "ES", ""}) {
            if (tts.setLanguage(new Locale("es", pais)) >= TextToSpeech.LANG_AVAILABLE) return true;
        }
        return false;
    }

    private void lee(JSONArray l, int desde, float velocidad, int t) {
        tts.stop();
        tts.setSpeechRate(velocidad);
        final int fin = l.length() - 1;
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            private int numero(String id) {
                String[] p = id.split(":");
                return Integer.parseInt(p[0]) == turno ? Integer.parseInt(p[1]) : -1;
            }

            @Override
            public void onStart(String id) {
                int n = numero(id);
                if (n >= 0) a.js("Voz.va(" + n + ")");
            }

            @Override
            public void onDone(String id) {
                if (numero(id) == fin) a.js("Voz.acaba()");
            }

            @Override
            @SuppressWarnings("deprecation")
            public void onError(String id) {
                if (numero(id) >= 0) a.js("Voz.falla()");
            }
        });
        for (int i = Math.max(0, desde); i <= fin; i++) {
            if (tts.speak(l.optString(i), TextToSpeech.QUEUE_ADD, null, t + ":" + i) != TextToSpeech.SUCCESS) {
                lista = false;
                a.js("Voz.falla()");
                return;
            }
        }
    }

    @JavascriptInterface
    public void calla() {
        a.runOnUiThread(() -> {
            turno++;
            if (tts != null) tts.stop();
        });
    }

    void cierra() {
        turno++;
        if (tts != null) tts.shutdown();
        tts = null;
    }

    // ---- Compartir un versículo como imagen ----

    @JavascriptInterface
    public void comparte(String png, String texto) {
        try (FileOutputStream f = new FileOutputStream(Imagen.archivo(a))) {
            f.write(Base64.decode(png, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            return;
        }
        Intent i = new Intent(Intent.ACTION_SEND).setType("image/png")
                .putExtra(Intent.EXTRA_STREAM, Imagen.URI).putExtra(Intent.EXTRA_TEXT, texto)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(texto, Imagen.URI));
        a.runOnUiThread(() -> {
            try {
                a.startActivity(Intent.createChooser(i, "Compartir versículo"));
            } catch (ActivityNotFoundException ignorada) {
                // No hay ninguna aplicación con la que compartir.
            }
        });
    }
}
