#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(target_os = "linux")]
fn disable_unstable_webkit_rendering() {
    for name in ["WEBKIT_DISABLE_DMABUF_RENDERER", "WEBKIT_DISABLE_COMPOSITING_MODE"] {
        if std::env::var_os(name).is_none() {
            unsafe { std::env::set_var(name, "1") };
        }
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    disable_unstable_webkit_rendering();
    terminalien_lib::run()
}
