package com.jihadtest.host;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.os.Bundle;
import android.os.Handler;
import android.util.Log;
import android.util.TypedValue;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.List;

/** Test host: binds every widget of com.jihad.app, shows them, and logs what each one rendered. */
public class MainActivity extends Activity {
    static final String T = "WHOST";
    AppWidgetHost host;
    LinearLayout col;
    final java.util.List<Object[]> pending = new java.util.ArrayList<Object[]>();

    int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView sv = new ScrollView(this);
        col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(8), dp(8), dp(8), dp(8));
        col.setBackgroundColor(0xFF5A6B78);
        sv.addView(col);
        setContentView(sv);
        host = new AppWidgetHost(this, 4242);
        host.deleteHost();
        host.startListening();
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        String only = getIntent().getStringExtra("only");
        List<AppWidgetProviderInfo> list = m.getInstalledProvidersForPackage("com.jihad.app", null);
        Log.i(T, "providers=" + list.size());
        for (final AppWidgetProviderInfo info : list) {
            String cls = info.provider.getClassName();
            if (only != null && !cls.endsWith(only)) continue;
            int cw = info.targetCellWidth > 0 ? info.targetCellWidth : 4;
            int ch = info.targetCellHeight > 0 ? info.targetCellHeight : 2;
            int wDp = Math.min(380, cw * 90), hDp = ch * 95;
            Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, wDp);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, wDp);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, hDp);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, hDp);
            int id = host.allocateAppWidgetId();
            boolean ok = false;
            try { ok = m.bindAppWidgetIdIfAllowed(id, info.provider, o); } catch (Exception e) { Log.e(T, "bind error " + cls, e); }
            Log.i(T, "bind " + cls + " id=" + id + " ok=" + ok + " cells=" + cw + "x" + ch);
            TextView lb = new TextView(this);
            lb.setText(cls.substring(cls.lastIndexOf('.') + 1) + (ok ? "" : "  (BIND FAILED)"));
            lb.setTextColor(0xFFFFFFFF);
            col.addView(lb);
            AppWidgetHostView v = host.createView(this, id, info);
            v.setTag(cls);
            col.addView(v, new LinearLayout.LayoutParams(dp(wDp), dp(hDp)));
            if (ok) { try { m.updateAppWidgetOptions(id, o); } catch (Exception e) { Log.e(T, "options error " + cls, e); } }
            else pending.add(new Object[]{id, info});
        }
        if (!pending.isEmpty()) askNext();
        new Handler().postDelayed(new Runnable() { public void run() { report(); } }, pending.isEmpty() ? 12000 : 45000);
    }

    /** لو النظام مسمحش بالربط، نطلبه بالحوار الرسمي واحد واحد */
    void askNext() {
        if (pending.isEmpty()) return;
        Object[] p = pending.get(0);
        android.content.Intent i = new android.content.Intent(AppWidgetManager.ACTION_APPWIDGET_BIND);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, (Integer) p[0]);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, ((AppWidgetProviderInfo) p[1]).provider);
        try { startActivityForResult(i, 7); } catch (Exception e) { Log.e(T, "bind dialog error", e); }
    }

    @Override
    protected void onActivityResult(int req, int res, android.content.Intent d) {
        if (pending.isEmpty()) return;
        Object[] p = pending.remove(0);
        Log.i(T, "bind dialog " + ((AppWidgetProviderInfo) p[1]).provider.getClassName() + " result=" + res);
        askNext();
    }

    void report() {
        for (int i = 0; i < col.getChildCount(); i++) {
            View v = col.getChildAt(i);
            if (!(v instanceof AppWidgetHostView)) continue;
            StringBuilder sb = new StringBuilder();
            dump(v, sb, 0);
            Log.i(T, "view " + v.getTag() + " -> " + sb);
        }
        Log.i(T, "REPORT_DONE");
    }

    void dump(View v, StringBuilder sb, int d) {
        if (d > 0) sb.append(v.getClass().getSimpleName());
        if (v instanceof TextView) sb.append("['").append(((TextView) v).getText()).append("']");
        if (v instanceof android.widget.ImageView) {
            android.graphics.drawable.Drawable dr = ((android.widget.ImageView) v).getDrawable();
            sb.append(dr == null ? "[noimg]" : "[img " + dr.getIntrinsicWidth() + "x" + dr.getIntrinsicHeight() + "]");
        }
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            if (d > 0) sb.append("{");
            for (int i = 0; i < g.getChildCount(); i++) dump(g.getChildAt(i), sb, d + 1);
            if (d > 0) sb.append("}");
        }
        sb.append(' ');
    }
}
