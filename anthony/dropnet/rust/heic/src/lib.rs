/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

//! Opens iPhone photos (HEIC), which most browsers cannot. The decoder itself is heifer (MIT, by its authors).
//!
//! `start(n)` gives the place for the n bytes of a file. Then:
//! - `photo(side)` opens it, upright and with the colors of a screen, `side` pixels wide or high at most (0: as it is).
//!   Gives 1 if it worked: see `width()`, `height()`, and the pixels (red, green, blue, see-through) at `output()`.
//! - `details()` gives the length of the EXIF at `output()`: when, where and how it was taken. 0 if there is none.
//! - `clean()` gives the length of the same file without the hidden details at `output()`. 0 if that did not work.

use heifer::{MetadataAction, MetadataPatch, Options, PreviewOptions};
use std::ptr::{addr_of, addr_of_mut};

static mut INPUT: Vec<u8> = Vec::new();
static mut OUTPUT: Vec<u8> = Vec::new();
static mut SIZE: (u32, u32) = (0, 0);

fn give(bytes: Vec<u8>) -> usize {
    unsafe {
        *addr_of_mut!(OUTPUT) = bytes;
        (*addr_of!(OUTPUT)).len()
    }
}

fn file() -> &'static [u8] { unsafe { &*addr_of!(INPUT) } }

#[no_mangle]
pub extern "C" fn start(len: usize) -> *mut u8 {
    unsafe {
        *addr_of_mut!(OUTPUT) = Vec::new();
        *addr_of_mut!(INPUT) = vec![0; len];
        (*addr_of_mut!(INPUT)).as_mut_ptr()
    }
}

#[no_mangle]
pub extern "C" fn output() -> *const u8 { unsafe { (*addr_of!(OUTPUT)).as_ptr() } }
#[no_mangle]
pub extern "C" fn width() -> u32 { unsafe { (*addr_of!(SIZE)).0 } }
#[no_mangle]
pub extern "C" fn height() -> u32 { unsafe { (*addr_of!(SIZE)).1 } }

#[no_mangle]
pub extern "C" fn photo(side: u32) -> u32 {
    let options = Options::new().with_max_threads(1).with_fallback_to_coded_color(true);
    let small = if side == 0 { None } else { // iPhones put a small one into the file, next to the real one
        heifer::decode_thumbnail_srgb_rgba8(file(), &options).ok().flatten().filter(|x| x.width.max(x.height) as u32 >= side)
    };
    let Some(image) = small.or_else(|| heifer::decode_preview_rgba8(file(), &PreviewOptions::new(side, side).with_decode_options(options)).ok()) else { return 0 };
    unsafe { *addr_of_mut!(SIZE) = (image.width as u32, image.height as u32) };
    (give(image.data) > 0) as u32
}

#[no_mangle]
pub extern "C" fn details() -> usize {
    give(heifer::read_metadata(file()).ok().and_then(|x| x.exif).unwrap_or_default())
}

#[no_mangle]
pub extern "C" fn clean() -> usize {
    let none = MetadataPatch::new().with_exif(MetadataAction::Remove).with_xmp(MetadataAction::Remove).with_iptc(MetadataAction::Remove);
    give(heifer::remux_metadata(file(), &none).unwrap_or_default())
}
