use crate::error::{AppError, AppResult};
use crate::files::{shell_quote, unique_copy_name, DirectoryListing};
use crate::local_fs::{expand_home, home_dir};
use crate::servers::Server;
use crate::sftp::TransferProgress;
use crate::state::{AppState, Session};
use crate::{local_fs, probe, secrets, sftp, ssh, text_file};
use russh::{ChannelMsg, Disconnect};
use serde::Serialize;
use std::path::Path;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::ipc::{Channel, InvokeResponseBody};
use tauri::{AppHandle, Emitter, State};
use tokio::sync::Mutex as AsyncMutex;

const PROBE_TIMEOUT: Duration = Duration::from_secs(4);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectedSession {
    session_id: String,
    home: String,
}

fn secret_for(server_id: &str, provided: Option<String>) -> AppResult<Option<String>> {
    match provided.filter(|value| !value.is_empty()) {
        Some(secret) => Ok(Some(secret)),
        None if server_id.is_empty() => Ok(None),
        None => secrets::load(server_id),
    }
}

fn now_seconds() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|elapsed| elapsed.as_secs() as i64).unwrap_or(0)
}

#[tauri::command]
pub fn list_servers(state: State<'_, AppState>) -> Vec<Server> {
    state.servers.lock().unwrap().all().to_vec()
}

#[tauri::command]
pub fn save_server(state: State<'_, AppState>, server: Server, secret: Option<String>) -> AppResult<Server> {
    let saved = state.servers.lock().unwrap().upsert(server)?;
    if let Some(secret) = secret.filter(|value| !value.is_empty()) {
        secrets::store(&saved.id, &secret)?;
    }
    Ok(saved)
}

#[tauri::command]
pub fn delete_server(state: State<'_, AppState>, id: String) -> AppResult<()> {
    state.servers.lock().unwrap().remove(&id)
}

#[tauri::command]
pub fn forget_server_secret(id: String) -> AppResult<()> {
    secrets::remove(&id)
}

#[tauri::command]
pub async fn probe_server(host: String, port: u16) -> Result<u64, String> {
    probe::probe(&host, port, PROBE_TIMEOUT).await
}

#[tauri::command]
pub async fn test_connection(server: Server, secret: Option<String>) -> AppResult<u64> {
    let secret = secret_for(&server.id, secret)?;
    let started = Instant::now();
    let handle = ssh::connect(&server, secret.as_deref()).await?;
    let elapsed = started.elapsed().as_millis() as u64;
    let _ = handle.disconnect(Disconnect::ByApplication, "", "").await;
    Ok(elapsed)
}

#[tauri::command]
pub async fn connect_server(state: State<'_, AppState>, id: String) -> AppResult<ConnectedSession> {
    let server = state.servers.lock().unwrap().get(&id)?.clone();
    let secret = secret_for(&server.id, None)?;
    let handle = ssh::connect(&server, secret.as_deref()).await?;
    let sftp = sftp::open(&handle).await.ok();
    let home = match &sftp {
        Some(sftp) => sftp.canonicalize(".").await.unwrap_or_default(),
        None => String::new(),
    };
    let session = Session { handle, sftp, home: home.clone(), shell_writer: AsyncMutex::new(None) };
    let session_id = state.add_session(session);
    state.servers.lock().unwrap().touch(&id, now_seconds())?;
    Ok(ConnectedSession { session_id, home })
}

#[tauri::command]
pub async fn disconnect_session(state: State<'_, AppState>, session_id: String) -> AppResult<()> {
    if let Some(session) = state.remove_session(&session_id) {
        let _ = session.handle.disconnect(Disconnect::ByApplication, "", "").await;
    }
    Ok(())
}

#[tauri::command]
pub async fn ping_session(state: State<'_, AppState>, session_id: String) -> AppResult<u64> {
    let session = state.session(&session_id)?;
    let started = Instant::now();
    session.handle.send_ping().await?;
    Ok(started.elapsed().as_millis() as u64)
}

#[tauri::command]
pub async fn open_shell(
    app: AppHandle,
    state: State<'_, AppState>,
    session_id: String,
    columns: u32,
    rows: u32,
    on_output: Channel<InvokeResponseBody>,
) -> AppResult<()> {
    let session = state.session(&session_id)?;
    let channel = ssh::open_shell(&session.handle, columns, rows).await?;
    let (mut reader, writer) = channel.split();
    *session.shell_writer.lock().await = Some(writer);
    tokio::spawn(async move {
        while let Some(message) = reader.wait().await {
            match message {
                ChannelMsg::Data { data } | ChannelMsg::ExtendedData { data, .. } => {
                    let _ = on_output.send(InvokeResponseBody::Raw(data.to_vec()));
                }
                ChannelMsg::Eof | ChannelMsg::Close => break,
                _ => {}
            }
        }
        let _ = app.emit("shell-closed", session_id);
    });
    Ok(())
}

#[tauri::command]
pub async fn shell_write(state: State<'_, AppState>, session_id: String, data: String) -> AppResult<()> {
    let session = state.session(&session_id)?;
    if let Some(writer) = session.shell_writer.lock().await.as_ref() {
        writer.data(data.as_bytes()).await?;
    }
    Ok(())
}

#[tauri::command]
pub async fn shell_resize(state: State<'_, AppState>, session_id: String, columns: u32, rows: u32) -> AppResult<()> {
    let session = state.session(&session_id)?;
    if let Some(writer) = session.shell_writer.lock().await.as_ref() {
        writer.window_change(columns, rows, 0, 0).await?;
    }
    Ok(())
}

#[tauri::command]
pub async fn remote_list(state: State<'_, AppState>, session_id: String, path: String) -> AppResult<DirectoryListing> {
    let session = state.session(&session_id)?;
    sftp::list_dir(session.sftp()?, &session.resolve(&path)).await
}

#[tauri::command]
pub async fn remote_create_dir(state: State<'_, AppState>, session_id: String, path: String) -> AppResult<()> {
    let session = state.session(&session_id)?;
    session.sftp()?.create_dir(session.resolve(&path)).await?;
    Ok(())
}

#[tauri::command]
pub async fn download_file(
    state: State<'_, AppState>,
    session_id: String,
    transfer_id: String,
    remote_path: String,
    local_dir: String,
    on_progress: Channel<TransferProgress>,
) -> AppResult<()> {
    let session = state.session(&session_id)?;
    let cancel = state.register_transfer(&transfer_id);
    let local_dir = expand_home(&local_dir, &home_dir()?);
    let result = sftp::download(session.sftp()?, &session.resolve(&remote_path), &local_dir, &cancel, |progress| {
        let _ = on_progress.send(progress);
    })
    .await;
    state.finish_transfer(&transfer_id);
    result
}

#[tauri::command]
pub async fn upload_file(
    state: State<'_, AppState>,
    session_id: String,
    transfer_id: String,
    local_path: String,
    remote_dir: String,
    on_progress: Channel<TransferProgress>,
) -> AppResult<()> {
    let session = state.session(&session_id)?;
    let cancel = state.register_transfer(&transfer_id);
    let result = sftp::upload(session.sftp()?, Path::new(&local_path), &session.resolve(&remote_dir), &cancel, |progress| {
        let _ = on_progress.send(progress);
    })
    .await;
    state.finish_transfer(&transfer_id);
    result
}

#[tauri::command]
pub fn cancel_transfer(state: State<'_, AppState>, transfer_id: String) {
    state.cancel_transfer(&transfer_id);
}

#[tauri::command]
pub fn local_home() -> AppResult<String> {
    Ok(home_dir()?.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn local_list(path: String) -> AppResult<DirectoryListing> {
    local_fs::list_dir(&expand_home(&path, &home_dir()?))
}

#[tauri::command]
pub fn local_create_dir(path: String) -> AppResult<()> {
    std::fs::create_dir(expand_home(&path, &home_dir()?)).map_err(AppError::from)
}

#[tauri::command]
pub async fn remote_rename(state: State<'_, AppState>, session_id: String, path: String, new_name: String) -> AppResult<()> {
    let session = state.session(&session_id)?;
    sftp::rename(session.sftp()?, &session.resolve(&path), &new_name).await
}

#[tauri::command]
pub async fn remote_delete(state: State<'_, AppState>, session_id: String, path: String, is_dir: bool) -> AppResult<()> {
    let session = state.session(&session_id)?;
    sftp::delete(session.sftp()?, &session.resolve(&path), is_dir).await
}

#[tauri::command]
pub async fn remote_copy(state: State<'_, AppState>, session_id: String, path: String, destination_dir: String) -> AppResult<()> {
    let session = state.session(&session_id)?;
    let source = session.resolve(&path);
    let destination = session.resolve(&destination_dir);
    let existing: Vec<String> = sftp::list_dir(session.sftp()?, &destination).await?.entries.into_iter().map(|entry| entry.name).collect();
    let name = crate::files::remote_file_name(&source);
    let target = crate::files::join_remote(&destination, &unique_copy_name(name, &existing));
    let command = format!("cp -R -- {} {}", shell_quote(&source), shell_quote(&target));
    ssh::run_command(&session.handle, &command).await
}

#[tauri::command]
pub fn local_rename(path: String, new_name: String) -> AppResult<()> {
    local_fs::rename_entry(&expand_home(&path, &home_dir()?), &new_name)
}

#[tauri::command]
pub fn local_delete(path: String, is_dir: bool) -> AppResult<()> {
    local_fs::delete_entry(&expand_home(&path, &home_dir()?), is_dir)
}

#[tauri::command]
pub fn local_copy(path: String, destination_dir: String) -> AppResult<()> {
    let home = home_dir()?;
    local_fs::copy_entry(&expand_home(&path, &home), &expand_home(&destination_dir, &home))
}

#[tauri::command]
pub async fn read_text_file(state: State<'_, AppState>, session_id: Option<String>, path: String) -> AppResult<String> {
    let Some(session_id) = session_id else {
        return text_file::read_local(&expand_home(&path, &home_dir()?));
    };
    let session = state.session(&session_id)?;
    let sftp = session.sftp()?;
    let remote_path = session.resolve(&path);
    text_file::ensure_size_allowed(sftp.metadata(remote_path.as_str()).await?.size.unwrap_or(0))?;
    text_file::decode_text(sftp.read(remote_path).await?)
}

#[tauri::command]
pub async fn write_text_file(state: State<'_, AppState>, session_id: Option<String>, path: String, content: String) -> AppResult<()> {
    let Some(session_id) = session_id else {
        return text_file::write_local(&expand_home(&path, &home_dir()?), &content);
    };
    let session = state.session(&session_id)?;
    session.sftp()?.write(session.resolve(&path), content.as_bytes()).await?;
    Ok(())
}
