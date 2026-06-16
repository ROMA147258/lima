package pe.geolima.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "DownloadPlugin")
public class DownloadPlugin extends Plugin {

    @PluginMethod
    public void downloadFile(PluginCall call) {
        final String fileName = call.getString("fileName");
        String base64Data = call.getString("base64Data");
        String mimeType = call.getString("mimeType", "application/octet-stream");

        if (fileName == null || base64Data == null) {
            call.reject("Faltan parámetros requeridos: fileName y/o base64Data");
            return;
        }

        try {
            byte[] decodedBytes = Base64.decode(base64Data, Base64.DEFAULT);
            final Context context = getContext();
            
            // Si es Android 10 (Q, API 29) o posterior, usar MediaStore
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = context.getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri != null) {
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out != null) {
                            out.write(decodedBytes);
                            out.flush();
                            
                            // Mostrar Toast nativo de confirmación
                            getActivity().runOnUiThread(new Runnable() {
                                @Override
                                public void run() {
                                    Toast.makeText(context, "Descarga completa: " + fileName, Toast.LENGTH_LONG).show();
                                }
                            });

                            JSObject ret = new JSObject();
                            ret.put("success", true);
                            ret.put("message", "Archivo descargado en la carpeta de Descargas.");
                            call.resolve(ret);
                            return;
                        }
                    }
                }
                call.reject("No se pudo crear el archivo a través de MediaStore.");
            } else {
                // Para versiones anteriores de Android, usar el almacenamiento externo público tradicional
                File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!downloadsDir.exists()) {
                    downloadsDir.mkdirs();
                }
                final File file = new File(downloadsDir, fileName);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(decodedBytes);
                    out.flush();
                    
                    // Mostrar Toast nativo de confirmación
                    getActivity().runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            Toast.makeText(context, "Descarga completa: " + fileName, Toast.LENGTH_LONG).show();
                        }
                    });

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    ret.put("message", "Archivo descargado en: " + file.getAbsolutePath());
                    call.resolve(ret);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
            call.reject("Error al descargar el archivo: " + e.getMessage());
        }
    }
}
