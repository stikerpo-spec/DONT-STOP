package com.stikerpo.dontstop;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.os.SystemClock;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(name = "DontStopUpdater")
public class DontStopUpdater extends Plugin {
    private static final int MAX_REDIRECTS = 8;
    private static final long MAX_DOWNLOAD_BYTES = 150L * 1024L * 1024L;
    private static final Set<String> ALLOWED_HOSTS = new HashSet<>(Arrays.asList(
            "github.com",
            "release-assets.githubusercontent.com",
            "objects.githubusercontent.com",
            "github-releases.githubusercontent.com"
    ));

    private void notifyDownloadProgress(int percent, long received, long total) {
        JSObject progress = new JSObject();
        progress.put("stage", "downloading");
        if (percent >= 0) progress.put("percent", percent);
        progress.put("received", received);
        progress.put("total", total);
        getActivity().runOnUiThread(() -> notifyListeners("downloadProgress", progress));
    }

    private boolean isAllowedHttpsUrl(URL url) {
        String host = url.getHost() == null ? "" : url.getHost().toLowerCase(Locale.ROOT);
        int port = url.getPort();
        return "https".equalsIgnoreCase(url.getProtocol())
                && (port == -1 || port == 443)
                && url.getUserInfo() == null
                && ALLOWED_HOSTS.contains(host);
    }

    private HttpURLConnection openReleaseConnection(URL initialUrl) throws Exception {
        URL current = initialUrl;
        for (int redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
            if (!isAllowedHttpsUrl(current)) {
                throw new IllegalStateException("Update-Weiterleitung wurde aus Sicherheitsgründen abgelehnt.");
            }

            HttpURLConnection connection = (HttpURLConnection) current.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(120000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "DONT-STOP-Updater");
            connection.setRequestProperty("Accept", "application/octet-stream");

            int status = connection.getResponseCode();
            if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                String location = connection.getHeaderField("Location");
                connection.disconnect();
                if (location == null || location.trim().isEmpty()) {
                    throw new IllegalStateException("Update-Weiterleitung ist ungültig.");
                }
                current = new URL(current, location);
                if (!isAllowedHttpsUrl(current)) {
                    throw new IllegalStateException("Update-Weiterleitung wurde aus Sicherheitsgründen abgelehnt.");
                }
                continue;
            }

            if (status < 200 || status >= 300) {
                connection.disconnect();
                throw new IllegalStateException("GitHub-Download fehlgeschlagen (HTTP " + status + ").");
            }
            return connection;
        }
        throw new IllegalStateException("Zu viele Weiterleitungen beim Update.");
    }

    private static String toHex(byte[] bytes) {
        StringBuilder value = new StringBuilder(bytes.length * 2);
        for (byte item : bytes) value.append(String.format(Locale.ROOT, "%02x", item & 0xff));
        return value.toString();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        final String urlString = call.getString("url");
        final String requestedFileName = call.getString("fileName", "DONT-STOP.apk");
        final String expectedSha256 = call.getString("sha256", "").trim().toLowerCase(Locale.ROOT);

        if (urlString == null || requestedFileName == null
                || !"DONT-STOP.apk".equals(requestedFileName)) {
            call.reject("Ungültige Update-Anfrage.");
            return;
        }
        if (!expectedSha256.isEmpty() && !expectedSha256.matches("[a-f0-9]{64}")) {
            call.reject("Ungültiger Update-Prüfwert.");
            return;
        }

        final URL initialUrl;
        try {
            initialUrl = new URL(urlString);
            if (!"https".equalsIgnoreCase(initialUrl.getProtocol())
                    || !"github.com".equalsIgnoreCase(initialUrl.getHost())
                    || !"/stikerpo-spec/DONT-STOP/releases/download/android-latest/DONT-STOP.apk".equals(initialUrl.getPath())
                    || initialUrl.getUserInfo() != null
                    || (initialUrl.getPort() != -1 && initialUrl.getPort() != 443)) {
                throw new IllegalArgumentException("Invalid release URL");
            }
        } catch (Exception error) {
            call.reject("Ungültige Update-Quelle.");
            return;
        }

        new Thread(() -> {
            File part = null;
            HttpURLConnection connection = null;
            try {
                Context context = getContext();
                File downloads = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (downloads == null) throw new IllegalStateException("Download-Ordner ist nicht verfügbar.");
                if (!downloads.exists() && !downloads.mkdirs()) {
                    throw new IllegalStateException("Download-Ordner konnte nicht erstellt werden.");
                }

                File apk = new File(downloads, "DONT-STOP.apk");
                part = new File(downloads, "DONT-STOP.apk.part");
                if (part.exists() && !part.delete()) {
                    throw new IllegalStateException("Vorheriger Download konnte nicht entfernt werden.");
                }

                connection = openReleaseConnection(initialUrl);
                long totalBytes = connection.getContentLengthLong();
                if (totalBytes > MAX_DOWNLOAD_BYTES) {
                    throw new IllegalStateException("Update-Datei ist unerwartet groß.");
                }

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long receivedBytes = 0L;
                int lastPercent = -1;
                long lastProgressAt = 0L;
                notifyDownloadProgress(0, 0L, totalBytes);
                try (InputStream input = connection.getInputStream();
                     FileOutputStream output = new FileOutputStream(part)) {
                    byte[] buffer = new byte[64 * 1024];
                    int read;
                    while ((read = input.read(buffer)) != -1) {
                        receivedBytes += read;
                        if (receivedBytes > MAX_DOWNLOAD_BYTES) {
                            throw new IllegalStateException("Update-Datei ist unerwartet groß.");
                        }
                        output.write(buffer, 0, read);
                        digest.update(buffer, 0, read);

                        int percent = totalBytes > 0
                                ? Math.min(99, (int) ((receivedBytes * 100L) / totalBytes))
                                : -1;
                        long now = SystemClock.elapsedRealtime();
                        if (percent != lastPercent || now - lastProgressAt > 150L) {
                            notifyDownloadProgress(percent, receivedBytes, totalBytes);
                            lastPercent = percent;
                            lastProgressAt = now;
                        }
                    }
                    output.flush();
                }

                if (!part.exists() || part.length() < 1024) {
                    throw new IllegalStateException("Die APK wurde nicht vollständig heruntergeladen.");
                }
                if (!expectedSha256.isEmpty() && !expectedSha256.equals(toHex(digest.digest()))) {
                    throw new IllegalStateException("Die APK-Prüfsumme stimmt nicht überein.");
                }

                if (apk.exists() && !apk.delete()) {
                    throw new IllegalStateException("Vorherige Update-Datei konnte nicht ersetzt werden.");
                }
                if (!part.renameTo(apk)) {
                    throw new IllegalStateException("Die fertige Update-Datei konnte nicht gespeichert werden.");
                }
                part = null;
                notifyDownloadProgress(100, receivedBytes, totalBytes > 0 ? totalBytes : receivedBytes);

                Uri apkUri = FileProvider.getUriForFile(
                        context,
                        context.getPackageName() + ".fileprovider",
                        apk
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);

                getActivity().runOnUiThread(() -> {
                    try {
                        context.startActivity(installIntent);
                        JSObject result = new JSObject();
                        result.put("started", true);
                        call.resolve(result);
                    } catch (Exception error) {
                        call.reject("Android-Installer konnte nicht geöffnet werden: " + error.getMessage());
                    }
                });
            } catch (Exception error) {
                if (part != null && part.exists()) part.delete();
                call.reject(error.getMessage() == null ? "Update fehlgeschlagen." : error.getMessage());
            } finally {
                if (connection != null) connection.disconnect();
            }
        }, "dontstop-updater").start();
    }
}
