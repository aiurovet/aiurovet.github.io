/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

//! Writes an MP3. The encoder itself is oxideav-mp3 (MIT, by Mark Karpeles).
//!
//! `start()`, then for each piece of the song: put up to `ROOM` samples at `input()` (left and right take turns)
//! and call `put()`. At the end `finish()` gives the length of the whole MP3, which is at `output()`.

use oxideav_mp3::{ChannelMode, Mp3Encoder};
use std::ptr::{addr_of, addr_of_mut};

const ROOM: usize = 1 << 16;

static mut INPUT: [i16; ROOM] = [0; ROOM];
static mut ENCODER: Option<Mp3Encoder> = None;
static mut SONG: Vec<u8> = Vec::new();

#[no_mangle]
pub extern "C" fn room() -> usize { ROOM }
#[no_mangle]
pub extern "C" fn input() -> *const i16 { addr_of!(INPUT) as *const i16 }
#[no_mangle]
pub extern "C" fn output() -> *const u8 { unsafe { (*addr_of!(SONG)).as_ptr() } }

/// A new song. Gives 1, or 0 for a rate or a size that an MP3 cannot have.
#[no_mangle]
pub extern "C" fn start(rate: u32, channels: u32, kbps: u32) -> u32 {
    let made = if channels == 2 { Mp3Encoder::new_joint_stereo_auto(kbps, rate) } else { Mp3Encoder::new(kbps, rate, ChannelMode::SingleChannel) };
    let Ok(mut encoder) = made else { return 0 };
    encoder.enable_info_frame();
    unsafe {
        *addr_of_mut!(ENCODER) = Some(encoder);
        *addr_of_mut!(SONG) = Vec::new();
    }
    1
}

#[no_mangle]
pub extern "C" fn put(many: usize) -> u32 {
    unsafe {
        let Some(encoder) = (*addr_of_mut!(ENCODER)).as_mut() else { return 0 };
        encoder.push_samples(&(&*addr_of!(INPUT))[..many.min(ROOM)]).is_ok() as u32
    }
}

#[no_mangle]
pub extern "C" fn finish() -> usize {
    unsafe {
        let Some(encoder) = (*addr_of_mut!(ENCODER)).take() else { return 0 };
        let song = &mut *addr_of_mut!(SONG);
        if encoder.finish(song).is_err() { return 0 }
        song.len()
    }
}
