package pe.jona.rutaeuropa;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity implements LocationListener {
    private WebView web;
    private LocationManager lm;
    private boolean wantGps = false, listening = false;
    private static final int REQ = 7;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.parseColor("#111317"));
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        web.addJavascriptInterface(new Bridge(), "NativeGPS");
        web.loadUrl("file:///android_asset/www/index.html");
    }

    class Bridge {
        @JavascriptInterface public void start() { runOnUiThread(() -> { wantGps = true; begin(); }); }
        @JavascriptInterface public void stop() { runOnUiThread(() -> { wantGps = false; end(); }); }
    }

    private boolean granted() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void begin() {
        if (!wantGps || listening) return;
        if (!granted()) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ);
            return;
        }
        boolean any = false;
        try {
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                if (lm.isProviderEnabled(p)) {
                    lm.requestLocationUpdates(p, 2000, 3, this);
                    Location last = lm.getLastKnownLocation(p);
                    if (last != null) onLocationChanged(last);
                    any = true;
                }
            }
        } catch (SecurityException e) { }
        listening = any;
        if (!any) js("window.onNativeLocationError && window.onNativeLocationError('Activa la ubicación (GPS) del teléfono para ver tu posición.')");
    }

    private void end() {
        if (listening) { try { lm.removeUpdates(this); } catch (Exception e) { } }
        listening = false;
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code != REQ) return;
        if (granted()) begin();
        else js("window.onNativeLocationError && window.onNativeLocationError('Sin permiso de ubicación no puedo mostrar tu posición.')");
    }

    @Override public void onLocationChanged(Location l) {
        js("window.onNativeLocation && window.onNativeLocation(" + l.getLatitude() + "," + l.getLongitude() + "," + l.getAccuracy() + ")");
    }
    @Override public void onProviderEnabled(String p) { if (wantGps && !listening) begin(); }
    @Override public void onProviderDisabled(String p) { }
    @Override public void onStatusChanged(String p, int s, Bundle e) { }

    private void js(String code) { web.post(() -> web.evaluateJavascript(code, null)); }

    @Override protected void onPause() { super.onPause(); end(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); if (wantGps) begin(); }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
