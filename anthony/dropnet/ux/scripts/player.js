/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The player for songs and videos. The sound or film itself is the <audio> or <video> that
// previews.js puts into #preview-body; this draws everything around it.

'use strict';

const SONG_LOOKS = { poster: 'Poster', cookie: 'Cookie', picture: 'Full picture', vinyl: 'Vinyl record', blocks: 'Blocks', loud: 'Loud' };
const FILM_LOOKS = { tall: 'Tall', stage: 'Stage', strip: 'Film strip', cinema: 'Cinema', frame: 'Frame', dial: 'Dial' };
const PLAYER_IDLE_MS = 3000;           // then the controls of a film go away
const TURN = Math.PI * 2;
const FAR_TAGS_MAX = 3 * 1024 * 1024;
const EDGE = 120;                      // points around a shape

const player = {
  el: null, f: null, list: '', uid: 0, film: false, look: '', mini: false, keep: false, shuffle: false, repeat: false,
  titles: new Map(), title: '', artist: '', cover: '', seed: null, art: 0, fill: null, frame: 0, idle: 0, wave: 0, phase: 0, turn: 0, busy: 0, drag: null, box: { w: 360, h: 740 }, parts: {},
};

const PLAYER_ICONS = {
  play: 'M305.87-250.09v-465.82q0-18.53 11.87-29.35 11.86-10.83 27.5-10.83 5.24 0 10.72 1.28 5.47 1.29 11.1 4.38l366.51 234.52q8.97 6.13 13.75 14.39 4.77 8.26 4.77 18.52t-4.77 18.52q-4.78 8.26-13.75 14.39L367.06-215.57q-5.63 3.09-11.12 4.09-5.49 1-10.74 1-15.68 0-27.5-10.41-11.83-10.42-11.83-29.2Z',
  pause: 'M627.81-174q-32.84 0-56.22-23.44-23.37-23.43-23.37-56.34v-452.44q0-32.91 23.38-56.34Q594.99-786 627.83-786h55q32.83 0 56.11 23.44 23.28 23.43 23.28 56.34v452.44q0 32.91-23.29 56.34Q715.64-174 682.81-174h-55Zm-350.44 0q-32.84 0-56.21-23.44-23.38-23.43-23.38-56.34v-452.44q0-32.91 23.39-56.34Q244.55-786 277.39-786h55q32.84 0 56.12 23.44 23.27 23.43 23.27 56.34v452.44q0 32.91-23.28 56.34Q365.21-174 332.37-174h-55Z',
  next: 'M687.35-253.04v-453.92q0-16.95 11.32-28.28 11.33-11.33 28.29-11.33 16.95 0 28.28 11.33 11.33 11.33 11.33 28.28v453.92q0 16.95-11.33 28.28-11.33 11.33-28.28 11.33-16.96 0-28.29-11.33-11.32-11.33-11.32-28.28Zm-493.92-35.48v-382.96q0-17.96 11.83-28.78 11.83-10.83 27.78-10.83 6.13 0 11.83 2.07 5.69 2.06 10.83 5.63l275.43 190.48q9.26 6.13 13.39 14.89 4.13 8.76 4.13 18.02t-4.13 18.02q-4.13 8.76-13.39 14.89L255.7-256.61q-5.14 3.57-10.83 5.63-5.7 2.07-11.83 2.07-15.95 0-27.78-10.83-11.83-10.82-11.83-28.78Z',
  prev: 'M193.43-253.04v-453.92q0-16.95 11.33-28.28 11.33-11.33 28.28-11.33 16.96 0 28.29 11.33 11.32 11.33 11.32 28.28v453.92q0 16.95-11.32 28.28-11.33 11.33-28.29 11.33-16.95 0-28.28-11.33-11.33-11.33-11.33-28.28Zm510.87-3.57L428.87-447.09q-9.26-6.13-13.39-14.89-4.13-8.76-4.13-18.02t4.13-18.02q4.13-8.76 13.39-14.89L704.3-703.39q5.14-3.57 10.83-5.63 5.7-2.07 11.83-2.07 15.95 0 27.78 10.83 11.83 10.82 11.83 28.78v382.96q0 17.96-11.83 28.78-11.83 10.83-27.78 10.83-6.13 0-11.83-2.07-5.69-2.06-10.83-5.63Z',
  shuffle: 'M609.96-145.87q-15.83 0-26.03-10.19-10.19-10.2-10.19-25.74 0-15.55 10.19-26.03 10.2-10.47 26.03-10.47h77.56L545.83-359q-10.7-10.7-10.7-25.52 0-14.83 10.7-25.52 11.26-10.7 26.3-11.2 15.04-.5 25.74 10.2l143.26 141.13v-78.57q0-15.82 10.48-26.02t26.3-10.2q15.83 0 26.31 10.2 10.48 10.2 10.48 26.02v163q0 16.96-11.61 28.28-11.61 11.33-28.57 11.33H609.96Zm-452.4-11.69q-11.26-10.7-10.97-25.53.28-14.82 10.97-25.52l531.96-532.52h-79.56q-15.83 0-26.03-10.48-10.19-10.48-10.19-26.3 0-15.83 10.48-26.31 10.48-10.48 26.3-10.48h164q16.96 0 28.57 11.61t11.61 28.57v163q0 15.82-10.48 26.3t-26.31 10.48q-15.82 0-26.3-10.48t-10.48-26.3v-77.57L208.61-156.56q-10.7 11.26-25.52 11.04-14.83-.22-25.53-12.04Zm-.43-594.83q-10.7-10.7-10.7-25.74t10.7-26.31q10.7-11.26 25.24-11.26t25.8 10.7l206.7 206.7q11.26 11.82 11.48 26.36.22 14.55-10.48 25.24-11.26 10.7-26.31 10.98-15.04.29-26.3-10.98L157.13-752.39Z',
  repeat: 'm250.13-198.13 52 52q11.26 11.26 11.04 26.37-.21 15.11-10.97 26.51-10.85 11.41-26.42 11.76-15.56.36-26.82-10.9L133.65-207.7q-6.39-6.01-9.39-13.18-3-7.17-3-15.01 0-7.85 3-14.88 3-7.04 9.39-13.06l115.31-115.3q11.29-11.26 27.16-10.76 15.88.5 26.53 11.76 10.56 11.26 10.65 26.65.09 15.39-11.17 26.09l-52 52h449.3v-122.65q0-15.51 10.99-26.43t26.59-10.92q15.6 0 26.64 10.92 11.05 10.92 11.05 26.43v118.13q0 33.49-23.15 56.63-23.15 23.15-56.64 23.15H250.13Zm460.3-484.52h-449.3V-560q0 15.51-11.1 26.43t-26.87 10.92q-15.77 0-26.53-10.92-10.76-10.92-10.76-26.43v-118.13q0-33.49 22.98-56.64 22.98-23.14 56.24-23.14h445.34l-52-52q-11.82-10.7-11.6-26.09.21-15.39 11.31-26.77 11.24-11.38 26.72-11.76 15.49-.38 26.75 10.88l115.3 115.3q6.13 6.22 9.26 13.63 3.13 7.4 3.13 14.9 0 7.49-3.13 14.77-3.13 7.27-9.26 13.4l-115.3 115.3q-11.89 11.26-27.43 10.79-15.54-.48-26.52-11.76-10.87-11.29-10.96-26.68-.09-15.39 11.73-26.65l52-52Z',
  down: 'M465.07-337.2q-7.23-3.16-13.42-9.24L294.43-503.65q-11.82-12.1-11.32-28.42t11.93-28.15q12.45-11.91 28.79-11.59 16.34.33 28.17 12.16l88.39 88.82v-303.69q0-16.64 11.5-28.41t28.29-11.77q16.78 0 28.1 11.77 11.33 11.77 11.33 28.41v303.69L609-559.65q11.63-11.83 27.31-11.94 15.69-.11 27.95 11.76 12.13 11.87 11.85 28.51-.28 16.64-12.11 28.67L508.35-346.44q-6.23 6.08-13.64 9.24t-14.91 3.16q-7.5 0-14.73-3.16ZM225.09-145.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-103.39q0-16.7 11.5-28.16 11.5-11.45 28.28-11.45t28.11 11.45q11.33 11.46 11.33 28.16v103.39h509.82v-103.39q0-16.7 11.5-28.16 11.51-11.45 28.24-11.45 16.73 0 28.39 11.45 11.66 11.46 11.66 28.16v103.39q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H225.09Z',
  small: 'M465.04-349.52q-7.26-3.13-13.39-9.26L254.22-556.22q-11.83-11.82-11.33-28.28t12.33-28.28q11.82-11.83 28.28-11.83t28.28 11.83L480-443.57l169.22-169.21q11.82-11.83 27.78-11.33t27.78 12.33q11.83 11.82 11.83 28.28t-11.83 28.28L508.35-358.78q-6.13 6.13-13.39 9.26-7.26 3.13-14.96 3.13-7.7 0-14.96-3.13Z',
  list: 'M643.07-145.87q-51.46 0-87.51-35.69-36.04-35.68-36.04-87.71 0-51.47 35.12-87.23 35.11-35.76 85.36-35.76 13.09 0 24.8 2.43 11.72 2.44 22.46 7.74v-307.43q0-19.6 12.8-32.1 12.79-12.51 32.81-12.51h117.22q19.03 0 31.82 13.11 12.79 13.12 12.79 32.71 0 19.59-12.79 31.99-12.79 12.41-31.82 12.41h-83.61v375.56q0 51.65-35.97 87.06-35.97 35.42-87.44 35.42ZM144.91-277.04q-16.9 0-27.97-11.5t-11.07-28.42q0-16.92 11.07-27.83 11.07-10.9 27.97-10.9h235.26q16.91 0 28.26 11.5 11.35 11.5 11.35 28.42t-11.35 27.82q-11.35 10.91-28.26 10.91H144.91Zm0-188.65q-16.9 0-27.97-11.51-11.07-11.5-11.07-28.7t11.07-28.11q11.07-10.9 27.97-10.9h398.31q16.34 0 27.69 11.5 11.35 11.5 11.35 28.42t-11.07 28.11q-11.07 11.19-27.97 11.19H144.91Zm0-189.22q-16.9 0-27.97-11.5-11.07-11.51-11.07-28.43t11.07-28.1q11.07-11.19 27.97-11.19h398.31q16.34 0 27.69 11.5 11.35 11.5 11.35 28.7 0 17.21-11.07 28.11-11.07 10.91-27.97 10.91H144.91Z',
  back: 'M352.65-516.91h-26.04q-10.57 0-17.85-7.81-7.28-7.8-7.28-19.12 0-11.33 7.77-18.11 7.77-6.79 18.92-6.79h54.44q11.73 0 18.43 6.82 6.7 6.82 6.7 18.31v212.57q0 11.47-8.02 19.36-8.03 7.9-19.7 7.9t-19.52-7.9q-7.85-7.89-7.85-19.36v-185.87Zm152.09 213.13q-18.7 0-31.35-12.57-12.65-12.57-12.65-31.15v-177.52q0-18.58 12.65-31.15t31.35-12.57h93.74q18.7 0 31.35 12.57 12.65 12.57 12.65 31.15v177.52q0 18.58-12.65 31.15t-31.35 12.57h-93.74Zm11.65-52.83h71v-160.3h-71v160.3ZM333.85-92.17q-68.33-29.13-119.44-80.12-51.12-50.98-80.11-119.02-29-68.04-29-146.43 0-16.71 11.51-28.16 11.5-11.45 28.28-11.45t28.11 11.45q11.32 11.45 11.32 28.16 0 123.65 86.27 209.28t209.11 85.63q122.84 0 209.21-85.84t86.37-209.07q0-123.65-83.87-209.28t-207.18-85.63h-22l46.35 46.35q10.13 10.13 10.13 23.26t-9.74 23.26q-10.52 10.13-23.93 9.85-13.41-.29-23.49-10.36L355.56-746.48q-12.39-12.08-12.39-28.19t12.39-27.94L462.7-910.3q9.13-8.57 23.04-8.85 13.91-.29 23.39 8.85 8.78 9.13 8.5 23.32-.28 14.2-9.41 22.76l-51.79 51.78h23q78.3 0 146.67 29.14 68.38 29.13 119.36 80.1 50.98 50.98 80.11 119.12 29.13 68.13 29.13 146.15 0 78.02-29.01 146.28-29.01 68.27-80.14 119.42-51.13 51.15-119.25 80.17-68.12 29.02-146.12 29.02-78.01 0-146.33-29.13Z',
  fwd: 'M333.91-92.06q-68.27-29.02-119.42-80.17-51.15-51.15-80.17-119.3-29.02-68.15-29.02-146.32 0-78.17 29.13-146.27 29.13-68.1 80.11-119.08 50.98-50.97 119.36-80.1 68.37-29.14 146.67-29.14h23l-50.79-50.78q-9.13-8.56-9.41-22.76-.28-14.19 8.5-23.32 9.48-9.14 22.89-9.35 13.41-.22 22.54 8.35L605-802.61q11.83 12.08 11.83 28.19 0 16.12-11.83 27.94L498.3-640.29q-10.13 10.07-23.54 10.36-13.41.28-23.93-9.85-9.74-10.13-9.74-23.26t10.13-23.26l46.91-46.35h-22.56q-123.31 0-207.18 85.63t-83.87 209q0 123.38 86.27 209.29 86.27 85.9 209.11 85.9 122.84 0 209.21-85.63t86.37-209.28q0-16.71 11.5-28.16t28.28-11.45q16.78 0 28.11 11.45 11.33 11.45 11.33 28.16 0 78.39-29 146.43-28.99 68.04-80.11 119.02-51.11 50.99-119.25 80.12-68.13 29.13-146.15 29.13-78.02 0-146.28-29.02Zm18.74-424.85h-26.04q-10.57 0-17.85-7.81-7.28-7.8-7.28-19.12 0-11.33 7.77-18.11 7.77-6.79 18.92-6.79h54.44q11.73 0 18.43 6.82 6.7 6.82 6.7 18.31v212.57q0 11.47-8.02 19.36-8.03 7.9-19.7 7.9t-19.52-7.9q-7.85-7.89-7.85-19.36v-185.87Zm152.09 213.13q-18.7 0-31.35-12.57-12.65-12.57-12.65-31.15v-177.52q0-18.58 12.65-31.15t31.35-12.57h93.74q18.7 0 31.35 12.57 12.65 12.57 12.65 31.15v177.52q0 18.58-12.65 31.15t-31.35 12.57h-93.74Zm11.65-52.83h71v-160.3h-71v160.3Z',
  whole: 'M185.09-185.09h99.04q16.64 0 28.41 11.5 11.76 11.51 11.76 28.29t-11.76 28.1q-11.77 11.33-28.41 11.33H145.48q-16.71 0-28.16-11.45t-11.45-28.16v-138.65q0-16.64 11.5-28.41 11.5-11.76 28.28-11.76t28.11 11.76q11.33 11.77 11.33 28.41v99.04Zm589.82 0v-99.04q0-16.64 11.5-28.41 11.51-11.76 28.24-11.76 16.73 0 28.39 11.76 11.66 11.77 11.66 28.41v138.65q0 16.71-11.77 28.16t-28.41 11.45H676.65q-17.49 0-28.94-11.5-11.45-11.5-11.45-28.28t11.45-28.11q11.45-11.33 28.72-11.33h98.48ZM185.09-774.91v98.48q0 17.27-11.5 28.72-11.51 11.45-28.29 11.45t-28.1-11.45q-11.33-11.45-11.33-28.94v-137.87q0-16.64 11.45-28.41t28.16-11.77h138.65q16.64 0 28.41 11.84 11.76 11.83 11.76 28.56 0 16.73-11.76 28.06-11.77 11.33-28.41 11.33h-99.04Zm589.82 0h-98.48q-17.27 0-28.72-11.5-11.45-11.51-11.45-28.24 0-16.73 11.45-28.39t28.94-11.66h137.87q16.64 0 28.41 11.77t11.77 28.41v137.87q0 17.49-11.84 28.94-11.83 11.45-28.56 11.45-16.73 0-28.06-11.45-11.33-11.45-11.33-28.72v-98.48Z',
  mute: 'M791.3-481q0-92.87-52.21-167.59-52.22-74.71-136.65-109.84-13.14-5-18.14-17.14-5-12.13 1.14-24.82 5.56-13.13 18.91-18.2 13.35-5.06 27.48.5 102.13 42.7 163.91 133.83 61.78 91.13 61.78 203.26t-61.78 203.26q-61.78 91.13-163.91 133.83-14.13 5.56-27.48.5-13.35-5.07-18.91-18.2-6.14-12.69-1.14-24.82 5-12.14 18.14-17.7 84.43-34.57 136.65-109.28Q791.3-388.13 791.3-481ZM270.96-345.87H142.65q-17.52 0-28.85-11.33-11.32-11.32-11.32-28.28v-189.04q0-16.96 11.32-28.57 11.33-11.61 28.85-11.61h128.31l152.39-151.82q18.52-19.09 43.24-9.05 24.71 10.05 24.71 36.27v518.04q0 26.78-24.71 36.83-24.72 10.04-43.24-9.05L270.96-345.87ZM677.52-480q0 52.57-26.85 95.41-26.84 42.85-75.54 65.98-9.13 4.57-16.48-1-7.35-5.56-7.35-15.26v-291.26q0-9.7 7.35-14.98 7.35-5.28 16.48-.72 48.7 23.13 75.54 66.7 26.85 43.56 26.85 95.13Z',
  silent: 'M684.39-176.13q-14.74 10.3-30.69 18.89-15.96 8.59-33.13 15.46-13.13 6.13-26.48.28t-18.35-19.54q-4.44-10.44-.35-21.16 4.09-10.71 13.83-16.84 13.3-4.44 25.11-10.59 11.8-6.15 23.1-15.02L483.74-380.04v158.78q0 26.78-24.44 36.83-24.43 10.04-43.52-9.05L263.96-345.87H135.09q-16.96 0-28.29-11.33-11.32-11.32-11.32-28.28v-189.04q0-16.96 11.32-28.57 11.33-11.61 28.29-11.61h116.95L57.56-811.44q-10.13-10.13-9.63-23.47.5-13.35 10.63-23.48 10.14-10.13 23.77-10.13 13.63 0 23.76 10.13l735.69 744.17q10.13 10.13 10.13 23.48t-10.13 23.48q-10.13 10.7-24.26 10.7t-24.26-10.7L684.39-176.13ZM784.3-481q0-92.43-52.21-167.37-52.22-74.93-136.65-110.06-13.14-5-18.14-17.14-5-12.13 1.14-24.82 5.56-13.13 18.91-18.2 13.35-5.06 27.48.5 101.56 42.13 163.63 133.05 62.06 90.91 62.06 204.04 0 38-7.5 74.43-7.5 36.44-22.93 70.87-8.57 18.7-21.2 22.77-12.63 4.06-24.76-1.22-12.13-5.28-18.48-15.92-6.35-10.63-.35-23.32 14.44-28.87 21.44-61.31 7-32.43 7.56-66.3ZM589.57-631.39q38.56 25.82 59.76 65.19 21.19 39.37 21.19 86.2 0 6.3-.28 12.74-.28 6.43-1.15 12.74-1.44 12.82-13.83 16.67-12.39 3.85-22.65-6.98L575-502.43q-6.13-6.14-8.7-13.11-2.56-6.98-2.56-14.68v-85.91q0-10.7 8.35-15.76 8.35-5.07 17.48.5Zm-210.14-70q-6.13-6.13-6.13-14.39 0-8.26 6.13-14.4l36.35-36.34q19.09-19.09 43.52-9.05 24.44 10.05 24.44 36.27v94.91q0 13.39-12.61 18.02-12.61 4.63-21.87-4.63l-69.83-70.39Z',
  fill: 'M702.91-339.09h-101q-12.75 0-21.37 8.68-8.63 8.67-8.63 21.5 0 12.82 8.63 21.32 8.62 8.5 21.37 8.5H723.3q16.71 0 28.16-11.45t11.45-28.16v-124.39q0-12.75-8.67-21.37-8.68-8.63-21.5-8.63-12.83 0-21.33 8.63-8.5 8.62-8.5 21.37v104ZM258.09-620.91h101q12.75 0 21.37-8.68 8.63-8.67 8.63-21.5 0-12.82-8.63-21.32-8.62-8.5-21.37-8.5H237.7q-16.71 0-28.16 11.45t-11.45 28.16v124.39q0 12.75 8.67 21.37 8.68 8.63 21.5 8.63 12.83 0 21.33-8.63 8.5-8.62 8.5-21.37v-104Zm-113 475.04q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-509.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53h669.82q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v509.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H145.09Zm0-79.22h669.82v-509.82H145.09v509.82Zm0 0v-509.82 509.82Z',
  unwhole: 'M244.52-244.52h-99.04q-16.71 0-28.16-11.5t-11.45-28.24q0-16.73 11.45-28.39 11.45-11.65 28.16-11.65h138.65q16.64 0 28.41 11.76 11.76 11.77 11.76 28.41v138.65q0 16.71-11.83 28.16t-28.56 11.45q-16.74 0-28.06-11.45-11.33-11.45-11.33-28.16v-99.04Zm471.52 0v99.04q0 16.71-11.5 28.16t-28.56 11.45q-17.07 0-28.39-11.45-11.33-11.45-11.33-28.16v-138.65q0-16.64 11.45-28.41 11.45-11.76 28.94-11.76h137.87q16.64 0 28.41 11.83t11.77 28.56q0 16.74-11.77 28.06-11.77 11.33-28.41 11.33h-98.48ZM244.52-716.04v-98.48q0-16.64 11.5-28.41t28.24-11.77q16.73 0 28.39 11.77 11.65 11.77 11.65 28.41v137.87q0 17.49-11.76 28.94-11.77 11.45-28.41 11.45H145.48q-16.71 0-28.16-11.5t-11.45-28.57q0-17.06 11.45-28.39 11.45-11.32 28.16-11.32h99.04Zm471.52 0h98.48q16.64 0 28.41 11.5t11.77 28.56q0 17.07-11.77 28.39-11.77 11.33-28.41 11.33H676.65q-17.49 0-28.94-11.45-11.45-11.45-11.45-28.94v-137.87q0-16.64 11.5-28.41t28.57-11.77q17.06 0 28.39 11.77 11.32 11.77 11.32 28.41v98.48Z',
  look: 'M480-65.87q-84.85 0-160.38-32.63t-132.01-89.11q-56.48-56.48-89.11-132-32.63-75.52-32.63-160.35 0-87.87 32.82-163.28 32.81-75.42 90.32-131.52 57.51-56.11 134.42-88.02 76.92-31.92 164.66-31.92 81.61 0 155.31 27.61 73.71 27.61 129.59 76.61 55.88 49 88.79 116.16 32.92 67.15 32.92 146.19 0 111.39-63.57 179.83-63.56 68.43-173.22 68.43h-65.39q-16.87 0-29.3 13.44-12.44 13.43-12.44 29.87 0 25.86 11.96 39.78 11.96 13.91 11.96 36.65 0 41.39-25.98 67.83Q522.75-65.87 480-65.87ZM480-480Zm-192.91 11q15-15 15-35t-15-35q-15-15-35-15t-35 15q-15 15-15 35t15 35q15 15 35 15t35-15Zm123.62-166.16q15.12-15.11 15.12-35.28t-15.12-34.89q-15.11-14.71-35.28-14.71t-34.89 14.71q-14.71 14.72-14.71 34.89t14.71 35.28q14.72 15.12 34.89 15.12t35.28-15.12Zm208.92 0q15.11-15.11 15.11-35.28t-15.11-34.89q-15.11-14.71-35.29-14.71-20.17 0-34.88 14.71-14.72 14.72-14.72 34.89t14.72 35.28q14.71 15.12 34.88 15.12 20.18 0 35.29-15.12ZM746.78-469q15-15 15-35t-15-35q-15-15-35.28-15t-35 15q-14.72 15-14.72 35t14.72 35q14.72 15 35 15t35.28-15ZM477.74-145.09q9.16 0 13.45-3.96 4.29-3.96 4.29-13.09 0-14.25-14.78-24.7-14.79-10.44-14.79-50.03 0-47.79 31.69-85.01 31.68-37.21 79.26-37.21h81.05q74.87 0 115.94-44.21 41.06-44.22 41.06-121.44 0-132-99.2-211.09-99.21-79.08-227.51-79.08-143.56 0-243.34 97.29-99.77 97.3-99.77 237.89 0 139.03 97.5 236.84 97.5 97.8 235.15 97.8Z',
  close: 'M480-424.43 276.78-221.22q-11.82 11.83-27.78 11.83t-27.78-11.83q-11.83-11.82-11.83-27.78t11.83-27.78L424.43-480 221.22-683.22q-11.83-11.82-11.83-27.78t11.83-27.78q11.82-11.83 27.78-11.83t27.78 11.83L480-535.57l203.22-203.21q11.82-11.83 27.78-11.83t27.78 11.83q11.83 11.82 11.83 27.78t-11.83 27.78L535.57-480l203.21 203.22q11.83 11.82 11.83 27.78t-11.83 27.78q-11.82 11.83-27.78 11.83t-27.78-11.83L480-424.43Z',
};

/* SHAPES that spring from one into the next */

const edge = (fn) => Float32Array.from({ length: EDGE }, (x, i) => fn(i / EDGE * TURN));
const EDGES = {
  cookie: edge((a) => 0.925 + 0.075 * Math.cos(9 * a)),
  clover: edge((a) => 0.83 + 0.17 * Math.abs(Math.cos(2 * a)) ** 0.75),
  square: edge((a) => (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** -0.2 * 0.86),
  scallop: edge((a) => 0.955 + 0.045 * Math.cos(12 * a)),
  flower: edge((a) => 0.88 + 0.12 * Math.cos(6 * a)),
  sunny: edge((a) => 0.9 + 0.1 * Math.cos(8 * a)),
};
const COVER_EDGES = [EDGES.scallop, EDGES.flower, EDGES.clover, EDGES.sunny, EDGES.cookie];
const springy = (to) => ({ at: Float32Array.from(to), speed: new Float32Array(EDGE), to });
const coverEdge = { ...springy(EDGES.scallop), step: 0, waited: 0 };
const playEdge = springy(EDGES.square);

function springOn(s, dt) {
  for (let i = 0; i < EDGE; i++) {
    s.speed[i] += ((s.to[i] - s.at[i]) * 190 - s.speed[i] * 13) * dt;
    s.at[i] += s.speed[i] * dt;
  }
}

function edgePath(s, r, x, y, turn) {
  let d = '';
  for (let i = 0; i < EDGE; i++) {
    const a = i / EDGE * TURN + turn;
    d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * s.at[i] * r).toFixed(1)} ${(y + Math.sin(a) * s.at[i] * r).toFixed(1)}`;
  }
  return d + 'Z';
}

function nextShape() {
  coverEdge.step = (coverEdge.step + 1) % COVER_EDGES.length;
  coverEdge.to = COVER_EDGES[coverEdge.step];
  coverEdge.waited = 0;
  player.busy = 2;
  if (!motionOn()) coverEdge.at.set(coverEdge.to);
}

/* COLORS, made from the cover */

// Lightness, strength and hue (OKLCH) to a color every browser knows. Too strong ones get weaker.
function lch(l, c, h) {
  for (; ; c -= 0.01) {
    const a = c * Math.cos(h * Math.PI / 180);
    const b = c * Math.sin(h * Math.PI / 180);
    const [x, y, z] = [(l + 0.3963377774 * a + 0.2158037573 * b) ** 3, (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, (l - 0.0894841775 * a - 1.291485548 * b) ** 3];
    const rgb = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
    if (c <= 0.01 || rgb.every((v) => v > -0.002 && v < 1.002)) {
      return '#' + rgb.map((v) => { const n = Math.min(1, Math.max(0, v)); return Math.round((n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0'); }).join('');
    }
  }
}

// [ground, ink, main, on main, soft, other, on other]. `h2` is the hue of the other color.
function playerColors({ h, c, h2 = h + 60 }, kind) {
  const k = Math.min(1, c / 0.07); // a grey cover gives a quiet player
  // Yellow and green are at their strongest when they are light, blue and red when they are darker.
  const strong = (hue) => 0.79 + 0.06 * Math.cos((hue - 115) * Math.PI / 180);
  const main = strong(h);
  const other = strong(h2);
  if (kind === 'light') return [lch(0.93, 0.05 * k, h), lch(0.24, 0.08 * k, h), lch(0.49, 0.22 * k, h), '#ffffff', lch(0.85, 0.09 * k, h), lch(other, 0.19 * k, h2), lch(0.24, 0.08 * k, h2)];
  if (kind === 'loud') return [lch(0.44, 0.2 * k, h), lch(0.96, 0.04 * k, h), lch(other + 0.03, 0.19 * k, h2), lch(0.25, 0.08 * k, h2), lch(0.35, 0.15 * k, h), lch(0.95, 0.05 * k, h), lch(0.28, 0.12 * k, h)];
  return [lch(0.21, 0.05 * k, h), lch(0.94, 0.03 * k, h), lch(main, 0.19 * k, h), lch(0.24, 0.08 * k, h), lch(0.36, 0.08 * k, h), lch(other, 0.19 * k, h2), lch(0.24, 0.08 * k, h2)];
}

// The accent color of DropNet, for a picture that has no color of its own.
function accentSeed() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const { hue, chroma } = getActiveAccent();
  ctx.fillStyle = `hsl(${hue}, ${70 * (chroma == null ? 1 : chroma)}%, 45%)`;
  ctx.fillRect(0, 0, 32, 32);
  return seedOf(canvas);
}

// The hue that a picture has most of, counting strong colors more, and the next one that is clearly another.
function seedOf(source) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, 32, 32);
  const { data } = ctx.getImageData(0, 0, 32, 32);
  const bins = Array.from({ length: 24 }, () => ({ n: 0, a: 0, b: 0 }));
  const light = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const [r, g, b] = [light(data[i]), light(data[i + 1]), light(data[i + 2])];
    const [x, y, z] = [Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)];
    const a1 = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
    const b1 = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
    const c = Math.hypot(a1, b1);
    if (c < 0.02) continue;
    const bin = bins[Math.floor(((Math.atan2(b1, a1) / TURN) + 1) % 1 * 24) % 24];
    bin.n += c; bin.a += a1 * c; bin.b += b1 * c;
  }
  const most = (list) => list.reduce((m, x) => (x.n > m.n ? x : m), { n: 0, a: 0, b: 0 });
  const hue = (x) => (Math.atan2(x.b, x.a) * 180 / Math.PI + 360) % 360;
  const top = most(bins);
  if (top.n < 1.5) return { h: 260, c: 0.01, weak: true };
  const h = hue(top);
  // The further away its hue, the better it stands out: the yellow sun, not the green part of a blue sea.
  const away = (x) => Math.abs((hue(x) - h + 540) % 360 - 180);
  const next = most(bins.filter((x) => x.n > top.n * 0.04 && away(x) > 45).map((x) => { const k = (away(x) / 90) ** 2; return { n: x.n * k, a: x.a, b: x.b }; }));
  return { h, c: Math.hypot(top.a, top.b) / top.n, h2: next.n ? hue(next) : h + 60 };
}

/* COVERS for songs that have none */

const COVER_ARTS = [
  { seed: { h: 335, c: 0.2, h2: 60 }, svg: `<defs><clipPath id="s"><circle cx="215" cy="205" r="112"/></clipPath><linearGradient id="a" x2="0" y2="1"><stop stop-color="#2a0b57"/><stop offset=".34" stop-color="#8b1f86"/><stop offset=".67" stop-color="#ff5a7d"/><stop offset="1" stop-color="#ffb25e"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="#fff0a8"/><stop offset=".5" stop-color="#ff8a5c"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient><linearGradient id="c" x2="0" y2="1"><stop stop-color="#5b1470"/><stop offset="1" stop-color="#1c0640"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/><circle cx="215" cy="205" r="112" fill="url(#b)"/><g clip-path="url(#s)">${[0, 1, 2, 3, 4].map((i) => `<rect x="90" y="${206 + i * 21}" width="250" height="${4 + i * 2.6}" fill="#d23a80"/>`).join('')}</g><path d="M0 292 L58 236 L96 268 L150 214 L206 280 L262 238 L318 286 L362 248 L400 280V400H0Z" fill="#6a1a78"/><path d="M0 322 L70 282 L140 318 L214 286 L300 326 L400 290V400H0Z" fill="url(#c)"/><path d="M196 312 L204 312 L292 400H108Z" fill="#12032c"/><path d="M200 322V400" stroke="#ffd37a" stroke-width="5" stroke-dasharray="10 12"/>` },
  { seed: { h: 178, c: 0.12, h2: 88 }, svg: '<defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#0c5a4b"/><stop offset="1" stop-color="#062a2c"/></linearGradient><linearGradient id="b" x2="1" y2="1"><stop stop-color="#d7ff8a"/><stop offset=".5" stop-color="#4fe0c2"/><stop offset="1" stop-color="#0aa7b5"/></linearGradient><linearGradient id="c" x2="1" y2="1"><stop stop-color="#2c8f63"/><stop offset="1" stop-color="#0c5a4b"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/><path d="M-20 90C90 20 160 150 270 80S420 60 430 20V-20H-20Z" fill="url(#c)"/><path d="M-20 420C40 250 180 330 200 210S330 120 420 150" fill="none" stroke="#0f7a63" stroke-width="150"/><path d="M-20 420C40 250 180 330 200 210S330 120 420 150" fill="none" stroke="url(#b)" stroke-width="92"/><path d="M-4 400C60 262 190 320 214 214S330 134 420 164" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round" stroke-dasharray="70 34 20 50"/><circle cx="92" cy="118" r="34" fill="#ffcf5c"/><path d="M250 420C260 340 330 300 430 300V430Z" fill="#083f38"/>' },
  { seed: { h: 48, c: 0.16, h2: 285 }, svg: '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#2b3a9e"/><stop offset=".33" stop-color="#7d6ad8"/><stop offset=".67" stop-color="#ffb4a0"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient><linearGradient id="b" x2="1" y2="1"><stop stop-color="#ffb35c"/><stop offset="1" stop-color="#e0591f"/></linearGradient><linearGradient id="c" x2="1" y2="1"><stop stop-color="#f47a32"/><stop offset="1" stop-color="#a8300f"/></linearGradient><linearGradient id="d" x2="1" y2="1"><stop stop-color="#7a1f10"/><stop offset="1" stop-color="#3a0b12"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/><circle cx="226" cy="104" r="40" fill="#fff3d6"/><path d="M0 236C90 160 190 200 260 232S360 250 400 214V400H0Z" fill="url(#b)"/><path d="M260 232C200 262 150 300 0 300V400H400V214C360 250 320 252 260 232Z" fill="url(#c)"/><path d="M0 330C120 300 200 330 280 372L330 400H0Z" fill="url(#d)"/><path d="M400 300C330 300 270 330 226 400H400Z" fill="#c9481b"/>' },
];

const drawnCover = (n) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800">${COVER_ARTS[n].svg}</svg>`);

/* STARTING AND STOPPING */

const plainName = (name) => String(name).replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_+/g, ' ').trim() || String(name);

// A surprise is always another look than the one on the screen.
function pickLook(choice) {
  const looks = Object.keys(player.film ? FILM_LOOKS : SONG_LOOKS);
  const others = looks.filter((x) => x !== player.look);
  player.look = choice === 'surprise' ? others[Math.floor(Math.random() * others.length)] : looks.includes(choice) ? choice : looks[0];
}

// previews.js has put `el` into #preview-body and is about to play it.
function startPlayer(f, row, el) {
  const film = el.tagName === 'VIDEO';
  const list = row && row.closest('[id]');
  Object.assign(player, { el, f, film, list: list ? list.id : '', uid: row ? Number(row.dataset.uid) : 0, title: plainName(f.name), artist: '', cover: '', seed: null, fill: null, drag: null, wave: 0 });
  player.art = [...f.name].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) >>> 0, 7) % COVER_ARTS.length;
  if (!player.keep) player.mini = false;
  player.keep = false;
  pickLook(state.settings[film ? 'filmLook' : 'songLook']);
  el.controls = false;
  const paint = () => { if (player.el === el) buildPlayer(); };
  el.addEventListener('play', playerState);
  el.addEventListener('pause', playerState);
  el.addEventListener('durationchange', () => { if (player.el === el) { playerMedia(); drawPlayer(); } });
  el.addEventListener('timeupdate', () => { if (player.el === el && document.hidden) playerMedia(); });
  el.addEventListener('volumechange', playerState);
  el.addEventListener('ended', () => { if (player.el === el) songOver(); });
  if (film) {
    el.addEventListener('resize', () => { if (player.el === el) fitFilm(); });
    // The colors go along with the film: to a new one once two looks in a row, two seconds apart, agree on it.
    let looked = -9;
    let maybe = null;
    const apart = (a, b) => Math.abs((a.h - b.h + 540) % 360 - 180);
    const look = () => {
      if (player.el !== el || document.hidden || Math.abs(el.currentTime - looked) < 2) return;
      looked = el.currentTime;
      try {
        const now = seedOf(el);
        const old = player.seed;
        if (now.weak && old) return;
        if (old && !old.weak && (apart(now, old) < 25 || !maybe || apart(now, maybe) > 25)) { maybe = now; return; }
        maybe = null;
        player.seed = now;
        paintPlayer();
      } catch (err) { /* keeps the ones it has */ }
    };
    el.addEventListener('loadeddata', look);
    el.addEventListener('timeupdate', look);
    const thumb = thumbOf(f);
    if (thumb) seedFrom(thumb, paint);
  } else {
    player.seed = COVER_ARTS[player.art].seed;
    const blob = fullBlob(f);
    (blob ? readTags(blob) : farTags(f, el)).then((tags) => {
      if (player.el !== el) return;
      if (tags.title) { player.title = tags.title; player.titles.set(f.name, tags.title); }
      if (tags.artist) player.artist = tags.artist;
      if (tags.cover) {
        const url = URL.createObjectURL(tags.cover);
        seedFrom(url, () => { player.cover = url; paint(); }, () => URL.revokeObjectURL(url));
      }
      paint();
    });
  }
  $('preview-overlay').classList.add('is-player');
  $('player').hidden = false;
  buildPlayer();
  cancelAnimationFrame(player.frame);
  player.last = performance.now();
  player.frame = requestAnimationFrame(playerFrame);
}

// The same for a song on another device. Waits until it plays, and asks only for the parts it needs.
async function farTags(f, el) {
  if (!canStreamFile(f)) return {};
  if (el.readyState < 3) await new Promise((resolve) => el.addEventListener('canplay', resolve, { once: true }));
  if (player.el !== el) return {};
  const slice = (from, to) => ({
    async arrayBuffer() {
      const end = Math.min(to, f.size);
      if (end - from > FAR_TAGS_MAX) throw new Error('too big to fetch for a cover');
      const res = await fetch(streamUrl(f), { headers: { Range: `bytes=${from}-${end - 1}` } });
      if (res.status !== 206) throw new Error('not there');
      return res.arrayBuffer();
    },
  });
  return readTags({ size: f.size, slice });
}

function seedFrom(url, done, failed) {
  const img = new Image();
  img.onload = () => { try { player.seed = seedOf(img); } catch (err) { /* keeps the one it has */ } done(); };
  img.onerror = () => { if (failed) failed(); };
  img.src = url;
}

function leavePlayer() {
  if (!player.el) return;
  cancelAnimationFrame(player.frame);
  clearTimeout(player.idle);
  if (player.cover) URL.revokeObjectURL(player.cover);
  player.el = null;
  player.cover = '';
  document.documentElement.classList.remove('small-player');
  $('player').hidden = true;
  $('player').innerHTML = '';
  $('preview-overlay').classList.remove('is-player', 'is-mini', 'is-film', 'is-idle', 'is-whole', 'fills', 'look-frame');
  if (document.fullscreenElement && !player.keep) document.exitFullscreen().catch(() => {});
  if ('mediaSession' in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
  followDialogs();
}

/* DRAWING IT */

const plIcon = (k) => `<svg class="pl-icon" viewBox="0 -960 960 960" aria-hidden="true"><path d="${PLAYER_ICONS[k]}"/></svg>`;
const plBtn = (act, name, more = '') => `<button type="button" data-act="${act}" aria-label="${escapeHtml(t(name))}" title="${escapeHtml(t(name))}" ${more}>${plIcon(act)}</button>`;
const plWave = (h) => `<div class="pl-wave" style="height:${h}px"><svg data-part="wave" aria-hidden="true"><path class="rest"/><circle class="end" r="2"/><path class="gone"/><rect class="here" width="5" rx="2.5"/></svg><input type="range" min="0" max="1000" step="1" data-part="slide" aria-label="${escapeHtml(t('Position'))}"></div>`;
const plTimes = '<div class="pl-times"><span data-part="now"></span><span data-part="all"></span></div>';
const plShape = (z) => `<button type="button" class="pl-shape" data-act="play" style="width:${z}px;height:${z}px"><svg class="pl-edge" viewBox="-100 -100 200 200" aria-hidden="true"><path data-part="shape"/></svg>${plIcon('play')}</button>`;

function whoseFile() {
  const { f } = player;
  if (f.own || f.file) return '';
  const name = albumOwner({ f, share: false });
  return name ? t('from {name}', { name }) : '';
}

// What the button for the file does now: nothing for one's own.
function fileButton() {
  const { f, uid } = player;
  if (f.own || f.file || !uid || !state.rx.files.some((x) => x.uid === f.uid)) return null;
  return state.rx.saves.has(f.uid) ? 'Save again' : 'Pick up file';
}

function songParts() {
  const cover = `<div class="pl-cover" data-part="cover"><img alt="" src="${escapeHtml(player.cover || drawnCover(player.art))}"></div>`;
  const clipped = `<div class="pl-cover is-cut" data-part="cover"><svg viewBox="0 0 400 400" aria-hidden="true"><defs><clipPath id="pl-cut"><path data-part="cut"/></clipPath></defs><image href="${escapeHtml(player.cover || drawnCover(player.art))}" width="400" height="400" preserveAspectRatio="xMidYMid slice" clip-path="url(#pl-cut)"/></svg></div>`;
  const other = songRows().length > 1;
  const file = fileButton();
  const off = other ? '' : 'disabled';
  const group = `<div class="pl-group">${plBtn('prev', 'Previous song', off)}${plBtn('play', 'Play', 'class="pl-main"')}${plBtn('next', 'Next song', off)}</div>`;
  const steps = `<div class="pl-group">${plBtn('prev', 'Previous song', off)}${plBtn('next', 'Next song', off)}</div>`;
  const row = `<div class="pl-row">${plBtn('shuffle', 'Shuffle', 'aria-pressed="false"')}${plBtn('repeat', 'Repeat', 'aria-pressed="false"')}<button type="button" class="pl-file" data-act="${file ? 'file' : 'list'}">${escapeHtml(t(file || 'Up next'))}</button></div>`;
  const top = `<div class="pl-top">${plBtn('small', 'Make it small')}<span class="pl-from" dir="auto">${escapeHtml(whoseFile())}</span>${plBtn('list', 'Up next')}</div>`;
  const title = `<div class="pl-title" data-part="title" dir="auto">${escapeHtml(player.title)}</div>`;
  const artist = `<div class="pl-artist" dir="auto">${escapeHtml(player.artist || (player.f.size ? formatSize(player.f.size) : ''))}</div>`;
  return { cover, clipped, group, steps, row, top, title, artist };
}

const SONG_VIEWS = {
  poster: (p) => `${p.cover}${p.top}${plShape(172)}<div class="pl-words">${p.artist}${p.title}</div><div class="pl-line">${plWave(40)}${plTimes}</div>${p.steps}${p.row}`,
  cookie: (p) => `${p.top}${p.clipped}<div class="pl-words">${p.title}${p.artist}</div><div class="pl-line">${plWave(40)}${plTimes}</div>${p.group}${p.row}`,
  picture: (p) => `${p.top}<div class="pl-panel"><div class="pl-words">${p.title}${p.artist}</div><div class="pl-line">${plWave(44)}${plTimes}</div>${p.group}${p.row}</div>`,
  vinyl: (p) => `${p.top}<div class="pl-disc"><svg class="pl-ring" data-part="ring" viewBox="0 0 360 360" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(t('Position'))}"><path class="rest"/><path class="gone"/><path class="here"/></svg>${p.cover}<i class="pl-hole"></i></div><div class="pl-words">${p.title}${p.artist}<span class="pl-pill"><span data-part="now"></span> / <span data-part="all"></span></span></div><div class="pl-bar">${p.group}</div>${p.row}`,
  blocks: (p) => `${p.top}<div class="pl-tiles"><div class="pl-two">${p.cover}<button type="button" class="pl-tall" data-act="play">${plIcon('play')}</button></div><div class="pl-tile is-words">${p.title}${p.artist}</div><div class="pl-tile is-line">${plWave(38)}${plTimes}</div></div>${p.steps}${p.row}`,
  loud: (p) => `${p.top}<div class="pl-huge" data-part="huge" dir="auto"></div><div class="pl-side">${p.artist}${p.clipped}</div><div class="pl-line">${plWave(40)}${plTimes}</div><div class="pl-group"><button type="button" class="pl-main pl-word" data-act="play"><span data-part="word"></span></button>${plBtn('next', 'Next song', songRows().length > 1 ? '' : 'disabled')}</div>${p.row}`,
};

function filmParts() {
  const file = fileButton();
  const whole = player.whole ? 'Leave the whole screen' : 'Whole screen';
  const size = player.f.size ? formatSize(player.f.size) : '';
  const from = whoseFile();
  return {
    top: `<div class="pl-top">${player.whole ? '' : plBtn('small', 'Make it small')}${plBtn('mute', 'Sound')}<span class="pl-from" dir="auto">${escapeHtml(from)}</span>${player.whole ? '' : plBtn('look', 'Look')}${plBtn('fill', 'Fill the screen', 'aria-pressed="false"')}${(player.whole ? plBtn('whole', whole).replace(PLAYER_ICONS.whole, PLAYER_ICONS.unwhole) : plBtn('whole', whole))}</div>`,
    title: `<div class="pl-title" data-part="title" dir="auto">${escapeHtml(player.title)}</div>`,
    about: `<div class="pl-artist" dir="auto">${escapeHtml([size, from].filter(Boolean).join(' \u00b7 '))}</div>`,
    back: plBtn('back', 'Back 10 seconds'),
    play: plBtn('play', 'Play', 'class="pl-main"'),
    fwd: plBtn('fwd', 'Forward 10 seconds'),
    file: file ? `<button type="button" class="pl-file" data-act="file" aria-label="${escapeHtml(t(file))}" title="${escapeHtml(t(file))}">${plIcon('down')}</button>` : '',
  };
}

const FILM_VIEWS = {
  tall: (p) => `${p.top}<i class="pl-shade"></i><div class="pl-foot"><div class="pl-words">${p.title}${p.about}</div><div class="pl-line">${plWave(44)}${plTimes}</div><div class="pl-float"><div class="pl-group">${p.back}${p.play}${p.fwd}</div>${p.file}</div></div>`,
  stage: (p) => `${p.top}<i class="pl-shade"></i><div class="pl-foot"><div class="pl-act">${p.about}${p.file}${plShape(180)}</div><div class="pl-words">${p.title}</div><div class="pl-line">${plWave(48)}${plTimes}</div></div>`,
  strip: (p) => `${p.top}<div class="pl-foot pl-panel"><div class="pl-strip" data-part="strip"><i data-part="mark"></i><input type="range" min="0" max="1000" step="1" data-part="slide" aria-label="${escapeHtml(t('Position'))}"></div><div class="pl-float">${p.play}<div class="pl-words">${p.title}<div class="pl-times"><span><span data-part="now"></span> / <span data-part="all"></span></span></div></div>${p.file}</div></div>`,
  cinema: (p) => `${p.top}<i class="pl-shade"></i><div class="pl-middle">${p.back}${plShape(124)}${p.fwd}</div><div class="pl-foot is-wide"><div class="pl-float"><div class="pl-words">${p.title}</div><div class="pl-times"><span><span data-part="now"></span> / <span data-part="all"></span></span></div>${p.file}</div><div class="pl-line">${plWave(40)}</div></div>`,
  frame: (p) => `<i class="pl-shade"></i><div class="pl-notch is-top">${p.top}</div><div class="pl-foot"><div class="pl-words">${p.title}${p.about}</div><div class="pl-notch is-low"><div class="pl-line">${plWave(36)}${plTimes}</div><div class="pl-group">${p.back}${p.play}${p.fwd}</div></div></div>${p.file}`,
  dial: (p) => `${p.top}<i class="pl-shade"></i><div class="pl-foot"><div class="pl-words">${p.title}</div><div class="pl-dial"><svg class="pl-ring" data-part="ring" viewBox="0 0 360 250" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(t('Position'))}"><path class="rest"/><path class="gone"/><path class="here"/></svg>${plShape(148)}${p.back}<div class="pl-times"><span><span data-part="now"></span> / <span data-part="all"></span></span></div>${p.fwd}${p.file}</div></div>`,
};

// A phone on its side: too low for the tall looks of songs.
const isFlat = () => innerHeight < 500 && innerWidth > innerHeight * 1.3;

function paintPlayer() {
  const { film, seed } = player;
  const look = shownLook();
  const kind = film ? (look === 'frame' ? 'light' : 'dark') : look === 'loud' ? 'loud' : look === 'poster' || look === 'vinyl' ? 'light' : 'dark';
  playerColors(seed && !seed.weak ? seed : accentSeed(), kind).forEach((c, i) => $('preview-overlay').style.setProperty('--pl-' + 'bnpostu'[i], c));
}

const shownLook = () => (player.film && player.whole ? 'cinema' : player.flat && !player.film ? 'picture' : player.look);

function buildPlayer() {
  const { film, mini } = player;
  const box = $('player');
  player.flat = isFlat();
  const look = shownLook();
  const had = box.contains(document.activeElement) ? document.activeElement.dataset.act || document.activeElement.dataset.part : '';
  paintPlayer();
  box.className = `player is-${film ? 'film' : 'song'} look-${look}`;
  const ov = $('preview-overlay').classList;
  ov.toggle('is-film', film);
  ov.toggle('is-mini', mini);
  document.documentElement.classList.toggle('small-player', mini);
  ov.toggle('look-frame', film && look === 'frame' && !mini);
  ov.toggle('is-whole', !!player.whole);
  ov.remove('is-idle');
  if (mini) box.innerHTML = miniView();
  else {
    const view = film ? FILM_VIEWS[look](filmParts()) : SONG_VIEWS[look](songParts());
    const behind = !film && look === 'picture' ? `<div class="pl-behind"><img alt="" src="${escapeHtml(player.cover || drawnCover(player.art))}"></div>` : '';
    box.innerHTML = `${behind}<div class="pl-stage" dir="ltr">${view}</div>`;
  }
  player.parts = {};
  for (const x of box.querySelectorAll('[data-part]')) (player.parts[x.dataset.part] = player.parts[x.dataset.part] || []).push(x);
  fitPlayer();
  playerState();
  if (film) { fitFilm(); if (look === 'strip' && !mini) fillStrip(); }
  playerMedia();
  if (had) { const again = box.querySelector(`[data-act="${had}"], [data-part="${had}"]`); if (again) again.focus({ preventScroll: true }); }
  followDialogs();
}

function miniView() {
  const cover = player.film ? '' : `<img alt="" src="${escapeHtml(player.cover || drawnCover(player.art))}">`;
  const next = !player.film && songRows().length > 1 ? plBtn('next', 'Next song') : '';
  return `<button type="button" class="pl-open" data-act="big" aria-label="${escapeHtml(t('Make it big'))}: ${escapeHtml(player.title)}">${cover}<span><b dir="auto">${escapeHtml(player.title)}</b><small data-part="now"></small></span></button>${plBtn('play', 'Play', 'class="pl-main"')}${next}${plBtn('close', 'Close')}<i class="pl-thin"><i data-part="thin"></i></i>`;
}

// Everything is drawn for a phone of 360 and then made as big as this screen.
function fitPlayer() {
  const box = $('player');
  const stage = box.querySelector('.pl-stage');
  if (!stage) return;
  const w = innerWidth;
  const h = innerHeight;
  const low = player.film ? (player.whole || player.look === 'cinema' ? 330 : 470) : player.flat ? 384 : 640;
  const z = Math.min(w / 360, h / low, player.film ? 1.35 : 1.5);
  const wide = player.film || player.flat ? w / z : Math.min(w / z, 440);
  player.box = { w: wide, h: h / z };
  const cover = Math.min(196, Math.max(120, h / z - 544));
  stage.style.cssText = `--pl-c:${cover}px;width:${wide}px;height:${h / z}px;transform:translateX(${(w - wide * z) / 2}px) scale(${z})`;
  $('preview-overlay').style.setProperty('--pl-z', z);
  stage.classList.toggle('is-roomy', wide > 520);
  stage.classList.toggle('is-column', !player.film && !player.flat && w / z > 440);
  stage.classList.toggle('is-flat', !player.film && player.flat);
  fitWords();
  for (const svg of player.parts.wave || []) {
    const width = svg.parentElement.clientWidth;
    svg.setAttribute('viewBox', `0 0 ${width} ${svg.parentElement.clientHeight}`);
  }
  drawPlayer();
}

// The title is as big as it fits. A long one gets a second line.
function fitWords() {
  const huge = player.parts.huge && player.parts.huge[0];
  if (huge) {
    const words = player.title.split(/\s+/);
    const lines = [];
    const most = words.length > 2 && player.title.length > 16 ? 3 : 2;
    const room = Math.max(...words.map((x) => x.length), Math.ceil(player.title.length / most));
    for (const word of words) {
      const last = lines.length - 1;
      if (last >= 0 && (lines[last].length + 1 + word.length <= room || lines.length === most)) lines[last] += ' ' + word; else lines.push(word);
    }
    huge.replaceChildren(...lines.map((x) => { const el = document.createElement('span'); el.textContent = x; return el; }));
    const sizes = [...huge.children].map((el) => { el.style.fontSize = '80px'; return Math.min(142, 80 * huge.clientWidth / el.offsetWidth * 0.985); });
    const all = sizes.reduce((sum, x) => sum + x * 0.92, 0);
    const cover = Math.min(196, Math.max(120, player.box.h - 544));
    const k = Math.min(1, Math.max(100, player.box.h - 332 - cover) / all);
    [...huge.children].forEach((el, i) => { el.style.fontSize = sizes[i] * k + 'px'; });
    return;
  }
  const el = player.parts.title && player.parts.title[0];
  if (!el) return;
  const most = { poster: 68, stage: 74, tall: 74, dial: 60, strip: 20, cinema: 42, frame: 54 }[player.film && player.whole ? 'cinema' : player.look] || 54;
  el.classList.remove('is-long');
  el.textContent = player.title;
  el.style.fontSize = '50px';
  const space = getComputedStyle(el.parentElement);
  const fits = 50 * (el.parentElement.clientWidth - parseFloat(space.paddingLeft) - parseFloat(space.paddingRight)) / (el.scrollWidth || 1) * 0.985;
  const least = Math.min(most, 27);
  el.style.fontSize = Math.max(least, Math.min(most, fits)) + 'px';
  if (fits >= least) return;
  el.classList.add('is-long');
  const lines = player.look === 'strip' ? 1 : 2;
  for (let n = player.title.length; n > 1 && el.scrollHeight > least * 1.08 * (lines + 0.5); n -= Math.max(1, Math.ceil(n / 40))) el.textContent = player.title.slice(0, n).trimEnd() + '\u2026';
}

/* WHAT CHANGES */

const playing = () => !!player.el && !player.el.paused && !player.el.ended;

function playerTime(s) {
  if (!Number.isFinite(s)) return '\u2013:\u2013\u2013';
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600);
  return `${h ? h + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function playerState() {
  if (!player.el) return;
  const on = playing();
  const box = $('player');
  for (const btn of box.querySelectorAll('[data-act="play"]')) {
    btn.setAttribute('aria-label', t(on ? 'Pause' : 'Play'));
    btn.toggleAttribute('data-on', on);
    const path = btn.querySelector('.pl-icon path');
    if (path) path.setAttribute('d', PLAYER_ICONS[on ? 'pause' : 'play']);
  }
  for (const el of player.parts.word || []) el.textContent = t(on ? 'Pause' : 'Play');
  for (const [act, value] of [['shuffle', player.shuffle], ['repeat', player.repeat], ['fill', filmFills()]]) {
    const btn = box.querySelector(`[data-act="${act}"]`);
    if (btn) btn.setAttribute('aria-pressed', value);
  }
  const quiet = player.el.muted || !player.el.volume;
  const mute = box.querySelector('[data-act="mute"]');
  if (mute) {
    mute.querySelector('path').setAttribute('d', PLAYER_ICONS[quiet ? 'silent' : 'mute']);
    mute.setAttribute('aria-pressed', quiet);
  }
  playEdge.to = player.held ? EDGES.clover : on ? EDGES.cookie : EDGES.square;
  if (!motionOn()) playEdge.at.set(playEdge.to);
  player.busy = 2;
  wakePlayer();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
}

// The controls of a film go away while it plays, and come back with a tap, the mouse or the keyboard.
function wakePlayer() {
  clearTimeout(player.idle);
  $('preview-overlay').classList.remove('is-idle');
  if (!player.film || player.mini || !playing()) return;
  player.idle = setTimeout(() => {
    if (playing() && !player.drag && !$('player').querySelector('.pl-sheet') && !player.held && !$('player').matches(':has(:focus-visible)')) $('preview-overlay').classList.add('is-idle');
  }, PLAYER_IDLE_MS);
}

function playerFrame(now) {
  player.frame = requestAnimationFrame(playerFrame);
  const dt = Math.min(0.03, Math.max(0, (now - player.last) / 1000));
  player.last = now;
  const on = playing();
  const moves = motionOn();
  const high = on && moves ? 5 : 0;
  if (!on && player.busy <= 0 && Math.abs(player.wave - high) < 0.05) return;
  player.busy -= dt;
  player.wave += (high - player.wave) * Math.min(1, dt * 7);
  if (moves) {
    springOn(coverEdge, dt);
    springOn(playEdge, dt);
    if (on) {
      player.phase -= dt * 5;
      player.turn += dt * 0.45;
      coverEdge.waited += dt;
      if (coverEdge.waited > 3) nextShape();
    }
  }
  if (!$('preview-overlay').classList.contains('is-idle')) drawPlayer();
}

function drawPlayer() {
  const { el, parts } = player;
  if (!el) return;
  const all = el.duration;
  const share = Number.isFinite(all) && all > 0 ? Math.min(1, el.currentTime / all) : 0;
  for (const x of parts.now || []) x.textContent = playerTime(el.currentTime);
  for (const x of parts.all || []) x.textContent = playerTime(all);
  for (const x of parts.slide || []) {
    if (player.drag !== x) x.value = Math.round(share * 1000);
    x.setAttribute('aria-valuetext', `${playerTime(el.currentTime)} / ${playerTime(all)}`);
  }
  for (const x of parts.thin || []) x.style.width = share * 100 + '%';
  for (const x of parts.mark || []) x.style.left = share * 100 + '%';
  for (const svg of parts.wave || []) {
    const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
    if (!w) continue;
    const m = h / 2;
    const x = 5 + share * (w - 10);
    const end = x - 10;
    let d = `M4 ${m}`;
    for (let i = 4; i <= end; i += 2) d += `L${i} ${(m + Math.sin(i / 6.4 + player.phase) * player.wave * Math.min(1, (i - 4) / 14, (end - i) / 14)).toFixed(2)}`;
    const [rest, dot, gone, here] = svg.children;
    rest.setAttribute('d', `M${Math.min(w - 4, x + 10)} ${m}H${w - 4}`);
    dot.setAttribute('cx', w - 5); dot.setAttribute('cy', m);
    gone.setAttribute('d', d);
    here.setAttribute('x', x - 2.5); here.setAttribute('y', m - 18); here.setAttribute('height', 36);
  }
  for (const svg of parts.ring || []) drawRing(svg, share);
  for (const x of parts.shape || []) x.setAttribute('d', edgePath(playEdge, 91, 0, 0, player.turn));
  for (const x of parts.cut || []) x.setAttribute('d', edgePath(coverEdge, 198, 200, 200, player.turn * 0.4));
  if (player.look === 'vinyl' && parts.cover) parts.cover[0].style.transform = `rotate(${player.turn}rad)`;
}

// Around the record, or an arc over the play button.
function drawRing(svg, share) {
  const dial = player.film;
  const [from, to] = dial ? [-1.02, 1.02] : [0, TURN];
  const at = from + (to - from) * share;
  const point = (a, r) => (dial ? `${(180 + Math.sin(a) * r).toFixed(1)} ${(232 - Math.cos(a) * r * 1.12).toFixed(1)}` : `${(180 + Math.sin(a) * r).toFixed(1)} ${(180 - Math.cos(a) * r).toFixed(1)}`);
  const [mid, waves, soft] = dial ? [176, 42, 9] : [157, 30, 6];
  const arc = (a, b, high) => {
    let d = '';
    for (let x = a; x < b; x += 0.016) d += (d ? 'L' : 'M') + point(x, mid + Math.sin(x * waves + player.phase) * high * Math.min(1, (x - a) * soft, (b - x) * soft));
    return d || `M${point(a, mid)}l.1 0`;
  };
  const [rest, gone, here] = svg.children;
  rest.setAttribute('d', arc(at + (dial ? 0.07 : 0.11), to - (dial ? 0 : 0.09), 0));
  gone.setAttribute('d', arc(from, at - (dial ? 0.06 : 0.09), player.wave * 0.9));
  here.setAttribute('d', `M${point(at, mid - 19)}L${point(at, mid + 18)}`);
  svg.setAttribute('aria-valuenow', Math.round(share * 100));
  svg.setAttribute('aria-valuetext', `${playerTime(player.el.currentTime)} / ${playerTime(player.el.duration)}`);
}

/* FILMS: how they fill the screen */

// The whole picture, unless hardly anything is lost by filling the screen.
function filmFills() {
  const { el, fill } = player;
  if (fill !== null) return fill;
  if (!el || !el.videoWidth) return false;
  const k = el.videoWidth / el.videoHeight / (innerWidth / innerHeight);
  return Math.min(k, 1 / k) > 0.72;
}

function fitFilm() {
  const ov = $('preview-overlay');
  ov.classList.toggle('fills', filmFills());
  const thumb = player.film && thumbOf(player.f);
  ov.style.setProperty('--pl-behind', thumb ? `url("${thumb}")` : 'none');
  const btn = $('player').querySelector('[data-act="fill"]');
  if (btn) btn.setAttribute('aria-pressed', filmFills());
}

// Six small pictures of the film. From another device that would load too much, so there it is the preview.
async function fillStrip() {
  const { el, f } = player;
  const strip = player.parts.strip[0];
  const thumb = thumbOf(f);
  const slots = Array.from({ length: 6 }, () => { const c = document.createElement('canvas'); c.width = 96; c.height = 160; return c; });
  strip.prepend(...slots);
  const cover = (ctx, source, w, h) => { const k = Math.max(96 / w, 160 / h); ctx.drawImage(source, (96 - w * k) / 2, (160 - h * k) / 2, w * k, h * k); };
  if (player.frames && player.frames.f === f) { slots.forEach((c, i) => { if (player.frames.list[i]) c.getContext('2d').drawImage(player.frames.list[i], 0, 0); }); return; }
  if (thumb) { const img = new Image(); img.onload = () => { for (const c of slots) if (!c.done) cover(c.getContext('2d'), img, img.naturalWidth, img.naturalHeight); }; img.src = thumb; }
  const blob = fullBlob(f);
  if (!blob) return;
  const video = document.createElement('video');
  const url = URL.createObjectURL(blob);
  video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = url;
  const wait = (name) => new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('slow')), 6000); video.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true }); });
  try {
    await wait('loadeddata');
    if (Number.isFinite(video.duration)) {
      player.frames = { f, list: slots };
      for (let i = 0; i < 6 && player.el === el; i++) {
        const there = wait('seeked');
        video.currentTime = video.duration * (i + 0.5) / 6;
        await there;
        slots[i].done = true;
        cover(slots[i].getContext('2d'), video, video.videoWidth, video.videoHeight);
      }
    }
  } catch (err) { /* the preview stays */ }
  video.removeAttribute('src');
  video.load();
  URL.revokeObjectURL(url);
}

async function wholeScreen() {
  const { el } = player;
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  const ov = $('preview-overlay');
  try {
    if (!ov.requestFullscreen) throw new Error('not here');
    await ov.requestFullscreen({ navigationUI: 'hide' });
    if (el.videoWidth > el.videoHeight && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
  } catch (err) {
    if (el.webkitEnterFullscreen) el.webkitEnterFullscreen(); // iPhones have only their own
  }
}

function onWholeScreen() {
  player.whole = !!document.fullscreenElement && player.film && !!player.el;
  if (player.el) buildPlayer();
}

/* SONGS: which one is next */

function songRows() {
  const list = player.list && $(player.list);
  if (!list) return [];
  return [...list.querySelectorAll('.file-row[data-uid]')].filter((row) => {
    const f = rowFile(row);
    const blob = f && fullBlob(f);
    return f && !isOnce(f) && typeOf(blob || { type: f.mime }, f.name).startsWith('audio/') && !!(blob || couldStreamFile(f));
  });
}

function playRow(row) {
  if (!row) return false;
  player.keep = true;
  nextShape();
  openPreview(rowFile(row), row);
  player.keep = false;
  return true;
}

function stepSong(by, over = false) {
  const rows = songRows();
  if (rows.length < 2) return false;
  const i = rows.findIndex((row) => Number(row.dataset.uid) === player.uid);
  if (player.shuffle) return playRow(rows.filter((x, n) => n !== i)[Math.floor(Math.random() * (rows.length - (i < 0 ? 0 : 1)))]);
  if (over && !player.repeat && i === rows.length - 1) return false;
  return playRow(rows[(i + by + rows.length) % rows.length]);
}

function songOver() {
  if (!player.film && stepSong(1, true)) return;
  if (!player.film && player.repeat) { player.el.currentTime = 0; Promise.resolve(player.el.play()).catch(() => {}); return; }
  playerState();
}

// For a song also what comes after it, for a video only its looks.
function showUpNext() {
  const { film } = player;
  const key = film ? 'filmLook' : 'songLook';
  const old = $('player').querySelector('.pl-sheet');
  if (old) { old.remove(); return; }
  const sheet = document.createElement('div');
  sheet.className = 'pl-sheet';
  sheet.dir = isRtl() ? 'rtl' : 'ltr';
  sheet.innerHTML = `<div class="pl-sheet-head"><b>${escapeHtml(t(film ? 'Look' : 'Up next'))}</b>${plBtn('list', 'Close').replace(PLAYER_ICONS.list, PLAYER_ICONS.close)}</div>${film ? '' : `<div class="pl-songs"></div><b>${escapeHtml(t('Look'))}</b>`}<div class="pl-looks"></div>`;
  const rows = songRows();
  if (!film) sheet.querySelector('.pl-songs').append(...rows.map((row) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dir = 'auto';
    btn.textContent = player.titles.get(rowFile(row).name) || plainName(rowFile(row).name);
    btn.setAttribute('aria-current', Number(row.dataset.uid) === player.uid);
    btn.onclick = () => playRow(row);
    return btn;
  }));
  sheet.querySelector('.pl-looks').append(...Object.entries({ ...(film ? FILM_LOOKS : SONG_LOOKS), surprise: 'Surprise me' }).map(([id, name]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = t(name);
    btn.setAttribute('aria-pressed', state.settings[key] === id);
    btn.onclick = () => {
      onPlayerLook(key, id);
      pickLook(id);
      buildPlayer();
    };
    return btn;
  }));
  $('player').querySelector('.pl-stage').appendChild(sheet);
  sheet.querySelector('button').focus({ preventScroll: true });
}

/* TOUCHING IT */

function seekTo(share) {
  const { el } = player;
  if (!el || !Number.isFinite(el.duration)) return;
  el.currentTime = Math.min(1, Math.max(0, share)) * Math.max(0, el.duration - 0.05);
  player.busy = 1;
  drawPlayer();
  wakePlayer();
}

function seekBy(seconds) {
  const { el } = player;
  if (el && Number.isFinite(el.duration)) seekTo((el.currentTime + seconds) / el.duration);
}

function togglePlay() {
  const { el } = player;
  if (!el) return;
  if (el.paused || el.ended) Promise.resolve(el.play()).catch(() => {}); else el.pause();
  nextShape();
}

function makeSmall(small) {
  player.mini = small;
  if (small && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  buildPlayer();
  if (motionOn()) $('player').animate([{ opacity: 0, transform: small ? 'translateY(40px)' : 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE_OUT });
  if (!small) { const btn = $('player').querySelector('[data-act="small"]'); if (btn) btn.focus({ preventScroll: true }); }
}

function onPlayerClick(e) {
  const btn = e.target.closest('[data-act]');
  if (!btn) {
    if (e.target.closest('.pl-sheet')) return;
    const sheet = $('player').querySelector('.pl-sheet');
    if (sheet) { sheet.remove(); return; }
    if (player.film && !player.mini && !e.target.closest('input, .pl-ring, .pl-panel, .pl-notch')) {
      if ($('preview-overlay').classList.contains('is-idle') || !playing()) wakePlayer(); else $('preview-overlay').classList.add('is-idle');
    }
    return;
  }
  const { el } = player;
  const acts = {
    play: togglePlay, prev: () => { if (el.currentTime > 4) seekTo(0); else stepSong(-1); }, next: () => stepSong(1),
    back: () => seekBy(-10), fwd: () => seekBy(10), small: () => makeSmall(true), big: () => makeSmall(false), close: closePreview, list: showUpNext, look: showUpNext, whole: wholeScreen,
    shuffle: () => { player.shuffle = !player.shuffle; playerState(); }, repeat: () => { player.repeat = !player.repeat; playerState(); },
    fill: () => { player.fill = !filmFills(); fitFilm(); }, mute: () => { el.muted = !el.muted; if (!el.volume) el.volume = 1; },
    file: () => { Main.onSaveFile(player.uid); },
  };
  acts[btn.dataset.act]();
  wakePlayer();
}

function ringShare(svg, e) {
  const r = svg.getBoundingClientRect();
  const k = r.width / 360;
  const x = (e.clientX - r.left) / k - 180;
  if (player.film) return (Math.atan2(x, 232 - (e.clientY - r.top) / k) + 1.02) / 2.04;
  return ((Math.atan2(x, 180 - (e.clientY - r.top) / k) / TURN) + 1) % 1;
}

function installPlayer() {
  const box = $('player');
  box.addEventListener('click', onPlayerClick);
  box.addEventListener('input', (e) => { if (e.target.dataset.part === 'slide') seekTo(e.target.value / 1000); });
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.pl-shape')) { player.held = true; playerState(); }
    const ring = e.target.closest('.pl-ring');
    if (e.target.dataset.part === 'slide') player.drag = e.target;
    if (ring) {
      if (!player.film && Math.hypot(e.offsetX / ring.clientWidth - 0.5, e.offsetY / ring.clientHeight - 0.5) < 0.34) return;
      player.drag = ring;
      seekTo(ringShare(ring, e));
    }
  });
  addEventListener('pointermove', (e) => {
    if (player.drag && player.drag.classList.contains('pl-ring')) seekTo(ringShare(player.drag, e));
    else if (player.el && e.pointerType === 'mouse' && player.film && !$('preview-overlay').hidden) wakePlayer();
  });
  const let_go = () => {
    if (player.drag) { player.drag = null; wakePlayer(); }
    if (player.held) setTimeout(() => { player.held = false; playerState(); }, 80);
  };
  addEventListener('pointerup', let_go);
  addEventListener('pointercancel', let_go);
  box.addEventListener('keydown', (e) => { if (['slide', 'ring'].includes(e.target.dataset.part)) onPlayerKey(e); });
  box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) wakePlayer(); });
  addEventListener('resize', () => { if (!player.el || player.mini) return; if (player.flat !== isFlat() && !player.film) buildPlayer(); else { fitPlayer(); if (player.film) fitFilm(); } });
  document.addEventListener('fullscreenchange', onWholeScreen);
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (player.el) fitPlayer(); });
  // A film that can't go on is taken away by previews.js, and then so is all this.
  new MutationObserver(() => { if (player.el && !$('preview-body').contains(player.el)) leavePlayer(); }).observe($('preview-body'), { childList: true });
  // What it says goes away by itself, so that it does not cover the picture.
  let timer = 0;
  new MutationObserver(() => {
    const note = $('preview-note');
    note.classList.remove('is-over');
    clearTimeout(timer);
    timer = setTimeout(() => note.classList.add('is-over'), 6000);
  }).observe($('preview-note'), { childList: true, characterData: true, subtree: true });
}

// True: the key was for the player.
function onPlayerKey(e) {
  if (!player.el || $('preview-overlay').hidden || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (player.mini) return false;
  const { el } = player;
  const at = document.activeElement;
  const onButton = at && at.tagName === 'BUTTON' && $('player').contains(at) && at.matches(':focus-visible');
  const louder = (by) => { el.muted = false; el.volume = Math.min(1, Math.max(0, Math.round((el.volume + by) * 10) / 10)); };
  const keys = {
    Escape: () => { const sheet = $('player').querySelector('.pl-sheet'); if (sheet) sheet.remove(); else closePreview(); },
    ' ': togglePlay, k: togglePlay, ArrowLeft: () => seekBy(-5), ArrowRight: () => seekBy(5), ArrowUp: () => louder(0.1), ArrowDown: () => louder(-0.1),
    m: () => { el.muted = !el.muted; }, f: () => { if (player.film) wholeScreen(); }, n: () => { if (!player.film) stepSong(1); }, p: () => { if (!player.film) stepSong(-1); },
  };
  if (onButton && (e.key === ' ' || e.key === 'Enter')) return true; // presses that button
  const act = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!act) return true;
  act();
  wakePlayer();
  e.preventDefault();
  return true;
}

/* THE LOCK SCREEN and the buttons of headphones */

function playerMedia() {
  if (!('mediaSession' in navigator) || !player.el) return;
  const { el, film } = player;
  const ms = navigator.mediaSession;
  try {
    const src = film ? thumbOf(player.f) : player.cover || drawnCover(player.art);
    ms.metadata = new MediaMetadata({ title: player.title, artist: player.artist || whoseFile(), album: 'DropNet', artwork: src ? [{ src }] : [] });
  } catch (err) { /* older browsers */ }
  const on = (name, act) => { try { ms.setActionHandler(name, act); } catch (err) { /* not known here */ } };
  const more = !film && songRows().length > 1;
  on('play', () => { Promise.resolve(el.play()).catch(() => {}); });
  on('pause', () => el.pause());
  on('previoustrack', more ? () => stepSong(-1) : null);
  on('nexttrack', more ? () => stepSong(1) : null);
  on('seekto', (d) => { el.currentTime = d.seekTime; });
  try { if (Number.isFinite(el.duration) && el.duration > 0) ms.setPositionState({ duration: el.duration, position: Math.min(el.currentTime, el.duration), playbackRate: el.playbackRate }); } catch (err) { /* older browsers */ }
}

/* SETTINGS */

function renderPlayerLooks() {
  for (const [key, looks] of [['songLook', SONG_LOOKS], ['filmLook', FILM_LOOKS]]) {
    const list = { ...looks, surprise: 'Surprise me' };
    if (!Object.keys(list).includes(state.settings[key])) state.settings[key] = DEFAULT_SETTINGS[key];
    $('set-' + key).replaceChildren(...Object.entries(list).map(([id, name]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'look-pick';
      btn.setAttribute('aria-pressed', state.settings[key] === id);
      btn.innerHTML = `<i class="look-mini mini-${key === 'songLook' ? 'song' : 'film'}-${id}" aria-hidden="true"><i></i><i></i><i></i></i><span>${escapeHtml(t(name))}</span>`;
      btn.onclick = () => onPlayerLook(key, id);
      return btn;
    }));
  }
}

function onPlayerLook(key, id) {
  state.settings[key] = id;
  saveSettings();
  renderPlayerLooks();
}
