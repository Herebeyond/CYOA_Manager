use std::fs;
use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};

#[derive(serde::Serialize)]
struct DownloadedImage {
    data: Vec<u8>,
    filename: String,
}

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

#[tauri::command]
async fn download_image_from_url(url: String) -> Result<DownloadedImage, String> {
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("Only HTTP and HTTPS URLs are supported".to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("CYOA-Image-Manager/0.1")
        .redirect(reqwest::redirect::Policy::limited(10))
        .build()
        .map_err(|e| e.to_string())?;

    let response = client.get(&url).send().await.map_err(|e| e.to_string())?;

    if !response.status().is_success() {
        return Err(format!("HTTP error: {}", response.status()));
    }

    if let Some(len) = response.content_length() {
        if len > 100 * 1024 * 1024 {
            return Err("Image too large (max 100 MB)".to_string());
        }
    }

    let content_type = response
        .headers()
        .get("content-type")
        .and_then(|ct| ct.to_str().ok())
        .unwrap_or("")
        .to_string();

    let bytes = response.bytes().await.map_err(|e| e.to_string())?;

    if bytes.len() > 100 * 1024 * 1024 {
        return Err("Image too large (max 100 MB)".to_string());
    }

    let ext = if content_type.contains("png") {
        "png"
    } else if content_type.contains("gif") {
        "gif"
    } else if content_type.contains("webp") {
        "webp"
    } else if content_type.contains("bmp") {
        "bmp"
    } else if content_type.contains("jpeg") || content_type.contains("jpg") {
        "jpg"
    } else {
        let u = url.to_lowercase();
        if u.contains(".png") { "png" }
        else if u.contains(".gif") { "gif" }
        else if u.contains(".webp") { "webp" }
        else if u.contains(".bmp") { "bmp" }
        else { "jpg" }
    };

    let filename = format!("web_image.{}", ext);
    Ok(DownloadedImage { data: bytes.to_vec(), filename })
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
                    vec![
                        Migration {
                            version: 1,
                            description: "Initial schema",
                            sql: include_str!("../migrations/001_init.sql"),
                            kind: MigrationKind::Up,
                        },
                        Migration {
                            version: 2,
                            description: "Add authors",
                            sql: include_str!("../migrations/002_authors.sql"),
                            kind: MigrationKind::Up,
                        },
                        Migration {
                            version: 3,
                            description: "Add interactive URL",
                            sql: include_str!("../migrations/003_interactive_url.sql"),
                            kind: MigrationKind::Up,
                        },
                    ],
                )
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            get_images_dir,
            save_image,
            delete_image,
            delete_cyoa_images,
            get_image_path,
            download_image_from_url,
        ])
        .setup(|_app| {
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
