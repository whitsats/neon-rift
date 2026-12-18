package com.whitsats.neonrift;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Offline WebView shell for Neon Rift.
 *
 * The whole static site is packed into APK assets and served from
 * https://appassets.androidplatform.net/ through WebViewAssetLoader.
 * The app declares no INTERNET permission, so it never reaches the online site.
 *
 * Shell-only additions (the site/ files and the game logic stay untouched):
 *  - CSS injected into index.html in memory: one-screen landscape home layout,
 *    locked page scrolling and safe-area variables.
 *  - Real window insets (display cutout + system bars, in CSS px) are passed to
 *    that CSS through window.__neonSetSafeArea so UI sits inside the safe area
 *    while the game background still fills the whole screen.
 *  - A tiny in-memory hook at the end of the game script exposes { r, held,
 *    hold, operate } to the shell. The page's own click shooting, keyboard,
 *    menus and dialogs are not changed.
 *  - Injected touch joystick script: left half moves the hero (WASD / left-right
 *    + jump/dive), right half aims and auto-fires while pushed. Two fingers can
 *    be used at once. The game's native click shooting still works on taps.
 */
public class MainActivity extends Activity {

    private static final String TAG = "NeonRift";
    private static final String ASSET_DOMAIN = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_DOMAIN + "/index.html";

    /** Safe area in CSS pixels: left, top, right, bottom. */
    private final int[] safeArea = new int[]{0, 0, 0, 0};

    /** Lets the page read the current safe area at any time (JS bridge). */
    public class ShellBridge {
        @android.webkit.JavascriptInterface
        public String getSafeArea() {
            synchronized (safeArea) {
                return safeArea[0] + "," + safeArea[1] + "," + safeArea[2] + "," + safeArea[3];
            }
        }
    }
    private boolean pageReady = false;

    /**
     * Landscape phone fit + safe-area wiring + joystick visuals.
     * Values for --neon-sa-* are filled in per request from the real window insets.
     */
    private static final String SHELL_CSS_TEMPLATE = """
            :root { --neon-sa-left: __SAL__px; --neon-sa-top: __SAT__px; --neon-sa-right: __SAR__px; --neon-sa-bottom: __SAB__px; }
            html, body { height: 100%; overflow: hidden; overscroll-behavior: none; touch-action: manipulation; }
            header { top: calc(3vh + var(--neon-sa-top, 0px)); left: max(2vw, var(--neon-sa-left, 0px)); right: max(2vw, var(--neon-sa-right, 0px)); }
            #hud #character, #hud #goal, #hud #gameBtns { left: calc(2.5vw + var(--neon-sa-left, 0px)); }
            #hud #character, #hud #level, #hud #right { top: calc(2.6vh + var(--neon-sa-top, 0px)); }
            #hud #right { right: calc(2.5vw + var(--neon-sa-right, 0px)); }
            #hud #controls { left: calc(2.5vw + var(--neon-sa-left, 0px)); right: calc(2.5vw + var(--neon-sa-right, 0px)); bottom: calc(4vh + var(--neon-sa-bottom, 0px)); }
            #rift #mTop { top: calc(10px + var(--neon-sa-top, 0px)); left: calc(1.5vw + var(--neon-sa-left, 0px)); right: calc(1.5vw + var(--neon-sa-right, 0px)); }
            #rift #mBottom { bottom: calc(10px + var(--neon-sa-bottom, 0px)); left: calc(1.5vw + var(--neon-sa-left, 0px)); right: calc(1.5vw + var(--neon-sa-right, 0px)); }
            #rift #mRail { right: calc(1.5vw + var(--neon-sa-right, 0px)); }
            @media (orientation: landscape) and (max-height: 620px), (orientation: landscape) and (max-width: 780px) {
              #home { height: 100dvh; min-height: 0; overflow: hidden; }
              #splash {
                display: grid;
                width: 100%;
                height: 100dvh; min-height: 0;
                padding: calc(48px + var(--neon-sa-top, 0px)) var(--neon-sa-right, 0px) calc(2px + var(--neon-sa-bottom, 0px)) var(--neon-sa-left, 0px);
                align-items: center;
                grid-template-columns: minmax(0, 1fr) minmax(0, 56vw);
                gap: 1.5%;
              }
              .stage { height: auto; min-height: 0; align-items: center; justify-content: flex-start; }
              #title { margin: 0; width: auto; }
              h1 { font-size: min(8.2vw, 13vh); }
              .subtitle { font-size: clamp(11px, 1.48vw, 21px); }
              .speech { display: none; }
              #art { height: 88%; width: 100%; right: auto; bottom: -6px; }
              nav { position: static; margin-top: auto; gap: 6px; }
              nav button { font-size: 12px; padding: 6px 9px; gap: 4px; }
              .lobby .inner { padding: 6px 12px; gap: 3px; }
              #modeTabs button { padding: 4px; font-size: 13px; }
              #home #roster { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
              .portrait { height: 54px; }
              #home .portrait label { font-size: 9.5px; letter-spacing: 0; }
              #home .portrait span { inset: 2px 0 16px; height: calc(100% - 16px); }
              #detail { gap: 1px; }
              #detail h3 { font-size: 14px; }
              #detail h3 small { font-size: 12px; }
              .stats span { font-size: 11px; }
              .stats b { font-size: 12px; }
              .skillBox { font-size: 11px; padding: 3px 6px; }
              #diff { padding-top: 3px; font-size: 11px; }
              #diff button { padding: 4px; }
              #riftInfo { font-size: 11px; }
              #start { min-height: 34px; font-size: 16px; letter-spacing: 2px; gap: 10px; }
              #resumeRun { padding: 4px; font-size: 12px; }
              header { top: calc(6px + var(--neon-sa-top, 0px)); left: max(2vw, var(--neon-sa-left, 0px)); right: max(2vw, var(--neon-sa-right, 0px)); }
              .currency { font-size: 11px; padding: 4px 8px; }
              .currency b { font-size: 13px; }
              .ico, header button.under { height: 30px; min-width: 30px; font-size: 11px; }
              #rift #mTop { top: calc(2px + var(--neon-sa-top, 0px)); }
              #rift #mBottom { bottom: calc(2px + var(--neon-sa-bottom, 0px)); }
            }
            @media (orientation: landscape) and (max-width: 780px) {
              #splash { grid-template-columns: minmax(0, 1fr) minmax(0, 62vw); }
              nav button { font-size: 11px; padding: 5px 7px; gap: 3px; }
              #home .portrait label { font-size: 9px; }
            }
            #rift #mStick { display: none !important; }
            #msg { max-width: calc(100vw - var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px) - 16px); }
            .neon-joy { position: fixed; width: 104px; height: 104px; display: none; pointer-events: none; z-index: 9998; --jc: #5cfaf9; --jck: #e8ffff; opacity: .72; filter: drop-shadow(0 0 5px rgba(0,0,0,.55)); transition: opacity .1s, filter .1s; }
            .neon-joy.left { left: calc(var(--neon-sa-left, 0px) + 14px); bottom: calc(var(--neon-sa-bottom, 0px) + 84px); }
            .neon-joy.right { --jc: #ff71be; --jck: #ffe3f3; right: calc(var(--neon-sa-right, 0px) + 14px); bottom: calc(var(--neon-sa-bottom, 0px) + 84px); }
            .neon-joy > b { position: absolute; inset: 0; background: var(--jc); opacity: .88; clip-path: polygon(25% 0,75% 0,75% 6%,94% 6%,94% 25%,100% 25%,100% 75%,94% 75%,94% 94%,75% 94%,75% 100%,25% 100%,25% 94%,6% 94%,6% 75%,0 75%,0 25%,6% 25%,6% 6%,25% 6%); }
            .neon-joy > b:after { content: ''; position: absolute; inset: 3px; background: rgba(8,10,30,.62); clip-path: polygon(25% 0,75% 0,75% 6%,94% 6%,94% 25%,100% 25%,100% 75%,94% 75%,94% 94%,75% 94%,75% 100%,25% 100%,25% 94%,6% 94%,6% 75%,0 75%,0 25%,6% 25%,6% 6%,25% 6%); transition: background .1s; }
            .neon-joy > i { position: absolute; left: 50%; top: 50%; width: 38px; height: 38px; margin: -19px 0 0 -19px; background: var(--jc); opacity: .9; clip-path: polygon(25% 0,75% 0,75% 6%,94% 6%,94% 25%,100% 25%,100% 75%,94% 75%,94% 94%,75% 94%,75% 100%,25% 100%,25% 94%,6% 94%,6% 75%,0 75%,0 25%,6% 25%,6% 6%,25% 6%); transition: transform .14s ease-out, background .1s; filter: drop-shadow(0 0 1px #08102a); }
            .neon-joy > s { position: absolute; left: 50%; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; background: #fff; opacity: 0; clip-path: polygon(50% 0,100% 50%,50% 100%,0 50%); filter: drop-shadow(0 0 2px #000); transition: opacity .08s; pointer-events: none; z-index: 3; }
            .neon-joy.on { opacity: 1; filter: drop-shadow(0 0 6px var(--jc)) drop-shadow(0 0 15px var(--jc)); }
            .neon-joy.on > b { opacity: 1; }
            .neon-joy.on > b:after { background: rgba(16,22,58,.42); }
            .neon-joy.on > i { transition: none; background: var(--jck); opacity: 1; filter: drop-shadow(0 0 2px #08102a) drop-shadow(0 0 7px var(--jc)); }
            .neon-joy.on > s { opacity: 1; }
            .neon-acts { position: fixed; display: none; z-index: 9998; right: calc(var(--neon-sa-right, 0px) + 132px); bottom: calc(var(--neon-sa-bottom, 0px) + 84px); align-items: flex-end; gap: 8px; pointer-events: none; }
            body.neon-battle:not(.neon-hud-open):not(.neon-modal-open) .neon-acts { display: flex; }
            .neon-act { pointer-events: auto; position: relative; width: 58px; height: 58px; min-width: 0; padding: 0; margin: 0; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 0; border-radius: 0; background: transparent; color: #e9f1ff; font: 700 12px/1.1 "Microsoft YaHei",sans-serif; text-shadow: 0 1px 2px #000; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; -webkit-appearance: none; appearance: none; opacity: .78; }
            .neon-act:before { content: ''; position: absolute; inset: 0; background: var(--ac, #5cfaf9); opacity: .82; clip-path: polygon(25% 0,75% 0,75% 6%,94% 6%,94% 25%,100% 25%,100% 75%,94% 75%,94% 94%,75% 94%,75% 100%,25% 100%,25% 94%,6% 94%,6% 75%,0 75%,0 25%,6% 25%,6% 6%,25% 6%); filter: drop-shadow(0 2px 4px rgba(0,0,0,.5)); }
            .neon-act:after { content: ''; position: absolute; inset: 3px; background: rgba(10,14,41,.8); clip-path: polygon(25% 0,75% 0,75% 6%,94% 6%,94% 25%,100% 25%,100% 75%,94% 75%,94% 94%,75% 94%,75% 100%,25% 100%,25% 94%,6% 94%,6% 75%,0 75%,0 25%,6% 25%,6% 6%,25% 6%); }
            .neon-act > * { position: relative; z-index: 1; }
            .neon-act i { font-style: normal; font-size: 18px; line-height: 1; color: var(--ac, #5cfaf9); }
            .neon-act span { font-size: 12px; letter-spacing: .5px; color: var(--ac, #5cfaf9); }
            .neon-act small { font-size: 9.5px; font-weight: 700; color: #b9c3ea; }
            .neon-act small:empty { display: none; }
            .neon-act:active, .neon-act.on { opacity: 1; background: rgba(36,43,90,.5); color: #86fff0; }
            .neon-act:active:after, .neon-act.on:after { background: rgba(36,43,90,.85); }
            @media (orientation: landscape) and (max-height: 520px) {
              #hud #gameBtns { left: calc(var(--neon-sa-left, 0px) + 120px); }
              #hud #quiz { top: calc(95px + var(--neon-sa-top, 0px)); }
              #hud #danger { top: calc(39px + var(--neon-sa-top, 0px)); }
              dialog.movie {
                inset: calc(var(--neon-sa-top, 0px) + 3px) calc(var(--neon-sa-right, 0px) + 4px) calc(var(--neon-sa-bottom, 0px) + 3px) calc(var(--neon-sa-left, 0px) + 4px);
                margin: auto;
                width: min(calc(100vw - var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px) - 8px), calc((100dvh - var(--neon-sa-top, 0px) - var(--neon-sa-bottom, 0px) - 48px) * 16 / 9), 1600px);
                height: fit-content;
                max-height: none;
                max-width: none;
                overflow: hidden;
              }
              dialog.movie .movieBar { min-height: 0; padding: 4px 8px 4px 10px; gap: 8px; }
              dialog.movie .movieBar h2 { font-size: 14px; letter-spacing: .5px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
              dialog.movie .leaveFilm { min-height: 28px; padding: 3px 9px; font-size: 12px; flex: none; }
              dialog.movie .movieScreen { max-height: calc(100dvh - var(--neon-sa-top, 0px) - var(--neon-sa-bottom, 0px) - 48px); }
              dialog:not(.movie) {
                inset: calc(var(--neon-sa-top, 0px) + 3px) calc(var(--neon-sa-right, 0px) + 4px) calc(var(--neon-sa-bottom, 0px) + 3px) calc(var(--neon-sa-left, 0px) + 4px);
                margin: auto;
                width: auto;
                max-width: 1040px;
                height: fit-content;
                max-height: none;
                overflow: visible;
              }
              dialog:not(.movie) .plate { max-height: 100%; }
              dialog:not(.movie) .inner {
                max-height: calc(100dvh - var(--neon-sa-top, 0px) - var(--neon-sa-bottom, 0px) - 14px);
                padding: 8px 10px;
                display: flex;
                flex-direction: column;
                overflow: hidden;
              }
              dialog:not(.movie) .inner > .line { flex: 0 0 auto; gap: 6px; }
              dialog:not(.movie) .inner > .line h2 { font-size: 14px; letter-spacing: 1px; gap: 5px; }
              dialog:not(.movie) .inner > .line h2 svg { width: 15px; height: 15px; }
              dialog .close { height: 26px; width: 26px; font-size: 17px; padding: 0; flex: none; }
              dialog:not(.movie) .body {
                flex: 1 1 auto;
                min-height: 0;
                margin-top: 5px;
                overflow-y: auto;
                overflow-x: hidden;
                -webkit-overflow-scrolling: touch;
                overscroll-behavior: contain;
                touch-action: pan-y;
                padding-right: 2px;
              }
              dialog h2 { font-size: 15px; letter-spacing: 1px; }
              dialog h3 { font-size: 13px; letter-spacing: .5px; }
              dialog p { font-size: 12px; line-height: 1.45; margin: 4px 0; }
              dialog small { font-size: 11px; }
              dialog button { min-height: 28px; padding: 4px 8px; font-size: 12px; gap: 4px; }
              dialog .actions, dialog .tags { gap: 5px; margin-top: 6px; }
              dialog .tags { margin-top: 4px; }
              dialog .actions button { flex: 1 1 auto; }
              dialog .entry { padding: 5px 8px; margin-top: 4px; gap: 7px; }
              dialog .entry > div { min-width: 0; }
              dialog .entry .monster { width: 40px; }
              dialog .entry p, dialog .entry small { margin: 2px 0 0; line-height: 1.4; }
              dialog .entry .watch { height: 26px; margin-top: 4px; font-size: 11px; }
              dialog .mIntro { font-size: 11px; line-height: 1.42; margin: 0 0 3px; }
              dialog .mIntro br { display: none; }
              dialog .mChoices { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 6px; margin: 5px 0; }
              dialog .mChoices .mCard { min-height: 0 !important; flex-direction: row; align-items: flex-start; justify-content: flex-start; gap: 6px; padding: 7px 7px 7px 6px; font-size: 12px; border-radius: 5px; }
              dialog .mCard kbd { display: none; }
              dialog .mCard > span:last-child { min-width: 0; }
              dialog .mCard .mIcon { min-width: 34px; height: 34px; font-size: 20px; border-width: 3px; border-radius: 6px; }
              dialog .mCard b { font-size: 13px; }
              dialog .mCard small { margin-left: 4px; font-size: 10px; }
              dialog .mCard p { font-size: 12px; line-height: 1.35; margin: 2px 0 0; }
              dialog .mCard em, dialog .mCard .pair { font-size: 11px; line-height: 1.3; margin: 3px 0 0; }
              dialog .mRack { grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); max-height: 34vh; gap: 5px; margin: 5px 0; }
              dialog .mRack button { padding: 5px 6px; font-size: 11px; gap: 2px; }
              dialog .mRack small { font-size: 10px; }
              dialog .cards { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 6px; }
              dialog .card { min-height: 0; padding: 6px 7px; gap: 2px; font-size: 11px; }
              dialog .card .artbox { display: none; }
              dialog .card .line { font-size: 11px; }
              dialog .card strong { font-size: 14px; }
              dialog .card p { font-size: 12px; line-height: 1.35; }
              dialog .card small { font-size: 10px; }
              dialog .mGrid { gap: 4px 7px; margin: 5px 0; grid-template-rows: repeat(var(--rows), minmax(22px, 1fr)); }
              dialog .mapSlot button { padding: 2px; font-size: 11px; min-height: 22px; }
              dialog .mThreat { gap: 5px; margin: 5px 0; }
              dialog .mThreat > div { padding: 5px 6px; font-size: 11px; }
              dialog .mThreat small { font-size: 10px; margin-top: 2px; line-height: 1.35; }
              dialog .mPair { padding: 6px 8px; margin: 5px 0; font-size: 12px; }
              dialog .mPair p { font-size: 11px; margin: 3px 0 0; }
              dialog .mAct { margin-top: 5px; padding: 6px 8px; }
              dialog .tSlots { gap: 5px; margin: 5px 0; }
              dialog .tCard { min-height: 0; padding: 6px 7px; gap: 6px; font-size: 11px; }
              dialog .tCard b { font-size: 13px; }
              dialog .tFace .monster { width: 38px; }
              dialog .tDuet { padding: 5px 7px; gap: 6px; font-size: 12px; }
              dialog .tDuet button { padding: 4px 6px; font-size: 11px; }
              dialog .tBench { max-height: 34vh; gap: 5px; padding: 1px; }
              dialog .tUnit { padding: 5px 6px; gap: 6px; }
              dialog .tUnit .monster { width: 36px; }
              dialog .tUnit b { font-size: 13px; }
              dialog .tUnit em, dialog .tUnit small { font-size: 10px; }
              dialog .tFilter { gap: 4px; margin: 4px 0; }
              dialog .tFilter button { padding: 4px 6px; font-size: 11px; }
              dialog .rHead { padding: 6px 8px; gap: 8px; font-size: 12px; }
              dialog .rHead .monster { width: 44px; }
              dialog .rSteps { margin: 5px 0; gap: 5px; }
              dialog .rSteps div { padding: 6px 7px; font-size: 12px; }
              dialog .rSteps small { font-size: 10px; margin-top: 2px; line-height: 1.4; }
              dialog .fTabs { gap: 4px; margin: 5px 0; }
              dialog .fStyle { padding: 5px 2px; gap: 2px; }
              dialog .fStyle b { font-size: 20px; }
              dialog .fDetails { padding: 6px 8px; font-size: 11px; }
              dialog .fParts { max-height: 56px; }
              dialog .fTips, dialog .rRules, dialog .tHelp, dialog .tTips, dialog .rLine { font-size: 12px; line-height: 1.45; }
              dialog .showcase { gap: 8px; margin: 6px 0; }
              dialog #scStage { max-height: 34vh; }
              dialog .scButtons, dialog .scGroups { gap: 4px; }
              dialog .scButtons button, dialog .scGroups button { padding: 4px 0; font-size: 11px; }
              dialog #scGrid { gap: 4px; }
              dialog #scGrid button { font-size: 10px; padding: 3px; }
            }
            /* ---- Mobile battle layout: full-screen arena + folded HUD drawer ---- */
            #arena #game { transform-origin: 0 0; will-change: transform; }
            .neon-menu-btn { position: fixed; display: none; z-index: 10002; align-items: center; justify-content: center; box-sizing: border-box; top: calc(var(--neon-sa-top, 0px) + 5px); right: calc(var(--neon-sa-right, 0px) + 5px); width: 28px; height: 28px; min-width: 0; padding: 0; margin: 0; border-radius: 7px; border: 1px solid rgba(120,126,190,.7); background: rgba(10,14,41,.62); color: #d9e8ff; box-shadow: 0 2px 6px rgba(0,0,0,.35); opacity: .72; pointer-events: auto; touch-action: none; -webkit-appearance: none; appearance: none; }
            body.neon-battle .neon-menu-btn { display: flex; }
            body.neon-hud-open .neon-menu-btn { opacity: .95; }
            body.neon-battle.neon-modal-open .neon-menu-btn { display: none !important; }
            .neon-battle-info { position: fixed; display: none; z-index: 10000; align-items: center; gap: 5px; box-sizing: border-box; top: calc(var(--neon-sa-top, 0px) + 5px); left: calc(var(--neon-sa-left, 0px) + 5px); height: 22px; max-width: min(28vw, 190px); padding: 0 7px 0 6px; border-radius: 11px; border: 1px solid rgba(104,107,162,.55); background: rgba(8,12,36,.58); color: #e9f1ff; font: 700 9.5px/1 "Microsoft YaHei",sans-serif; letter-spacing: .2px; text-shadow: 0 1px 2px #000; pointer-events: none; overflow: hidden; }
            body.neon-battle:not(.neon-hud-open):not(.neon-modal-open) .neon-battle-info { display: flex; }
            .neon-battle-info .neon-hp { flex: none; width: 36px; height: 5px; border-radius: 3px; background: rgba(54,52,91,.85); overflow: hidden; }
            .neon-battle-info .neon-hp b { display: block; height: 100%; width: 100%; background: linear-gradient(90deg,#58f0c8,#8dffb0); }
            .neon-battle-info span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .neon-drawer-catch { position: fixed; inset: 0; display: none; z-index: 9996; pointer-events: auto; touch-action: none; background: rgba(4,6,20,.28); }
            body.neon-battle.neon-hud-open .neon-drawer-catch { display: block; background: rgba(4,6,20,.5); }
            body.neon-battle.neon-hud-open .neon-joy { display: none !important; }
            body.neon-battle:not(.neon-hud-open) #rift #mTop,
            body.neon-battle:not(.neon-hud-open) #rift #mBottom,
            body.neon-battle:not(.neon-hud-open) #rift #mRail,
            body.neon-battle:not(.neon-hud-open) #rift #mBriefLine,
            body.neon-battle:not(.neon-hud-open) #hud #character,
            body.neon-battle:not(.neon-hud-open) #hud #level,
            body.neon-battle:not(.neon-hud-open) #hud #right,
            body.neon-battle:not(.neon-hud-open) #hud #goal,
            body.neon-battle:not(.neon-hud-open) #hud #danger,
            body.neon-battle:not(.neon-hud-open) #hud #towerTip,
            body.neon-battle:not(.neon-hud-open) #hud #towerSeals,
            body.neon-battle:not(.neon-hud-open) #hud #gameBtns,
            body.neon-battle:not(.neon-hud-open) #hud #controls { display: none !important; }
            /* Open menu: hide the pinned HUD blocks and show one proper menu panel on the right. */
            body.neon-battle.neon-hud-open #rift,
            body.neon-battle.neon-hud-open #hud > *:not(#quiz) { display: none !important; }
            body.neon-battle.neon-hud-open #hud { z-index: 9998; pointer-events: none; }
            body.neon-battle.neon-hud-open #arena #hud #quiz { z-index: 10003; }
            .neon-menu-panel { position: fixed; display: none; z-index: 10001; top: calc(var(--neon-sa-top, 0px) + 5px); right: calc(var(--neon-sa-right, 0px) + 8px); bottom: calc(var(--neon-sa-bottom, 0px) + 8px); width: min(360px, calc(100vw - var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px) - 24px)); box-sizing: border-box; flex-direction: column; border-radius: 8px; border: 1px solid #5a6299; background: linear-gradient(180deg, #171a3dfa, #0d1030fc); box-shadow: 0 5px 0 #06091daa, 0 0 28px #04061ac0; color: #e9f1ff; font: 700 13px/1.3 "Microsoft YaHei",sans-serif; overflow: hidden; pointer-events: auto; touch-action: pan-y; }
            body.neon-battle.neon-hud-open .neon-menu-panel { display: flex; }
            .neon-panel-head { flex: none; display: flex; align-items: center; min-height: 44px; padding: 7px 42px 7px 14px; border-bottom: 1px solid #424574; background: #151738; }
            .neon-panel-title { min-width: 0; }
            .neon-panel-title b { display: block; font-size: 16px; letter-spacing: 1px; color: #ffdd8a; text-shadow: 0 1px 0 #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .neon-panel-title small { display: block; margin-top: 2px; font-size: 10.5px; font-weight: 600; color: #9fb0dd; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .neon-panel-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 8px 10px 10px; display: flex; flex-direction: column; gap: 6px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
            .neon-group-title { flex: none; margin: 1px 2px 0; font-size: 11px; letter-spacing: 1.5px; color: #81f6fc; }
            .neon-list { flex: none; display: flex; flex-direction: column; border: 1px solid #3f4677; border-radius: 6px; overflow: hidden; background: #0e1230c8; }
            .neon-item { flex: none; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 38px; margin: 0; padding: 8px 12px; border: 0; border-bottom: 1px solid #343a6a; border-radius: 0; background: transparent; color: #e8eeff; font: 700 13px/1.25 "Microsoft YaHei",sans-serif; text-align: left; box-shadow: none; cursor: pointer; touch-action: manipulation; -webkit-appearance: none; appearance: none; }
            .neon-list .neon-item:last-child { border-bottom: 0; }
            .neon-item:active, .neon-item.on { background: #242b5a; color: #86fff0; }
            .neon-item .neon-item-l { min-width: 0; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .neon-item .neon-item-l i { font-style: normal; color: #81f6fc; width: 15px; text-align: center; flex: none; }
            .neon-item .neon-item-r { flex: none; font-size: 11.5px; font-weight: 700; color: #ffdd8a; max-width: 48%; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .neon-item.neon-back { background: #151a3a; color: #9fe9ff; }
            .neon-item.neon-back .neon-item-l i { color: #9fe9ff; }
            .neon-note { flex: none; margin: 0; padding: 1px 3px; color: #b3badd; font-size: 11.5px; font-weight: 600; line-height: 1.45; }
            #arena #hud #quiz { top: calc(var(--neon-sa-top, 0px) + 5px); left: calc(50% + (var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px)) / 2); transform: translateX(-50%); max-width: calc(100vw - var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px) - 160px); z-index: 9999; }
            @media (max-width: 760px) {
              #arena #hud #quiz { top: calc(var(--neon-sa-top, 0px) + 32px); max-width: calc(100vw - var(--neon-sa-left, 0px) - var(--neon-sa-right, 0px) - 16px); }
            }
            """;

    /** Injected at the end of the game IIFE (in memory only). */
    private static final String SHELL_HOOK_JS =
            "window.__neonRiftShell={get r(){return r},get held(){return held},hold:hold,operate:operate,get modal(){return modal},set modal(v){modal=v},get scene(){return scene},get meta(){return meta},get speed(){return speed},save:save,back:back,pause:pause,action:action,get W(){return W},get H(){return H},get scale(){return scale},set scale(v){scale=v},get base(){return base},set base(v){base=v},get view(){return mazeView()},volley:mazeVolley};";

    /** Joystick + safe area runtime, injected as its own script before </body>. */
    private static final String SHELL_JS = """
            (function () {
              if (window.__neonTouchControls) return;
              window.__neonTouchControls = true;
              var R = 46, ACT = 12, DEAD = 0.27, TRAVEL = 32;
              var cvs = document.getElementById('game');
              var arena = document.getElementById('arena');
              var dlgEl = document.getElementById('modal');
              var home = document.getElementById('home');

              // ---- Mobile battle shell: compact menu drawer + full-screen arena ----
              var menuBtn = document.getElementById('neonMenuBtn');
              if (!menuBtn) {
                menuBtn = document.createElement('button');
                menuBtn.id = 'neonMenuBtn';
                menuBtn.type = 'button';
                menuBtn.className = 'neon-menu-btn';
                document.body.appendChild(menuBtn);
              }
              var miniEl = document.getElementById('neonMini');
              if (!miniEl) {
                miniEl = document.createElement('div');
                miniEl.id = 'neonMini';
                miniEl.className = 'neon-battle-info';
                miniEl.innerHTML = '<i class="neon-hp"><b></b></i><span></span>';
                document.body.appendChild(miniEl);
              }
              var catchEl = document.getElementById('neonCatch');
              if (!catchEl) {
                catchEl = document.createElement('div');
                catchEl.id = 'neonCatch';
                catchEl.className = 'neon-drawer-catch';
                (arena || document.body).appendChild(catchEl);
              }
              var ICON_MENU = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
              var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
              // ---- Proper multi-level battle menu panel (right side) ----
              var panelEl = document.getElementById('neonMenuPanel');
              if (!panelEl) {
                panelEl = document.createElement('div');
                panelEl.id = 'neonMenuPanel';
                panelEl.className = 'neon-menu-panel';
                panelEl.innerHTML = '<div class="neon-panel-head"><div class="neon-panel-title"><b></b><small></small></div></div><div class="neon-panel-body"></div>';
                document.body.appendChild(panelEl);
              }
              var panelTitleEl = panelEl.querySelector('.neon-panel-title b');
              var panelSubEl = panelEl.querySelector('.neon-panel-title small');
              var panelBodyEl = panelEl.querySelector('.neon-panel-body');
              // ---- Always-on battle action buttons (dash / skill / pulse or jump), next to the right stick ----
              var actsEl = document.getElementById('neonActs');
              if (!actsEl) {
                actsEl = document.createElement('div');
                actsEl.id = 'neonActs';
                actsEl.className = 'neon-acts';
                actsEl.innerHTML =
                  '<button type="button" id="neonActSpecial" class="neon-act" data-neon-act="special" style="--ac:#5cfaf9"><i>✹</i><span>脉冲</span><small></small></button>' +
                  '<button type="button" id="neonActSkill" class="neon-act" data-neon-act="skill" style="--ac:#ffdd8a"><i>★</i><span>技能</span><small></small></button>' +
                  '<button type="button" id="neonActDash" class="neon-act" data-neon-act="dash" style="--ac:#ff71be"><i>↷</i><span>闪避</span><small></small></button>';
                document.body.appendChild(actsEl);
              }
              var specialActBtn = document.getElementById('neonActSpecial');
              var specialActKey = '';
              function updateActs(rr) {
                if (!specialActBtn || !rr) return;
                var maze = !!rr.maze;
                var key = maze ? ('m|' + (rr.bombs || 0)) : 't';
                if (key === specialActKey) return;
                specialActKey = key;
                specialActBtn.querySelector('i').textContent = maze ? '✹' : '↑';
                specialActBtn.querySelector('span').textContent = maze ? '脉冲' : '跳跃';
                specialActBtn.querySelector('small').textContent = maze ? ('×' + (rr.bombs || 0)) : '';
              }
              function onActDown(e) {
                e.preventDefault();
                e.stopPropagation();
                var S = window.__neonRiftShell, r = S && S.r;
                if (!S || !r || r.ended) return;
                if (document.body.classList.contains('neon-hud-open')) return;
                if (S.modal && S.modal !== 'neonMenu') return;
                try { if (dlgEl && dlgEl.open) return; } catch (err) {}
                var op = this.getAttribute('data-neon-act') || '';
                var maze = !!r.maze;
                try {
                  if (op === 'dash') { if (maze) S.action('mDash', 0); else S.operate('dash'); }
                  else if (op === 'skill') { if (maze) S.action('mSkill', 0); else S.operate('skill'); }
                  else if (op === 'special') { if (maze) S.action('mBomb', 0); else S.operate('jump'); }
                } catch (err) {}
                var b = this;
                b.classList.add('on');
                setTimeout(function () { b.classList.remove('on'); }, 120);
              }
              Array.prototype.forEach.call(actsEl.querySelectorAll('.neon-act'), function (b) {
                b.addEventListener('pointerdown', onActDown);
                b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
              });
              var menuView = 'root', menuPaused = false;
              function menuEsc(s) {
                return String(s == null ? '' : s).replace(/[&<>\"]/g, function (ch) {
                  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[ch];
                });
              }
              function mItem(op, label, right, cls, icon) {
                return '<button type="button" class="neon-item' + (cls ? ' ' + cls : '') + '" data-neon-op="' + op + '"><span class="neon-item-l">' + (icon ? '<i>' + icon + '</i>' : '') + '<span>' + label + '</span></span>' + (right !== '' && right != null ? '<span class="neon-item-r">' + menuEsc(right) + '</span>' : '') + '</button>';
              }
              function mList(items) { return '<div class="neon-list">' + items.join('') + '</div>'; }
              function mBack() { return mList([mItem('root', '返回主菜单', '', 'neon-back', '‹')]); }
              function mTitle(t) { return '<div class="neon-group-title">' + t + '</div>'; }
              function gameItem(k, label, right, icon) { return mItem('game:' + k, label, right == null ? '' : right, '', icon || '▸'); }
              function renderMenu() {
                var S = window.__neonRiftShell, r = S && S.r;
                if (!r) return;
                var maze = !!r.maze, meta = S.meta || {};
                var ctx = '';
                try { ctx = miniEl.querySelector('span').textContent || ''; } catch (err) {}
                var titles = { gear: '角色与装备', map: '地图与路线', crew: maze ? '芯片与小队' : '词条与印记', settings: '设置', exit: '返回首页', info: '本局进度' };
                var view = menuView;
                if (view !== 'root' && !titles[view]) view = 'root';
                if (!maze && view === 'map') view = 'root';
                menuView = view;
                panelTitleEl.textContent = view === 'root' ? '战斗菜单' : titles[view];
                panelSubEl.textContent = ctx;
                var spd = (S.speed || 1) + '×';
                var html = '';
                if (view === 'root') {
                  var main = [];
                  main.push(mItem('close', '继续游戏', '', '', '▶'));
                  main.push(mItem('nav:gear', '角色与装备', '›', '', '◆'));
                  if (maze) main.push(mItem('nav:map', '地图与路线', '›', '', '▤'));
                  main.push(mItem('nav:crew', maze ? '芯片与小队' : '词条与印记', '›', '', '▣'));
                  main.push(mItem('nav:settings', '设置', '›', '', '⚙'));
                  main.push(gameItem('pause', '暂停', '', '❚❚'));
                  main.push(mItem('nav:exit', '返回首页', '›', '', '⌂'));
                  html += mTitle('菜单') + mList(main);
                } else if (view === 'gear') {
                  html += mBack();
                  if (maze) {
                    html += mTitle('角色与装备');
                    html += mList([
                      gameItem('mBook', '本局芯片与词条', (r.items ? r.items.length : 0) + '/' + (r.slots || 0)),
                      gameItem('mForge', '核心改造', '开'),
                      gameItem('mCrew', '怪物小队', '开'),
                    ]);
                    html += '<p class="neon-note">' + menuEsc('当前生命 ' + Math.ceil(r.hp || 0) + ' / ' + (r.max || 0) + '　护盾 ' + (r.shield || 0)) + '</p>';
                  } else {
                    html += mTitle('角色与装备');
                    html += mList([
                      gameItem('build', '本局词条', '开'),
                      gameItem('bag', '装备背包', '开'),
                    ]);
                    html += '<p class="neon-note">' + menuEsc('当前生命 ' + Math.ceil(r.hp || 0) + ' / ' + ((r.s && r.s.max) || 0) + '　层数 ' + r.n) + '</p>';
                  }
                } else if (view === 'map') {
                  html += mBack();
                  html += mTitle('地图与路线');
                  var routeRight = r.route && r.route.length ? '进行中 ' + r.route.length : '开';
                  html += mList([
                    gameItem('mMap', '打开路线图', '开'),
                    gameItem('mRoute', '赶路至目标', routeRight),
                    gameItem('mSupply', '寻找补给', '开'),
                  ]);
                  if (r.mission) html += mList([gameItem('mOrder', r.mission.order ? '取消指令' : '下达指令', '开')]);
                  html += '<p class="neon-note">打开路线图会暂时关闭本菜单，关掉地图后继续战斗。</p>';
                } else if (view === 'crew') {
                  html += mBack();
                  html += mTitle(maze ? '芯片与小队' : '词条与印记');
                  if (maze) {
                    html += mList([
                      gameItem('mBook', '芯片与联动', (r.items ? r.items.length : 0) + '/' + (r.slots || 0)),
                      gameItem('mForge', '核心改造', '开'),
                      gameItem('mCrew', '怪物小队', '开'),
                    ]);
                  } else {
                    html += mList([
                      gameItem('build', '本局词条', '开'),
                      gameItem('bag', '装备背包', '开'),
                    ]);
                    try {
                      var sealsTxt = document.getElementById('towerSeals').textContent.replace(/\s+/g, ' ').trim();
                      html += '<p class="neon-note">' + menuEsc(sealsTxt || '暂无印记') + '</p>';
                    } catch (err) {}
                  }
                } else if (view === 'settings') {
                  html += mBack();
                  html += mTitle('设置');
                  var set = [];
                  set.push(mItem('speed', '倍速', spd, '', '»'));
                  if (maze) {
                    set.push(mItem('mAuto', '走位模式', r.auto ? '自动走位' : '手动走位', '', '◆'));
                    set.push(mItem('mCastAuto', '技能施放', r.autoCast ? '自动施法' : '手动施法', '', '★'));
                    set.push(mItem('stance:0', '战术 · 游击', r.stance === 0 ? '✓' : '', '', '◇'));
                    set.push(mItem('stance:1', '战术 · 强攻', r.stance === 1 ? '✓' : '', '', '◇'));
                    set.push(mItem('stance:2', '战术 · 稳守', r.stance === 2 ? '✓' : '', '', '◇'));
                  } else {
                    set.push(mItem('auto', '自动战斗', meta.pilot ? '开' : '关', '', '◆'));
                    set.push(mItem('farm', '自动连刷', meta.farm ? '开' : '关', '', '◆'));
                  }
                  set.push(gameItem('audioSettings', '声音设置', '开'));
                  set.push(mItem('film', '剧情动画', meta.skipScenes ? '关' : '开', '', '▸'));
                  set.push(gameItem(maze ? 'mHow' : 'help', '操作说明', '开'));
                  html += mList(set);
                } else if (view === 'info') {
                  html += mBack();
                  html += mTitle('本局进度');
                  html += '<p class="neon-note">' + menuEsc('第 ' + r.n + ' 层　生命 ' + Math.ceil(r.hp || 0) + ' / ' + ((r.s && r.s.max) || 0) + '　金币 ' + (r.coins || 0) + '　击败 ' + (r.kills || 0)) + '</p>';
                  html += mList([
                    gameItem('build', '本局词条', '开'),
                    gameItem('bag', '装备背包', '开'),
                  ]);
                } else if (view === 'exit') {
                  html += mBack();
                  html += mTitle('返回首页');
                  html += mList([
                    gameItem(maze ? 'mSave' : 'saveHome', '保存并返回首页', '开'),
                    gameItem(maze ? 'mRetire' : 'retire', maze ? '结束远征' : '结束本局', '开'),
                  ]);
                  html += '<p class="neon-note">' + (maze ? '保存后本局进度会保留，可从首页继续远征。' : '保存后本局进度会保留，可从首页继续爬塔。') + '</p>';
                }
                panelBodyEl.innerHTML = html;
                panelBodyEl.scrollTop = 0;
              }
              function invokeGame(k, v, keepOpen) {
                var S = window.__neonRiftShell;
                if (!S) return;
                if (S.modal === 'neonMenu') S.modal = '';
                menuPaused = false;
                try { S.action(k, v || 0); } catch (err) {}
                if (S.modal && S.modal !== 'neonMenu') { setDrawer(false); return; }
                if (!S.r || S.r.ended) { setDrawer(false); return; }
                if (keepOpen) {
                  if (S.modal !== 'neonMenu') { S.modal = 'neonMenu'; menuPaused = true; }
                  renderMenu();
                } else {
                  setDrawer(false);
                }
              }
              function invokeOperate(k) {
                var S = window.__neonRiftShell;
                if (!S) return;
                if (S.modal === 'neonMenu') S.modal = '';
                menuPaused = false;
                try { S.operate(k); } catch (err) {}
                setDrawer(false);
              }
              function onPanelClick(e) {
                var b = e.target && e.target.closest ? e.target.closest('[data-neon-op]') : null;
                if (!b) return;
                e.preventDefault();
                e.stopPropagation();
                var S = window.__neonRiftShell, r = S && S.r;
                if (!r) { setDrawer(false); return; }
                var maze = !!r.maze;
                var op = b.getAttribute('data-neon-op') || '';
                if (op === 'root') { menuView = 'root'; renderMenu(); return; }
                if (op === 'close') { setDrawer(false); return; }
                if (op.indexOf('nav:') === 0) {
                  try { menuBtn.blur(); } catch (err) {}
                  menuView = op.slice(4); renderMenu(); return;
                }
                if (op === 'fireAuto' || op === 'speed' || op === 'auto' || op === 'farm' || op === 'mAuto' || op === 'mCastAuto') { invokeGame(op, 0, true); return; }
                if (op.indexOf('stance:') === 0) { invokeGame('mStance', Number(op.slice(7)) || 0, true); return; }
                if (op === 'dash') { if (maze) invokeGame('mDash', 0, false); else invokeOperate('dash'); return; }
                if (op === 'skill') { if (maze) invokeGame('mSkill', 0, false); else invokeOperate('skill'); return; }
                if (op === 'jump') { invokeOperate('jump'); return; }
                if (op === 'bomb') { invokeGame('mBomb', 0, false); return; }
                if (op === 'film') { var m = S.meta; if (m) { m.skipScenes = !m.skipScenes; try { S.save(); } catch (err) {} } renderMenu(); return; }
                if (op.indexOf('game:') === 0) {
                  var parts = op.slice(5).split(':');
                  var gk = parts[0], gv = parts.length > 1 ? Number(parts[1]) : 0;
                  invokeGame(gk, gv, false);
                  return;
                }
              }
              panelEl.addEventListener('click', onPanelClick);
              panelEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
              function setDrawer(open) {
                var on = !!open, S = window.__neonRiftShell;
                if (document.body.classList.contains('neon-hud-open') === on) { if (on) renderMenu(); return; }
                if (on) {
                  var r = S && S.r;
                  if (!r || r.ended) return;
                  try { if (dlgEl && dlgEl.open) return; } catch (err) {}
                  document.body.classList.add('neon-hud-open');
                  menuBtn.innerHTML = ICON_CLOSE;
                  menuBtn.setAttribute('aria-label', '收起战斗菜单');
                  cancelL(); cancelR();
                  menuView = 'root';
                  if (S.modal !== 'neonMenu') {
                    try { S.modal = 'neonMenu'; menuPaused = true; } catch (err) {}
                  }
                  renderMenu();
                } else {
                  document.body.classList.remove('neon-hud-open');
                  menuBtn.innerHTML = ICON_MENU;
                  menuBtn.setAttribute('aria-label', '战斗菜单');
                  menuView = 'root';
                  if (menuPaused) {
                    menuPaused = false;
                    if (S && S.modal === 'neonMenu') { try { S.modal = ''; } catch (err) {} }
                  }
                }
              }
              menuBtn.innerHTML = ICON_MENU;
              menuBtn.setAttribute('aria-label', '战斗菜单');
              menuBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                setDrawer(!document.body.classList.contains('neon-hud-open'));
              });
              catchEl.addEventListener('pointerdown', function (e) {
                e.preventDefault();
                e.stopPropagation();
                setDrawer(false);
              });
              function closeDrawerOnEmpty(e) {
                if (!document.body.classList.contains('neon-hud-open')) return;
                if (e.target && (e.target.id === 'rift' || e.target.id === 'hud')) setDrawer(false);
              }
              document.addEventListener('click', closeDrawerOnEmpty, true);
              var layoutDirty = true, lastCss = '', savedTower = null, lastMini = '', lastMiniAt = 0;
              var viewState = { mode: 'none', k: 1, tx: 0, ty: 0, css: '' };

              function playing() {
                var S = window.__neonRiftShell;
                if (!S) return null;
                var r = S.r;
                if (!r || r.ended) return null;
                if (!arena || arena.hidden) return null;
                if (home && !home.hidden) return null;
                if (dlgEl && dlgEl.open) return null;
                return r;
              }

              function makeStick(kind) {
                var el = document.createElement('div');
                el.className = 'neon-joy ' + kind;
                el.innerHTML = '<b></b><i></i><s></s>';
                document.body.appendChild(el);
                return { el: el, knob: el.querySelector('i'), mark: el.querySelector('s'), shown: false };
              }
              function showStick(st, on) {
                if (st.shown === on) return;
                st.shown = on;
                st.el.style.display = on ? 'block' : 'none';
                if (!on) { st.el.classList.remove('on'); st.knob.style.transform = ''; }
              }
              function setActive(st, on) {
                st.el.classList.toggle('on', !!on);
              }
              function setKnob(st, x, y) {
                st.knob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
              }
              function setDir(st, dx, dy) {
                if (!st.mark) return;
                var len = Math.hypot(dx, dy);
                if (len < 0.001) return;
                var ang = Math.atan2(dx / len, -dy / len) * 180 / Math.PI;
                st.mark.style.transform = 'rotate(' + ang.toFixed(1) + 'deg) translateY(-44px)';
              }

              var L = { ui: makeStick('left'), id: null, active: false, ox: 0, oy: 0, nx: 0, ny: 0, mag: 0, up: false, down: false };
              var Rt = { ui: makeStick('right'), id: null, active: false, ox: 0, oy: 0, bx: 0, by: 0, nx: 0, ny: 0, mag: 0, dirX: 1, dirY: 0, prevTarget: null, target: null, setKeyL: false, savedAuto: null };
              function rightCenter() {
                var b = Rt.ui.el.getBoundingClientRect();
                return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
              }

              var autoFirePref = null; // null: shell default (manual, joystick/click fires); true/false: player pressed the in-game toggle
              var lastRun = null;

              function releaseLeft() {
                var S = window.__neonRiftShell;
                var h = S && S.held;
                if (h) {
                  h.KeyA = false; h.KeyD = false; h.KeyW = false; h.KeyS = false;
                  h.left = false; h.right = false;
                }
                L.up = false; L.down = false; L.nx = 0; L.ny = 0; L.mag = 0;
              }
              function releaseRight() {
                var S = window.__neonRiftShell;
                var h = S && S.held, r = S && S.r;
                if (h) {
                  if (h.aim && h.aim.id === 'neon-right') delete h.aim;
                  if (Rt.setKeyL) h.KeyL = false;
                }
                if (r && !r.maze && Rt.target && r.target === Rt.target) {
                  r.target = (Rt.prevTarget && !Rt.prevTarget.dead) ? Rt.prevTarget : null;
                }
                if (r && Rt.savedAuto !== null) { r.autoFire = Rt.savedAuto; Rt.savedAuto = null; }
                Rt.setKeyL = false; Rt.target = null; Rt.prevTarget = null; Rt.nx = 0; Rt.ny = 0; Rt.mag = 0;
              }
              function cancelL() {
                if (L.active) releaseLeft();
                L.id = null; L.active = false; L.up = false; L.down = false;
                setActive(L.ui, false);
                setKnob(L.ui, 0, 0);
              }
              function cancelR() {
                releaseRight();
                Rt.id = null; Rt.active = false;
                setActive(Rt.ui, false);
                setKnob(Rt.ui, 0, 0);
              }

              function onDown(e) {
                if (e.pointerType === 'mouse') return;
                if (e.target !== cvs) return;
                var r = playing();
                if (!r) return;
                var leftSide = e.clientX < window.innerWidth / 2;
                if (leftSide) {
                  if (L.id !== null) return;
                  L.id = e.pointerId; L.active = false; L.ox = e.clientX; L.oy = e.clientY; L.nx = 0; L.ny = 0; L.mag = 0;
                  setKnob(L.ui, 0, 0);
                } else {
                  if (r.stage !== 'fight') return;
                  if (Rt.id !== null) return;
                  var c = rightCenter();
                  var bx = c.x, by = c.y;
                  var dx = e.clientX - bx, dy = e.clientY - by, dist = Math.hypot(dx, dy);
                  Rt.id = e.pointerId; Rt.active = false; Rt.ox = e.clientX; Rt.oy = e.clientY;
                  Rt.bx = bx; Rt.by = by; Rt.nx = 0; Rt.ny = 0; Rt.mag = 0;
                  Rt.prevTarget = r.target || null; Rt.target = null; Rt.setKeyL = false;
                  setKnob(Rt.ui, 0, 0);
                  var baseR = Rt.ui.el.getBoundingClientRect().width / 2 + 26;
                  if (dist <= baseR) {
                    // Finger placed on the joystick base: fire at once in the base-to-finger direction.
                    Rt.active = true;
                    if (dist > 4) { Rt.dirX = dx / dist; Rt.dirY = dy / dist; }
                    else if (r.maze) { Rt.dirX = r.dir >= 0 ? 1 : -1; Rt.dirY = 0; }
                    else { Rt.dirX = 0; Rt.dirY = 1; }
                    Rt.mag = Math.min(1, dist / R); Rt.nx = dx / R; Rt.ny = dy / R;
                    var k0 = dist > 0 ? Rt.mag * TRAVEL / dist : 0;
                    setActive(Rt.ui, true);
                    setKnob(Rt.ui, dx * k0, dy * k0);
                    if (Rt.savedAuto === null && r.autoFire !== false) { Rt.savedAuto = r.autoFire; r.autoFire = false; }
                    try { e.stopPropagation(); } catch (err) {}
                    if (e.cancelable) e.preventDefault();
                  }
                }
              }
              function onMove(e) {
                if (L.id === e.pointerId) {
                  var dx = e.clientX - L.ox, dy = e.clientY - L.oy;
                  var dist = Math.hypot(dx, dy);
                  var S = window.__neonRiftShell;
                  if (!L.active) {
                    if (dist > 3 && S && S.held && S.held.aim && S.held.aim.id === e.pointerId) delete S.held.aim;
                    if (dist < ACT) return;
                    L.active = true;
                  }
                  var m = Math.min(1, dist / R);
                  var k = dist > 0 ? m * TRAVEL / dist : 0;
                  L.mag = m; L.nx = dx / R; L.ny = dy / R;
                  setActive(L.ui, true);
                  setKnob(L.ui, dx * k, dy * k);
                  if (e.cancelable) e.preventDefault();
                  return;
                }
                if (Rt.id === e.pointerId) {
                  var S2 = window.__neonRiftShell;
                  var mvx = e.clientX - Rt.ox, mvy = e.clientY - Rt.oy, moved = Math.hypot(mvx, mvy);
                  if (!Rt.active) {
                    if (moved < ACT) return;
                    if (S2 && S2.held) delete S2.held.aim;
                    Rt.active = true;
                    if (Rt.savedAuto === null && S2 && S2.r && S2.r.autoFire !== false) { Rt.savedAuto = S2.r.autoFire; S2.r.autoFire = false; }
                    setActive(Rt.ui, true);
                  }
                  var c = rightCenter(); Rt.bx = c.x; Rt.by = c.y;
                  var rdx = e.clientX - c.x, rdy = e.clientY - c.y, rd = Math.hypot(rdx, rdy);
                  if (rd > 4) { Rt.dirX = rdx / rd; Rt.dirY = rdy / rd; }
                  Rt.mag = Math.min(1, rd / R); Rt.nx = rdx / R; Rt.ny = rdy / R;
                  var rk = rd > 0 ? Rt.mag * TRAVEL / rd : 0;
                  setKnob(Rt.ui, rdx * rk, rdy * rk);
                  if (e.cancelable) e.preventDefault();
                  return;
                }
              }
              function onUp(e) {
                if (L.id === e.pointerId) cancelL();
                if (Rt.id === e.pointerId) cancelR();
              }

              window.addEventListener('pointerdown', onDown, true);
              window.addEventListener('pointermove', onMove, true);
              window.addEventListener('pointerup', onUp, true);
              window.addEventListener('pointercancel', onUp, true);
              window.addEventListener('blur', function () { cancelL(); cancelR(); });

              // Map screen touches on the transformed canvas back to the game's own canvas coordinates.
              function remapPointer(e) {
                if (!e || e.target !== cvs) return;
                var v = viewState;
                if (v.mode === 'none') return;
                var x = e.clientX, y = e.clientY;
                var nx = (x - v.tx) / v.k, ny = (y - v.ty) / v.k;
                if (nx === x && ny === y) return;
                try {
                  Object.defineProperty(e, 'clientX', { value: nx, configurable: true });
                  Object.defineProperty(e, 'clientY', { value: ny, configurable: true });
                } catch (err) {}
              }
              window.addEventListener('pointerdown', remapPointer, true);
              window.addEventListener('pointermove', remapPointer, true);

              // Remember when the player uses the game's own 自动射击/手动射击 button.
              document.addEventListener('click', function (e) {
                var b = e.target && e.target.closest ? e.target.closest('[data-do="fireAuto"]') : null;
                if (!b) return;
                var S = window.__neonRiftShell;
                if (S && S.r) autoFirePref = S.r.autoFire !== false;
              });
              window.addEventListener('keydown', function (e) {
                if (e.code !== 'KeyR') return;
                setTimeout(function () {
                  var S = window.__neonRiftShell;
                  if (S && S.r) autoFirePref = S.r.autoFire !== false;
                }, 0);
              });

              function readSafe() {
                var cs = getComputedStyle(document.documentElement);
                var l = parseFloat(cs.getPropertyValue('--neon-sa-left')) || 0;
                var t = parseFloat(cs.getPropertyValue('--neon-sa-top')) || 0;
                var rt = parseFloat(cs.getPropertyValue('--neon-sa-right')) || 0;
                var b = parseFloat(cs.getPropertyValue('--neon-sa-bottom')) || 0;
                var W = window.innerWidth, H = window.innerHeight;
                return { l: l, t: t, r: Math.max(l + 1, W - rt), b: Math.max(t + 1, H - b), W: W, H: H };
              }
              function computeLayout(S, rr) {
                var box = readSafe(), W = box.W, H = box.H;
                var tw = Math.max(1, box.r - box.l), th = Math.max(1, box.b - box.t);
                if (rr.maze) {
                  if (savedTower) { try { S.scale = savedTower.scale; S.base = savedTower.base; } catch (err) {} savedTower = null; }
                  var v = S.view;
                  if (v && v.s > 0) {
                    var sl = v.x - 26 * v.s, st = v.y - 26 * v.s, sw = 692 * v.s, sh = 452 * v.s;
                    // Uniform fit: keep the map aspect ratio and centre it in the safe area.
                    var k = Math.min(tw / sw, th / sh);
                    var tx = box.l + (tw - sw * k) / 2 - sl * k;
                    var ty = box.t + (th - sh * k) / 2 - st * k;
                    viewState = { mode: 'maze', k: k, tx: tx, ty: ty,
                      css: 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')' };
                  } else {
                    viewState = { mode: 'maze', k: 1, tx: 0, ty: 0, css: '' };
                  }
                } else {
                  if (!savedTower) { try { savedTower = { scale: S.scale, base: S.base }; } catch (err) { savedTower = null; } }
                  // Uniform scale: fill the safe width, keep the tower's own aspect; only shift X for the cutout.
                  var sc = tw / 364;
                  var base = box.t + th * 0.88;
                  var txT = (box.l + box.r) / 2 - W / 2;
                  try { S.scale = sc; S.base = base; } catch (err) {}
                  viewState = { mode: 'tower', k: 1, tx: txT, ty: 0,
                    css: txT ? 'translate(' + txT.toFixed(2) + 'px,0px)' : '' };
                }
              }
              function updateMini(S, rr) {
                var sp = miniEl.querySelector('span'), hb = miniEl.querySelector('.neon-hp b');
                if (!sp || !hb) return;
                var hp = Math.max(0, Math.ceil(rr.hp || 0));
                var max = Math.max(1, Math.ceil(rr.max || (rr.s && rr.s.max) || 1));
                var label = '';
                if (rr.maze) {
                  var reg = document.querySelector('#mRegion b');
                  if (reg) {
                    var raw = reg.textContent.trim();
                    var seg = raw.split(String.fromCharCode(0x3000));
                    label = seg.length > 1 ? (seg[0].split('/')[0].trim() + ' ' + seg[1].trim()) : raw;
                  } else label = '第 ' + rr.sector + ' 区';
                } else {
                  var lvl = document.querySelector('#level b');
                  label = lvl ? lvl.textContent.trim().slice(0, 22) : ('第 ' + rr.n + ' 层');
                }
                label = label.slice(0, 20);
                var pct = Math.max(0, Math.min(100, Math.round(100 * hp / max)));
                var txt = 'HP ' + hp + '/' + max + ' · ' + label;
                var key = txt + '|' + pct;
                if (key === lastMini) return;
                lastMini = key;
                sp.textContent = txt;
                hb.style.width = pct + '%';
                hb.style.background = pct > 50 ? 'linear-gradient(90deg,#58f0c8,#8dffb0)' : pct > 25 ? 'linear-gradient(90deg,#ffcc66,#ffb36b)' : 'linear-gradient(90deg,#ff5f7e,#ff8b6b)';
              }

              function tick() {
                requestAnimationFrame(tick);
                var S = window.__neonRiftShell;
                if (!S) return;
                var rr = S.r;
                if (rr) {
                  if (rr !== lastRun) {
                    lastRun = rr;
                    rr.autoFire = autoFirePref === null ? false : autoFirePref;
                  }
                } else {
                  lastRun = null;
                }
                var battle = !!(rr && arena && !arena.hidden && home && home.hidden);
                var gm = S.modal;
                var modalOpen = !!((gm && gm !== 'neonMenu') || S.scene || (dlgEl && dlgEl.open));
                document.body.classList.toggle('neon-battle', battle);
                document.body.classList.toggle('neon-modal-open', modalOpen);
                if (!battle || modalOpen) setDrawer(false);
                if (battle) {
                  var wantMode = rr.maze ? 'maze' : 'tower';
                  if (layoutDirty || viewState.mode !== wantMode) { layoutDirty = false; computeLayout(S, rr); }
                  if (cvs && lastCss !== viewState.css) { lastCss = viewState.css; cvs.style.transform = viewState.css || ''; }
                  var now = Date.now();
                  if (!modalOpen && now - lastMiniAt > 150) { lastMiniAt = now; updateMini(S, rr); }
                  updateActs(rr);
                } else if (viewState.mode !== 'none') {
                  viewState.mode = 'none'; lastCss = ''; if (cvs) cvs.style.transform = '';
                  if (savedTower) { try { S.scale = savedTower.scale; S.base = savedTower.base; } catch (err) {} savedTower = null; }
                }
                var r = playing();
                if (!r) {
                  if (L.id !== null || Rt.id !== null || L.active || Rt.active) { cancelL(); cancelR(); }
                  showStick(L.ui, false);
                  showStick(Rt.ui, false);
                  return;
                }
                showStick(L.ui, true);
                showStick(Rt.ui, true);
                var h = S.held, maze = !!r.maze;

                if (L.active) {
                  var nx = L.nx, ny = L.ny;
                  setDir(L.ui, nx, ny);
                  if (maze) {
                    h.KeyA = nx < -DEAD; h.KeyD = nx > DEAD; h.KeyW = ny < -DEAD; h.KeyS = ny > DEAD;
                  } else {
                    h.left = nx < -DEAD; h.right = nx > DEAD;
                    if (r.stage === 'relay') {
                      // Classic tower springboard relay: holding left/right hops every row.
                      L.up = false; L.down = false;
                      if (!r.air) {
                        if (nx < -0.45) S.operate('left');
                        else if (nx > 0.45) S.operate('right');
                      }
                    } else {
                      var up = ny < -0.5, down = ny > 0.5;
                      if (up && !L.up) { L.up = true; S.operate('jump'); }
                      if (!up) L.up = false;
                      if (down && !L.down) { L.down = true; S.operate('dive'); }
                      if (!down) L.down = false;
                    }
                  }
                }

                if (Rt.active) {
                  if (r.stage === 'fight') {
                    var dx = Rt.dirX, dy = Rt.dirY;
                    setDir(Rt.ui, dx, dy);
                    if (maze) {
                      // Isaac-style aim stick: fire straight along the stick direction; no fixed reticle point.
                      if (!h.aim) {
                        var gun = r.gun;
                        if (gun && !(gun.attack > 0)) {
                          S.volley({ x: r.x + dx * 820, y: r.y + dy * 820 }, 820);
                        }
                      }
                    } else {
                      var best = null, bestDot = -Infinity;
                      if (r.en) {
                        for (var i = 0; i < r.en.length; i++) {
                          var e = r.en[i];
                          if (!e || e.dead) continue;
                          var ex = e.x - r.x, ey = -(e.y - r.y);
                          var d = Math.hypot(ex, ey) || 1;
                          var dot = (ex / d) * dx + (ey / d) * dy;
                          if (dot > bestDot) { bestDot = dot; best = e; }
                        }
                      }
                      if (best) { r.target = best; Rt.target = best; }
                      h.KeyL = true; Rt.setKeyL = true;
                    }
                  } else {
                    if (Rt.setKeyL && h) { h.KeyL = false; Rt.setKeyL = false; }
                    if (maze && h && h.aim && h.aim.id === 'neon-right') delete h.aim;
                  }
                }
              }
              requestAnimationFrame(tick);

              // Hardware back button / system back gesture.
              // Movie: skip. Dialog with close button: back. Forced dialog: stay.
              // In a run: pause (never leave the battle). On the home screen: exit.
              window.__neonBack = function () {
                var S = window.__neonRiftShell;
                if (!S) return 'exit';
                if (document.body.classList.contains('neon-hud-open')) {
                  if (menuView && menuView !== 'root') { menuView = 'root'; renderMenu(); return 'handled'; }
                  setDrawer(false); return 'handled';
                }
                if (S.scene) {
                  try { S.action('skipScene'); } catch (err) {}
                  return 'handled';
                }
                if (S.modal) {
                  var d = document.getElementById('modal');
                  if (d && d.querySelector('.close')) {
                    try { S.back(); } catch (err) {}
                  }
                  return 'handled';
                }
                if (S.r && !S.r.ended) {
                  try { S.pause(); } catch (err) {}
                  return 'handled';
                }
                return 'exit';
              };

              // Real window insets from the Android shell -> CSS variables.
              window.__neonSetSafeArea = function (l, t, r, b) {
                var s = document.documentElement.style;
                s.setProperty('--neon-sa-left', l + 'px');
                s.setProperty('--neon-sa-top', t + 'px');
                s.setProperty('--neon-sa-right', r + 'px');
                s.setProperty('--neon-sa-bottom', b + 'px');
                layoutDirty = true; lastMini = '';
                fitHome();
              };
              try {
                var sa = window.NeonShell && window.NeonShell.getSafeArea();
                if (sa) {
                  var p = sa.split(',');
                  window.__neonSetSafeArea(+p[0], +p[1], +p[2], +p[3]);
                }
              } catch (err) {}
              function fitHome() {
                var lobby = document.querySelector('.lobby');
                var splash = document.getElementById('splash');
                if (!lobby || !splash || !home || home.hidden) return;
                lobby.style.zoom = '';
                var cs = getComputedStyle(splash);
                var avail = splash.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
                var need = lobby.getBoundingClientRect().height;
                if (avail > 0 && need > avail + 0.5) {
                  var z = Math.max(0.6, Math.floor((avail / need) * 1000) / 1000);
                  lobby.style.zoom = z;
                  var h2 = lobby.getBoundingClientRect().height;
                  if (h2 > avail + 0.5) {
                    lobby.style.zoom = Math.max(0.6, Math.floor(z * avail / h2 * 1000) / 1000);
                  }
                }
              }
              var fitCount = 0;
              function scheduleFit() { fitHome(); if (fitCount < 6) setTimeout(fitHome, 0); }
              window.addEventListener('resize', function () { fitCount = 0; layoutDirty = true; lastMini = ''; fitHome(); });
              try {
                if (window.MutationObserver && home) {
                  new MutationObserver(function () { fitCount = 0; scheduleFit(); }).observe(home, { childList: true, subtree: true });
                }
              } catch (err) {}
              setTimeout(fitHome, 0);
              setTimeout(fitHome, 150);
              setInterval(function () {
                fitCount++;
                if (fitCount % 5 === 0) fitHome();
              }, 100);
            })();
            """;

    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setBackgroundDrawableResource(R.color.neon_bg);

        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        installInsetsListener();

        webView = new WebView(this);
        webView.addJavascriptInterface(new ShellBridge(), "NeonShell");
        webView.setBackgroundColor(Color.parseColor("#0B0C26"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setTextZoom(100);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(ASSET_DOMAIN)
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse response = assetLoader.shouldInterceptRequest(request.getUrl());
                if (response != null && isIndexPage(request.getUrl())) {
                    return injectShell(response);
                }
                return response;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                applySafeAreaToPage();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                // Keep navigation strictly inside the packaged assets.
                return !("https".equals(url.getScheme()) && ASSET_DOMAIN.equals(url.getHost()));
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, message.message() + " @ " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
        });

        setContentView(webView);
        enterImmersiveMode();
        webView.loadUrl(START_URL);
    }

    private void installInsetsListener() {
        View decor = getWindow().getDecorView();
        decor.setOnApplyWindowInsetsListener((v, insets) -> {
            int l = 0, t = 0, r = 0, b = 0;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars());
                l = bars.left;
                t = bars.top;
                r = bars.right;
                b = bars.bottom;
            } else {
                l = insets.getSystemWindowInsetLeft();
                t = insets.getSystemWindowInsetTop();
                r = insets.getSystemWindowInsetRight();
                b = insets.getSystemWindowInsetBottom();
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                DisplayCutout cutout = insets.getDisplayCutout();
                if (cutout != null) {
                    l = Math.max(l, cutout.getSafeInsetLeft());
                    t = Math.max(t, cutout.getSafeInsetTop());
                    r = Math.max(r, cutout.getSafeInsetRight());
                    b = Math.max(b, cutout.getSafeInsetBottom());
                }
            }
            float density = getResources().getDisplayMetrics().density;
            int sl = Math.round(l / density);
            int st = Math.round(t / density);
            int sr = Math.round(r / density);
            int sb = Math.round(b / density);
            boolean changed;
            synchronized (safeArea) {
                changed = sl != safeArea[0] || st != safeArea[1] || sr != safeArea[2] || sb != safeArea[3];
                if (changed) {
                    safeArea[0] = sl;
                    safeArea[1] = st;
                    safeArea[2] = sr;
                    safeArea[3] = sb;
                }
            }
            if (changed) {
                Log.d(TAG, "safe area css px L/T/R/B = " + sl + "/" + st + "/" + sr + "/" + sb);
                applySafeAreaToPage();
            }
            return insets;
        });
    }

    private void applySafeAreaToPage() {
        if (webView == null || !pageReady) {
            return;
        }
        String js;
        synchronized (safeArea) {
            js = "window.__neonSetSafeArea&&window.__neonSetSafeArea("
                    + safeArea[0] + "," + safeArea[1] + "," + safeArea[2] + "," + safeArea[3] + ")";
        }
        webView.evaluateJavascript(js, null);
    }

    private static boolean isIndexPage(Uri url) {
        if (url == null || !ASSET_DOMAIN.equals(url.getHost())) {
            return false;
        }
        String path = url.getPath();
        return path == null || path.isEmpty() || "/".equals(path)
                || "/index.html".equals(path) || "/index.htm".equals(path);
    }

    /**
     * Reads the packaged index.html, inserts shell CSS, the tiny state hook and
     * the joystick script in memory, and returns the modified HTML.
     * The file in assets is never changed.
     */
    private WebResourceResponse injectShell(WebResourceResponse response) {
        byte[] raw;
        try (InputStream in = response.getData()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
            raw = out.toByteArray();
        } catch (Exception e) {
            Log.w(TAG, "Could not read index.html for shell injection", e);
            return response;
        }

        String html = new String(raw, StandardCharsets.UTF_8);
        // Lock the page zoom so double-taps never zoom the game canvas.
        html = html.replaceAll(
                "<meta name=\"viewport\" content=\"[^\"]*\"",
                "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,minimum-scale=1,user-scalable=no,viewport-fit=cover\"");
        int saL, saT, saR, saB;
        synchronized (safeArea) {
            saL = safeArea[0]; saT = safeArea[1]; saR = safeArea[2]; saB = safeArea[3];
        }
        String css = SHELL_CSS_TEMPLATE
                .replace("__SAL__", String.valueOf(saL))
                .replace("__SAT__", String.valueOf(saT))
                .replace("__SAR__", String.valueOf(saR))
                .replace("__SAB__", String.valueOf(saB));

        int headEnd = html.indexOf("</head>");
        if (headEnd >= 0) {
            html = html.substring(0, headEnd)
                    + "<style id=\"neon-shell\">" + css + "</style>"
                    + html.substring(headEnd);
        }

        // Hook: append to the end of the game IIFE (just before its closing "})();").
        int scriptStart = html.indexOf("<script>", Math.max(0, headEnd));
        if (scriptStart >= 0) {
            int scriptEnd = html.indexOf("</script>", scriptStart);
            int hookPos = scriptEnd > 0 ? html.lastIndexOf("})();", scriptEnd) : -1;
            if (hookPos > scriptStart) {
                html = html.substring(0, hookPos) + SHELL_HOOK_JS + html.substring(hookPos);
            }
        }

        // Joystick runtime script, after the game script.
        int bodyEnd = html.lastIndexOf("</body>");
        if (bodyEnd >= 0) {
            html = html.substring(0, bodyEnd)
                    + "<script id=\"neon-shell-js\">" + SHELL_JS + "</script>"
                    + html.substring(bodyEnd);
        }

        byte[] body = html.getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers,
                new ByteArrayInputStream(body));
    }

    private void enterImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            View decor = getWindow().getDecorView();
            WindowInsetsController controller = decor == null ? null : decor.getWindowInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        // Let the page decide: skip movie, close dialog, pause battle, or allow exit.
        webView.evaluateJavascript(
                "(function(){try{return window.__neonBack?window.__neonBack():'exit'}catch(e){return 'exit'}})()",
                value -> {
                    if (value == null || value.contains("exit")) {
                        finish();
                    }
                });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        enterImmersiveMode();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
