#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{webview::NewWindowResponse, Url, WebviewWindowBuilder};

fn open_source(url: &Url) {
    if url.scheme() == "https" {
        if let Err(error) = open::that_detached(url.as_str()) {
            eprintln!("Could not open the source link: {error}");
        }
    }
}

fn is_app_page(url: &Url) -> bool {
    match (url.scheme(), url.host_str()) {
        ("tauri", Some("localhost")) | ("http" | "https", Some("tauri.localhost")) => true,
        ("http", Some("localhost" | "127.0.0.1")) => cfg!(debug_assertions),
        _ => false,
    }
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let config = &app.config().app.windows[0];
            WebviewWindowBuilder::from_config(app, config)?
                .on_navigation(|url| {
                    if is_app_page(url) {
                        return true;
                    }
                    open_source(url);
                    false
                })
                .on_new_window(|url, _| {
                    open_source(&url);
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("SolarView could not start");
}
