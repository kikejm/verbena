package es.verbena.juego;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** El instalador del sistema contesta aquí: casi siempre, para que la persona confirme. */
public class Instalado extends BroadcastReceiver {
    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context c, Intent i) {
        if (i.getIntExtra(PackageInstaller.EXTRA_STATUS, 0) != PackageInstaller.STATUS_PENDING_USER_ACTION) return;
        Intent p = i.getParcelableExtra(Intent.EXTRA_INTENT);
        if (p != null) c.startActivity(p.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
}
