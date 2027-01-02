/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Settings, limits, icons and colours.

'use strict';

/* CONSTANTS */

const VERSION = '4.9';
const LIB_VERSIONS = { peerjs: '1.5.4', qrcode: '1.5.0' };

const CHUNK_SIZE = 256 * 1024;         // big chunks, but within common WebRTC limits
const HIGH_WATER = 6 * 1024 * 1024;    // pause when buffered this much (below PeerJS's own 8 MB limit)
const LOW_WATER  = 2 * 1024 * 1024;    // resume when buffer drains to this
const WARM_MS = 1500;                  // a new or rested connection chokes for seconds when it is flooded,
                                       // so for this long it gets one chunk at a time
const WARM_REST_MS = 10000;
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
const JOIN_TIMEOUTS_MS = [8000, 14000, 28000]; // a stalled attempt retries soon; the last one allows slow networks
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
const PAUSE_FROM = 5 * 1024 * 1024;       // smaller files are there before anyone could pause them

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

const PAGE_TEXT = { small: '14.5px', medium: '16px', large: '17.6px' };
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
  add: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.500" cy="12" r="1.2"/>',
  chat: '<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 3.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5z"/>',
  speed: '<path d="M4.500 17a8.500 8.500 0 1 1 15 0M12 14l3.500-5"/><circle cx="12" cy="14.500" r="1.200"/>',
  settings: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41L9.25 5.35c-.59.24-1.13.57-1.62.94L5.24 5.33c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .43-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.49-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/>',
  camera: '<path d="M4 8.5a2 2 0 0 1 2-2h2l1.4-2h5.2l1.4 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.8" r="3.4"/>',
  paste: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 3h6v3.5H9z"/><path d="M8.5 11.5h7M8.5 15.5h5"/>',
  text: '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  home: '<path d="M4 11.5 12 4.5l8 7V19a1.5 1.5 0 0 1-1.5 1.5h-4V15h-5v5.5h-4A1.5 1.5 0 0 1 4 19z"/>',
  wifi: '<path d="M3 9.500a13.500 13.500 0 0 1 18 0M6 13a9 9 0 0 1 12 0M9 16.500a4.500 4.500 0 0 1 6 0"/><circle cx="12" cy="19.500" r="0.800"/>',
  book: '<path d="M12 6.5C10 5 7.500 4.500 4 4.500v13.500c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V4.500c-3.500 0-6 .5-8 2zM12 6.500V20"/>',
  undo: '<path d="M9 7 4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  link: '<path d="M10 13.5a4 4 0 0 0 5.66 0l2.34-2.34a4 4 0 0 0-5.66-5.66L11.1 6.74"/><path d="M14 10.5a4 4 0 0 0-5.66 0L6 12.84a4 4 0 0 0 5.66 5.66l1.24-1.24"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m18.5 16 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  glass: '<path d="M6 4h12l-1 16H7z"/><path d="M7 9c2-1.6 3.5 1.6 5 0s3-1.6 5 0"/><path d="M7.5 4.5c1-1 2-1 3 0"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 2 2 0 0 1 1.5-3.3H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/><circle cx="8.5" cy="14.5" r="1"/>',
  wallpaper: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 5.5-5.5L13 16l3-3 4 4"/>',
  finger: '<path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11l5 1.1a2 2 0 0 1 1.5 2.3l-.7 3.9a3 3 0 0 1-3 2.5h-3a3 3 0 0 1-2.4-1.2L6.1 15.2a1.5 1.5 0 0 1 2.2-2z"/><path d="M6.5 7.5a4 4 0 1 1 8 0"/>',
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
    images: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif', 'hif', 'avif', 'tif', 'tiff', 'ico', 'raw', 'psd', 'psb', 'dng', 'cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'sr2', 'srf', 'orf', 'raf', 'rw2', 'rwl', 'pef', 'srw', 'x3f', 'mrw', '3fr', 'fff', 'iiq', 'mos', 'mef', 'erf', 'kdc', 'dcr', 'gpr'],
    videos: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'wmv', 'flv', 'mpg', 'mpeg', '3gp'],
    audio: ['mp3', 'wav', 'ogg', 'oga', 'flac', 'm4a', 'aac', 'opus', 'wma', 'aiff', 'mid'],
    documents: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'ods', 'odp', 'txt', 'rtf', 'md', 'epub', 'cbz', 'csv', 'pages', 'key', 'numbers'],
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
  ownHue: 150,
  ownStrength: 100,
  codeFont: 'round',
  codeColor: 'fade',
  codeTiles: false,
  tools: {}, // what was chosen in the settings of the tools for files
  player: {}, // what was chosen in the settings of the player
  songLook: 'poster',
  filmLook: 'tall',
  soundFiles: 'bells',
  soundJoin: 'meet',
  soundLeave: 'meet',
  soundChat: 'none',
  soundDone: 'harp',
  smallFirst: false,
  quickReplies: null,
  sideChat: true,
  style: 'both', // bold | both | glass: glass is how DropNet looked before
  power: 'vivid',
  shape: 'cookie',
  photoShapes: true,
  theme: 'system',
  nightFrom: 1140, // minutes of the day: dark from 7 in the evening
  nightTo: 420,
  trueBlack: false,
  easyRead: false,
  wallBlur: 0,
  wallDim: 0,
  speed: 'normal',
  looks: [],
  lookUsed: '',
  volume: 50, // 50 is as loud as the sounds were made
  vibration: 'light',
  photoSize: 'medium',
  tiles: ['camera', 'paste', 'folder', 'text'], // the buttons under Add files, in their order
  tilesOff: [],
  tapOwn: 'preview',
  tapGot: 'preview',
  leftHand: false,
  pins: [], // settings at the top of the list
  nameAdd: 'none', // what is added to the names of saved files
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
  rememberRoom: true,
  wakeLock: true,
  dataWarning: true,
  shrinkPhotos: false,
  photosToJpg: false,
  cleanPhotos: false,
  notifyFiles: true,
  notifyTransfers: true,
  notifyChat: true,
  bounce: true,
  autoDownload: false,
  autoTrusted: false,
  findable: true,
  keepHistory: true,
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
