/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

//! Makes the insides of a ZIP: the check sum of a file (CRC-32) and its squeezed bytes (raw deflate).
//!
//! The page puts up to `ROOM` bytes at `input()`, calls `put()`, and then `pull()` until it gives 0.
//! There is one file at a time, and each worker has its own copy of all this.

use std::ptr::{addr_of, addr_of_mut};
use zlib_rs::{crc32::crc32, Deflate, DeflateFlush, Status};

const ROOM: usize = 1 << 18;

struct Work {
    squeezer: Option<Deflate>,
    sum: u32,
    at: usize,
    len: usize,
    done: bool,
}

static mut INPUT: [u8; ROOM] = [0; ROOM];
static mut OUTPUT: [u8; ROOM] = [0; ROOM];
static mut WORK: Work = Work { squeezer: None, sum: 0, at: 0, len: 0, done: false };

// Nothing here runs at the same time as anything else, so there is only ever one user of these.
fn work() -> &'static mut Work { unsafe { &mut *addr_of_mut!(WORK) } }

#[no_mangle]
pub extern "C" fn room() -> usize { ROOM }
#[no_mangle]
pub extern "C" fn input() -> *const u8 { addr_of!(INPUT) as *const u8 }
#[no_mangle]
pub extern "C" fn output() -> *const u8 { addr_of!(OUTPUT) as *const u8 }

/// A new file. Level 0 only adds up the check sum, 1 to 9 squeeze harder and harder.
#[no_mangle]
pub extern "C" fn start(level: i32) {
    let w = work();
    w.sum = 0;
    w.at = 0;
    w.len = 0;
    w.done = false;
    w.squeezer = if level > 0 { Some(Deflate::new(level.min(9), false, 15)) } else { None };
}

/// `len` more bytes of the file are at `input()`.
#[no_mangle]
pub extern "C" fn put(len: usize) {
    let w = work();
    w.at = 0;
    w.len = len.min(ROOM);
    let bytes = unsafe { &(&*addr_of!(INPUT))[..w.len] };
    w.sum = crc32(w.sum, bytes);
}

/// Squeezes into `output()` and says how many bytes are there. 0: ready for more, or finished after `last`.
/// -1: it went wrong.
#[no_mangle]
pub extern "C" fn pull(last: bool) -> i32 {
    let w = work();
    let Some(z) = w.squeezer.as_mut() else { return -1 };
    if w.done { return 0; }
    let bytes = unsafe { &(&*addr_of!(INPUT))[w.at..w.len] };
    let out = unsafe { &mut (&mut *addr_of_mut!(OUTPUT))[..] };
    let (was_in, was_out) = (z.total_in(), z.total_out());
    let flush = if last { DeflateFlush::Finish } else { DeflateFlush::NoFlush };
    match z.compress(bytes, out, flush) {
        Ok(Status::StreamEnd) => w.done = true,
        Ok(_) => {}
        Err(_) => return -1,
    }
    w.at += (z.total_in() - was_in) as usize;
    (z.total_out() - was_out) as i32
}

#[no_mangle]
pub extern "C" fn sum() -> u32 { work().sum }
