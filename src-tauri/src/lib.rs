mod commands;
mod error;
mod files;
mod local_fs;
mod probe;
mod secrets;
mod servers;
mod sftp;
mod ssh;
mod state;
mod text_file;

use servers::ServerStore;
use state::AppState;
use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let path = app.path().app_config_dir()?.join("servers.json");
            app.manage(AppState::new(ServerStore::load(path)?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_servers,
            commands::save_server,
            commands::delete_server,
            commands::probe_server,
            commands::test_connection,
            commands::connect_server,
            commands::disconnect_session,
            commands::ping_session,
            commands::open_shell,
            commands::shell_write,
            commands::shell_resize,
            commands::remote_list,
            commands::remote_create_dir,
            commands::download_file,
            commands::upload_file,
            commands::cancel_transfer,
            commands::local_home,
            commands::local_list,
            commands::local_create_dir,
            commands::remote_rename,
            commands::remote_delete,
            commands::remote_copy,
            commands::local_rename,
            commands::local_delete,
            commands::local_copy,
            commands::forget_server_secret,
            commands::read_text_file,
            commands::write_text_file,
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Terminalien");
}
