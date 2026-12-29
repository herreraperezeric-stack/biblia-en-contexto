package com.bibliaencontexto.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Muestra la aplicación, guardada en assets, dentro de un WebView. */
public class MainActivity extends Activity {
    // Dominio interno: nunca sale a la red, se sirve desde assets.
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private Puente puente;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.granate));
        android.widget.FrameLayout marco = new android.widget.FrameLayout(this);
        marco.setBackgroundColor(getColor(R.color.granate));
        marco.addView(web);
        // Android 15+ dibuja bajo las barras del sistema: se deja el margen.
        marco.setOnApplyWindowInsetsListener((v, i) -> {
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(),
                    i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        setContentView(marco);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // En este WebView solo se abre la app guardada en el APK; los enlaces de fuera van al navegador.
        puente = new Puente(this);
        web.addJavascriptInterface(puente, "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath() == null || u.getPath().equals("/") ? "index.html" : u.getPath().substring(1);
                String tipo = p.endsWith(".html") ? "text/html" : p.endsWith(".json") ? "application/json"
                        : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript"
                        : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
                try {
                    return new WebResourceResponse(tipo, "utf-8", getAssets().open(p));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, u));
                    } catch (ActivityNotFoundException ignorada) {
                        // No hay navegador instalado.
                    }
                }
                return true;
            }
        });
        if (estado == null || web.restoreState(estado) == null) {
            String ruta = ruta(getIntent());
            web.loadUrl("https://" + HOST + "/index.html" + (ruta == null ? "" : "#" + ruta));
        }
        Aviso.programa(this);
    }

    /** Capítulo que pide abrir el aviso diario. Solo se aceptan letras, números y guiones. */
    private static String ruta(Intent i) {
        String r = i == null ? null : i.getStringExtra("ruta");
        return r != null && r.matches("[A-Za-z0-9-]{1,30}") ? r : null;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String ruta = ruta(i);
        if (ruta != null) js("document.querySelectorAll('dialog[open]').forEach(d=>d.close());location.hash='" + ruta + "'");
    }

    /** Ejecuta algo en la página desde cualquier hilo. */
    void js(String codigo) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(codigo, null);
        });
    }

    @Override
    public void onRequestPermissionsResult(int n, String[] permisos, int[] r) {
        super.onRequestPermissionsResult(n, permisos, r);
        js("if(location.hash==='#plan')Plan.ver()");
    }

    @Override
    protected void onDestroy() {
        puente.cierra();
        web.destroy();
        web = null;
        super.onDestroy();
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        web.saveState(estado);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Primero cierra la hoja o la ficha que esté abierta; si no hay ninguna, vuelve atrás.
        web.evaluateJavascript("(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){d.close();return 1}"
                + "const f=document.getElementById('fic');if(f&&!f.hidden){document.getElementById('ficX').click();return 1}return 0})()", r -> {
            if ("1".equals(r)) return;
            if (web.canGoBack()) web.goBack(); else finish();
        });
    }
}
