// Unpacks web fonts (WOFF and WOFF2) into plain ones. The page copies the file in with start(),
// calls unpack() and reads the plain font at output().

use std::cell::RefCell;

thread_local! {
    static INPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn start(length: usize) -> *mut u8 {
    INPUT.with(|x| {
        let mut x = x.borrow_mut();
        *x = vec![0; length];
        x.as_mut_ptr()
    })
}

// The length of the plain font, or 0 when it cannot be unpacked
#[no_mangle]
pub extern "C" fn unpack() -> usize {
    let plain = INPUT.with(|x| {
        let x = std::mem::take(&mut *x.borrow_mut());
        match x.get(..4) {
            Some(b"wOF2") => wuff::decompress_woff2(&x).ok(),
            Some(b"wOFF") => wuff::decompress_woff1(&x).ok(),
            _ => None,
        }
    });
    OUTPUT.with(|o| {
        *o.borrow_mut() = plain.unwrap_or_default();
        o.borrow().len()
    })
}

#[no_mangle]
pub extern "C" fn output() -> *const u8 {
    OUTPUT.with(|o| o.borrow().as_ptr())
}
