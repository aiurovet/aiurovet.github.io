/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

'use strict';

/* CONSTANTS */

const VERSION = '0.2.63';
const LIB_VERSIONS = { peerjs: '1.5.4', qrcode: '1.5.0' };

const CHUNK_SIZE = 256 * 1024;         // big chunks, but within common WebRTC limits
const HIGH_WATER = 6 * 1024 * 1024;    // pause when buffered this much (below PeerJS's own 8 MB limit)
const LOW_WATER  = 2 * 1024 * 1024;    // resume when buffer drains to this
// Optional TURN relay for networks that block direct connections (guest, school, office Wi-Fi).
// Example: { urls: 'turn:relay.example.com:3478', username: '...', credential: '...' }
// Anything put here is public, so use a provider that issues short-lived or capped credentials.
const RELAY_SERVERS = [];
const PEER_CONFIG = {
  iceServers: [
    ...RELAY_SERVERS,
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};
const JOIN_TIMEOUT_MS = 28000;         // allow slower ICE negotiation
const PEER_PREFIX = 'dropnet-v1-';     // PeerJS id namespace
const DISK_MIN_SIZE = 64 * 1024 * 1024;       // stream files this big to disk instead of memory
const DISK_BATCH = 4 * 1024 * 1024;           // write to disk in batches
const MEMORY_WARN_SIZE = 500 * 1024 * 1024;   // warn when a file this big has to stay in memory
const DISK_PREFIX = 'dropnet-rx-';
const DISK_SEGMENT = 32 * 1024 * 1024;        // each finished piece survives closing the app
const DISK_MAX_AGE_MS = 6 * 60 * 60 * 1000;   // sweep leftover temporary files after this
const ROOM_KEY = 'dropnet-room';              // lets a closed receiver return to its room
const ROOM_MAX_AGE_MS = DISK_MAX_AGE_MS;
const MAX_TEXT_LEN = 100000;
const MAX_CHAT_LEN = 5000;
const MAX_CHAT_LOG = 500;
const PING_MS = 5000;                         // heartbeat while in a room
const LOST_MS = 15000;                        // silence that counts as a lost connection
const RECONNECT_TRIES = 30;
const AWAY_GRACE_MS = 10000;                  // a drop shorter than this is just a hiccup
const PROGRESS_NOTE_MIN = 20 * 1024 * 1024;   // progress notifications only for files this big
const ZIP_MAX_SIZE = 0xF0000000;              // stay clear of the 4 GB ZIP limit
const ZIP_MAX_FILES = 65000;
const SHARE_CACHE = 'dropnet-share';          // filled by sw.js for the Android Share menu
const CODE_LEN = 5;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alikes
const SETTINGS_KEY = 'dropnet-settings';

const ACCENTS = [
  { id: 'green',   name: 'Green',   hue: 150 },
  { id: 'teal',    name: 'Teal',    hue: 175 },
  { id: 'cyan',    name: 'Cyan',    hue: 195 },
  { id: 'blue',    name: 'Blue',    hue: 215 },
  { id: 'indigo',  name: 'Indigo',  hue: 240 },
  { id: 'violet',  name: 'Violet',  hue: 268 },
  { id: 'magenta', name: 'Magenta', hue: 310 },
  { id: 'pink',    name: 'Pink',    hue: 340 },
  { id: 'red',     name: 'Red',     hue: 8   },
  { id: 'orange',  name: 'Orange',  hue: 28  },
  { id: 'amber',   name: 'Amber',   hue: 45  },
  { id: 'lime',    name: 'Lime',    hue: 85  },
  { id: 'spring',  name: 'Spring',  hue: 135 },
  { id: 'sky',     name: 'Sky',     hue: 200 },
  { id: 'lavender', name: 'Lavender', hue: 285 },
  { id: 'rose',    name: 'Rose',    hue: 350 },
  { id: 'coral',   name: 'Coral',   hue: 18  },
  { id: 'sand',    name: 'Sand',    hue: 38, chroma: 0.45, swatch: [38, 35, 55] },
  { id: 'cocoa',   name: 'Cocoa',   hue: 25, chroma: 0.35, swatch: [25, 28, 45] },
  { id: 'slate',   name: 'Slate',   hue: 220, chroma: 0.25, swatch: [220, 22, 50] },
];

const SHAPES = {
  natural: { xs: 0.5,  s: 1,   m: 1.5,  l: 2,    xl: 2.75 },
  full:    { xs: 0.75, s: 1.5, m: 2.25, l: 3,    xl: 4    },
  sharp:   { xs: 0.15, s: 0.25, m: 0.4, l: 0.55, xl: 0.75 },
};

const FONT_SIZES = { small: '14px', medium: '16px', large: '18.5px' };

const FONT_FAMILIES = {
  system: '"Segoe UI", system-ui, -apple-system, sans-serif',
  rounded: '"Varela Round", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, Consolas, "Cascadia Mono", monospace',
};

const FLOW_SPEEDS = { slow: 70, normal: 32, fast: 10 };
const GLOW_LEVELS = {
  dim:    { light: [0.4, 0.35], dark: [0.22, 0.18] },
  normal: { light: [0.65, 0.55], dark: [0.45, 0.38] },
  bright: { light: [0.9, 0.8],  dark: [0.68, 0.58] },
};
const GLASS_BLURS = {
  soft: 'blur(10px) saturate(1.4) brightness(1.03)',
  deep: 'blur(24px) saturate(1.75) brightness(1.05)',
  ultra: 'blur(42px) saturate(2.1) brightness(1.07)',
};
const GLASS_BLURS_MOBILE = {
  soft: 'blur(12px) saturate(1.45)',
  deep: 'blur(18px) saturate(1.65)',
  ultra: 'blur(26px) saturate(1.9)',
};
const GLASS_NOTES = {
  off: 'Off — solid cards with no blur',
  soft: 'Soft — light frosted blur; background colors show through clearly',
  deep: 'Deep — stronger frosted blur with a brighter edge',
  ultra: 'Ultra — heaviest blur and most pronounced glass rim',
};
const GLASS_OPTICS = {
  soft: 'saturate(1.5) brightness(1.08) contrast(1.03)',
  deep: 'saturate(1.75) brightness(1.12) contrast(1.05)',
  ultra: 'saturate(2) brightness(1.16) contrast(1.07)',
};
const GLASS_SHEEN = {
  soft: 'rgba(255, 255, 255, 0.30)',
  deep: 'rgba(255, 255, 255, 0.24)',
  ultra: 'rgba(255, 255, 255, 0.18)',
};

/* Consistent SVG icons: identical on mobile and desktop, every icon matches its label */
const ICON_PATHS = {
  all: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
  download: '<path d="M12 5v14"/><path d="M7 14l5 5 5-5"/>',
  upload: '<path d="M12 19V5"/><path d="M7 10l5-5 5 5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 3.5 3.5 3-3L20 17"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5 15 12l-5 2.5z"/>',
  audio: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  document: '<path d="M7 3h7l5 5v12a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20V4.5A1.5 1.5 0 0 1 7.5 3z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1.2"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  software: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5"/><path d="M12 12v9"/>',
  code: '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m14 5-4 14"/>',
  other: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  settings: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41L9.25 5.35c-.59.24-1.13.57-1.62.94L5.24 5.33c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .43-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.49-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  link: '<path d="M10 13.5a4 4 0 0 0 5.66 0l2.34-2.34a4 4 0 0 0-5.66-5.66L11.1 6.74"/><path d="M14 10.5a4 4 0 0 0-5.66 0L6 12.84a4 4 0 0 0 5.66 5.66l1.24-1.24"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m18.5 16 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  glass: '<path d="M6 4h12l-1 16H7z"/><path d="M7 9c2-1.6 3.5 1.6 5 0s3-1.6 5 0"/><path d="M7.5 4.5c1-1 2-1 3 0"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.3H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/><circle cx="8.5" cy="14.5" r="1"/>',
  wallpaper: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 5.5-5.5L13 16l3-3 4 4"/>',
  sliders: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="17" r="2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  flow: '<path d="M3 8c3-3 6-3 9 0s6 3 9 0"/><path d="M3 16c3-3 6-3 9 0s6 3 9 0"/>',
  bell: '<path d="M6 17h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v5z"/><path d="M10 20h4"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
  tag: '<path d="M3 11.5V5a2 2 0 0 1 2-2h6.5l9 9-8.5 8.5z"/><circle cx="7.5" cy="7.5" r="1"/>',
};

// Mask URLs resolve relative to ux/styles/main.css, where .ui-icon-file is defined.
const ICON_FILES = {
  drop: '../images/drop.svg',
  pick: '../images/pick.svg',
};

function icon(name) {
  const file = ICON_FILES[name];
  if (file) {
    return `<span class="ui-icon ui-icon-file" style="--icon-file: url('${file}?v=${VERSION}')" aria-hidden="true" focusable="false"></span>`;
  }
  const body = ICON_PATHS[name] || ICON_PATHS.other;
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.dataset.icon;
    delete el.dataset.icon;
    if (name) el.innerHTML = icon(name);
  });
}

const CATEGORIES = [
  { id: 'images',    icon: 'image',     name: 'Images'    },
  { id: 'videos',    icon: 'video',     name: 'Videos'    },
  { id: 'audio',     icon: 'audio',     name: 'Audio'     },
  { id: 'documents', icon: 'document',  name: 'Documents' },
  { id: 'archives',  icon: 'archive',   name: 'Archives'  },
  { id: 'software',  icon: 'software',  name: 'Software'  },
  { id: 'code',      icon: 'code',      name: 'Code'      },
  { id: 'other',     icon: 'other',     name: 'Other'     },
];

const EXT_CATEGORY = {};
(function () {
  const byCat = {
    images: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif', 'avif', 'tif', 'tiff', 'ico', 'raw'],
    videos: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'wmv', 'flv', 'mpg', 'mpeg', '3gp'],
    audio: ['mp3', 'wav', 'ogg', 'oga', 'flac', 'm4a', 'aac', 'opus', 'wma', 'aiff', 'mid'],
    documents: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'ods', 'odp', 'txt', 'rtf', 'md', 'epub', 'csv', 'pages', 'key', 'numbers'],
    archives: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'zst', 'iso', 'dmg'],
    software: ['exe', 'msi', 'msix', 'apk', 'deb', 'rpm', 'appimage', 'pkg', 'ipa', 'jar', 'app'],
    code: ['js', 'ts', 'py', 'html', 'htm', 'css', 'json', 'xml', 'yml', 'yaml', 'java', 'c', 'cpp', 'h', 'cs', 'sh', 'bash', 'ps1', 'bat', 'cmd', 'swift', 'kt', 'rs', 'go', 'rb', 'php', 'sql', 'dart', 'toml', 'ini'],
  };
  for (const [cat, exts] of Object.entries(byCat)) {
    for (const ext of exts) EXT_CATEGORY[ext] = cat;
  }
})();

const DEFAULT_SETTINGS = {
  lang: 'auto',
  accent: 'green',
  accentSource: 'manual', // manual | device | wallpaper
  customAccentHue: 120,
  theme: 'system',
  font: 'system',
  textSize: 'medium',
  corners: 'natural',
  sort: 'added',
  glass: 'soft',
  flowSpeed: 'normal',
  glow: 'normal',
  blobs: true,
  intro: true,
  introStyle: 'standard-glow',
  introDetail: 'standard',
  startScreen: 'home',
  autoJoin: true,
  toasts: true,
  rememberCode: false,
  wakeLock: true,
  notifyFiles: true,
  notifyTransfers: true,
  notifyChat: true,
  bounce: true,
  autoDownload: false,
  autoCopyCode: false,
  compactList: false,
  wallpaper: 'none',
  deviceName: '',
  shortcuts: { drop: 'D', pick: 'P', settings: 'S', back: 'Escape', shortcuts: '?', share: 'Ctrl+Enter' },
};

const DEFAULT_SHORTCUTS = { ...DEFAULT_SETTINGS.shortcuts };
const SHORTCUT_ACTIONS = [
  { id: 'drop',      label: 'Drop files' },
  { id: 'pick',      label: 'Pick up files' },
  { id: 'settings',  label: 'Settings' },
  { id: 'back',      label: 'Back / Close' },
  { id: 'shortcuts', label: 'Keyboard shortcuts' },
  { id: 'share',     label: 'Drop on the network' },
];

const INTRO_STYLES = {
  'simple-pop':     { detail: 'simple',   label: t('Simple: quick pop.') },
  'simple-fade':    { detail: 'simple',   label: t('Simple: clean fade.') },
  'standard-glow':  { detail: 'standard', label: t('Standard: glow and stagger.') },
  'standard-slide': { detail: 'standard', label: t('Standard: slide and settle.') },
  'rich-spin':      { detail: 'rich',     label: t('Rich: spin, blur and ripple.') },
  'rich-spark':     { detail: 'rich',     label: t('Rich: sparks and sweep.') },
};

const WALLPAPERS = {
  aurora: { css: 'radial-gradient(circle at 15% 20%, #7cf7d4 0%, transparent 28%), radial-gradient(circle at 80% 15%, #7aa7ff 0%, transparent 30%), linear-gradient(135deg, #10243a, #1d6a63 45%, #4d6edb)', hue: 175 },
  sunset: { css: 'radial-gradient(circle at 20% 15%, #ffd28a 0%, transparent 30%), radial-gradient(circle at 80% 20%, #ff8f8f 0%, transparent 35%), linear-gradient(135deg, #5d2440, #d96b5a 45%, #ffbf7a)', hue: 12 },
  ocean:  { css: 'radial-gradient(circle at 20% 20%, #9be7ff 0%, transparent 30%), radial-gradient(circle at 80% 30%, #5ca9ff 0%, transparent 35%), linear-gradient(135deg, #08253d, #0d5f8a 45%, #2ea7a1)', hue: 200 },
  forest: { css: 'radial-gradient(circle at 20% 20%, #d8f2a6 0%, transparent 28%), radial-gradient(circle at 75% 25%, #7fd89a 0%, transparent 32%), linear-gradient(135deg, #102418, #2d6a44 45%, #88a65a)', hue: 132 },
  dusk:   { css: 'radial-gradient(circle at 25% 20%, #ffd6a6 0%, transparent 24%), radial-gradient(circle at 75% 30%, #c79bff 0%, transparent 35%), linear-gradient(135deg, #25143f, #6f4aa6 45%, #d07aa8)', hue: 285 },
  rose:   { css: 'radial-gradient(circle at 20% 20%, #ffd9e8 0%, transparent 30%), radial-gradient(circle at 80% 25%, #ffb3c8 0%, transparent 32%), linear-gradient(135deg, #4b1f34, #b85f86 45%, #f0a6b8)', hue: 340 },
  slate:  { css: 'radial-gradient(circle at 20% 20%, #d7e3ef 0%, transparent 28%), radial-gradient(circle at 80% 25%, #9fb3c9 0%, transparent 34%), linear-gradient(135deg, #1d2733, #526273 45%, #8a9aa8)', hue: 210 },
  meadow: { css: 'radial-gradient(circle at 20% 20%, #e7ffd0 0%, transparent 28%), radial-gradient(circle at 75% 25%, #9fe3a8 0%, transparent 34%), linear-gradient(135deg, #1f4a2d, #6db07a 45%, #d8efb0)', hue: 120 },
  peach:  { css: 'radial-gradient(circle at 18% 20%, #fff0d6 0%, transparent 28%), radial-gradient(circle at 78% 25%, #ffc2a3 0%, transparent 34%), linear-gradient(135deg, #c96d5a, #f3a97a 45%, #ffd7b8)', hue: 22 },
  night:  { css: 'radial-gradient(circle at 20% 20%, #8fb3ff 0%, transparent 24%), radial-gradient(circle at 78% 25%, #7a6bff 0%, transparent 30%), linear-gradient(135deg, #081225, #1a2f5a 45%, #4b4fa3)', hue: 228 },
  citrus: { css: 'radial-gradient(circle at 18% 20%, #fff59a 0%, transparent 28%), radial-gradient(circle at 78% 25%, #ffd36f 0%, transparent 34%), linear-gradient(135deg, #c98a1e, #f2c94c 45%, #fff2a8)', hue: 45 },
  berry:  { css: 'radial-gradient(circle at 20% 20%, #ffc0dd 0%, transparent 28%), radial-gradient(circle at 78% 25%, #d59cff 0%, transparent 34%), linear-gradient(135deg, #4a1d4f, #a04b8f 45%, #e07fb1)', hue: 315 },
};
const WALLPAPER_KEY = 'dropnet-wallpaper';

/* STATE */

const state = {
  role: null,                 // 'drop' | 'pick'
  filter: 'all',
  settingsTab: 'look',
  settingsSearch: '',
  peer: null,
  code: '',

  files: [],                  // host: { uid, name, size, mime, category, file }
  texts: [],                  // host: { uid, text }
  live: false,
  members: new Map(),         // host: rejoin token -> { name, joinedAt, conn }
  hostName: '',
  chat: [],                   // { id, name, text, quote, at, mine, sent }
  chatUnread: 0,
  chatQuote: '',
  conns: new Map(),           // host: peerId -> connection
  devices: new Map(),         // host: peerId -> device name
  sendStatus: new Map(),      // host: peerId -> active send progress
  joinRequests: [],           // host: pending connection approvals
  activeJoinRequest: null,

  rx: {
    conn: null,
    files: [],                // received manifest entries
    texts: [],                // received text snippets
    waiting: null,            // uid requested but not started yet
    cancelling: null,         // uid being cancelled
    partial: null,            // interrupted transfer waiting to resume
    token: '',                // lets this device rejoin the same room without a new PIN
    reconnecting: false,
    fresh: false,             // the app was closed and opened again
    release: null,            // frees the lock that marks this tab as the one in the room
    asking: false,            // the sender is deciding whether to keep sharing
    run: 0,                   // changes whenever a session ends, so old retries stop
    wake: null,               // ends the current retry delay early
    beat: null,
    lastSeen: 0,
    filter: 'all',
    saves: new Map(),         // uid -> { url }
    queue: [],                // uids waiting to be fetched
    active: null,             // { uid, name, mime, size, parts, received }
    deviceCount: 0,
    pendingManual: new Set(),
    dropAnimated: false,
  },

  settings: { ...DEFAULT_SETTINGS },
  settingsTab: 'general',
  uidSeq: 0,
  toastTimer: null,
  updateVersion: null,
  installPrompt: null,
  introTimer: null,
  morphTimer: null,
  firstShow: true,
  wakeLock: null,
  wallpaperData: '',
};

/* SHORTCUTS */

const $ = (id) => document.getElementById(id);
const byCat = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

/* MAIN */

const Main = {

  /* ---- NAVIGATION ---- */

  onClickHome() {
    Main.stopPeer();
    if (state.role === 'pick') resetReceiver();
    showScreen('home');
  },

  onClickBack() {
    // Settings and Chat sit on top of an open room, so closing them must not close the room.
    const back = sessionScreen();
    if (back && ['settings', 'chat'].includes(currentScreen())) {
      if (back === 'drop') renderDropList();
      else renderRxList();
      showScreen(back);
      return;
    }
    Main.onClickHome();
  },

  /* ---- CHAT ---- */

  onClickChat() {
    if (!sessionScreen()) return;
    state.chatUnread = 0;
    showScreen('chat');
    renderChat();
    $('chat-input').focus();
  },

  onReplyText(text) {
    state.chatQuote = String(text).slice(0, 200);
    Main.onClickChat();
  },

  onClearQuote() {
    state.chatQuote = '';
    renderChatQuote();
  },

  onSendChat() {
    sendChat();
  },

  onCopyChat() {
    if (!state.chat.length) { toast(t('No messages yet')); return; }
    copyText(state.chat.map((x) => `[${chatTime(x.at)}] ${x.name}: ${x.quote ? '"' + x.quote + '" - ' : ''}${x.text}`).join('\n'), t('Chat copied'));
  },

  onClickReconnect() {
    reconnect();
  },

  onClickDrop() {
    state.role = 'drop';
    showScreen('drop');
    state.filter = 'all';
    renderChips('drop-chips', state.files, state.filter);
    renderDropList();
  },

  onClickPick() {
    unlockAudio();
    state.role = 'pick';
    showScreen('pick');
    $('code-input').value = '';
    if (state.settings.rememberCode) {
      try {
        const last = localStorage.getItem('dropnet-last-code');
        if (last) $('code-input').value = last;
      } catch (err) { /* ignore */ }
    }
    $('name-input').value = state.settings.deviceName || guessDeviceName();
    setPickStatus('');
  },

  onClickSettings() {
    showScreen('settings');
    renderSettings();
  },

  onClickSettingsTab(tab) {
    state.settingsTab = tab;
    renderSettings();
  },

  onClickShortcuts() {
    state.settingsTab = 'shortcuts';
    renderSettings();
  },

  onClickAppearance() {
    stopShortcutCapture();
    state.settingsTab = 'look';
    renderSettings();
  },

  onClickEditShortcut(actionId) {
    startShortcutCapture(actionId);
  },

  onChangeShortcut(actionId, key) {
    applyShortcut(actionId, key);
  },

  onClickResetShortcuts() {
    stopShortcutCapture();
    state.settings.shortcuts = { ...DEFAULT_SHORTCUTS };
    saveSettings();
    renderSettings();
    refreshShortcutHints();
    toast(t('Shortcuts reset to defaults'), true);
  },

  onSettingsSearch(value) {
    // keep spaces as typed for matching (e.g. "liquid glass")
    state.settingsSearch = String(value || '');
    renderSettings();
  },

  onCloseSettingInfo() {
    closeSettingInfo();
  },

  onAcceptJoin() {
    acceptJoinRequest();
  },

  onDeclineJoin() {
    declineJoinRequest();
  },

  /* ---- HOST: FILES ---- */

  onClickAddFiles() {
    $('file-input').click();
  },

  onClickAddFolder() {
    $('folder-input').click();
  },

  async onFolderChosen(fileList) {
    const items = [...fileList].map((file) => ({ path: file.webkitRelativePath || file.name, file }));
    const groups = new Map();
    for (const it of items) {
      const root = it.path.split('/')[0];
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(it);
    }
    if (!groups.size) { toast(t('That folder is empty')); return; }
    for (const [root, list] of groups) await addFolder(root, list);
  },

  onClickAddText() {
    const box = $('text-composer');
    box.hidden = !box.hidden;
    if (!box.hidden) $('text-draft').focus();
  },

  onClickSaveText() {
    if (addText($('text-draft').value)) {
      $('text-draft').value = '';
      $('text-composer').hidden = true;
    }
  },

  onRemoveText(uid) {
    state.texts = state.texts.filter((x) => x.uid !== uid);
    onHostFilesChanged();
  },

  onFilesChosen(fileList) {
    let added = 0;
    for (const file of fileList) {
      state.files.push({
        uid: ++state.uidSeq,
        name: file.name || 'unnamed',
        size: file.size,
        mime: file.type || '',
        category: categorize(file),
        file,
      });
      added++;
    }
    if (added > 0) {
      toast(added === 1 ? t('Added 1 file') : t('Added {n} files', { n: added }));
      state.filter = 'all';
      onHostFilesChanged();
    }
  },

  onFileCategoryChange(uid, value) {
    const entry = state.files.find((f) => f.uid === uid);
    if (entry) {
      entry.category = value;
      onHostFilesChanged();
    }
  },

  onRemoveFile(uid) {
    state.files = state.files.filter((f) => f.uid !== uid);
    onHostFilesChanged();
  },

  onClickFilter(catId) {
    if (state.role === 'drop') {
      state.filter = catId;
      renderChips('drop-chips', state.files, state.filter);
      renderDropList();
    } else {
      state.rx.filter = catId;
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    }
  },

  onCancelSend(peerId) {
    const conn = state.conns.get(peerId);
    const job = conn && conn._jobs && conn._jobs.find((j) => !j.cancelled);
    if (job) job.cancelled = 'sender';
  },

  /* ---- HOST: NETWORK ---- */

  async onClickGoLive() {
    unlockAudio();
    if (state.files.length === 0 && state.texts.length === 0) {
      toast(t('Add some files first'));
      return;
    }
    if (state.live) {
      $('live-panel').hidden = false;
      return;
    }
    if (!window.Peer) {
      toast(t('Network library failed to load - check the connection'));
      return;
    }
    askNotifications();
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = makeCode();
      try {
        await openHostPeer(code);
        state.code = code;
        state.live = true;
        state.hostName = state.settings.deviceName || guessDeviceName();
        watchLast = Date.now();
        clearInterval(state.watch);
        state.watch = setInterval(watchDevices, PING_MS);
        renderDropList();
        refreshChatButtons();
        $('live-panel').hidden = false;
        $('live-code').textContent = code.split('').join(' ');
        $('live-link').textContent = shareUrl();
        renderQr();
        try { localStorage.setItem('dropnet-last-code', state.code); } catch (err) { /* ignore */ }
        requestWakeLock();
        if (state.settings.autoCopyCode) {
          try { await navigator.clipboard.writeText(state.code); toast(t('Room is open - code copied')); }
          catch (err) { toast(t('Room is open - share the code or link')); }
        } else {
          toast(t('Room is open - share the code or link'));
        }
        return;
      } catch (err) {
        if (err && err.type === 'unavailable-id') continue; // code taken, retry
        toast(describePeerError(err));
        return;
      }
    }
    toast(t('Could not find a free room code - try again'));
  },

  onClickCopyCode() {
    const code = state.code;
    if (!code) return;
    copyText(code, t('Code copied'), t('Code: ') + code);
  },

  onClickCopyLink() {
    if (!state.code) return;
    copyText(shareUrl(), t('Link copied'));
  },

  async onClickShare() {
    if (!state.code) return;
    const url = shareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('DropNet room'),
          text: t('Join my DropNet room with code {code}', { code: state.code }),
          url,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // fall through to copy
      }
    }
    copyText(url, t('Link copied'));
  },

  onClickStop() {
    Main.stopPeer();
    toast(t('Sharing stopped'));
  },


  /* ---- RECEIVER ---- */

  async onClickJoin() {
    unlockAudio();
    const code = $('code-input').value.trim().toUpperCase();
    const name = $('name-input').value.trim() || guessDeviceName();
    state.settings.deviceName = name;
    saveSettings();
    if (!/^[A-Z0-9]{5}$/.test(code)) {
      setPickStatus(t('Enter the 5-character room code'), true);
      return;
    }
    if (!window.Peer) {
      setPickStatus(t('Network library failed to load - check the connection'), true);
      return;
    }
    askNotifications();
    setPickStatus(t('Connecting…'));
    $('btn-join').disabled = true;
    state.code = code;
    try {
      await joinRoom(code, name, (msg) => setPickStatus(msg));
      showScreen('browse');
      $('browse-code').textContent = code;
      $('browse-devices').textContent = '';
      setBrowseStatus(t('Waiting for the sender to accept\u2026'));
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    } catch (err) {
      hideJoinWaitOverlay();
      setPickStatus(describePeerError(err), true);
    } finally {
      $('btn-join').disabled = false;
    }
  },

  onCancelJoinWait() {
    hideJoinWaitOverlay();
    Main.stopPeer();
    resetReceiver();
    showScreen('pick');
    setPickStatus(t('Join cancelled'), false);
  },

  stopPeer,

  onClickLeave() {
    hideJoinWaitOverlay();
    Main.stopPeer();
    resetReceiver();
    showScreen('home');
  },

  onSaveFile(uid) {
    unlockAudio();
    const saved = state.rx.saves.get(uid);
    if (saved) {
      triggerDownload(saved.url, nameOf(uid));
      return;
    }
    if (!state.rx.reconnecting && (!state.rx.conn || !state.rx.conn.open)) {
      toast(t('Not connected - the sender may have left'));
      return;
    }
    if (state.rx.active && state.rx.active.uid === uid) return;
    if (state.rx.waiting === uid) return;
    if (state.rx.queue.some((q) => (q && q.uid ? q.uid : q) === uid)) return;
    state.rx.queue.push({ uid, manual: true });
    pumpQueue();
  },

  onCancelFile(uid) {
    cancelRxFile(uid);
  },

  onClickScan() {
    startScan();
  },

  onCancelScan() {
    stopScan();
  },

  onClickPickUpAll() {
    unlockAudio();
    if (!state.rx.reconnecting && (!state.rx.conn || !state.rx.conn.open)) {
      toast(t('Not connected - the sender may have left'));
      return;
    }
    const visible = sortFiles(state.rx.files.filter((f) => state.rx.filter === 'all' || f.category === state.rx.filter));
    let added = 0;
    for (const f of visible) {
      if (state.rx.saves.has(f.uid)) continue;
      if (state.rx.active && state.rx.active.uid === f.uid) continue;
      if (state.rx.queue.some((q) => (q && q.uid ? q.uid : q) === f.uid)) continue;
      if (state.rx.waiting === f.uid) continue;
      state.rx.queue.push({ uid: f.uid, manual: true });
      added++;
    }
    if (!added) {
      toast(visible.length ? t('All files are already saved or queued') : t('No files to pick up'));
      return;
    }
    toast(t('Picking up {n} {files}…', { n: added, files: t(added === 1 ? 'file' : 'files') }));
    pumpQueue();
  },

  /* ---- SETTINGS ---- */

  onClickAccent(id) {
    state.settings.accent = id;
    state.settings.accentSource = 'manual';
    saveSettings();
    applySettings();
    renderSettings();
  },

  onClickTheme(value) {
    Main.onClickSetting('theme', value);
  },

  onClickSetting(prop, value) {
    state.settings[prop] = value;
    saveSettings();
    applySettings();
    renderSettings();
    if (prop === 'sort') {
      const screen = currentScreen();
      if (screen === 'drop') renderDropList();
      else if (screen === 'browse') renderRxList();
    }
  },

  onChangeMotion(on) {
    state.settings.bounce = on;
    saveSettings();
  },

  onChangeIntro(on) {
    state.settings.intro = on;
    saveSettings();
  },

  onChangeIntroStyle(value) {
    if (!INTRO_STYLES[value]) return;
    state.settings.introStyle = value;
    state.settings.introDetail = introStyleDetail(value);
    saveSettings();
    renderSettings();
  },

  onClickWallpaper(id) {
    if (id === 'custom' && !state.wallpaperData) {
      Main.onClickChooseWallpaper();
      return;
    }
    state.settings.wallpaper = id;
    saveSettings();
    applySettings();
    renderSettings();
    if (id !== 'none') toast(t('Wallpaper on - ambient flow is off'));
  },

  async onClickMatchDeviceColor() {
    const hue = await getDeviceAccentHue();
    if (hue == null) {
      toast(t('Device color match is not available on this browser/OS'));
      return;
    }
    state.settings.accentSource = 'device';
    state.settings.customAccentHue = hue;
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Matched device colors'));
  },

  async onClickMatchWallpaper() {
    let hue = getWallpaperAccentHue();
    if (hue == null && state.settings.wallpaper === 'custom' && state.wallpaperData) {
      hue = await computeCustomWallpaperHue(state.wallpaperData);
      if (hue != null) state.customWallpaperHue = hue;
    }
    if (hue == null) {
      toast(t('Pick a wallpaper first'));
      return;
    }
    state.settings.accentSource = 'wallpaper';
    state.settings.customAccentHue = hue;
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Matched wallpaper colors'));
  },

  onClickChooseWallpaper() {
    $('wallpaper-input').click();
  },

  async onWallpaperChosen(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      toast(t('Pick an image file'));
      return;
    }
    try {
      const dataUrl = await readImageAsWallpaper(file);
      state.wallpaperData = dataUrl;
      try { localStorage.setItem(WALLPAPER_KEY, dataUrl); }
      catch (err) {
        state.wallpaperData = '';
        toast(t('That image is too large to save as wallpaper'));
        return;
      }
      state.settings.wallpaper = 'custom';
      state.customWallpaperHue = await computeCustomWallpaperHue(dataUrl);
      saveSettings();
      applySettings();
      renderSettings();
      toast(t('Wallpaper applied'));
    } catch (err) {
      toast(t('Could not load that image'));
    } finally {
      const inp = $('wallpaper-input');
      if (inp) inp.value = '';
    }
  },

  onClickClearWallpaper() {
    state.wallpaperData = '';
    try { localStorage.removeItem(WALLPAPER_KEY); } catch (err) { /* ignore */ }
    if (state.settings.wallpaper === 'custom') state.settings.wallpaper = 'none';
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Wallpaper image removed'));
  },

  onClickFlowSpeed(value) {
    if (wallpaperEnabled()) { toast(t('Turn off wallpaper to use ambient flow'), true); return; }
    Main.onClickSetting('flowSpeed', value);
  },

  onClickFlowSetting(prop, value) {
    if (wallpaperEnabled() && (prop === 'flowSpeed' || prop === 'glow')) {
      toast(t('Turn off wallpaper to use ambient flow'), true);
      return;
    }
    Main.onClickSetting(prop, value);
  },

  onChangeBlobs(on) {
    if (wallpaperEnabled()) {
      toast(t('Turn off wallpaper to use ambient flow'), true);
      renderSettings();
      return;
    }
    state.settings.blobs = on;
    saveSettings();
    applySettings();
  },

  onChangeAutoJoin(on) {
    state.settings.autoJoin = on;
    saveSettings();
  },

  onChangeToasts(on) {
    state.settings.toasts = on;
    saveSettings();
  },

  onChangeRememberCode(on) {
    state.settings.rememberCode = on;
    saveSettings();
  },

  onChangeWake(on) {
    state.settings.wakeLock = on;
    saveSettings();
    if (!on) releaseWakeLock();
  },

  onChangeNotifyTransfers(on) {
    state.settings.notifyTransfers = on;
    saveSettings();
    askNotifications();
  },

  onChangeNotifyChat(on) {
    state.settings.notifyChat = on;
    saveSettings();
    askNotifications();
  },

  onChangeNotify(on) {
    state.settings.notifyFiles = on;
    saveSettings();
  },

  async onClickTestNotification() {
    const sent = await showSystemNotification(t('DropNet test'), {
      body: '\u{1F4E5} "photo.png" arrived from the network',
      tag: 'dropnet-test',
    }, true);
    toast(sent ? t('Test notification sent') : t('Notifications are blocked - check this site\'s browser settings'), true);
  },

  onChangeAutoDownload(on) {
    state.settings.autoDownload = on;
    saveSettings();
  },

  onChangeAutoCopy(on) {
    state.settings.autoCopyCode = on;
    saveSettings();
  },

  onChangeCompact(on) {
    state.settings.compactList = on;
    saveSettings();
    applySettings();
  },

  onChangeName(value) {
    state.settings.deviceName = value.trim();
    saveSettings();
  },

  async onClickCheckUpdates() {
    const btn = $('btn-check-updates');
    if (state.updateVersion) {
      location.href = location.pathname + '?v=' + encodeURIComponent(state.updateVersion);
      return;
    }
    btn.disabled = true;
    btn.textContent = t('Checking…');
    setAboutStatus('update-status', '');
    try {
      if (!/^https?:$/.test(location.protocol)) throw new Error('local file');
      const res = await fetch('version.json?check=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('bad response');
      const data = await res.json();
      const latest = String(data.version || '').trim();
      if (!/^\d+(\.\d+)*$/.test(latest)) throw new Error('bad version');
      if (compareVersions(latest, VERSION) > 0) {
        state.updateVersion = latest;
        btn.textContent = t('Update now');
        setAboutStatus('update-status', t('Version {latest} is available. Tap Update now to reload DropNet.', { latest }));
        toast(t('Version {latest} is available. Tap Update now to reload DropNet.', { latest }), true);
      } else {
        setAboutStatus('update-status', t("You're up to date - v{version}.", { version: VERSION }));
        toast(t("You're up to date - v{version}.", { version: VERSION }), true);
      }
    } catch (err) {
      const msg = location.protocol === 'file:'
        ? t('Updates can only be checked from the hosted app.')
        : t('Could not check for updates. Check your connection and try again.');
      setAboutStatus('update-status', msg);
      toast(msg, true);
    } finally {
      btn.disabled = false;
      if (!state.updateVersion) btn.textContent = t('Check for updates');
    }
  },

  onClickInstallApp() {
    if (isStandalone()) {
      setAboutStatus('install-status', t('DropNet is already installed on this device.'));
      toast(t('DropNet is already installed'), true);
      return;
    }
    if (state.installPrompt) {
      state.installPrompt.prompt();
      state.installPrompt.userChoice.then((choice) => {
        if (choice.outcome === 'accepted') {
          setAboutStatus('install-status', t('Installing DropNet\u2026'));
          toast(t('Installing DropNet\u2026'), true);
        } else {
          setAboutStatus('install-status', t('Install cancelled. You can try again any time.'));
        }
        state.installPrompt = null;
        refreshInstallButton();
      }).catch(() => {
        setAboutStatus('install-status', t('Install did not start. You can try again any time.'));
        state.installPrompt = null;
        refreshInstallButton();
      });
      return;
    }
    const msg = location.protocol === 'file:'
      ? t('Open DropNet from airovet.com to install it.')
      : t('Open your browser menu, then choose Install app or Add to Home screen.');
    setAboutStatus('install-status', msg);
    toast(msg, true);
  },

  onChangeLang(value) {
    state.settings.lang = I18N_LANGS.some((l) => l.id === value) ? value : 'auto';
    saveSettings();
    applySettings();
    renderSettings();
    renderChips('drop-chips', state.files, state.filter);
    renderDropList();
    if (state.rx) {
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    }
    $('btn-go-live').textContent = state.live ? t('Room is open ↓') : t('Drop on the network');
    showScreen(currentScreen());
    if (state.activeJoinRequest) showJoinRequest(state.activeJoinRequest);
  },

  onClickResetSettings() {
    state.settings = { ...DEFAULT_SETTINGS };
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Settings reset'));
  },
};

/* SCREENS */

const SCREEN_TITLES = {
  home: null, drop: null, pick: 'Pick up files', browse: 'Pick up files', chat: 'Chat',
  settings: 'Settings',
};

function currentScreen() {
  for (const el of document.querySelectorAll('.screen')) {
    if (!el.hidden) return el.id.replace('screen-', '');
  }
  return 'home';
}

function getShortcuts() {
  return { ...DEFAULT_SHORTCUTS, ...(state.settings.shortcuts || {}) };
}

function normalizeShortcutKey(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (!v || v.length > 12) return null;
  const low = v.toLowerCase();
  if (['ctrl+enter', 'cmd+enter', 'escape', 'space'].includes(low)) return low === 'ctrl+enter' ? 'Ctrl+Enter' : low === 'cmd+enter' ? 'Cmd+Enter' : low === 'escape' ? 'Escape' : 'Space';
  if (/^f\d{1,2}$/.test(low)) return 'F' + low.slice(1);
  if (v.length === 1 && v !== ' ') return v.toUpperCase();
  return null;
}

function shortcutFromEvent(e) {
  if (['Shift', 'Control', 'Alt', 'Meta', 'Dead', 'Process'].includes(e.key)) return null;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.altKey) return e.metaKey ? 'Cmd+Enter' : 'Ctrl+Enter';
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  return normalizeShortcutKey(e.key === ' ' ? 'Space' : e.key);
}

function shortcutMatches(e, value) {
  const key = normalizeShortcutKey(value);
  if (!key) return false;
  const low = key.toLowerCase();
  if (low === 'ctrl+enter') return (e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.altKey;
  if (low === 'cmd+enter') return e.metaKey && e.key === 'Enter' && !e.altKey;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (low === 'escape') return e.key === 'Escape';
  if (low === 'space') return e.key === ' ';
  return e.key.toLowerCase() === low;
}

function formatShortcut(value) {
  const key = normalizeShortcutKey(value) || '';
  if (key === 'Space') return 'Space';
  if (key === 'Escape') return 'Esc';
  return key;
}

function addShortcutHints() {
  const hints = [
    { sel: '#screen-home .action-card[onclick*="Drop"] .action-card-title', id: 'drop' },
    { sel: '#screen-home .action-card[onclick*="Pick"] .action-card-title', id: 'pick' },
    { sel: '#btn-settings', id: 'settings', pos: 'after' },
    { sel: '#btn-go-live', id: 'share' },
    { sel: '#settings-look [onclick*="Shortcuts"]', id: 'shortcuts', pos: 'after' },
  ];
  for (const h of hints) {
    const el = document.querySelector(h.sel);
    if (!el || el.querySelector('.kbd-hint') || el.nextElementSibling?.classList?.contains('kbd-hint')) continue;
    const k = document.createElement('span');
    k.className = 'kbd-hint';
    k.dataset.hint = h.id;
    k.textContent = formatShortcut(getShortcuts()[h.id]);
    k.setAttribute('aria-hidden', 'true');
    if (h.pos === 'after') el.insertAdjacentElement('afterend', k);
    else el.appendChild(k);
  }
  refreshShortcutHints();
}

function refreshShortcutHints() {
  const sc = getShortcuts();
  document.querySelectorAll('.kbd-hint[data-hint]').forEach((el) => {
    el.textContent = formatShortcut(sc[el.dataset.hint]);
  });
}

function renderShortcuts() {
  const list = $('shortcut-list');
  if (!list) return;
  const sc = getShortcuts();
  list.innerHTML = '';
  for (const action of SHORTCUT_ACTIONS) {
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    const name = document.createElement('span');
    name.textContent = t(action.label);
    const keys = document.createElement('span');
    keys.className = 'shortcut-keys';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shortcut-key shortcut-edit' + (list.dataset.listening === action.id ? ' listening' : '');
    btn.dataset.action = action.id;
    btn.onclick = () => Main.onClickEditShortcut(action.id);
    btn.textContent = list.dataset.listening === action.id ? t('Press a key…') : formatShortcut(sc[action.id]);
    btn.setAttribute('aria-label', t('Press a key') + ' — ' + t(action.label));
    keys.appendChild(btn);
    row.append(name, keys);
    list.appendChild(row);
  }
}

let shortcutCaptureHandler = null;

function stopShortcutCapture() {
  if (shortcutCaptureHandler) {
    document.removeEventListener('keydown', shortcutCaptureHandler, true);
    shortcutCaptureHandler = null;
  }
  const list = $('shortcut-list');
  if (list) delete list.dataset.listening;
  renderShortcuts();
}

function applyShortcut(actionId, key) {
  const normalized = normalizeShortcutKey(key);
  if (!normalized) return;
  const sc = getShortcuts();
  const conflict = SHORTCUT_ACTIONS.find((a) => a.id !== actionId && sc[a.id].toLowerCase() === normalized.toLowerCase());
  if (conflict) sc[conflict.id] = sc[actionId]; // swap so neither action is left blank
  sc[actionId] = normalized;
  state.settings.shortcuts = sc;
  saveSettings();
  renderSettings();
  refreshShortcutHints();
  toast(conflict ? t('Shortcut swapped with') + ' ' + t(conflict.label) : t('Shortcut saved') + ': ' + formatShortcut(normalized), true);
}

function startShortcutCapture(actionId) {
  stopShortcutCapture();
  if (!SHORTCUT_ACTIONS.some((a) => a.id === actionId)) return;
  const list = $('shortcut-list');
  if (list) list.dataset.listening = actionId;
  renderShortcuts();
  shortcutCaptureHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stopShortcutCapture();
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stopShortcutCapture();
      applyShortcut(actionId, DEFAULT_SHORTCUTS[actionId]);
      return;
    }
    const key = shortcutFromEvent(e);
    if (!key) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    stopShortcutCapture();
    applyShortcut(actionId, key);
  };
  document.addEventListener('keydown', shortcutCaptureHandler, true);
}

function editableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function onGlobalKeydown(e) {
  if (e.defaultPrevented) return;
  if (editableTarget(e.target)) return;
  const ov = $('setting-info-overlay');
  if (ov && ov.classList.contains('open')) return;
  if (state.activeJoinRequest) return;
  if (!$('scan-overlay').hidden) { if (e.key === 'Escape') { stopScan(); e.preventDefault(); } return; }
  const screen = currentScreen();
  const sc = getShortcuts();

  if (shortcutMatches(e, sc.share)) {
    if (screen === 'drop' && !state.live) { Main.onClickGoLive(); e.preventDefault(); }
    return;
  }
  if (shortcutMatches(e, sc.back)) {
    if (screen === 'settings' && state.settingsTab === 'shortcuts') { Main.onClickAppearance(); e.preventDefault(); }
    else if (screen !== 'home') { Main.onClickBack(); e.preventDefault(); }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (shortcutMatches(e, sc.settings) && screen !== 'settings') { Main.onClickSettings(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.drop) && screen === 'home') { Main.onClickDrop(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.pick) && screen === 'home') { Main.onClickPick(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.shortcuts)) { Main.onClickSettings(); Main.onClickShortcuts(); e.preventDefault(); }
}

function showScreen(name) {
  closeSettingInfo();
  if (scan.stream || !$('scan-overlay').hidden) stopScan();
  if (name !== 'settings') stopShortcutCapture();
  const prev = state.firstShow ? null : currentScreen();
  for (const el of document.querySelectorAll('.screen')) {
    el.hidden = el.id !== 'screen-' + name;
  }
  const title = SCREEN_TITLES[name] ? t(SCREEN_TITLES[name]) : null;
  $('app-bar-title').innerHTML = title
    ? `<span>${title}</span>`
    : '<img class="app-bar-logo" src="ux/images/dropnet.svg?v=0.2.63" alt=""><span>DropNet</span>';
  $('btn-close').hidden = name === 'home';
  $('btn-settings').hidden = name === 'settings';
  if (name === 'home' && prev && prev !== 'home') playMorph();
  state.firstShow = false;
  window.scrollTo(0, 0);
}

/* INTRO & MORPH */

function playIntro() {
  if (!state.settings.intro) return;
  const el = $('intro');
  if (!el) return;
  const style = state.settings.introStyle || 'standard-glow';
  const detail = introStyleDetail(style);
  document.documentElement.dataset.introDetail = detail;
  document.documentElement.dataset.introStyle = style;
  el.hidden = false;
  el.classList.remove('fade');
  void el.offsetWidth; // restart animations
  const total = detail === 'rich' ? 2900 : detail === 'simple' ? 1500 : 2100;
  clearTimeout(state.introTimer);
  state.introTimer = setTimeout(() => {
    el.classList.add('fade');
    state.introTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove('fade');
      delete document.documentElement.dataset.introDetail;
      delete document.documentElement.dataset.introStyle;
    }, 540);
  }, total);
}

function playMorph() {
  if (!state.settings.intro) return;
  const html = document.documentElement;
  const style = state.settings.introStyle || 'standard-glow';
  const detail = introStyleDetail(style);
  html.dataset.introDetail = detail;
  html.dataset.introStyle = style;
  html.dataset.morph = 'play';
  clearTimeout(state.morphTimer);
  const duration = detail === 'rich' ? 950 : detail === 'simple' ? 380 : 650;
  state.morphTimer = setTimeout(() => {
    delete html.dataset.morph;
    delete html.dataset.introDetail;
    delete html.dataset.introStyle;
  }, duration);
}

/* HOST: RENDERING */

function renderChips(containerId, files, filter) {
  const el = $(containerId);
  el.innerHTML = '';
  const counts = { all: files.length };
  for (const f of files) counts[f.category] = (counts[f.category] || 0) + 1;
  const chips = [{ id: 'all', icon: 'all', name: t('All') }, ...CATEGORIES];
  for (const cat of chips) {
    const count = counts[cat.id] || 0;
    const btn = document.createElement('button');
    btn.className = 'chip' + (filter === cat.id ? ' selected' : '');
    btn.onclick = () => Main.onClickFilter(cat.id);
    btn.innerHTML = `<span class="icon">${icon(cat.icon)}</span>${t(cat.name)}` + (count ? ` &middot; ${count}` : '');
    el.appendChild(btn);
  }
}

function sortFiles(files) {
  const list = [...files];
  switch (state.settings.sort) {
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'size': list.sort((a, b) => b.size - a.size); break;
    default: break; // 'added' - keep insertion order
  }
  return list;
}

function renderDropList() {
  const list = $('drop-file-list');
  const visible = sortFiles(state.files.filter((f) => state.filter === 'all' || f.category === state.filter));
  list.innerHTML = '';
  for (const f of visible) {
    const row = document.createElement('div');
    row.className = 'file-row';
    row.innerHTML = `
      <div class="file-icon">${icon(byCat(f.category).icon)}</div>
      <div class="file-main">
        <div class="file-name"></div>
        <div class="file-sub">${formatSize(f.size)}</div>
      </div>
      <select class="file-cat" onchange="Main.onFileCategoryChange(${f.uid}, this.value);"
        aria-label="${t('Categories')}">
        ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === f.category ? 'selected' : ''}>${t(c.name)}</option>`).join('')}
      </select>
      <button class="file-x" onclick="Main.onRemoveFile(${f.uid});" aria-label="${t('Remove')}">&#10005;</button>`;
    row.querySelector('.file-name').textContent = f.name;
    list.appendChild(row);
  }
  renderDropTexts();
  const hasItems = state.files.length > 0 || state.texts.length > 0;
  $('drop-empty').hidden = hasItems;
  $('btn-go-live').disabled = !hasItems;
  $('btn-go-live').textContent = state.live ? t('Room is open \u2193') : t('Drop on the network');
}

function onHostFilesChanged() {
  renderChips('drop-chips', state.files, state.filter);
  renderDropList();
  if (state.live) broadcastManifest();
}

function renderDropTexts() {
  const list = $('drop-text-list');
  list.innerHTML = '';
  for (const x of state.texts) {
    const row = document.createElement('div');
    row.className = 'file-row text-row';
    row.innerHTML = `
      <div class="file-icon">${icon(linkOf(x.text) ? 'link' : 'document')}</div>
      <div class="file-main"><div class="text-body"></div></div>
      <button class="file-x" aria-label="${t('Remove')}">&#10005;</button>`;
    row.querySelector('.text-body').textContent = x.text;
    row.querySelector('.file-x').onclick = () => Main.onRemoveText(x.uid);
    list.appendChild(row);
  }
}

/* HOST: TEXT, PASTE AND FOLDERS */

function addText(value) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (text.length > MAX_TEXT_LEN) { toast(t('That text is too long')); return false; }
  state.texts.push({ uid: ++state.uidSeq, text });
  onHostFilesChanged();
  return true;
}

// Returns a safe web address when the whole text is a link, otherwise ''.
function linkOf(text) {
  const s = String(text || '').trim();
  if (!/^https?:\/\/\S+$/i.test(s)) return '';
  try { return new URL(s).href; } catch (err) { return ''; }
}

function onGlobalPaste(e) {
  if (editableTarget(e.target) || !e.clipboardData) return;
  const screen = currentScreen();
  if (screen !== 'drop' && screen !== 'home') return;
  const files = [...e.clipboardData.files].map((f) => {
    // Browsers call every pasted screenshot "image.png".
    if (!/^image\.\w+$/i.test(f.name)) return f;
    const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '-');
    return new File([f], `Pasted image ${stamp}.${f.name.split('.').pop()}`, { type: f.type });
  });
  const text = files.length ? '' : e.clipboardData.getData('text/plain').trim();
  if (!files.length && !text) return;
  e.preventDefault();
  if (screen === 'home') Main.onClickDrop();
  if (files.length) Main.onFilesChosen(files);
  else addText(text);
}

async function onDropItems(dt) {
  // Entries must be collected before the first await, or the browser clears them.
  const entries = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  const files = [...dt.files];
  const dirs = entries.filter((en) => en.isDirectory);
  if (!dirs.length) {
    if (files.length) Main.onFilesChosen(files);
    return;
  }
  const loose = [];
  for (const en of entries) {
    if (en.isFile) loose.push(await new Promise((res, rej) => en.file(res, rej)).catch(() => null));
  }
  if (loose.some(Boolean)) Main.onFilesChosen(loose.filter(Boolean));
  for (const dir of dirs) {
    const list = [];
    try { await walkEntry(dir, dir.name, list); } catch (err) { /* keep what was readable */ }
    if (list.length) await addFolder(dir.name, list);
    else toast(t('That folder is empty'));
  }
}

async function walkEntry(dir, path, out) {
  const reader = dir.createReader();
  for (;;) {
    const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
    if (!batch.length) return;
    for (const en of batch) {
      const p = path + '/' + en.name;
      if (en.isDirectory) await walkEntry(en, p, out);
      else out.push({ path: p, file: await new Promise((res, rej) => en.file(res, rej)) });
    }
  }
}

async function addFolder(name, items) {
  const total = items.reduce((sum, it) => sum + it.file.size, 0);
  if (total > ZIP_MAX_SIZE || items.length > ZIP_MAX_FILES) {
    Main.onFilesChosen(items.map((it) => it.file));
    toast(t('That folder is too big for one ZIP, so its files were added separately'));
    return;
  }
  toast(t('Preparing folder…'));
  try {
    const blob = await makeZip(items);
    Main.onFilesChosen([new File([blob], name + '.zip', { type: 'application/zip' })]);
  } catch (err) {
    toast(t('Something went wrong - try again'));
  }
}

let crcTable = null;

function crc32(crc, bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = crc;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return c;
}

// Uncompressed ZIP. File contents are referenced, not copied, so big folders stay on disk.
async function makeZip(items) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const { path, file } of items) {
    let crc = 0xFFFFFFFF;
    for (let pos = 0; pos < file.size; pos += DISK_BATCH) {
      crc = crc32(crc, new Uint8Array(await file.slice(pos, pos + DISK_BATCH).arrayBuffer()));
    }
    crc = (crc ^ 0xFFFFFFFF) >>> 0;
    const nameBytes = new TextEncoder().encode(path);
    const d = new Date(file.lastModified || Date.now());
    const year = Math.min(Math.max(d.getFullYear(), 1980), 2107);
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const header = (isCentral) => {
      const v = new DataView(new ArrayBuffer(isCentral ? 46 : 30));
      let p = 0;
      const u16 = (x) => { v.setUint16(p, x, true); p += 2; };
      const u32 = (x) => { v.setUint32(p, x, true); p += 4; };
      u32(isCentral ? 0x02014b50 : 0x04034b50);
      if (isCentral) u16(20);
      u16(20); u16(0x0800); u16(0); u16(time); u16(date);
      u32(crc); u32(file.size); u32(file.size);
      u16(nameBytes.length); u16(0);
      if (isCentral) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return v.buffer;
    };
    central.push(header(true), nameBytes);
    parts.push(header(false), nameBytes, file);
    offset += 30 + nameBytes.length + file.size;
  }
  const dir = new Blob(central);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, items.length, true);
  end.setUint16(10, items.length, true);
  end.setUint32(12, dir.size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, dir, end.buffer], { type: 'application/zip' });
}

// Items sent from the Android Share menu are parked in a cache by sw.js.
async function takeSharedItems() {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(SHARE_CACHE);
    const files = [];
    let text = '';
    for (const req of await cache.keys()) {
      const res = await cache.match(req);
      if (new URL(req.url).pathname.endsWith('/shared-text')) {
        text = await res.text();
      } else {
        const blob = await res.blob();
        const name = decodeURIComponent(res.headers.get('X-File-Name') || 'file');
        files.push(new File([blob], name, { type: blob.type }));
      }
    }
    if (files.length) Main.onFilesChosen(files);
    if (text) addText(text);
    // The files above still read from the cache, so only drop its entries once the page closes.
    window.addEventListener('pagehide', () => { caches.delete(SHARE_CACHE); });
  } catch (err) { /* nothing was shared */ }
}

/* HOST: NETWORK */

function openHostPeer(code) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(PEER_PREFIX + code, { debug: 0, config: PEER_CONFIG });
    state.peer = peer;
    const timer = setTimeout(() => {
      peer.destroy();
      reject({ type: 'network', message: t('Timed out reaching the room service') });
    }, 12000);
    peer.on('open', () => {
      clearTimeout(timer);
      resolve();
    });
    peer.on('connection', (conn) => onHostConnection(conn));
    peer.on('error', (err) => {
      clearTimeout(timer);
      if (err.type === 'unavailable-id' && !state.live) {
        peer.destroy();
        state.peer = null;
        reject(err);
      } else if (state.live && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        /* devices already in the room stay connected; 'disconnected' below retries */
      } else if (!state.live) {
        clearTimeout(timer);
        peer.destroy();
        state.peer = null;
        reject(err);
      } else {
        toast(describePeerError(err));
      }
    });
    peer.on('disconnected', () => setTimeout(() => reviveHostPeer(peer), 1500));
  });
}

// Keeps the room code reachable after the phone slept or the network changed.
function reviveHostPeer(peer) {
  if (!peer || state.peer !== peer || peer.destroyed || !peer.disconnected) return;
  try { peer.reconnect(); } catch (err) { /* the next 'disconnected' retries */ }
}

function platformInfo(ua = navigator.userAgent) {
  if (/iPhone/i.test(ua)) return { label: 'iPhone', icon: 'phone' };
  if (/iPad|Tablet/i.test(ua)) return { label: 'Tablet', icon: 'phone' };
  if (/Android/i.test(ua)) return { label: 'Android', icon: 'phone' };
  if (/Windows/i.test(ua)) return { label: t('Windows PC'), icon: 'monitor' };
  if (/Macintosh|Mac OS/i.test(ua)) return { label: 'Mac', icon: 'monitor' };
  if (/Linux/i.test(ua)) return { label: t('Linux PC'), icon: 'monitor' };
  return { label: t('Device'), icon: 'monitor' };
}

// Says how DropNet was opened, without naming the browser.
function openedIn() {
  return isStandalone() ? 'Installed app' : 'Web page';
}

function makePin() {
  return String(1000 + randomInt(9000));
}

function joinInfoFromConn(conn) {
  const meta = (conn && conn.metadata) || {};
  const plat = platformInfo();
  return {
    name: String(meta.name || t('A device')).slice(0, 40),
    platform: String(meta.platform || plat.label).slice(0, 40),
    browser: meta.browser === 'Installed app' ? 'Installed app' : 'Web page',
    icon: meta.icon || plat.icon,
    at: new Date(),
  };
}

function enqueueJoinRequest(conn, token) {
  for (const r of [...state.joinRequests]) if (token && r.token === token) removeJoinRequest(r.conn);
  const req = { conn, info: joinInfoFromConn(conn), pin: makePin(), token: token || '', id: secureToken() };
  if (token) req.info.name = state.members.get(token).name;
  state.joinRequests.push(req);
  const sendPin = () => {
    try { if (conn.open) conn.send(req.token && supports(conn, '0.2.62') ? { t: 'ask' } : { t: 'join-pin', pin: req.pin }); } catch (err) { /* ignore */ }
    showNextJoinRequest();
  };
  if (conn.open) sendPin();
  else conn.on('open', sendPin);
}

function removeJoinRequest(conn) {
  state.joinRequests = state.joinRequests.filter((r) => r.conn !== conn);
  if (state.activeJoinRequest && state.activeJoinRequest.conn === conn) {
    state.activeJoinRequest = null;
    closeNote('join');
    hideJoinRequestOverlay();
    if (state.live) showNextJoinRequest();
  }
}

function hideJoinRequestOverlay(opts) {
  const ov = $('join-request-overlay');
  if (!ov) return;
  const animate = !!(opts && opts.animate && motionOn());
  ov.classList.remove('open');
  if (animate) ov.classList.add('accepting');
  clearTimeout(ov._hideTimer);
  ov._hideTimer = setTimeout(() => {
    ov.classList.remove('accepting');
    if (!ov.classList.contains('open')) ov.hidden = true;
  }, animate ? 280 : 260);
}

function showNextJoinRequest() {
  if (!state.live || state.activeJoinRequest || !state.joinRequests.length) return;
  const req = state.joinRequests.find((r) => r.conn.open);
  if (!req) return;
  const ov = $('join-request-overlay');
  if (!ov) return;
  state.activeJoinRequest = req;
  const back = !!req.token;
  if (back) {
    notifyHidden('transfers', t('Keep sharing with {name}?', { name: req.info.name }), t('This device was disconnected and is back'), 'join', 'drop', {
      requireInteraction: true,
      data: { screen: 'drop', request: req.id },
      actions: [{ action: 'keep', title: t('Keep sharing') }, { action: 'stop', title: t('Stop sharing') }],
    });
  } else {
    notifyHidden('transfers', 'DropNet', t('{name} wants to join', { name: req.info.name }), 'join', 'drop');
  }
  $('join-request-title').textContent = back ? t('Keep sharing with {name}?', { name: req.info.name }) : t('Device wants to join');
  $('join-request-note').hidden = back;
  $('join-info-pin').parentElement.hidden = back && supports(req.conn, '0.2.62');
  $('btn-join-accept').textContent = t(back ? 'Keep sharing' : 'Accept');
  $('btn-join-decline').textContent = t(back ? 'Stop sharing' : 'Decline');
  clearTimeout(ov._hideTimer);
  ov.classList.remove('accepting');
  $('join-request-icon').innerHTML = icon(req.info.icon);
  $('join-request-name').textContent = req.info.name;
  $('join-request-sub').textContent = t(back ? 'This device was disconnected and is back' : 'Wants to join this room and see your files');
  $('join-request-time').textContent = req.info.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('join-info-device').textContent = req.info.platform;
  $('join-info-browser').textContent = t(req.info.browser);
  const count = state.files.length;
  const bytes = state.files.reduce((sum, f) => sum + (f.size || 0), 0);
  $('join-info-files').textContent = count
    ? `${count} ${t(count === 1 ? 'file' : 'files')} \u00b7 ${formatSize(bytes)}`
    : t(state.texts.length ? 'Text and links' : 'No files');
  const pinEl = $('join-info-pin');
  if (pinEl) pinEl.textContent = req.pin || '----';
  ov.hidden = false;
  ov.classList.remove('open');
  void ov.offsetWidth;
  requestAnimationFrame(() => ov.classList.add('open'));
}

function dismissJoinRequest(opts) {
  const req = state.activeJoinRequest;
  state.activeJoinRequest = null;
  state.joinRequests = state.joinRequests.filter((r) => r !== req);
  closeNote('join');
  hideJoinRequestOverlay(opts);
  if (state.live) showNextJoinRequest();
}

function acceptJoinRequest() {
  const req = state.activeJoinRequest;
  if (!req) return;
  const { conn, info } = req;
  unlockAudio();
  dismissJoinRequest({ animate: true });
  spawnRipple('bottom');
  playChime('pair');
  haptic([18, 40, 26]);
  const back = !!req.token && state.members.has(req.token);
  admit(conn, info.name, back ? req.token : '');
  highlightPairedDevice(conn.peer);
  toast(t(back ? '{name} reconnected' : '{name} joined', { name: info.name }));
}

function declineJoinRequest() {
  const req = state.activeJoinRequest;
  if (!req) return;
  const { conn, info } = req;
  if (req.token) state.members.delete(req.token);
  dismissJoinRequest();
  renderDevices();
  try { conn.send({ t: 'declined' }); } catch (err) { /* ignore */ }
  setTimeout(() => { try { conn.close(); } catch (err) { /* ignore */ } }, 150);
  toast(t('Declined {name}', { name: info.name }));
}

// Lets a device into the room. A returning device keeps its token, name and chat history.
function admit(conn, name, oldToken) {
  const token = oldToken || secureToken();
  const member = state.members.get(token) || { name, joinedAt: Date.now() };
  const previous = member.conn;
  member.conn = conn;
  member.away = false;
  member.file = '';
  clearTimeout(member.timer);
  state.members.set(token, member);
  if (previous && previous !== conn) {
    state.conns.delete(previous.peer);
    state.devices.delete(previous.peer);
    state.sendStatus.delete(previous.peer);
    try { previous.close(); } catch (err) { /* already gone */ }
  }
  conn._token = token;
  state.conns.set(conn.peer, conn);
  state.devices.set(conn.peer, member.name);
  renderDevices();
  if (!conn.open) return;
  if (supports(conn, '0.2.61')) conn.send({ t: 'welcome', token, version: VERSION });
  conn.send(manifestMessage());
  if (supports(conn, '0.2.61')) {
    conn.send({ t: 'chat', list: state.chat.filter((x) => x.at >= member.joinedAt).map((x) => ({ ...wireChat(x), own: x.by === token })) });
  }
}

// The device dropped out without leaving. Short hiccups pass silently; after that the sender is told.
function onDeviceLost(conn, file) {
  const member = state.members.get(conn._token);
  if (!state.live || !member || member.conn !== conn || member.away) return;
  member.file = file;
  clearTimeout(member.timer);
  const tell = () => {
    if (!state.live || member.conn !== conn || state.members.get(conn._token) !== member) return;
    member.away = true;
    const text = t('{name} has disconnected', { name: member.name });
    toast(text);
    notifyHidden('transfers', text, member.file ? `${member.file} \u00b7 ${t('Paused')}` : t('Disconnected'), 'device-' + conn._token.slice(0, 12), 'drop');
    if (!supports(conn, '0.2.61')) state.members.delete(conn._token); // older versions cannot come back by themselves
    renderDevices();
  };
  // A silent device already used up its grace period in watchDevices().
  if (conn._silent) tell();
  else member.timer = setTimeout(tell, AWAY_GRACE_MS);
}

// The app was closed and reopened before anyone noticed it had gone.
function markAway(member) {
  if (member.away) return;
  clearTimeout(member.timer);
  member.away = true;
  const old = member.conn;
  const st = old && state.sendStatus.get(old.peer);
  if (st && !st.done) member.file = st.name;
  try { if (old) old.close(); } catch (err) { /* already gone */ }
  if (old) { state.conns.delete(old.peer); state.devices.delete(old.peer); state.sendStatus.delete(old.peer); }
  renderDevices();
}

// Notices devices that went quiet: a sleeping phone never says goodbye.
let watchLast = 0;
function watchDevices() {
  const now = Date.now();
  const slept = now - watchLast > PING_MS * 2;
  watchLast = now;
  for (const conn of [...state.conns.values()]) {
    if (!supports(conn, '0.2.61')) continue;
    if (slept || !conn._seen) { conn._seen = now; continue; }
    if (now - conn._seen < AWAY_GRACE_MS + LOST_MS) continue;
    conn._silent = true;
    try { conn.close(); } catch (err) { /* already gone */ }
  }
}

function secureToken() {
  return [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function onHostConnection(conn) {
  // A returning device proves itself over the encrypted channel; everyone else needs approval.
  let waiting = !!(conn.metadata && conn.metadata.rejoin);
  const ask = () => { if (waiting) { waiting = false; if (state.live) enqueueJoinRequest(conn); } };
  if (waiting) setTimeout(ask, 10000);
  else enqueueJoinRequest(conn);
  conn.on('data', (msg) => {
    if (waiting && msg && msg.t === 'rejoin') {
      const member = typeof msg.token === 'string' ? state.members.get(msg.token) : null;
      if (!member || !state.live) { ask(); return; }
      waiting = false;
      if (member.away || msg.fresh) {
        markAway(member);
        enqueueJoinRequest(conn, msg.token);
        return;
      }
      admit(conn, member.name, msg.token);
      toast(t('{name} reconnected', { name: member.name }));
      return;
    }
    conn._seen = Date.now();
    if (msg && msg.t === 'ping' && conn.open) conn.send({ t: 'pong' });
    if (!msg || !state.live || !state.conns.has(conn.peer)) return;
    if (msg.t === 'get') queueFile(conn, msg.uid, msg.offset);
    if (msg.t === 'leave') state.members.delete(conn._token);
    if (msg.t === 'chat') hostChat(conn, msg.msg);
    if (msg.t === 'cancel') {
      for (const job of conn._jobs || []) if (job.uid === msg.uid) job.cancelled = job.cancelled || 'receiver';
    }
  });
  const bye = () => {
    waiting = false;
    removeJoinRequest(conn);
    const known = state.conns.get(conn.peer) === conn;
    const st = state.sendStatus.get(conn.peer);
    state.conns.delete(conn.peer);
    state.devices.delete(conn.peer);
    state.sendStatus.delete(conn.peer);
    if (st && !st.done) closeNote(`sent-${conn.peer}-${st.uid}`);
    if (known) onDeviceLost(conn, st && !st.done ? st.name : '');
    renderDevices();
  };
  conn.on('close', bye);
  conn.on('error', bye);
}

function manifest() {
  return state.files.map((f) => ({
    uid: f.uid, name: f.name, size: f.size, mime: f.mime, category: f.category,
  }));
}

function manifestMessage() {
  return { t: 'manifest', files: manifest(), texts: state.texts, devices: state.devices.size };
}

function broadcastManifest() {
  for (const conn of state.conns.values()) {
    if (conn.open) conn.send(manifestMessage());
  }
}

function renderDevices() {
  const el = $('live-devices');
  const entries = [...state.devices.entries()];
  const away = [...state.members.entries()].filter(([, x]) => x.away);
  if (!entries.length && !away.length) {
    el.innerHTML = '<span class="footnote">Waiting\u2026</span>';
    return;
  }
  el.innerHTML = entries.map(([peerId, name]) => {
    const st = state.sendStatus && state.sendStatus.get(peerId);
    let status = '';
    if (st) {
      const { pct, eta, received, total } = transferStats({ received: st.sent, size: st.total, startedAt: st.startedAt, base: st.base });
      const etaText = st.done ? t('done') : (eta ? formatEta(eta) : t('sending\u2026'));
      const width = st.done ? 100 : Math.max(pct, 2);
      const canCancel = !st.done && supports(state.conns.get(peerId), '0.2.60');
      const indeterminate = !st.done && pct < 2;
      status = `<div class="live-device-status">${escapeHtml(st.name)} \u00b7 ${formatSize(received)} / ${formatSize(total)} \u00b7 ${escapeHtml(etaText)}</div>
        <div class="progress live-device-progress${indeterminate ? ' is-indeterminate' : ''}" aria-label="${t('sending…')}"><div class="progress-fill" style="width:${width}%"></div></div>
        ${canCancel ? `<button class="file-btn live-device-cancel">${t('Cancel')}</button>` : ''}`;
    }
    return `<div class="live-device-card" data-peer="${escapeHtml(peerId)}"><span class="live-device-pill"></span>${status}</div>`;
  }).join('');
  const pills = el.querySelectorAll('.live-device-pill');
  entries.forEach(([, name], i) => { if (pills[i]) pills[i].textContent = name; });
  el.querySelectorAll('.live-device-card').forEach((card, i) => {
    const btn = card.querySelector('.live-device-cancel');
    if (btn) btn.onclick = () => { btn.disabled = true; Main.onCancelSend(entries[i][0]); };
  });
  for (const [token, member] of away) {
    const card = document.createElement('div');
    card.className = 'live-device-card away';
    card.innerHTML = `<span class="live-device-pill"></span><div class="live-device-status"></div>
      <button class="file-btn live-device-cancel">${t('Remove')}</button>`;
    card.querySelector('.live-device-pill').textContent = member.name;
    card.querySelector('.live-device-status').textContent = t('Disconnected') + (member.file ? ` \u00b7 ${member.file} \u00b7 ${t('Paused')}` : '');
    card.querySelector('button').onclick = () => {
      const req = state.activeJoinRequest;
      if (req && req.token === token) { declineJoinRequest(); return; }
      state.members.delete(token);
      renderDevices();
    };
    el.appendChild(card);
  }
}

// Updates a running transfer without rebuilding the card, so its Cancel button stays clickable.
function paintSendProgress(peerId) {
  const st = state.sendStatus.get(peerId);
  const card = [...document.querySelectorAll('.live-device-card')].find((c) => c.dataset.peer === peerId);
  const text = card && card.querySelector('.live-device-status');
  if (!st || !text || card._uid !== st.uid) return false;
  const { pct, eta, received, total } = transferStats({ received: st.sent, size: st.total, startedAt: st.startedAt, base: st.base });
  text.textContent = `${st.name} \u00b7 ${formatSize(received)} / ${formatSize(total)} \u00b7 ${eta ? formatEta(eta) : t('sending\u2026')}`;
  card.querySelector('.progress').classList.toggle('is-indeterminate', pct < 2);
  card.querySelector('.progress-fill').style.width = Math.max(pct, 2) + '%';
  return true;
}

function supports(conn, needed) {
  const version = String((conn && conn.metadata && conn.metadata.version) || '0');
  return /^\d+(\.\d+)*$/.test(version) && compareVersions(version, needed) >= 0;
}

function updateSendStatus(conn, uid, sent, total, startedAt, done) {
  const peer = conn && conn.peer;
  if (!peer) return;
  state.sendStatus = state.sendStatus || new Map();
  const prev = state.sendStatus.get(peer) || {};
  const now = Date.now();
  if (!done && prev.uid === uid && prev._lastPaint && (now - prev._lastPaint) < 100) {
    prev.sent = sent; prev.total = total; prev.startedAt = startedAt || prev.startedAt || Date.now();
    state.sendStatus.set(peer, prev);
    return;
  }
  const name = (state.files.find((f) => f.uid === uid) || {}).name || prev.name || 'file';
  const base = prev.uid === uid && prev.startedAt === startedAt ? prev.base : sent;
  state.sendStatus.set(peer, { step: prev.uid === uid ? prev.step : undefined, uid, name, sent, total, base, startedAt: startedAt || prev.startedAt || Date.now(), done: !!done, _lastPaint: now });
  if (!done && paintSendProgress(peer)) return;
  renderDevices();
  const card = [...document.querySelectorAll('.live-device-card')].find((c) => c.dataset.peer === peer);
  if (card && !done) card._uid = uid;
}

function updateSendProgress(conn, uid, sent, total, startedAt) {
  updateSendStatus(conn, uid, sent, total, startedAt, false);
  const st = state.sendStatus.get(conn.peer);
  if (st) progressNote(st, `sent-${conn.peer}-${uid}`, sent, total, 'Sending {file} to {name}', { file: st.name, name: state.devices.get(conn.peer) || '' }, 'drop');
}

// One file at a time per device: chunks carry no file id, so they must never interleave.
function queueFile(conn, uid, offset) {
  conn._jobs = conn._jobs || [];
  const job = { uid, cancelled: false, offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0 };
  conn._jobs.push(job);
  conn._serving = (conn._serving || Promise.resolve())
    .then(() => serveFile(conn, job))
    .catch(() => { stopFile(conn, uid, 'error'); })
    .then(() => { conn._jobs = conn._jobs.filter((j) => j !== job); });
}

function stopFile(conn, uid, reason) {
  try { if (conn.open) conn.send({ t: 'file-cancel', uid, reason }); } catch (err) { /* ignore */ }
  closeNote(`sent-${conn.peer}-${uid}`);
  state.sendStatus.delete(conn.peer);
  renderDevices();
}

async function serveFile(conn, job) {
  const uid = job.uid;
  const entry = state.files.find((f) => f.uid === uid);
  if (!conn.open) return;
  if (!entry || job.cancelled) { stopFile(conn, uid, job.cancelled || 'gone'); return; }
  const startedAt = Date.now();
  let offset = job.offset <= entry.size ? job.offset : 0; // resume where the device left off
  conn.send({ t: 'file-start', uid, name: entry.name, mime: entry.mime, size: entry.size, offset });
  updateSendStatus(conn, uid, offset, entry.size, startedAt, false);
  let lastPaint = 0;
  const dc = conn.dataChannel;
  if (dc) {
    try { dc.bufferedAmountLowThreshold = LOW_WATER; } catch (err) { /* ignore */ }
    try { dc.binaryType = 'arraybuffer'; } catch (err) { /* ignore */ }
  }
  while (offset < entry.size) {
    if (!conn.open) break;
    while (conn.open && dc && dc.bufferedAmount > HIGH_WATER) await drain(dc);
    while (conn.open && conn.bufferSize > 0) await new Promise((r) => setTimeout(r, 20));
    const end = Math.min(offset + CHUNK_SIZE, entry.size);
    const buf = await entry.file.slice(offset, end).arrayBuffer();
    if (!conn.open) break;
    if (job.cancelled) {
      stopFile(conn, uid, job.cancelled);
      if (job.cancelled === 'sender') toast(t('Transfer cancelled'));
      return;
    }
    conn.send(buf);
    offset = end;

    const now = Date.now();
    if (now - lastPaint >= 100 || offset >= entry.size) {
      updateSendProgress(conn, uid, offset, entry.size, startedAt);
      lastPaint = now;
      // Yield briefly so the progress bar can paint (important on mobile).
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  if (!conn.open) return; // the device left, and its status went with it
  conn.send({ t: 'file-end', uid });
  updateSendStatus(conn, uid, entry.size, entry.size, startedAt, true);
  notifyHidden('transfers', 'DropNet', t('{file} was sent to {name}', { file: entry.name, name: state.devices.get(conn.peer) || '' }), `sent-${conn.peer}-${uid}`, 'drop');
  setTimeout(() => {
    const st = state.sendStatus && state.sendStatus.get(conn.peer);
    if (st && st.uid === uid && st.done) { state.sendStatus.delete(conn.peer); renderDevices(); }
  }, 1800);
}

function drain(dc) {
  return new Promise((resolve) => {
    if (!dc || dc.bufferedAmount <= LOW_WATER) { resolve(); return; }
    try { dc.bufferedAmountLowThreshold = LOW_WATER; } catch (err) { /* ignore */ }
    const done = () => {
      dc.removeEventListener?.('bufferedamountlow', done);
      if (dc.onbufferedamountlow === done) dc.onbufferedamountlow = null;
      resolve();
    };
    if (typeof dc.addEventListener === 'function') {
      dc.addEventListener('bufferedamountlow', done, { once: true });
      // Safety in case event is missed.
      setTimeout(done, 500);
    } else {
      const check = () => (dc.bufferedAmount <= LOW_WATER ? resolve() : setTimeout(check, 10));
      check();
    }
  });
}

/* RECEIVER */

function showJoinWaitOverlay(code, pin) {
  const ov = $('join-wait-overlay');
  if (!ov) return;
  $('join-wait-pin').textContent = pin || '----';
  $('join-wait-room').textContent = code || '';
  ov.hidden = false;
  ov.classList.add('open');
}

function hideJoinWaitOverlay() {
  const ov = $('join-wait-overlay');
  if (!ov) return;
  ov.classList.remove('open');
  ov.hidden = true;
}

function attemptJoin(code, name, onStatus, rejoin) {
  return new Promise((resolve, reject) => {
    const peer = new Peer({ debug: 0, config: PEER_CONFIG });
    state.peer = peer;
    let settled = false;
    let timer = null;
    let hintTimer = null;
    const clearTimers = () => { clearTimeout(timer); clearTimeout(hintTimer); };
    const fail = (err) => {
      if (settled) return;
      settled = true;
      clearTimers();
      try { peer.destroy(); } catch (e) { /* ignore */ }
      if (state.peer === peer) {
        hideJoinWaitOverlay();
        state.peer = null;
        state.rx.conn = null;
      }
      reject(err);
    };
    timer = setTimeout(() => fail({ type: 'network', message: t('Timed out connecting'), retryable: true }), JOIN_TIMEOUT_MS);
    hintTimer = setTimeout(() => {
      if (!settled && onStatus) onStatus(t('Still connecting\u2026 keep both devices on the same Wi\u2011Fi'));
    }, 9000);
    peer.on('open', () => {
      if (settled || state.peer !== peer) return;
      const plat = platformInfo();
      const conn = peer.connect(PEER_PREFIX + code, {
        metadata: {
          name, platform: plat.label, icon: plat.icon,
          browser: openedIn(), version: VERSION, rejoin: !!rejoin,
        },
        reliable: true,
        serialization: 'binary',
      });
      state.rx.conn = conn;
      conn.on('open', () => {
        if (settled) return;
        settled = true;
        clearTimers();
        if (rejoin) conn.send({ t: 'rejoin', token: state.rx.token, fresh: state.rx.fresh });
        else {
          if (onStatus) onStatus(t('Waiting for the sender to accept\u2026'));
          showJoinWaitOverlay(code, '----');
        }
        resolve();
      });
      conn.on('data', (msg) => { if (state.rx.conn === conn) onRxData(msg); });
      conn.on('close', () => {
        if (conn._declined || (settled && state.rx.conn !== conn)) return;
        if (!settled) fail({ type: 'network', message: t('The sender closed the connection') });
        else onRxLost(t('The sender has left the room'));
      });
      conn.on('error', () => {
        if (settled && state.rx.conn !== conn) return;
        if (!settled) fail({ type: 'network', message: t('Connection failed - check both devices are on the same Wi-Fi'), retryable: true });
        else onRxLost(t('Connection problem'));
      });
    });
    peer.on('error', (err) => fail(err));
    peer.on('disconnected', () => {
      if (!settled) { try { peer.reconnect(); } catch (e) { /* ignore */ } }
    });
  });
}

async function joinRoom(code, name, onStatus) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await attemptJoin(code, name, onStatus);
    } catch (err) {
      if (attempt === 0 && err && err.retryable) {
        if (onStatus) onStatus(t('Retrying connection\u2026'));
        continue;
      }
      throw err;
    }
  }
}

function onRxData(msg) {
  const rx = state.rx;
  rx.lastSeen = Date.now();

  if (msg instanceof ArrayBuffer || ArrayBuffer.isView(msg)) {
    const act = rx.active;
    if (!act) return;
    const buf = msg instanceof ArrayBuffer ? msg : msg.buffer.slice(msg.byteOffset, msg.byteOffset + msg.byteLength);
    act.received += buf.byteLength;
    if (act.cancelled) return;
    storeChunk(act, buf);
    const now = Date.now();
    if (!act._lastPaint || now - act._lastPaint > 100 || act.received >= act.size) {
      act._lastPaint = now;
      updateRxProgress(act);
      if (act.received < act.size) progressNote(act, 'file-' + act.uid, act.received, act.size, 'Receiving {file}', { file: act.name }, 'browse');
    }
    return;
  }

  if (!msg || typeof msg !== 'object') return;

  switch (msg.t) {
    case 'welcome': {
      if (rx.reconnecting || rx.asking) toast(t('Reconnected'));
      rx.token = String(msg.token || '');
      rx.reconnecting = false;
      rx.asking = false;
      rx.fresh = false;
      claimRoom();
      startHeartbeat();
      requestWakeLock();
      refreshChatButtons();
      break;
    }
    case 'ask': {
      rx.reconnecting = false;
      rx.asking = true;
      startHeartbeat();
      setBrowseStatus(t('Waiting for the sender to keep sharing with this device\u2026'));
      refreshChatButtons();
      break;
    }
    case 'bye': {
      rx.token = ''; // the room is closing for good
      forgetRoom();
      break;
    }
    case 'chat': {
      receiveChat(Array.isArray(msg.list) ? msg.list : [msg.msg], Array.isArray(msg.list));
      break;
    }
    case 'join-pin': {
      rx.reconnecting = false; // the sender wants a fresh approval
      showJoinWaitOverlay(state.code, msg.pin);
      break;
    }
    case 'manifest': {
      hideJoinWaitOverlay();
      setBrowseStatus('');
      const prevCount = rx.files.length;
      rx.files = msg.files || [];
      rx.texts = (Array.isArray(msg.texts) ? msg.texts : []).filter((x) => x && typeof x.text === 'string');
      rx.queue = rx.queue.filter((q) => rx.files.some((f) => f.uid === q.uid));
      if (rx.waiting !== null && !rx.files.some((f) => f.uid === rx.waiting)) rx.waiting = null;
      if (rx.partial && !rx.files.some((f) => f.uid === rx.partial.uid && f.size === rx.partial.size && f.name === rx.partial.name)) dropPartial();
      const firstDrop = !rx.dropAnimated && prevCount === 0 && rx.files.length > 0;
      if (state.settings.notifyFiles && prevCount > 0 && rx.files.length > prevCount) {
        const added = rx.files.length - prevCount;
        const text = added === 1 ? t('1 new file in the room') : t('{n} new files in the room', { n: added });
        toast(text);
        showSystemNotification(t('New files in DropNet'), { body: text, tag: 'dropnet-new-files' });
      }
      rx.deviceCount = msg.devices || rx.deviceCount;
      $('browse-devices').textContent =
        rx.deviceCount === 1 ? t('1 device in the room') : t('{n} devices in the room', { n: rx.deviceCount });
      renderChips('rx-chips', rx.files, rx.filter);
      renderRxList();
      if (firstDrop) {
        rx.dropAnimated = true;
        spawnRipple('top');
        animateFilesDropIn();
        playArrivalSound();
        haptic([14, 35, 22]);
      }
      pumpQueue();
      break;
    }
    case 'file-start': {
      const manual = !!(rx.pendingManual && rx.pendingManual.has(msg.uid));
      if (rx.pendingManual) rx.pendingManual.delete(msg.uid);
      rx.waiting = null;
      const part = rx.partial;
      if (part && part.uid === msg.uid && part.size === msg.size && msg.offset === part.received && !part.failed) {
        rx.partial = null;
        rx.active = part;
        part.startedAt = Date.now();
        part.base = part.received;
        part.cancelled = rx.cancelling === msg.uid;
        if (part.cancelled) discardDiskFile(part);
      } else {
        dropPartial();
        rx.active = { uid: msg.uid, name: msg.name, mime: msg.mime, size: msg.size, parts: [], received: 0, startedAt: Date.now(), manual,
          cancelled: rx.cancelling === msg.uid };
        if (!rx.active.cancelled) openDiskFile(rx.active);
      }
      renderRxList();
      updateRxProgress(rx.active);
      break;
    }
    case 'file-end': {
      if (rx.active) finishRxFile(rx.active);
      break;
    }
    case 'file-cancel': {
      const act = rx.active && rx.active.uid === msg.uid ? rx.active : null;
      if (!act && rx.waiting !== msg.uid) break;
      const mine = rx.cancelling === msg.uid;
      if (act) discardDiskFile(act);
      endRxFile(msg.uid);
      if (!mine) {
        const why = t(msg.reason === 'sender' ? 'The sender cancelled the transfer' : 'Transfer failed - try again');
        toast(why);
        notifyHidden('transfers', why, nameOf(msg.uid), 'file-' + msg.uid, 'browse');
      }
      break;
    }
    case 'declined': {
      if (state.rx.conn) state.rx.conn._declined = true;
      Main.stopPeer();
      resetReceiver();
      showScreen('pick');
      setPickStatus(t('Declined by the sender - ask them to accept your device'), true);
      break;
    }
  }
}

/* RECEIVER: CANCEL AND STORAGE */

function cancelRxFile(uid) {
  const rx = state.rx;
  if (rx.queue.some((q) => q.uid === uid)) {
    rx.queue = rx.queue.filter((q) => q.uid !== uid);
    if (rx.partial && rx.partial.uid === uid) dropPartial();
    saveRoom();
    renderRxList();
    return;
  }
  const act = rx.active && rx.active.uid === uid ? rx.active : null;
  if ((!act && rx.waiting !== uid) || (act && act.finishing) || rx.cancelling === uid) return;
  rx.cancelling = uid;
  closeNote('file-' + uid);
  if (act) { act.cancelled = true; act.parts = []; discardDiskFile(act); }
  // The sender confirms with file-cancel; an older sender just finishes and the data is ignored.
  if (rx.conn && rx.conn.open) rx.conn.send({ t: 'cancel', uid });
  toast(t('Transfer cancelled'));
  renderRxList();
}

function endRxFile(uid) {
  const rx = state.rx;
  rx.active = null;
  if (rx.waiting === uid) rx.waiting = null;
  if (rx.cancelling === uid) rx.cancelling = null;
  if (rx.pendingManual) rx.pendingManual.delete(uid);
  renderRxList();
  pumpQueue();
}

// Big files are written to the browser's private storage as they arrive, so they never fill memory.
// They are stored in pieces, because the browser keeps only pieces that were closed properly.
function openDiskFile(act) {
  if (act.size < DISK_MIN_SIZE || !canStream()) return;
  Object.assign(act, { batch: [], batchSize: 0, segs: [], saved: 0, writer: null, diskName: `${DISK_PREFIX}${Date.now()}-${randomInt(1e9)}` });
  act.disk = navigator.storage.getDirectory().then((root) => { act.root = root; });
  act.disk.catch((err) => failDisk(act, err));
}

async function writeDisk(act, blob) {
  if (act.cancelled) return;
  if (!act.writer) {
    act.handle = await act.root.getFileHandle(`${act.diskName}.${act.segs.length}`, { create: true });
    act.writer = await act.handle.createWritable();
    act.segSize = 0;
  }
  await act.writer.write(blob);
  act.segSize += blob.size;
  if (act.segSize >= DISK_SEGMENT) await closeSegment(act);
}

async function closeSegment(act) {
  if (!act.writer) return;
  const writer = act.writer;
  await writer.close();
  act.writer = null;
  act.segs.push(act.handle);
  act.saved += act.segSize;
  saveRoom();
}

function canStream() {
  return !!(navigator.storage && navigator.storage.getDirectory
    && window.FileSystemFileHandle && FileSystemFileHandle.prototype.createWritable);
}

function storeChunk(act, buf) {
  if (!act.disk) { act.parts.push(buf); return; }
  act.batch.push(buf);
  act.batchSize += buf.byteLength;
  if (act.batchSize >= DISK_BATCH) flushDisk(act);
}

function flushDisk(act) {
  const blob = new Blob(act.batch);
  act.batch = [];
  act.batchSize = 0;
  act.disk = act.disk.then(() => writeDisk(act, blob));
  act.disk.catch((err) => failDisk(act, err));
}

function failDisk(act, err) {
  act.failed = true;
  if (act.cancelled || state.rx.active !== act) return;
  cancelRxFile(act.uid);
  toast(t(err && err.name === 'QuotaExceededError' ? 'Not enough storage on this device' : 'Transfer failed - try again'));
}

function discardDiskFile(act) {
  if (!act.disk) return;
  act.cancelled = true;
  act.disk.catch(() => {})
    .then(() => act.writer && act.writer.abort())
    .catch(() => {})
    .then(() => removeDiskFile(act.diskName));
}

async function removeDiskFile(name) {
  try {
    const root = await navigator.storage.getDirectory();
    const mine = [];
    for await (const key of root.keys()) if (key.startsWith(name)) mine.push(key);
    for (const key of mine) await root.removeEntry(key).catch(() => {});
  } catch (err) { /* already gone */ }
}

async function sweepDiskFiles() {
  if (!canStream()) return;
  try {
    const root = await navigator.storage.getDirectory();
    for await (const name of root.keys()) {
      const made = name.startsWith(DISK_PREFIX) ? parseInt(name.slice(DISK_PREFIX.length), 10) : NaN;
      if (Date.now() - made > DISK_MAX_AGE_MS) await removeDiskFile(name);
    }
  } catch (err) { /* storage not available */ }
}

async function finishRxFile(act) {
  const rx = state.rx;
  if (act.cancelled) { endRxFile(act.uid); return; }
  act.finishing = true;
  let blob = null;
  try {
    if (act.received !== act.size) throw new Error('incomplete');
    const type = act.mime || 'application/octet-stream';
    if (act.disk) {
      if (act.batchSize) flushDisk(act);
      await act.disk;
      await closeSegment(act);
      blob = new Blob(await Promise.all(act.segs.map((h) => h.getFile())), { type });
      if (blob.size !== act.size) throw new Error('incomplete');
    } else {
      blob = new Blob(act.parts, { type });
    }
  } catch (err) {
    discardDiskFile(act);
    if (rx.active !== act) return;
    endRxFile(act.uid);
    toast(t('Transfer failed - try again'));
    notifyHidden('transfers', t('Transfer failed - try again'), act.name, 'file-' + act.uid, 'browse');
    return;
  }
  if (rx.active !== act) { if (act.diskName) removeDiskFile(act.diskName); return; } // left the room meanwhile
  const url = URL.createObjectURL(blob);
  rx.saves.set(act.uid, { url, diskName: act.diskName });
  notifyHidden('transfers', 'DropNet', t('{name} has arrived', { name: act.name }), 'file-' + act.uid, 'browse');
  if (state.settings.autoDownload || act.manual) {
    triggerDownload(url, act.name);
    if (act.manual && !state.settings.autoDownload) toast(t('Download started'));
  }
  endRxFile(act.uid);
}

function dropPartial() {
  if (state.rx.partial) discardDiskFile(state.rx.partial);
  state.rx.partial = null;
}

function onRxLost(message) {
  const rx = state.rx;
  const canReturn = !!rx.token;
  const act = rx.active;
  rx.conn = null;
  rx.asking = false;
  stopHeartbeat();
  if (act) closeNote('file-' + act.uid);
  if (act && !act.finishing) {
    act.step = undefined;
    rx.active = null;
    if (canReturn && !act.cancelled) {
      dropPartial();
      rx.partial = act;
      rx.queue.unshift({ uid: act.uid, manual: act.manual });
    } else {
      discardDiskFile(act);
    }
  } else if (rx.waiting !== null && rx.waiting !== rx.cancelling && canReturn) {
    rx.queue.unshift({ uid: rx.waiting, manual: true });
  }
  rx.waiting = null;
  rx.cancelling = null;
  rx.pendingManual = new Set();
  if (canReturn) {
    renderRxList();
    reconnect();
    return;
  }
  dropPartial();
  rx.queue = [];
  releaseWakeLock();
  setBrowseStatus(message, true);
  toast(message);
  renderRxList();
  refreshChatButtons();
}

/* RECEIVER: RETURNING AFTER THE APP WAS CLOSED */

// Only one tab at a time may own the remembered room, or two tabs would push each other out.
function claimRoom() {
  const rx = state.rx;
  if (rx.release) { saveRoom(); return; }
  if (!navigator.locks) { rx.release = () => {}; saveRoom(); return; }
  navigator.locks.request(ROOM_KEY, { ifAvailable: true }, (lock) => {
    if (!lock || !rx.token) return null;
    return new Promise((resolve) => { rx.release = resolve; saveRoom(); });
  }).catch(() => {});
}

function saveRoom() {
  const rx = state.rx;
  if (!rx.token || !rx.release) return;
  const act = rx.active && !rx.active.cancelled ? rx.active : rx.partial;
  const want = [act && act.uid, rx.waiting === rx.cancelling ? null : rx.waiting, ...rx.queue.map((q) => q.uid)];
  const part = act && act.segs && act.segs.length && !act.failed
    ? { uid: act.uid, name: act.name, mime: act.mime, size: act.size, manual: act.manual, diskName: act.diskName, count: act.segs.length, saved: act.saved } : null;
  try {
    localStorage.setItem(ROOM_KEY, JSON.stringify({
      code: state.code, token: rx.token, at: Date.now(), part,
      want: [...new Set(want)].filter((x) => x !== null && x !== undefined),
    }));
  } catch (err) { /* storage full or blocked: joining again still works */ }
}

function forgetRoom() {
  const rx = state.rx;
  if (!rx.release) return;
  try { localStorage.removeItem(ROOM_KEY); } catch (err) { /* ignore */ }
  rx.release();
  rx.release = null;
}

// On start-up: goes back to the room this device was in, if there was one.
async function returnToRoom(onlyCode) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(ROOM_KEY)); } catch (err) { /* nothing usable */ }
  if (!saved || typeof saved.token !== 'string' || !/^[A-Z0-9]{5}$/.test(saved.code)) return false;
  if (onlyCode && onlyCode !== saved.code) return false;
  const rx = state.rx;
  const free = await new Promise((resolve) => {
    if (!navigator.locks) { rx.release = () => {}; resolve(true); return; }
    navigator.locks.request(ROOM_KEY, { ifAvailable: true }, (lock) => {
      if (!lock) { resolve(false); return null; }
      return new Promise((release) => { rx.release = release; resolve(true); });
    }).catch(() => resolve(false));
  });
  if (!free) return false; // another tab is in that room
  // The user may have started something else while we checked.
  if (Date.now() - saved.at > ROOM_MAX_AGE_MS || state.live || state.peer || state.role) { forgetRoom(); return false; }
  rx.partial = await loadPartial(saved.part);
  if (state.live || state.peer || state.role) { dropPartial(); forgetRoom(); return false; }
  state.role = 'pick';
  state.code = saved.code;
  rx.token = saved.token;
  rx.fresh = true;
  rx.queue = (Array.isArray(saved.want) ? saved.want : []).map((uid) => ({ uid, manual: true }));
  $('browse-code').textContent = saved.code;
  $('browse-devices').textContent = '';
  showScreen('browse');
  renderChips('rx-chips', rx.files, rx.filter);
  renderRxList();
  reconnect();
  return true;
}

async function loadPartial(part) {
  if (!part || !canStream() || !String(part.diskName).startsWith(DISK_PREFIX)) return null;
  try {
    const root = await navigator.storage.getDirectory();
    const segs = [];
    let saved = 0;
    for (let i = 0; i < part.count; i++) {
      const handle = await root.getFileHandle(`${part.diskName}.${i}`);
      saved += (await handle.getFile()).size;
      segs.push(handle);
    }
    if (!saved || saved !== part.saved || saved > part.size) return null;
    return { uid: part.uid, name: part.name, mime: part.mime, size: part.size, manual: !!part.manual, diskName: part.diskName,
      root, segs, saved, received: saved, parts: [], batch: [], batchSize: 0, writer: null, disk: Promise.resolve() };
  } catch (err) { return null; }
}

/* RECEIVER: STAYING CONNECTED */

async function reconnect() {
  const rx = state.rx;
  if (rx.reconnecting || !rx.token) return;
  rx.reconnecting = true;
  const run = rx.run;
  const active = () => rx.run === run && rx.reconnecting;
  const sleep = (ms) => new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    rx.wake = () => { clearTimeout(timer); resolve(); };
  });
  $('btn-reconnect').hidden = true;
  setBrowseStatus(t('Connection lost - reconnecting\u2026'), true);
  refreshChatButtons();
  const name = state.settings.deviceName || guessDeviceName();
  let missing = 0;
  for (let i = 0; i < RECONNECT_TRIES && active(); i++) {
    if (i) await sleep(Math.min(1000 * 2 ** i, 15000));
    if (!active()) return;
    if (state.peer) { try { state.peer.destroy(); } catch (err) { /* ignore */ } state.peer = null; }
    try {
      await attemptJoin(state.code, name, null, true);
      // Connected: the sender now answers with 'welcome', or with a PIN if it does not know us.
      for (let w = 0; w < 24 && active() && rx.conn && rx.conn.open; w++) await sleep(500);
    } catch (err) {
      if (err && err.type === 'peer-unavailable') missing++;
      if (active() && rx.fresh && missing >= 4) { // reopened, but the room has gone
        Main.onClickHome();
        toast(t('That room is no longer open'));
        return;
      }
    }
  }
  if (!active()) return;
  rx.reconnecting = false;
  $('btn-reconnect').hidden = false;
  setBrowseStatus(t('Could not reconnect'), true);
  refreshChatButtons();
}

function startHeartbeat() {
  const rx = state.rx;
  stopHeartbeat();
  let last = Date.now();
  rx.lastSeen = last;
  rx.beat = setInterval(() => {
    const now = Date.now();
    if (now - last > PING_MS * 2) rx.lastSeen = now - LOST_MS + PING_MS; // the phone was asleep: allow one more ping
    last = now;
    const conn = rx.conn;
    if (!conn) return;
    if (now - rx.lastSeen >= LOST_MS) {
      try { conn.close(); } catch (err) { /* ignore */ }
      if (rx.conn === conn) onRxLost(t('Connection problem'));
      return;
    }
    if (conn.open) conn.send({ t: 'ping' });
  }, PING_MS);
}

function stopHeartbeat() {
  clearInterval(state.rx.beat);
  state.rx.beat = null;
}

// Runs when the phone wakes, the app returns to the front or the network comes back.
function onReturn() {
  if (document.visibilityState !== 'visible' || !sessionScreen()) return;
  requestWakeLock();
  if (state.live) { reviveHostPeer(state.peer); return; }
  const rx = state.rx;
  if (rx.reconnecting) { if (!rx.conn && rx.wake) rx.wake(); }
  else if (!rx.conn && rx.token) reconnect();
  else if (rx.conn && rx.conn.open && rx.beat) rx.conn.send({ t: 'ping' });
}

// The screen of the room that is open now, or '' when there is none.
function sessionScreen() {
  if (state.live) return 'drop';
  return state.role === 'pick' && (state.rx.conn || state.rx.token || state.rx.files.length || state.rx.texts.length) ? 'browse' : '';
}

/* CHAT - everyone in the room, relayed by the sender, never stored */

function chatOnline() {
  if (state.live) return true;
  return !!(state.rx.token && state.rx.conn && state.rx.conn.open && !state.rx.reconnecting && !state.rx.asking);
}

function wireChat(x) {
  return { id: x.id, name: x.name, text: x.text, quote: x.quote, at: x.at };
}

function cleanChat(x) {
  if (!x || typeof x.text !== 'string' || typeof x.id !== 'string') return null;
  const text = x.text.trim().slice(0, MAX_CHAT_LEN);
  if (!text) return null;
  return {
    id: x.id.slice(0, 64), text,
    name: String(x.name || '').slice(0, 40),
    quote: typeof x.quote === 'string' ? x.quote.slice(0, 200) : '',
    at: Number.isFinite(x.at) ? x.at : Date.now(),
  };
}

function pushChat(entry) {
  state.chat.push(entry);
  if (state.chat.length > MAX_CHAT_LOG) state.chat.shift();
}

function sendChat() {
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) return;
  if (text.length > MAX_CHAT_LEN) { toast(t('That text is too long')); return; }
  if (!chatOnline()) { toast(t('Not connected')); return; }
  const entry = {
    id: secureToken(), text, quote: state.chatQuote, at: Date.now(), mine: true, sent: state.live,
    name: state.live ? state.hostName : (state.settings.deviceName || guessDeviceName()),
  };
  pushChat(entry);
  if (state.live) relayChat(entry);
  else state.rx.conn.send({ t: 'chat', msg: wireChat(entry) });
  input.value = '';
  state.chatQuote = '';
  renderChat();
  input.focus();
}

function relayChat(entry) {
  for (const conn of state.conns.values()) {
    if (conn.open && supports(conn, '0.2.61')) conn.send({ t: 'chat', msg: wireChat(entry) });
  }
}

// The name and time come from the sender's own list, so a device cannot pose as another.
function hostChat(conn, raw) {
  const msg = cleanChat(raw);
  if (!msg) return;
  const known = state.chat.find((x) => x.id === msg.id);
  if (known) { conn.send({ t: 'chat', msg: wireChat(known) }); return; }
  msg.name = state.devices.get(conn.peer) || '';
  msg.at = Date.now();
  msg.by = conn._token;
  pushChat(msg);
  relayChat(msg);
  onNewChat([msg]);
}

function receiveChat(list, isLog) {
  const fresh = [];
  for (const raw of list) {
    const msg = cleanChat(raw);
    if (!msg) continue;
    const known = state.chat.find((x) => x.id === msg.id);
    if (known) { known.sent = true; known.at = msg.at; continue; }
    if (raw.own === true) { msg.mine = true; msg.sent = true; } // written here before the app was closed
    pushChat(msg);
    if (!msg.mine) fresh.push(msg);
  }
  state.chat.sort((a, b) => a.at - b.at);
  // Anything that was lost with the old connection goes out again; the sender skips repeats.
  if (isLog) {
    for (const x of state.chat) if (x.mine && !x.sent && chatOnline()) state.rx.conn.send({ t: 'chat', msg: wireChat(x) });
  }
  onNewChat(fresh);
}

function onNewChat(fresh) {
  const open = currentScreen() === 'chat';
  if (fresh.length) {
    const last = fresh[fresh.length - 1];
    if (!open || document.hidden) {
      if (!open) state.chatUnread += fresh.length;
      if (!open) toast(`${last.name}: ${last.text.slice(0, 80)}`);
      haptic([12]);
      notifyHidden('chat', last.name || 'DropNet', last.text.slice(0, 160), 'chat', 'chat');
    }
  }
  if (open) renderChat();
  refreshChatButtons();
}

function chatTime(at) {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function refreshChatButtons() {
  const label = t('Chat') + (state.chatUnread ? ` \u00b7 ${state.chatUnread}` : '');
  for (const id of ['btn-chat-host', 'btn-chat-rx']) {
    $(id).textContent = label;
    $(id).classList.toggle('filled', state.chatUnread > 0);
    $(id).classList.toggle('tonal', !state.chatUnread);
  }
  $('btn-chat-rx').hidden = !(state.rx.token || state.chat.length);
  const online = chatOnline();
  $('btn-chat-send').disabled = !online;
  const status = $('chat-status');
  status.hidden = online;
  status.textContent = online ? '' : t(state.rx.reconnecting ? 'Connection lost - reconnecting\u2026' : 'Not connected');
}

function renderChatQuote() {
  $('chat-quote').hidden = !state.chatQuote;
  $('chat-quote-text').textContent = state.chatQuote;
}

function renderChat() {
  const list = $('chat-list');
  list.innerHTML = '';
  for (const x of state.chat) {
    const el = document.createElement('div');
    el.className = 'chat-msg' + (x.mine ? ' mine' : '') + (x.mine && !x.sent ? ' pending' : '');
    el.innerHTML = `<div class="chat-head"><b></b><span></span></div>
      <div class="chat-quoted"></div><div class="chat-text"></div>
      <div class="chat-tools"><button class="chat-tool">${t('Copy')}</button></div>`;
    el.querySelector('b').textContent = x.mine ? t('You') : x.name;
    el.querySelector('.chat-head span').textContent = x.mine && !x.sent ? t('sending\u2026') : chatTime(x.at);
    if (x.quote) el.querySelector('.chat-quoted').textContent = x.quote;
    else el.querySelector('.chat-quoted').remove();
    el.querySelector('.chat-text').textContent = x.text;
    el.querySelector('button').onclick = () => copyText(x.text, t('Text copied'));
    const link = linkOf(x.text);
    if (link) {
      const a = document.createElement('a');
      a.className = 'chat-tool';
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t('Open link');
      el.querySelector('.chat-tools').appendChild(a);
    }
    list.appendChild(el);
  }
  $('chat-empty').hidden = state.chat.length > 0;
  renderChatQuote();
  refreshChatButtons();
  list.scrollTop = list.scrollHeight;
}

function clearChat() {
  state.chat = [];
  state.chatUnread = 0;
  state.chatQuote = '';
  $('chat-input').value = '';
  refreshChatButtons();
}

/* NOTIFICATIONS */

// Asks once, from a tap, and only if some kind of notification is switched on.
function askNotifications() {
  const s = state.settings;
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  if (!s.notifyTransfers && !s.notifyChat && !s.notifyFiles) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  try { Promise.resolve(Notification.requestPermission()).catch(() => {}); } catch (err) { /* unsupported */ }
}

// Only when DropNet is out of sight; on screen, the page itself shows what happened.
// "Out of sight" includes a window that is open but not the one in use.
function notifyHidden(kind, title, body, tag, screen, extra) {
  if (!document.hidden && document.hasFocus()) return;
  if (!state.settings[kind === 'chat' ? 'notifyChat' : 'notifyTransfers']) return;
  showSystemNotification(title, { body, tag: 'dropnet-' + tag, renotify: true, data: { screen }, ...extra });
}

// One quiet notification per big file, updated at each quarter. Skipped on iPhone and iPad,
// where every update would arrive as a new alert.
function progressNote(holder, tag, done, total, text, vars, screen) {
  if (total < PROGRESS_NOTE_MIN || done >= total || /iPhone|iPad/i.test(navigator.userAgent)) return;
  if (!document.hidden && document.hasFocus()) { holder.step = undefined; return; }
  const step = Math.floor(done / total * 4) * 25;
  if (holder.step === step) return;
  const first = holder.step === undefined;
  holder.step = step;
  notifyHidden('transfers', t(text, vars), `${Math.floor(done / total * 100)}% \u00b7 ${formatSize(total)}`, tag, screen, { renotify: first, silent: !first });
}

async function closeNote(tag) {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    for (const note of await reg.getNotifications({ tag: 'dropnet-' + tag })) note.close();
  } catch (err) { /* nothing to close */ }
}

function answerFromNotification(request, action) {
  const req = state.activeJoinRequest;
  if (!req || !req.token || req.id !== request) return;
  if (action === 'keep') acceptJoinRequest();
  if (action === 'stop') declineJoinRequest();
}

function openFromNotification(screen) {
  const room = sessionScreen();
  if (!room) return;
  if (screen === 'chat') Main.onClickChat();
  else showScreen(room);
}

function setBrowseStatus(text, isError) {
  const el = $('browse-status');
  el.hidden = !text;
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
}

function pumpQueue() {
  const rx = state.rx;
  saveRoom();
  if (rx.active || rx.waiting !== null || rx.queue.length === 0) return;
  if (rx.reconnecting || rx.asking || (rx.token && !rx.conn)) return; // resumes after reconnecting
  const item = rx.queue.shift();
  const uid = item && item.uid ? item.uid : item;
  const manual = !!(item && item.manual);
  if (!rx.conn || !rx.conn.open) {
    toast(t('Not connected'));
    return;
  }
  const file = rx.files.find((f) => f.uid === uid);
  if (!file) { pumpQueue(); return; }
  const part = rx.partial && rx.partial.uid === uid && !rx.partial.failed ? rx.partial : null;
  if (!part && file.size >= MEMORY_WARN_SIZE && !canStream() && !window.confirm(
    t('{name} is {size}. This browser has to hold the whole file in memory, so it may fail. Continue?', { name: file.name, size: formatSize(file.size) }))) {
    renderRxList();
    pumpQueue();
    return;
  }
  rx.waiting = uid;
  rx.pendingManual = rx.pendingManual || new Set();
  if (manual) rx.pendingManual.add(uid);
  rx.conn.send({ t: 'get', uid, offset: part ? part.received : 0 });
  renderRxList();
}

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatEta(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '';
  const s = Math.max(1, Math.round(seconds));
  if (s < 60) return t('{s}s left', { s });
  const m = Math.floor(s / 60);
  const rs = s % 60;
  if (m < 60) return t('{m}m {rs}s left', { m, rs });
  const h = Math.floor(m / 60);
  return t('{h}h {m}m left', { h, m: m % 60 });
}

function transferStats(act) {
  const total = act.size || 0;
  const received = act.received || 0;
  const pct = total > 0 ? Math.min(100, (received / total) * 100) : 0;
  const elapsed = Math.max(0.001, (Date.now() - (act.startedAt || Date.now())) / 1000);
  const speed = Math.max(0, received - (act.base || 0)) / elapsed; // only what came since the last resume
  const eta = speed > 0 && total > received ? (total - received) / speed : 0;
  return { pct, speed, eta, received, total };
}

function updateRxProgress(act) {
  const row = document.querySelector(`#rx-file-list [data-uid="${act.uid}"]`);
  if (!row || !act) return;
  const fill = row.querySelector('.progress-fill');
  const sub = row.querySelector('.file-sub');
  const { pct, eta, received, total } = transferStats(act);
  if (fill) {
    fill.style.width = (total > 0 ? Math.max(pct, received > 0 ? 2 : 0) : 0) + '%';
  }
  if (sub) {
    const etaText = eta ? ` \u00b7 ${formatEta(eta)}` : '';
    sub.textContent = `${formatSize(received)} / ${formatSize(total)}${etaText}`;
  }
}

function nameOf(uid) {
  const f = state.rx.files.find((x) => x.uid === uid);
  return f ? f.name : 'file';
}

function renderRxList() {
  const rx = state.rx;
  const list = $('rx-file-list');
  const visible = sortFiles(rx.files.filter((f) => rx.filter === 'all' || f.category === rx.filter));
  list.innerHTML = '';
  for (const f of visible) {
    const saved = rx.saves.get(f.uid);
    const active = rx.active && rx.active.uid === f.uid ? rx.active : null;
    const queued = rx.queue.some((q) => (q && q.uid ? q.uid : q) === f.uid);
    const paused = rx.partial && rx.partial.uid === f.uid ? rx.partial : null;
    const requested = rx.waiting === f.uid;
    const cancelling = rx.cancelling === f.uid;
    const busy = !!active || queued || requested || !!paused;
    const row = document.createElement('div');
    row.className = 'file-row';
    row.dataset.uid = f.uid;
    const subText = active
      ? `${formatSize(active.received || 0)} / ${formatSize(active.size || f.size)}`
      : paused ? `${t('Paused')} \u00b7 ${formatSize(paused.received)} / ${formatSize(f.size)}`
      : (requested ? t('Starting transfer\u2026') : formatSize(f.size));
    const isLast = cancelling || (active && active.finishing);
    row.innerHTML = `
      <div class="file-icon">${icon(byCat(f.category).icon)}</div>
      <div class="file-main">
        <div class="file-name"></div>
        <div class="file-sub">${escapeHtml(subText)}</div>
        <div class="progress${busy && !active && !paused ? ' is-indeterminate' : ''}" ${busy || saved ? '' : 'hidden'}><div class="progress-fill" style="width:${active ? '2%' : paused ? Math.round(paused.received / Math.max(1, paused.size) * 100) + '%' : (busy ? '35%' : '0%')}"></div></div>
      </div>
      <button class="file-btn ${saved ? 'saved' : ''}"></button>`;
    row.querySelector('.file-name').textContent = f.name;
    const btn = row.querySelector('.file-btn');
    if (saved) {
      btn.textContent = t('Save again');
      btn.onclick = () => Main.onSaveFile(f.uid);
    } else if (busy) {
      btn.textContent = t(cancelling ? 'Cancelling…' : 'Cancel');
      btn.disabled = !!isLast;
      btn.onclick = () => Main.onCancelFile(f.uid);
    } else {
      btn.textContent = t('Pick up file');
      btn.onclick = () => Main.onSaveFile(f.uid);
    }
    list.appendChild(row);
    if (active) updateRxProgress(active);
  }
  renderRxTexts();
  $('rx-empty').hidden = rx.files.length > 0 || rx.texts.length > 0;
}

function renderRxTexts() {
  const list = $('rx-text-list');
  list.innerHTML = '';
  for (const x of state.rx.texts) {
    const link = linkOf(x.text);
    const row = document.createElement('div');
    row.className = 'file-row text-row';
    row.innerHTML = `
      <div class="file-icon">${icon(link ? 'link' : 'document')}</div>
      <div class="file-main"><div class="text-body"></div></div>
      <div class="text-actions"><button class="file-btn">${t('Copy')}</button></div>`;
    row.querySelector('.text-body').textContent = x.text;
    row.querySelector('.file-btn').onclick = () => copyText(x.text, t('Text copied'));
    if (state.rx.token) {
      const reply = document.createElement('button');
      reply.className = 'file-btn';
      reply.textContent = t('Reply');
      reply.onclick = () => Main.onReplyText(x.text);
      row.querySelector('.text-actions').appendChild(reply);
    }
    if (link) {
      const a = document.createElement('a');
      a.className = 'file-btn';
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t('Open link');
      row.querySelector('.text-actions').appendChild(a);
    }
    list.appendChild(row);
  }
}

/* RECEIVER: QR SCANNER */

const scan = { stream: null, timer: null, run: 0 };

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.head.appendChild(el);
  });
}

// Accepts a DropNet link or a bare room code. Only the code is used, never the address.
function codeFromQr(text) {
  let code = String(text || '').trim();
  try { code = new URL(code).searchParams.get('room') || ''; } catch (err) { /* not a link */ }
  code = code.toUpperCase();
  return code.length === CODE_LEN && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : '';
}

async function makeQrReader() {
  if ('BarcodeDetector' in window) {
    try {
      if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
        const detector = new BarcodeDetector({ formats: ['qr_code'] });
        return async (video) => ((await detector.detect(video))[0] || {}).rawValue || '';
      }
    } catch (err) { /* use the bundled reader */ }
  }
  if (!window.jsQR) await loadScript('ux/scripts/vendor/jsqr.min.js?v=' + VERSION);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (video) => {
    const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * k);
    canvas.height = Math.round(video.videoHeight * k);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hit = window.jsQR(img.data, img.width, img.height);
    return hit ? hit.data : '';
  };
}

async function startScan() {
  stopScan();
  const run = scan.run;
  const ov = $('scan-overlay');
  const video = $('scan-video');
  $('scan-status').textContent = '';
  ov.hidden = false;
  ov.classList.add('open');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (run !== scan.run) { stream.getTracks().forEach((x) => x.stop()); return; }
    scan.stream = stream;
    video.srcObject = stream;
    await video.play();
    const read = await makeQrReader();
    const tick = async () => {
      if (run !== scan.run) return;
      let text = '';
      try { if (video.videoWidth) text = await read(video); } catch (err) { /* try the next frame */ }
      if (run !== scan.run) return;
      const code = codeFromQr(text);
      if (code) {
        stopScan();
        haptic([18]);
        $('code-input').value = code;
        Main.onClickJoin();
        return;
      }
      if (text) $('scan-status').textContent = t('That is not a DropNet QR code');
      scan.timer = setTimeout(tick, 150);
    };
    tick();
  } catch (err) {
    if (run !== scan.run) return;
    stopScan();
    setPickStatus(t('Could not open the camera - check its permission in your browser'), true);
  }
}

function stopScan() {
  scan.run++;
  clearTimeout(scan.timer);
  if (scan.stream) scan.stream.getTracks().forEach((x) => x.stop());
  scan.stream = null;
  $('scan-video').srcObject = null;
  const ov = $('scan-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
}

function resetReceiver() {
  hideJoinWaitOverlay();
  const rx = state.rx;
  for (const s of rx.saves.values()) {
    // A download may still be copying from it, so clear it a little later.
    setTimeout(() => {
      URL.revokeObjectURL(s.url);
      if (s.diskName) removeDiskFile(s.diskName);
    }, 10 * 60 * 1000);
  }
  if (rx.active) discardDiskFile(rx.active);
  dropPartial();
  stopHeartbeat();
  $('btn-reconnect').hidden = true;
  rx.token = '';
  rx.texts = [];
  clearChat();
  rx.waiting = null;
  rx.cancelling = null;
  rx.conn = null;
  rx.files = [];
  rx.filter = 'all';
  rx.saves = new Map();
  rx.queue = [];
  rx.active = null;
  rx.deviceCount = 0;
  rx.pendingManual = new Set();
  rx.dropAnimated = false;
}

/* TRANSFER HELPERS */

function triggerDownload(url, name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name || 'file';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function motionOn() {
  if (state.settings && state.settings.bounce === false) return false;
  if (document.documentElement.dataset.motion === 'reduced') return false;
  return !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let audioCtx = null;

function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.01);
  } catch (err) { /* ignore */ }
}

function haptic(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (err) { /* ignore */ }
}

function playChime(kind) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const t = audioCtx.currentTime + 0.015;
    // Soft bell tones: fundamental + quiet octave harmonic
    const tones = kind === 'pair'
      ? [
          { f: 659.25, at: 0.00, dur: 0.22, vol: 0.055 }, // E5
          { f: 987.77, at: 0.075, dur: 0.30, vol: 0.075 }, // B5
        ]
      : [
          { f: 523.25, at: 0.00, dur: 0.36, vol: 0.055 }, // C5
          { f: 659.25, at: 0.06, dur: 0.40, vol: 0.065 }, // E5
          { f: 783.99, at: 0.12, dur: 0.44, vol: 0.070 }, // G5
          { f: 1046.5, at: 0.20, dur: 0.55, vol: 0.060 }, // C6 shimmer
        ];
    for (const tone of tones) {
      const start = t + tone.at;
      for (const [mult, level] of [[1, 1], [2, 0.22]]) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = mult === 1 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(tone.f * mult, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(tone.vol * level, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + tone.dur + 0.02);
      }
    }
  } catch (err) { /* ignore */ }
}

function playArrivalSound() {
  playChime('arrival');
}

function spawnRipple(origin) {
  if (!motionOn()) return;
  const fromTop = origin === 'top';
  const layer = document.createElement('div');
  layer.className = `dropnet-ripple-layer ${fromTop ? 'from-top' : 'from-bottom'}`;
  const particles = Array.from({ length: 6 }, (_, i) => {
    const x = Math.round((i - 2.5) * 22);
    const drift = Math.round((i % 2 ? 1 : -1) * (12 + (i * 9) % 22));
    const size = 5 + (i % 3) * 2;
    const delay = (i * 85) % 480;
    const dur = 3000 + (i % 3) * 200;
    return `<i style="--x:${x}px;--drift:${drift}px;--s:${size}px;--delay:${delay}ms;--dur:${dur}ms"></i>`;
  }).join('');
  layer.innerHTML = `
    <div class="dropnet-flash"></div>
    <div class="dropnet-portal"></div>
    <div class="dropnet-arc"></div>
    <div class="dropnet-ring r1"></div>
    <div class="dropnet-ring r2"></div>
    <div class="dropnet-ring r3"></div>
    <div class="dropnet-particles">${particles}</div>
    <div class="dropnet-pair-badge"><span class="pair-check">&#10003;</span><span>${fromTop ? t('Files dropped in') : t('Paired')}</span></div>
  `;
  document.body.appendChild(layer);
  let removed = false;
  const cleanup = () => { if (!removed) { removed = true; layer.remove(); } };
  layer.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('dropnet-pair-badge') ||
        (e.target.classList.contains('dropnet-ring') && e.target.classList.contains('r3'))) cleanup();
  });
  setTimeout(cleanup, 4200);
}

function animateFilesDropIn() {
  const list = $('rx-file-list');
  if (!list) return;
  const rows = [...list.querySelectorAll('.file-row')];
  rows.forEach((row, i) => {
    row.classList.add('drop-in');
    row.style.setProperty('--i', String(Math.min(i, 10)));
  });
  const empty = $('rx-empty');
  if (empty) empty.hidden = rows.length > 0;
  setTimeout(() => rows.forEach((row) => {
    row.classList.remove('drop-in');
    row.style.removeProperty('--i');
  }), 3200);
}

function highlightPairedDevice(peerId) {
  if (!motionOn()) return;
  requestAnimationFrame(() => {
    const safeId = (window.CSS && CSS.escape) ? CSS.escape(peerId) : String(peerId).replace(/[^a-zA-Z0-9_-]/g, '');
    const card = document.querySelector(`#live-devices .live-device-card[data-peer="${safeId}"]`);
    if (!card) return;
    card.classList.add('just-paired');
    setTimeout(() => card.classList.remove('just-paired'), 1800);
  });
}

/* THEMING (Material 3) */

function hsl(h, s, l) {
  return `hsl(${h} ${s}% ${l}%)`;
}

function hsla(h, s, l, a) {
  return `hsl(${h} ${s}% ${l}% / ${a})`;
}

function buildPalette(accent, dark) {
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
    '--glass-rim-cool': dark ? 'rgba(140, 200, 255, 0.34)' : 'rgba(110, 185, 255, 0.56)',
    '--glass-rim-warm': dark ? 'rgba(255, 175, 210, 0.3)' : 'rgba(255, 165, 200, 0.46)',
    '--glass-depth': dark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(0, 0, 0, 0.11)',
    '--glass-sheen': 'rgba(255, 255, 255, 0.3)',
    '--glass-blur': 'blur(10px) saturate(1.4) brightness(1.03)',
    '--glass-optics': 'saturate(1.5) brightness(1.08) contrast(1.03)',
    '--blob-1': dark ? hsla(h, s(55), 30, 0.45) : hsla(h, s(70), 86, 0.9),
    '--blob-2': dark ? hsla((h + 45) % 360, s(40), 24, 0.4) : hsla((h + 45) % 360, s(55), 90, 0.8),
  };
  if (dark) {
    return {
      '--primary': hsl(h, s(70), 72), '--on-primary': hsl(h, s(85), 16),
      '--primary-container': hsl(h, s(55), 30), '--primary-container-hover': hsl(h, s(55), 36),
      '--on-primary-container': hsl(h, s(80), 88),
      '--primary-shadow': 'rgba(0,0,0,0.4)',
      '--secondary-container': hsl(h, s(25), 32), '--on-secondary-container': hsl(h, s(60), 88),
      '--surface': hsl(h, S, 7), '--surface-container': hsl(h, S + 2, 11),
      '--surface-container-high': hsl(h, S + 2, 15), '--surface-container-highest': hsl(h, S + 2, 19),
      '--on-surface': hsl(h, s(12), 92), '--on-surface-variant': hsl(h, s(10), 72),
      '--outline': hsl(h, s(8), 55), '--outline-variant': hsl(h, s(8), 28),
      '--error': hsl(8, 75, 72), '--inverse-surface': hsl(h, s(12), 90),
      '--inverse-on-surface': hsl(h, s(12), 12),
      ...glass,
    };
  }
  return {
    '--primary': hsl(h, s(60), 34), '--on-primary': '#ffffff',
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

function getActiveAccent() {
  const sset = state.settings;
  if (sset.accentSource === 'device' || sset.accentSource === 'wallpaper') {
    const hue = Number(sset.customAccentHue);
    return { id: 'custom', name: t('Custom'), hue: Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 120, chroma: 1, swatch: [Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 120, 60, 45] };
  }
  return ACCENTS.find((a) => a.id === sset.accent) || ACCENTS[0];
}

function applySettings() {
  const sset = state.settings;
  I18N.apply(sset.lang);
  if (sset.wallpaper === 'custom' && !state.wallpaperData) sset.wallpaper = 'none';
  const accent = getActiveAccent();
  const h = accent.hue;
  const c = accent.chroma == null ? 1 : accent.chroma;
  const sat = (v) => Math.round(v * c);
  const dark = sset.theme === 'dark' ||
    (sset.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const html = document.documentElement;
  html.dataset.scheme = dark ? 'dark' : 'light';
  html.dataset.motion = sset.bounce ? 'full' : 'reduced';
  html.dataset.bounce = sset.bounce ? 'on' : 'off';
  html.dataset.glass = sset.glass === 'off' ? 'off' : 'on';
  const wallOn = wallpaperEnabled() && !!getWallpaperCss();
  html.dataset.blobs = (!wallOn && sset.blobs) ? 'on' : 'off';
  html.dataset.wallpaper = wallOn ? 'on' : 'off';
  html.dataset.compact = sset.compactList ? 'on' : 'off';
  const rootStyle = html.style;
  const palette = buildPalette(accent, dark);
  for (const [k, v] of Object.entries(palette)) rootStyle.setProperty(k, v);
  rootStyle.setProperty('--wallpaper-image', wallOn ? getWallpaperCss() : 'none');
  rootStyle.setProperty('--glass-blur', GLASS_BLURS[sset.glass] || GLASS_BLURS.soft);
  rootStyle.setProperty('--glass-blur-mobile', GLASS_BLURS_MOBILE[sset.glass] || GLASS_BLURS_MOBILE.soft);
  rootStyle.setProperty('--glass-optics', GLASS_OPTICS[sset.glass] || GLASS_OPTICS.soft);
  rootStyle.setProperty('--glass-sheen', GLASS_SHEEN[sset.glass] || GLASS_SHEEN.soft);
  const glassNote = $('glass-note');
  if (glassNote) glassNote.textContent = GLASS_NOTES[sset.glass] || GLASS_NOTES.soft;
  if (sset.glass === 'ultra') {
    rootStyle.setProperty('--glass-surface', dark ? hsla(h, 18, 18, 0.6) : hsla(h, 22, 96, 0.66));
    rootStyle.setProperty('--glass-bar', dark ? hsla(h, 14, 10, 0.28) : hsla(h, 18, 98, 0.36));
    rootStyle.setProperty('--glass-tint', dark ? hsla(h, 38, 24, 0.52) : hsla(h, 45, 92, 0.6));
  } else if (sset.glass === 'deep') {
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
  rootStyle.setProperty('--font-body', FONT_FAMILIES[sset.font] || FONT_FAMILIES.system);
}


/* LIQUID GLASS LIGHT RESPONSE */

const GLASS_SURFACE_SELECTOR = '.card:not(.setting-info-card), .chip:not(.selected), .file-row, .segmented, .app-bar-action, .btn:not(.filled):not(.tonal):not(.outlined), .settings-tabs, .dropzone';
let glassTrackRaf = 0;
let glassTrackEl = null;
let glassTrackX = 0;
let glassTrackY = 0;

function installGlassSheen() {
  document.addEventListener('pointermove', (e) => {
    if (document.documentElement.dataset.glass !== 'on') return;
    const el = e.target.closest && e.target.closest(GLASS_SURFACE_SELECTOR);
    if (!el) return;
    const r = el.getBoundingClientRect();
    glassTrackEl = el;
    glassTrackX = e.clientX - r.left;
    glassTrackY = e.clientY - r.top;
    if (!glassTrackRaf) {
      glassTrackRaf = requestAnimationFrame(() => {
        glassTrackRaf = 0;
        if (!glassTrackEl) return;
        glassTrackEl.style.setProperty('--glass-x', glassTrackX.toFixed(1) + 'px');
        glassTrackEl.style.setProperty('--glass-y', glassTrackY.toFixed(1) + 'px');
      });
    }
  }, { passive: true });
}

let settingsInfoTimer = null;
let pressFeedbackCard = null;

function startPressFeedback(card) {
  clearPressFeedback();
  const bar = document.createElement('span');
  bar.className = 'setting-press-bar';
  card.appendChild(bar);
  card.classList.add('setting-pressing');
  pressFeedbackCard = card;
}

function clearPressFeedback() {
  if (!pressFeedbackCard) return;
  pressFeedbackCard.classList.remove('setting-pressing');
  const bar = pressFeedbackCard.querySelector(':scope > .setting-press-bar');
  if (bar) bar.remove();
  pressFeedbackCard = null;
}

function settingCardText(card) {
  return (card.innerText || card.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function ensureSettingsMeta() {
  document.querySelectorAll('.settings-card').forEach((card, i) => {
    if (!card.dataset.settingId) card.dataset.settingId = 'setting-' + (i + 1);
    if (!card.hasAttribute('tabindex')) card.tabIndex = 0;
    const t = card.querySelector('.settings-title');
    const d = card.querySelector('.settings-desc');
    if (t && !card.dataset.settingTitle) card.dataset.settingTitle = t.textContent.trim();
    if (d && !card.dataset.settingDesc) card.dataset.settingDesc = d.textContent.trim();
  });
}

let activeInfoCard = null;
let activeInfoReturn = null;
let suppressInfoClick = false;

function restoreInfoCard() {
  if (!activeInfoCard) return;
  const card = activeInfoCard;
  activeInfoCard = null;
  card.classList.remove('setting-info-clone', 'setting-info-enter', 'setting-pressing');
  const spot = activeInfoReturn;
  activeInfoReturn = null;
  if (spot && spot.parent && spot.parent.isConnected) {
    const anchor = spot.nextSibling && spot.nextSibling.parentNode === spot.parent ? spot.nextSibling : null;
    spot.parent.insertBefore(card, anchor);
  }
}

function closeSettingInfo() {
  const ov = document.getElementById('setting-info-overlay');
  if (!ov || (ov.hidden && !ov.classList.contains('open'))) return;
  ov._infoToken = (ov._infoToken || 0) + 1;
  ov.classList.remove('open', 'opening');
  document.body.classList.remove('setting-info-open');
  clearTimeout(ov._hideTimer);
  clearTimeout(ov._openTimer);
  restoreInfoCard();
  const delay = document.documentElement.dataset.bounce === 'on' ? 460 : 300;
  ov._hideTimer = setTimeout(() => { if (!ov.classList.contains('open')) ov.hidden = true; }, delay);
}

function openSettingInfo(card, opts = {}) {
  if (!card) return;
  ensureSettingsMeta();
  const ov = document.getElementById('setting-info-overlay');
  // Avoid restarting the centered entrance if both contextmenu and long-press fire.
  if (!opts.refresh && ov && ov.classList.contains('open') && activeInfoCard === card) return;
  const title = document.getElementById('setting-info-title');
  const desc = document.getElementById('setting-info-desc');
  const body = document.getElementById('setting-info-body');
  if (!ov || !title || !desc || !body) return;
  clearTimeout(ov._hideTimer);
  clearTimeout(ov._openTimer);
  if (activeInfoCard && activeInfoCard !== card) restoreInfoCard();
  ov.dataset.settingId = card.dataset.settingId || '';
  const infoTitle = card.dataset.settingTitle || card.querySelector('.settings-title')?.textContent.trim() || 'Setting';
  const infoDesc = card.dataset.settingDesc || 'Press and hold (or right-click) a setting to see it here.';
  title.textContent = t(infoTitle);
  desc.textContent = t(infoDesc);
  // Move the real card into the overlay so every control keeps its own handlers,
  // native selects, text inputs, swatches and file pickers work without forwarding.
  if (activeInfoCard !== card) {
    activeInfoReturn = { parent: card.parentNode, nextSibling: card.nextSibling };
    activeInfoCard = card;
    card.classList.add('setting-info-clone');
    if (!opts.refresh) card.classList.add('setting-info-enter');
    body.appendChild(card);
  }
  ov.hidden = false;
  const token = (ov._infoToken || 0) + 1;
  ov._infoToken = token;
  if (!opts.refresh) {
    // Appear in the center of the screen on both desktop and mobile.
    const infoCard = ov.querySelector('.setting-info-card');
    ov.classList.remove('open', 'opening');
    if (infoCard) {
      infoCard.style.transition = 'none';
      void infoCard.offsetWidth; // restart the centered entrance animation
      infoCard.style.transition = '';
    }
    void ov.offsetWidth;
    requestAnimationFrame(() => {
      if (ov._infoToken !== token) return;
      ov.classList.add('open', 'opening');
      ov._openTimer = setTimeout(() => ov.classList.remove('opening'), 560);
    });
  } else {
    ov.classList.add('open');
  }
  document.body.classList.add('setting-info-open');
}

function refreshSettingInfo() {
  const ov = document.getElementById('setting-info-overlay');
  if (!ov || !ov.classList.contains('open') || ov.hidden || !activeInfoCard) return;
  const card = activeInfoCard;
  const title = document.getElementById('setting-info-title');
  const desc = document.getElementById('setting-info-desc');
  if (title) title.textContent = t(card.dataset.settingTitle || card.querySelector('.settings-title')?.textContent.trim() || 'Setting');
  if (desc) desc.textContent = t(card.dataset.settingDesc || 'Press and hold (or right-click) a setting to see it here.');
}

function installSettingsInfoHandlers() {
  const screen = document.getElementById('screen-settings');
  const ov = document.getElementById('setting-info-overlay');
  if (!screen || screen.dataset.infoReady === '1') {
    return;
  }
  screen.dataset.infoReady = '1';

  const openFromGesture = (card, suppressClick) => {
    if (suppressClick) suppressInfoClick = true;
    clearPressFeedback();
    openSettingInfo(card);
  };

  screen.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.settings-card');
    if (!card) return;
    e.preventDefault();
    openFromGesture(card, false);
  });

  let pressStart = null;
  screen.addEventListener('pointerdown', (e) => {
    suppressInfoClick = false;
    if (e.pointerType === 'mouse') return;
    const card = e.target.closest('.settings-card');
    if (!card) return;
    pressStart = { x: e.clientX, y: e.clientY };
    startPressFeedback(card);
    clearTimeout(settingsInfoTimer);
    settingsInfoTimer = setTimeout(() => {
      settingsInfoTimer = null;
      openFromGesture(card, true);
    }, 420);
  });
  screen.addEventListener('pointermove', (e) => {
    if (!pressStart || !settingsInfoTimer) return;
    const dx = e.clientX - pressStart.x;
    const dy = e.clientY - pressStart.y;
    if (Math.hypot(dx, dy) > 10) {
      clearTimeout(settingsInfoTimer);
      settingsInfoTimer = null;
      clearPressFeedback();
    }
  }, { passive: true });
  ['pointerup','pointercancel','pointerleave','scroll'].forEach((evt) => {
    screen.addEventListener(evt, () => {
      clearTimeout(settingsInfoTimer);
      settingsInfoTimer = null;
      pressStart = null;
      clearPressFeedback();
    }, { passive: true });
  });
  screen.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu') return;
    const card = e.target.closest('.settings-card');
    if (!card) return;
    e.preventDefault();
    openFromGesture(card);
  });

  // Long-press / right-click can be followed by a synthetic click on the same
  // control (even after it was moved into the overlay). Swallow only that click.
  document.addEventListener('pointerdown', () => { suppressInfoClick = false; }, true);
  document.addEventListener('click', (e) => {
    if (!suppressInfoClick) return;
    suppressInfoClick = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  if (ov && ov.dataset.ready !== '1') {
    ov.dataset.ready = '1';
    ov.addEventListener('click', (e) => {
      if (e.target.closest('[data-setting-info-close]') || e.target === ov) closeSettingInfo();
    });
    ov.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSettingInfo();
    });
  }
}

function renderSettings() {
  const sset = state.settings;
  const row = $('swatch-row');
  if (row.childElementCount !== ACCENTS.length) {
    row.innerHTML = '';
    for (const a of ACCENTS) {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.title = t(a.name);
      btn.setAttribute('aria-label', t(a.name));
      btn.onclick = () => Main.onClickAccent(a.id);
      row.appendChild(btn);
    }
  }
  [...row.children].forEach((btn, i) => {
    const [h, sat, l] = ACCENTS[i].swatch || [ACCENTS[i].hue, 60, 45];
    btn.style.setProperty('--c', hsl(h, sat, l));
    btn.classList.toggle('selected', sset.accentSource === 'manual' && ACCENTS[i].id === sset.accent);
  });

  const note = $('accent-source-note');
  if (note) {
    if (sset.accentSource === 'device') note.textContent = t('Using your device colors (when the browser exposes them).');
    else if (sset.accentSource === 'wallpaper') note.textContent = t('Accent is matched to the selected site wallpaper.');
    else note.textContent = t('Using a manual accent color.');
  }
  const segKeys = { 'theme-seg': 'theme', 'size-seg': 'textSize', 'corners-seg': 'corners', 'font-seg': 'font', 'sort-seg': 'sort', 'glass-seg': 'glass', 'start-seg': 'startScreen', 'flow-seg': 'flowSpeed', 'glow-seg': 'glow' };
  for (const seg of document.querySelectorAll('.segmented')) {
    const key = segKeys[seg.id];
    if (!key) continue;
    for (const btn of seg.children) {
      btn.classList.toggle('selected', btn.dataset.value === sset[key]);
    }
  }
  const introSel = $('set-intro-style');
  if (introSel) introSel.value = sset.introStyle;
  const introDesc = $('intro-detail-desc');
  if (introDesc) introDesc.textContent = (INTRO_STYLES[sset.introStyle] || INTRO_STYLES['standard-glow']).label;
  $('set-motion').checked = sset.bounce;
  $('set-intro').checked = sset.intro;
  $('set-blobs').checked = sset.blobs;
  $('set-autojoin').checked = sset.autoJoin;
  $('set-toasts').checked = sset.toasts;
  $('set-remcode').checked = sset.rememberCode;
  $('set-wake').checked = sset.wakeLock;
  $('set-notify').checked = sset.notifyFiles;
  $('set-notify-transfers').checked = sset.notifyTransfers;
  $('set-notify-chat').checked = sset.notifyChat;
  $('set-autodl').checked = sset.autoDownload;
  $('set-autocopy').checked = sset.autoCopyCode;
  $('set-compact').checked = sset.compactList;
  if (document.activeElement !== $('set-name')) $('set-name').value = sset.deviceName || guessDeviceName();
  const langSel = $('set-lang');
  if (langSel) langSel.value = sset.lang || 'auto';
  const liveDevs = $('live-devices');
  if (liveDevs && !liveDevs.querySelector('.live-device-card')) liveDevs.textContent = t('Waiting…');

  const wallOn = wallpaperEnabled();
  for (const btn of document.querySelectorAll('.wallpaper-swatch')) {
    btn.classList.toggle('selected', btn.dataset.wallpaper === sset.wallpaper);
  }
  const customBtn = $('wallpaper-custom');
  if (customBtn) {
    customBtn.classList.toggle('has-image', !!state.wallpaperData);
    customBtn.style.backgroundImage = state.wallpaperData ? `url("${state.wallpaperData}")` : '';
  }
  const clearWall = $('btn-clear-wallpaper');
  if (clearWall) clearWall.hidden = !state.wallpaperData;

  const flowCard = $('flow-card');
  if (flowCard) flowCard.classList.toggle('disabled', wallOn);
  const flowNote = $('flow-note');
  if (flowNote) flowNote.textContent = wallOn
    ? t('Wallpaper is on, so ambient flow is off. Remove the wallpaper to use flow.')
    : t('Drifting color behind the glass. Turn off wallpaper to use flow.');

  refreshInstallButton();
  const tab = state.settingsTab || 'general';
  const qRaw = String(state.settingsSearch || '').toLowerCase();
  const q = qRaw.trim().replace(/\s+/g, ' ');
  const searching = q.length > 0;
  const searchInput = $('settings-search');
  if (searchInput && searchInput.value !== (state.settingsSearch || '')) searchInput.value = state.settingsSearch || '';
  for (const el of document.querySelectorAll('#settings-tabs .chip')) {
    const active = el.dataset.tab === tab || (tab === 'shortcuts' && el.dataset.tab === 'look');
    el.classList.toggle('selected', active);
  }
  const tabs = $('settings-tabs');
  if (tabs) tabs.style.display = searching ? 'none' : '';

  ensureSettingsMeta();
  installSettingsInfoHandlers();
  refreshSettingInfo();
  renderShortcuts();

  const sections = ['general', 'look', 'shortcuts', 'about'];
  let visibleCount = 0;
  for (const id of sections) {
    const sec = $('settings-' + id);
    if (!sec) continue;
    let sectionHas = false;
    sec.querySelectorAll('.settings-card').forEach((card) => {
      const text = settingCardText(card).replace(/\s+/g, ' ');
      const match = !q || text.includes(q);
      card.hidden = searching ? !match : false;
      if (match) { visibleCount++; sectionHas = true; }
    });
    // also include non-card about/help blocks in search
    sec.querySelectorAll('.about-card, details.collapsible').forEach((el) => {
      if (el.classList.contains('settings-card')) return;
      const text = settingCardText(el).replace(/\s+/g, ' ');
      const match = !q || text.includes(q);
      el.hidden = searching ? !match : false;
      if (match) { visibleCount++; sectionHas = true; }
    });
    sec.hidden = searching ? !sectionHas : id !== tab;
  }
  if (activeInfoCard) {
    const match = !q || settingCardText(activeInfoCard).replace(/\s+/g, ' ').includes(q);
    activeInfoCard.hidden = searching ? !match : false;
  }
  const empty = $('settings-search-empty');
  if (empty) empty.hidden = !(searching && visibleCount === 0);
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (err) { /* storage unavailable - keep in memory */ }
}

function loadSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch (err) { /* ignore */ }
  state.settings = { ...DEFAULT_SETTINGS, ...saved };
  if (state.settings.accent === 'purple') state.settings.accent = 'violet'; // 0.1.x migration
  if (!ACCENTS.some((a) => a.id === state.settings.accent)) state.settings.accent = 'green';
  if (typeof state.settings.glass === 'boolean') { // 0.2.0-early migration
    state.settings.glass = state.settings.glass ? 'soft' : 'off';
  }
  if (!['off', 'soft', 'deep', 'ultra'].includes(state.settings.glass)) state.settings.glass = 'soft';
  if (!I18N_LANGS.some((l) => l.id === state.settings.lang)) state.settings.lang = 'auto';
  delete state.settings.mode; // 0.2.x mode selector removed
  if (!['manual', 'device', 'wallpaper'].includes(state.settings.accentSource)) state.settings.accentSource = 'manual';
  if (!Number.isFinite(Number(state.settings.customAccentHue))) state.settings.customAccentHue = 120;
  state.settings.customAccentHue = ((Number(state.settings.customAccentHue) % 360) + 360) % 360;
  if (!['manual', 'device', 'wallpaper'].includes(state.settings.accentSource)) state.settings.accentSource = 'manual';
  if (!Number.isFinite(Number(state.settings.customAccentHue))) state.settings.customAccentHue = 120;
  state.settings.customAccentHue = ((Number(state.settings.customAccentHue) % 360) + 360) % 360;
  if (!['slow', 'normal', 'fast'].includes(state.settings.flowSpeed)) state.settings.flowSpeed = 'normal';
  if (!['dim', 'normal', 'bright'].includes(state.settings.glow)) state.settings.glow = 'normal';
  if (!INTRO_STYLES[state.settings.introStyle]) {
    const d = state.settings.introDetail;
    state.settings.introStyle = d === 'simple' ? 'simple-pop' : d === 'rich' ? 'rich-spin' : 'standard-glow';
  }
  state.settings.introDetail = introStyleDetail(state.settings.introStyle);
  if (!['none','aurora','sunset','ocean','forest','dusk','rose','slate','meadow','peach','night','citrus','berry','custom'].includes(state.settings.wallpaper)) state.settings.wallpaper = 'none';
  try { state.wallpaperData = localStorage.getItem(WALLPAPER_KEY) || ''; } catch (err) { state.wallpaperData = ''; }
  if (state.settings.wallpaper === 'custom' && state.wallpaperData && !Number.isFinite(state.customWallpaperHue)) {
    computeCustomWallpaperHue(state.wallpaperData).then((h) => { if (h != null) { state.customWallpaperHue = h; if (state.settings.accentSource === 'wallpaper') { state.settings.customAccentHue = h; applySettings(); renderSettings(); } } });
  }
  if (state.settings.wallpaper === 'custom' && !state.wallpaperData) state.settings.wallpaper = 'none';
  if (typeof state.settings.bounce !== 'boolean') state.settings.bounce = true;
  if (typeof state.settings.rememberCode !== 'boolean') state.settings.rememberCode = false;
  if (!['home', 'drop', 'pick'].includes(state.settings.startScreen)) state.settings.startScreen = 'home';
  const sc = { ...DEFAULT_SHORTCUTS, ...(state.settings.shortcuts || {}) };
  for (const a of SHORTCUT_ACTIONS) sc[a.id] = normalizeShortcutKey(sc[a.id]) || DEFAULT_SHORTCUTS[a.id];
  state.settings.shortcuts = sc;
}

/* MISC */

function categorize(file) {
  const mime = file.type || '';
  if (mime) {
    if (mime.startsWith('image/')) return 'images';
    if (mime.startsWith('video/')) return 'videos';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime === 'application/pdf') return 'documents';
    if (/zip|rar|tar|compress|7z|x-iso/.test(mime)) return 'archives';
    if (/executable|package|apk|dmg/.test(mime)) return 'software';
  }
  const dot = (file.name || '').lastIndexOf('.');
  if (dot >= 0) {
    const ext = file.name.slice(dot + 1).toLowerCase();
    if (EXT_CATEGORY[ext]) return EXT_CATEGORY[ext];
  }
  if (mime.startsWith('text/')) return 'documents';
  return 'other';
}

// Unbiased secure random integer from 0 to max - 1.
function randomInt(max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}

function makeCode() {
  let code = '';
  for (let i = 0; i < CODE_LEN; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 'B';
  for (const u of units) {
    if (value < 1024) break;
    value /= 1024;
    unit = u;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${unit}`;
}

function guessDeviceName() {
  const ua = navigator.userAgent;
  let base = 'Device';
  if (/iPhone/i.test(ua)) base = 'iPhone';
  else if (/iPad/i.test(ua)) base = 'iPad';
  else if (/Android/i.test(ua)) base = 'Android';
  else if (/Windows/i.test(ua)) base = 'Windows PC';
  else if (/Macintosh|Mac OS/i.test(ua)) base = 'Mac';
  else if (/Linux/i.test(ua)) base = 'Linux PC';
  return `${base} ${Math.floor(100 + Math.random() * 900)}`;
}

function describePeerError(err) {
  const type = err && err.type;
  switch (type) {
    case 'peer-unavailable': return t('Room not found - check the code and make sure the sender is still sharing');
    case 'network': return err.message === t('Timed out connecting')
      ? 'Connection timed out - make sure both devices are on the same Wi-Fi (not a guest network) and try again'
      : (err.message || t('Network problem - try again'));
    case 'browser-incompatible': return t('This browser does not support direct connections');
    case 'unavailable-id': return t('That room code is taken - try again');
    default: return (err && err.message) || t('Something went wrong - try again');
  }
}

function setPickStatus(text, isError) {
  const el = $('pick-status');
  el.hidden = !text;
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
}

function shareUrl() {
  return location.origin + location.pathname + '?room=' + state.code;
}

function copyText(text, okMsg, fallbackMsg) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
    .then(() => toast(okMsg))
    .catch(() => toast(fallbackMsg || text));
}

function renderQr() {
  try {
    const link = shareUrl();
    const qr = window.qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    const n = qr.getModuleCount();
    const quiet = 4; // white margin that scanners need
    const scale = Math.floor(240 / (n + quiet * 2));
    const size = (n + quiet * 2) * scale;
    const canvas = $('live-qr');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  } catch (err) { /* QR is optional */ }
}

function toast(text, force) {
  if (!state.settings.toasts && !force) return;
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth; // restart animation
  el.style.animation = '';
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

function setAboutStatus(id, text) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
}

function openOnClick(note, details) {
  note.onclick = () => { window.focus(); openFromNotification(details.data && details.data.screen); note.close(); };
}

async function showSystemNotification(title, options, askPermission) {
  if (!('Notification' in window)) return false;
  let permission = Notification.permission;
  if (permission === 'default' && askPermission) {
    try { permission = await Notification.requestPermission(); } catch (err) { return false; }
  }
  if (permission !== 'granted') return false;
  const details = Object.assign({
    icon: 'ux/images/dropnet-192.png',
    badge: 'ux/images/dropnet-192.png',
  }, options);
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, details);
        return true;
      }
    }
    openOnClick(new Notification(title, details), details);
    return true;
  } catch (err) {
    try {
      delete details.actions; // only allowed through the service worker
      delete details.renotify;
      openOnClick(new Notification(title, details), details);
      return true;
    } catch (fallbackErr) {
      return false;
    }
  }
}

function compareVersions(a, b) {
  const left = String(a).split('.').map(Number);
  const right = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff) return diff;
  }
  return 0;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.navigator.standalone === true;
}

function readImageAsWallpaper(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image failed'));
      img.onload = () => {
        try {
          const max = 1600;
          let w = img.width, h = img.height;
          const scale = Math.min(1, max / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.86);
          if (dataUrl.length > 2500000) dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve(dataUrl);
        } catch (err) { reject(err); }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function rgbToHue(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return null;
  let h;
  switch (max) {
    case r: h = ((g - b) / d) % 6; break;
    case g: h = (b - r) / d + 2; break;
    default: h = (r - g) / d + 4; break;
  }
  h = Math.round(h * 60);
  return h < 0 ? h + 360 : h;
}

async function getDeviceAccentHue() {
  // Best-effort across OSes/browsers. Plain web pages cannot reliably read
  // Android 12+ Material You wallpaper colors; we use supported system accent colors when exposed.
  const candidates = ['AccentColor', 'Highlight', '-webkit-link', 'LinkText', 'ButtonText', 'SelectedItem'];
  for (const c of candidates) {
    const probe = document.createElement('div');
    probe.style.display = 'none';
    probe.style.color = c;
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    const m = color && color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) continue;
    const r = +m[1], g = +m[2], b = +m[3];
    const aMatch = color.match(/rgba?\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)/i);
    const a = aMatch ? +aMatch[1] : 1;
    if (a === 0) continue;
    // skip near-black/near-white defaults that are unlikely to be an accent
    if ((r < 30 && g < 30 && b < 30) || (r > 245 && g > 245 && b > 245)) continue;
    const hue = rgbToHue(r, g, b);
    if (hue != null) return hue;
  }
  return null;
}

function getWallpaperAccentHue() {
  const w = state.settings.wallpaper;
  if (!w || w === 'none') return null;
  if (WALLPAPERS[w]) return WALLPAPERS[w].hue;
  if (w === 'custom' && state.wallpaperData) {
    // derive average hue from custom image (async caller not needed; do quick best-effort sync via cached sample)
    // fall back to current accent hue if sampling not ready
    return state.customWallpaperHue || getActiveAccent().hue;
  }
  return null;
}

async function computeCustomWallpaperHue(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24; canvas.height = 24;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 20) continue;
          r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
        }
        if (!n) return resolve(null);
        resolve(rgbToHue(Math.round(r / n), Math.round(g / n), Math.round(b / n)));
      } catch (err) { resolve(null); }
    };
    img.src = dataUrl;
  });
}

function refreshInstallButton() {
  const btn = $('btn-install-app');
  if (!btn) return;
  const installed = isStandalone();
  btn.hidden = installed;
  btn.title = state.installPrompt
    ? t('Install DropNet on this device')
    : t('How to install DropNet');
  if (installed) setAboutStatus('install-status', '');
}

function stopPeer() {
  releaseWakeLock();
  const rx = state.rx;
  const old = state.peer;
  // Say goodbye first, so the other side does not try to reconnect.
  if (state.live) {
    for (const conn of state.conns.values()) {
      try { if (conn.open && supports(conn, '0.2.61')) conn.send({ t: 'bye' }); } catch (err) { /* ignore */ }
    }
    clearChat();
  } else if (rx.token && rx.conn && rx.conn.open) {
    try { rx.conn.send({ t: 'leave' }); } catch (err) { /* ignore */ }
  }
  state.live = false;
  clearInterval(state.watch);
  for (const x of state.members.values()) clearTimeout(x.timer);
  state.members = new Map();
  $('live-panel').hidden = true;
  rx.run++;
  if (rx.token) forgetRoom();
  rx.fresh = false;
  rx.token = '';
  rx.reconnecting = false;
  rx.asking = false;
  rx.conn = null;
  stopHeartbeat();
  if (rx.wake) rx.wake();
  for (const req of state.joinRequests) {
    try { req.conn.close(); } catch (err) { /* ignore */ }
  }
  state.joinRequests = [];
  state.activeJoinRequest = null;
  const joinOv = $('join-request-overlay');
  if (joinOv) {
    joinOv.classList.remove('open');
    joinOv.hidden = true;
    clearTimeout(joinOv._hideTimer);
  }
  state.peer = null;
  if (old) setTimeout(() => { try { old.destroy(); } catch (err) { /* ignore */ } }, 300);
  state.conns = new Map();
  state.devices = new Map();
  state.sendStatus = new Map();
  renderDevices();
  renderDropList();
}

/* WAKE LOCK */

async function requestWakeLock() {
  if (!state.settings.wakeLock || !navigator.wakeLock) return;
  if (state.wakeLock && !state.wakeLock.released) return;
  try {
    state.wakeLock = await navigator.wakeLock.request('screen');
  } catch (err) { /* unsupported or denied */ }
}

function releaseWakeLock() {
  if (state.wakeLock) {
    try { state.wakeLock.release(); } catch (err) { /* ignore */ }
    state.wakeLock = null;
  }
}

/* INIT */

function init() {
  hydrateStaticIcons();
  addShortcutHints();
  loadSettings();
  applySettings();
  installGlassSheen();
  installSettingsInfoHandlers();
  document.addEventListener('keydown', onGlobalKeydown);

  // PWA manifest only works over http(s); skip it on file:// to avoid CORS errors
  if (/^https?:$/.test(location.protocol)) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.json?v=' + VERSION;
    document.head.appendChild(link);
  } else if (location.protocol === 'file:') {
    setTimeout(() => toast(t('Opened as a local file - for pairing, serve the app over http or host it online')), 600);
  }

  // Service worker is only used to send real notifications; it does not cache files.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js?v=' + VERSION, { scope: './' }).catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.installPrompt = e;
    refreshInstallButton();
  });
  window.addEventListener('appinstalled', () => {
    state.installPrompt = null;
    refreshInstallButton();
    toast(t('DropNet installed'), true);
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.settings.theme === 'system') applySettings();
  });

  // Drop screen
  const dz = $('dropzone');
  const input = $('file-input');
  dz.addEventListener('click', () => input.click());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') input.click(); });
  input.addEventListener('change', () => {
    Main.onFilesChosen(input.files);
    input.value = '';
  });
  for (const type of ['dragenter', 'dragover']) {
    dz.addEventListener(type, (e) => {
      e.preventDefault();
      dz.classList.add('drag');
    });
  }
  for (const type of ['dragleave', 'drop']) {
    dz.addEventListener(type, (e) => {
      e.preventDefault();
      dz.classList.remove('drag');
    });
  }
  dz.addEventListener('drop', (e) => {
    if (e.dataTransfer) onDropItems(e.dataTransfer);
  });
  const folderInput = $('folder-input');
  folderInput.addEventListener('change', () => {
    const chosen = [...folderInput.files];
    folderInput.value = '';
    Main.onFolderChosen(chosen);
  });
  $('btn-add-folder').hidden = !('webkitdirectory' in folderInput);
  $('btn-scan').hidden = !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  document.addEventListener('paste', onGlobalPaste);
  document.addEventListener('visibilitychange', onReturn);
  window.addEventListener('online', onReturn);
  window.addEventListener('pageshow', onReturn);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (!e.data) return;
      if (e.data.t === 'dropnet-open') openFromNotification(e.data.screen);
      if (e.data.t === 'dropnet-answer') answerFromNotification(e.data.request, e.data.action);
    });
  }
  $('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(); }
  });
  sweepDiskFiles();
  document.body.addEventListener('dragover', (e) => e.preventDefault());
  document.body.addEventListener('drop', (e) => e.preventDefault());

  // Join approval overlay
  const joinOv = $('join-request-overlay');
  if (joinOv) {
    joinOv.addEventListener('click', (e) => {
      if (e.target === joinOv || e.target.closest('[data-join-close]')) declineJoinRequest();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeJoinRequest) declineJoinRequest();
    });
  }



  // Pick screen
  $('code-input').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  $('code-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') Main.onClickJoin();
  });


  // About versions
  // (removed - version info lives in the What's new tab)

  // Version tags
  $('home-version').textContent = 'DropNet v' + VERSION;
  $('about-version').textContent = 'v' + VERSION;
  refreshInstallButton();

  // Deep link ?room=CODE
  const params = new URLSearchParams(location.search);
  const room = params.get('room');
  if (params.has('shared')) {
    history.replaceState(null, '', location.pathname);
    Main.onClickDrop();
    takeSharedItems();
  } else if (room) {
    Main.onClickPick();
    $('code-input').value = room.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
    const code = $('code-input').value;
    showScreen('pick');
    state.role = null;
    returnToRoom(code).then((back) => {
      if (back || state.role) return;
      state.role = 'pick';
      if (code.length === CODE_LEN && state.settings.autoJoin && !state.peer) Main.onClickJoin();
    });
  } else if (state.settings.startScreen === 'drop') {
    Main.onClickDrop();
    state.role = null;
    returnToRoom().then((back) => { if (!back && !state.role) state.role = 'drop'; });
  } else if (state.settings.startScreen === 'pick') {
    Main.onClickPick();
    state.role = null;
    returnToRoom().then((back) => { if (!back && !state.role) state.role = 'pick'; });
  } else {
    showScreen('home');
    returnToRoom();
  }
  playIntro();
}

document.addEventListener('DOMContentLoaded', init);
