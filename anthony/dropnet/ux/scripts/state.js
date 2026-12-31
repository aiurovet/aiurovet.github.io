/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Everything DropNet remembers while it runs.

'use strict';

/* STATE */

const state = {
  role: null,                 // 'drop' | 'pick'
  filter: 'all',
  settingsSearch: '',
  peer: null,
  code: '',

  files: [],                  // host: { uid, name, size, mime, category, file }
  texts: [],                  // host: { uid, text }
  offers: [],                 // guest: our own files, offered in someone else's room
  guestFiles: [],             // host: files offered by guests
  live: false,
  qrOpen: null,               // host: null until the person opens or folds the QR code
  panelOpen: null,            // host: null until the person opens or folds the room bar
  locked: false,              // host: nobody new may join
  members: new Map(),         // host: rejoin token -> { name, joinedAt, conn }
  hostName: '',
  share: null,                // { name, pairs } while sharing with someone in particular
  codeShown: false,
  opening: false,             // a room is being opened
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
    pair: null,               // the trusted device we are connected to, once it proved itself
    verifyNonce: '',
    seen: new Set(),          // files already saved automatically
    people: [],               // others in the room: { id, name }
    hostCanTake: false,       // the room is new enough to accept our files
    hostHasPreviews: false,
    hostHasSpeed: false,
    hostHasSums: false,       // can tell whether a file arrived as it was sent
    hostHasExtras: false,     // chat photos, reactions and the drawing board
    hostHasVoice: false,      // also knows about disappearing files
    thumbs: new Map(),        // uid -> small preview picture
    selecting: false,
    selected: new Set(),
    checking: null,           // what waits for an answer before it is asked for (see care.js)
    batch: null,              // everything being picked up, for the total (see total.js)
    zip: null,                // files being collected into one ZIP: { left, uids }
    files: [],                // received manifest entries
    texts: [],                // received text snippets
    waiting: null,            // uid requested but not started yet
    cancelling: null,         // uid being cancelled
    partial: null,            // interrupted transfer waiting to resume
    rate: 0,                 // bytes a second in this room, once it was measured
    failed: new Map(),       // uid -> why it did not arrive
    held: new Map(),          // uid -> transfer paused by someone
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
    saves: new Map(),         // uid -> { url, diskName, blob, name, check }
    queue: [],                // uids waiting to be fetched
    active: null,             // { uid, name, mime, size, parts, received }
    deviceCount: 0,
    pendingManual: new Set(),
    dropAnimated: false,
  },

  settings: { ...DEFAULT_SETTINGS },
  settingsTab: 'menu',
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
