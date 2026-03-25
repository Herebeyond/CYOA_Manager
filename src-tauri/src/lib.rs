use std::fs;
use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
fn get_images_dir(app: tauri::AppHandle) -> Result<String, String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let images_dir = app_data.join("images");
    fs::create_dir_all(&images_dir).map_err(|e| e.to_string())?;
    Ok(images_dir.to_string_lossy().to_string())
}

#[tauri::command]
fn save_image(app: tauri::AppHandle, cyoa_id: i64, filename: String, data: Vec<u8>) -> Result<String, String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let cyoa_dir = app_data.join("images").join(cyoa_id.to_string());
    fs::create_dir_all(&cyoa_dir).map_err(|e| e.to_string())?;

    let dest = cyoa_dir.join(&filename);
    fs::write(&dest, data).map_err(|e| e.to_string())?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
fn delete_image(app: tauri::AppHandle, cyoa_id: i64, filename: String) -> Result<(), String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let file_path = app_data.join("images").join(cyoa_id.to_string()).join(&filename);
    if file_path.exists() {
        fs::remove_file(&file_path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn delete_cyoa_images(app: tauri::AppHandle, cyoa_id: i64) -> Result<(), String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let cyoa_dir = app_data.join("images").join(cyoa_id.to_string());
    if cyoa_dir.exists() {
        fs::remove_dir_all(&cyoa_dir).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn get_image_path(app: tauri::AppHandle, cyoa_id: i64, filename: String) -> Result<String, String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let file_path = app_data.join("images").join(cyoa_id.to_string()).join(&filename);
    Ok(file_path.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(
            tauri_plugin_sql::Builder::new()
                .add_migrations(
                    "sqlite:cyoa.db",
                    vec![Migration {
                        version: 1,
                        description: "Initial schema",
                        sql: include_str!("../migrations/001_init.sql"),
                        kind: MigrationKind::Up,
                    }],
                )
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            get_images_dir,
            save_image,
            delete_image,
            delete_cyoa_images,
            get_image_path,
        ])
        .setup(|_app| {
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
