// Prevents a console window from appearing on Windows release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    cyoa_image_manager_lib::run();
}
