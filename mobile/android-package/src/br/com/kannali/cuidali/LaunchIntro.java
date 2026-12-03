package br.com.kannali.cuidali;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.VideoView;

final class LaunchIntro {
    private final FrameLayout container;
    private final FrameLayout overlay;
    private final VideoView video;
    private final View app;
    private final int appAccessibility;
    private final Runnable timeout = this::close;

    static LaunchIntro show(Activity activity) {
        if (Build.VERSION.SDK_INT >= 26 && !ValueAnimator.areAnimatorsEnabled()) return null;
        return new LaunchIntro(activity);
    }

    private LaunchIntro(Activity activity) {
        container = activity.findViewById(android.R.id.content);
        app = container.getChildAt(0);
        appAccessibility = app.getImportantForAccessibility();
        app.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        overlay = new FrameLayout(activity);
        overlay.setBackgroundColor(Color.rgb(244, 244, 244));
        overlay.setClickable(true);
        video = new VideoView(activity);
        video.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        overlay.addView(video, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
        Button skip = new Button(activity);
        skip.setAllCaps(false);
        skip.setText("Pular abertura");
        FrameLayout.LayoutParams skipPosition = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.END);
        int margin = Math.round(24 * activity.getResources().getDisplayMetrics().density);
        skipPosition.setMargins(margin, margin, margin, margin);
        overlay.addView(skip, skipPosition);
        skip.setOnClickListener(view -> close());
        container.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        video.setOnPreparedListener(player -> player.setVolume(0f, 0f));
        video.setOnCompletionListener(player -> close());
        video.setOnErrorListener((player, what, extra) -> { close(); return true; });
        overlay.postDelayed(timeout, 6500);
        video.setVideoURI(Uri.parse("android.resource://" + activity.getPackageName() + "/" + R.raw.cuidali_intro));
        video.start();
    }

    void close() {
        if (overlay.getParent() == null) return;
        overlay.removeCallbacks(timeout);
        video.stopPlayback();
        container.removeView(overlay);
        app.setImportantForAccessibility(appAccessibility);
    }
}
