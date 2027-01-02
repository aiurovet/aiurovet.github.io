/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Colours, fonts and wallpaper.

'use strict';

/* THEMING (Material 3) */

function hsl(h, s, l) {
  return `hsl(${h} ${s}% ${l}%)`;
}

function hsla(h, s, l, a) {
  return `hsl(${h} ${s}% ${l}% / ${a})`;
}

// The lightest shade, up to "l", on which white text is easy to read (WCAG AA with a little to spare).
function readable(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const part = (n) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const light = 0.2126 * part(0) + 0.7152 * part(8) + 0.0722 * part(4);
  return 1.05 / (light + 0.05) >= 5.2 || l <= 10 ? l : readable(h, s, l - 1);
}

function buildPalette(accent, dark, black = false) {
  const h = accent.hue;
  const c = accent.chroma == null ? 1 : accent.chroma;
  const s = (v) => Math.round(v * c);
  const S = dark ? s(14) : s(22); // surface chroma
  const glass = {
    '--glass-surface': dark ? hsla(h, S + 4, 16, 0.4) : hsla(h, S, 96, 0.46),
    '--glass-bar': dark ? hsla(h, S, 8, 0.55) : hsla(h, S, 97, 0.6),
    '--glass-tint': dark ? hsla(h, s(55), 30, 0.46) : hsla(h, s(65), 88, 0.56),
    '--glass-border': dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.66)',
    '--glass-edge': dark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.94)',
    '--glass-rim-shadow': dark ? 'rgba(0, 0, 0, 0.44)' : 'rgba(0, 0, 0, 0.08)',
    '--glass-rim-bright': dark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.96)',
    '--glass-rim-cool': dark ? hsla(h, s(80), 76, 0.34) : hsla(h, s(75), 70, 0.5),
    '--glass-rim-warm': dark ? hsla((h + 75) % 360, s(80), 80, 0.3) : hsla((h + 75) % 360, s(80), 80, 0.46),
    '--glass-depth': dark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(0, 0, 0, 0.11)',
    '--glass-sheen': 'rgba(255, 255, 255, 0.3)',
    '--glass-blur': 'blur(10px) saturate(1.4) brightness(1.03)',
    '--glass-optics': 'saturate(1.5) brightness(1.08) contrast(1.03)',
    '--blob-1': dark ? hsla(h, s(55), 30, 0.45) : hsla(h, s(70), 86, 0.9),
    '--blob-2': dark ? hsla((h + 45) % 360, s(40), 24, 0.4) : hsla((h + 45) % 360, s(55), 90, 0.8),
  };
  // The second color sits a third of the way round, and is as easy to read as the first.
  const h3 = (h + 75) % 360;
  Object.assign(glass, dark ? {
    '--tertiary': hsl(h3, s(65), 76), '--on-tertiary': hsl(h3, s(80), 15),
    '--tertiary-container': hsl(h3, s(45), 27), '--on-tertiary-container': hsl(h3, s(80), 90),
  } : {
    '--tertiary': hsl(h3, s(50), readable(h3, s(50), 42)), '--on-tertiary': '#ffffff',
    '--tertiary-container': hsl(h3, s(70), 90), '--on-tertiary-container': hsl(h3, s(65), 16),
  });
  if (dark) {
    // True black saves power on many phones
    const low = black ? [0, 5, 10, 15] : [7, 11, 15, 19];
    return {
      '--primary': hsl(h, s(70), 72), '--on-primary': hsl(h, s(85), 16),
      '--primary-container': hsl(h, s(55), h > 35 && h < 110 ? 26 : 30), '--primary-container-hover': hsl(h, s(55), 36),
      '--on-primary-container': hsl(h, s(80), 90),
      '--primary-shadow': 'rgba(0,0,0,0.4)',
      '--secondary-container': hsl(h, s(25), 32), '--on-secondary-container': hsl(h, s(60), 88),
      '--surface': hsl(h, S, low[0]), '--surface-container': hsl(h, S + 2, low[1]),
      '--surface-container-high': hsl(h, S + 2, low[2]), '--surface-container-highest': hsl(h, S + 2, low[3]),
      '--on-surface': hsl(h, s(12), 92), '--on-surface-variant': hsl(h, s(10), 72),
      '--outline': hsl(h, s(8), 55), '--outline-variant': hsl(h, s(8), 28),
      '--error': hsl(8, 75, 72), '--inverse-surface': hsl(h, s(12), 90),
      '--inverse-on-surface': hsl(h, s(12), 12),
      ...glass,
    };
  }
  return {
    '--primary': hsl(h, s(60), readable(h, s(60), 34)), '--on-primary': '#ffffff',
    '--primary-container': hsl(h, s(65), 88), '--primary-container-hover': hsl(h, s(65), 83),
    '--on-primary-container': hsl(h, s(75), 14),
    '--primary-shadow': `hsl(${h} 60% 34% / 0.35)`,
    '--secondary-container': hsl(h, s(35), 89), '--on-secondary-container': hsl(h, s(55), 18),
    '--surface': hsl(h, S, 98), '--surface-container': hsl(h, S, 95),
    '--surface-container-high': hsl(h, S, 91), '--surface-container-highest': hsl(h, S, 87),
    '--on-surface': hsl(h, s(12), 12), '--on-surface-variant': hsl(h, s(10), 34),
    '--outline': hsl(h, s(8), 60), '--outline-variant': hsl(h, s(10), 84),
    '--error': hsl(4, 75, 40), '--inverse-surface': hsl(h, s(12), 18),
    '--inverse-on-surface': hsl(h, s(12), 96),
    ...glass,
  };
}

// For "Easy to read"
function strongColors(palette, dark) {
  return Object.assign(palette, dark
    ? { '--on-surface': '#ffffff', '--on-surface-variant': '#e6e6e6', '--outline': '#b4b4b4', '--outline-variant': '#8c8c8c' }
    : { '--on-surface': '#000000', '--on-surface-variant': '#262626', '--outline': '#4d4d4d', '--outline-variant': '#737373' });
}

function wallpaperEnabled() {
  return state.settings.wallpaper && state.settings.wallpaper !== 'none';
}

function getWallpaperCss() {
  const w = state.settings.wallpaper;
  if (!w || w === 'none') return '';
  if (w === 'custom') return state.wallpaperData ? `url("${state.wallpaperData}")` : '';
  return (WALLPAPERS[w] && WALLPAPERS[w].css) || '';
}

function introStyleDetail(style) {
  return (INTRO_STYLES[style] || INTRO_STYLES['standard-glow']).detail;
}

function getActiveAccent(sset = state.settings) {
  if (sset.accentSource === 'own') {
    const chroma = sset.ownStrength / 100;
    return { id: 'own', name: t('Your own color'), hue: sset.ownHue, chroma, swatch: [sset.ownHue, Math.round(60 * chroma), 45] };
  }
  if (sset.accentSource === 'device' || sset.accentSource === 'wallpaper') {
    const hue = Number(sset.customAccentHue);
    return { id: 'custom', name: t('Custom'), hue: Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 120, chroma: 1, swatch: [Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 120, 60, 45] };
  }
  return ACCENTS.find((a) => a.id === sset.accent) || ACCENTS[0];
}

function applySettings(onlyLook) {
  const sset = state.settings;
  if (!onlyLook) I18N.apply(sset.lang);
  if (sset.wallpaper === 'custom' && !state.wallpaperData) sset.wallpaper = 'none';
  const accent = getActiveAccent();
  const h = accent.hue;
  const c = accent.chroma == null ? 1 : accent.chroma;
  const sat = (v) => Math.round(v * c);
  const dark = isDarkNow(sset);
  const black = dark && sset.trueBlack;
  const bold = isBold(sset);
  const glass = sset.easyRead || (bold && sset.style === 'bold') ? 'off' : sset.glass;
  const html = document.documentElement;
  html.dataset.scheme = dark ? 'dark' : 'light';
  html.dataset.motion = sset.bounce ? 'full' : 'reduced';
  html.dataset.bounce = sset.bounce ? 'on' : 'off';
  html.dataset.easy = sset.easyRead ? 'on' : 'off';
  html.dataset.glass = glass === 'off' ? 'off' : 'on';
  const wallOn = wallpaperEnabled() && !!getWallpaperCss();
  html.dataset.blobs = (!wallOn && !black && !sset.easyRead && sset.blobs) ? 'on' : 'off';
  html.dataset.wallpaper = wallOn ? 'on' : 'off';
  html.dataset.corners = sset.corners;
  html.dataset.compact = sset.compactList ? 'on' : 'off';
  const rootStyle = html.style;
  const palette = buildPalette(accent, dark, black);
  if (bold) Object.assign(palette, boldColors(accent, dark, black, sset.power));
  else for (const [k, v] of Object.entries(boldColors(accent, dark, black, 'vivid'))) if (k.startsWith('--bo-')) palette[k] = v;
  applyBold(bold);
  if (sset.easyRead) strongColors(palette, dark);
  applyWallSoft();
  document.querySelector('meta[name="theme-color"]').content = palette[bold ? '--bo-b' : '--surface-container'];
  for (const [k, v] of Object.entries(palette)) rootStyle.setProperty(k, v);
  rootStyle.setProperty('--wallpaper-image', wallOn ? getWallpaperCss() : 'none');
  const [frost, body] = { soft: ['14px', '68%'], deep: ['24px', '56%'], ultra: ['38px', '44%'] }[glass] || ['14px', '68%'];
  rootStyle.setProperty('--glass-frost', frost);
  rootStyle.setProperty('--glass-body', body);
  rootStyle.setProperty('--glass-blur', GLASS_BLURS[glass] || GLASS_BLURS.soft);
  rootStyle.setProperty('--glass-blur-mobile', GLASS_BLURS_MOBILE[glass] || GLASS_BLURS_MOBILE.soft);
  rootStyle.setProperty('--glass-optics', GLASS_OPTICS[glass] || GLASS_OPTICS.soft);
  rootStyle.setProperty('--glass-sheen', GLASS_SHEEN[glass] || GLASS_SHEEN.soft);
  const glassNote = $('glass-note');
  if (glassNote) glassNote.textContent = GLASS_NOTES[sset.glass] || GLASS_NOTES.soft;
  if (glass === 'ultra') {
    rootStyle.setProperty('--glass-surface', dark ? hsla(h, 18, 18, 0.6) : hsla(h, 22, 96, 0.66));
    rootStyle.setProperty('--glass-bar', dark ? hsla(h, 14, 10, 0.28) : hsla(h, 18, 98, 0.36));
    rootStyle.setProperty('--glass-tint', dark ? hsla(h, 38, 24, 0.52) : hsla(h, 45, 92, 0.6));
  } else if (glass === 'deep') {
    rootStyle.setProperty('--glass-surface', dark ? hsla(h, 16, 16, 0.5) : hsla(h, 20, 96, 0.56));
    rootStyle.setProperty('--glass-bar', dark ? hsla(h, 12, 9, 0.42) : hsla(h, 16, 98, 0.48));
    rootStyle.setProperty('--glass-tint', dark ? hsla(h, 34, 22, 0.46) : hsla(h, 40, 90, 0.54));
  }
  const glow = GLOW_LEVELS[sset.glow] || GLOW_LEVELS.normal;
  const [g1, g2] = dark ? glow.dark : glow.light;
  rootStyle.setProperty('--blob-1', dark ? hsla(h, sat(55), 30, g1) : hsla(h, sat(70), 86, g1));
  rootStyle.setProperty('--blob-2', dark ? hsla((h + 45) % 360, sat(40), 24, g2) : hsla((h + 45) % 360, sat(55), 90, g2));
  rootStyle.setProperty('--flow-dur', (FLOW_SPEEDS[sset.flowSpeed] || FLOW_SPEEDS.normal) + 's');
  rootStyle.setProperty('--flow-dur2', Math.round((FLOW_SPEEDS[sset.flowSpeed] || FLOW_SPEEDS.normal) * 1.25) + 's');
  html.dataset.text = sset.textSize;
  rootStyle.setProperty('--font-scale', PAGE_TEXT[sset.textSize] || PAGE_TEXT.medium);
  rootStyle.setProperty('--font-body', FONT_FAMILIES[sset.font] || FONT_FAMILIES.system);
  applyCodeStyle(dark || bold, bold);
  applyButtons();
}
