package com.bibliaencontexto.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Presta a otra aplicación una sola imagen: la del versículo que la persona decidió compartir. */
public class Imagen extends ContentProvider {
    static final Uri URI = Uri.parse("content://com.bibliaencontexto.app.imagen/versiculo.png");

    static File archivo(Context c) {
        return new File(c.getCacheDir(), "versiculo.png");
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri u) {
        return "image/png";
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        if (!URI.equals(u) || !"r".equals(modo)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(archivo(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri u, String[] pide, String donde, String[] valores, String orden) {
        String[] col = pide == null ? new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : pide;
        Object[] fila = new Object[col.length];
        for (int i = 0; i < col.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(col[i])) fila[i] = "versiculo.png";
            else if (OpenableColumns.SIZE.equals(col[i])) fila[i] = archivo(getContext()).length();
        }
        MatrixCursor r = new MatrixCursor(col, 1);
        r.addRow(fila);
        return r;
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        return null;
    }

    @Override
    public int delete(Uri u, String donde, String[] valores) {
        return 0;
    }

    @Override
    public int update(Uri u, ContentValues v, String donde, String[] valores) {
        return 0;
    }
}
