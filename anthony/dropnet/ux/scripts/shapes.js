/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Soft shapes, and the blob that changes from one into the next while DropNet is waiting for something.

'use strict';

/* SHAPES. Each has the same number of points, so any of them can turn into any other. */

const SHAPE_POINTS = 72;
const SHAPES_ROUND = {
  circle: () => 0.94,
  cookie: (a) => 0.9 + 0.075 * Math.cos(9 * a),
  flower: (a) => 0.84 + 0.15 * Math.cos(6 * a),
  clover: (a) => 0.8 + 0.19 * Math.cos(4 * a),
  star: (a) => 0.8 + 0.17 * Math.cos(5 * a) + 0.03 * Math.cos(10 * a),
  square: (a) => Math.min(0.98, 0.8 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2),
};

function roundShape(name) {
  const points = Array.from({ length: SHAPE_POINTS }, (x, i) => {
    const a = i / SHAPE_POINTS * 2 * Math.PI;
    const r = SHAPES_ROUND[name](a) * 50;
    return `${(50 + r * Math.sin(a)).toFixed(2)}% ${(50 - r * Math.cos(a)).toFixed(2)}%`;
  });
  return `polygon(${points.join(', ')})`;
}

function installShapes() {
  for (const name of Object.keys(SHAPES_ROUND)) document.documentElement.style.setProperty('--round-' + name, roundShape(name));
  window.addEventListener('resize', fitCode);
}

/* THE BLOB */

function showBlob(id, on) {
  const el = $(id);
  el.hidden = !on;
  const blob = el.querySelector('.blob') || el;
  for (const x of blob.getAnimations()) x.cancel();
  blob.style.clipPath = roundShape('flower');
  if (!on || !motionOn()) return;
  const names = ['flower', 'circle', 'star', 'cookie', 'clover', 'square', 'flower'];
  blob.animate(names.map((name, i) => ({ clipPath: roundShape(name), transform: `rotate(${i * 60}deg) scale(${i % 2 ? 0.92 : 1})`, easing: 'cubic-bezier(0.5, 0, 0.1, 1)' })), { duration: 5400, iterations: Infinity });
}

/* THE BIG CODE. Wide letters on a small phone: just small enough to fit. */

function fitCode() {
  const el = $('live-code');
  el.style.fontSize = '';
  const room = el.parentElement.clientWidth;
  if (!room) return;
  const size = parseFloat(getComputedStyle(el).fontSize);
  if (el.scrollWidth > room) el.style.fontSize = Math.floor(size * room / el.scrollWidth) - 1 + 'px';
}
