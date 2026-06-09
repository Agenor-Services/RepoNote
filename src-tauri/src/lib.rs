use keyring::Entry;

const SERVICE_NAME: &str = "com.reponote.app";
const USERNAME: &str = "github_pat";

#[tauri::command]
fn save_github_token(token: String) -> Result<(), String> {
    let entry = Entry::new(SERVICE_NAME, USERNAME).map_err(|e| e.to_string())?;
    entry.set_password(&token).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn get_github_token() -> Result<Option<String>, String> {
    let entry = Entry::new(SERVICE_NAME, USERNAME).map_err(|e| e.to_string())?;
    match entry.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn delete_github_token() -> Result<(), String> {
    let entry = Entry::new(SERVICE_NAME, USERNAME).map_err(|e| e.to_string())?;
    match entry.delete_credential() {
        Ok(_) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            save_github_token,
            get_github_token,
            delete_github_token
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
