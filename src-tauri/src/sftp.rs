use crate::error::{AppError, AppResult};
use crate::files::{format_mode, join_remote, remote_file_name, remote_parent, sort_entries, validate_entry_name, DirectoryListing, FileEntry};
use crate::ssh::HostKeyHandler;
use russh::client::Handle;
use russh_sftp::client::SftpSession;
use russh_sftp::protocol::FileType;
use serde::Serialize;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};

const CHUNK_SIZE: usize = 256 * 1024;

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TransferProgress {
    pub transferred: u64,
    pub total: u64,
}

pub async fn open(handle: &Handle<HostKeyHandler>) -> AppResult<SftpSession> {
    let channel = handle.channel_open_session().await?;
    channel.request_subsystem(true, "sftp").await?;
    Ok(SftpSession::new(channel.into_stream()).await?)
}

pub async fn list_dir(sftp: &SftpSession, path: &str) -> AppResult<DirectoryListing> {
    let resolved = sftp.canonicalize(path).await?;
    let mut entries = Vec::new();
    for item in sftp.read_dir(resolved.as_str()).await? {
        let name = item.file_name();
        if name == "." || name == ".." {
            continue;
        }
        let full_path = join_remote(&resolved, &name);
        let metadata = item.metadata();
        let is_dir = match item.file_type() {
            FileType::Dir => true,
            FileType::Symlink => sftp.metadata(full_path.as_str()).await.map(|target| target.is_dir()).unwrap_or(false),
            _ => false,
        };
        let size = if is_dir { 0 } else { metadata.size.unwrap_or(0) };
        entries.push(FileEntry::new(name, full_path, is_dir, size, metadata.mtime.map(i64::from), format_mode(metadata.permissions, is_dir)));
    }
    sort_entries(&mut entries);
    Ok(DirectoryListing { path: resolved, entries })
}

pub async fn rename(sftp: &SftpSession, path: &str, new_name: &str) -> AppResult<()> {
    let name = validate_entry_name(new_name)?;
    let target = join_remote(remote_parent(path), name);
    if sftp.try_exists(target.as_str()).await? {
        return Err(AppError::message("Já existe um item com esse nome."));
    }
    sftp.rename(path, target).await?;
    Ok(())
}

pub async fn delete(sftp: &SftpSession, path: &str, is_dir: bool) -> AppResult<()> {
    if !is_dir {
        sftp.remove_file(path).await?;
        return Ok(());
    }
    let mut folders = vec![path.to_string()];
    let mut index = 0;
    while index < folders.len() {
        let current = folders[index].clone();
        index += 1;
        for item in sftp.read_dir(current.as_str()).await? {
            let name = item.file_name();
            if name == "." || name == ".." {
                continue;
            }
            let full_path = join_remote(&current, &name);
            if matches!(item.file_type(), FileType::Dir) {
                folders.push(full_path);
            } else {
                sftp.remove_file(full_path.as_str()).await?;
            }
        }
    }
    for folder in folders.iter().rev() {
        sftp.remove_dir(folder.as_str()).await?;
    }
    Ok(())
}

pub async fn download(
    sftp: &SftpSession,
    remote_path: &str,
    local_dir: &Path,
    cancel: &AtomicBool,
    on_progress: impl FnMut(TransferProgress),
) -> AppResult<()> {
    let metadata = sftp.metadata(remote_path).await?;
    if metadata.is_dir() {
        return Err(AppError::message("Baixar pastas ainda não é suportado."));
    }
    let target = local_dir.join(remote_file_name(remote_path));
    let mut remote = sftp.open(remote_path).await?;
    let mut local = tokio::fs::File::create(&target).await?;
    let result = copy_with_progress(&mut remote, &mut local, metadata.size.unwrap_or(0), cancel, on_progress).await;
    if result.is_err() {
        drop(local);
        let _ = tokio::fs::remove_file(&target).await;
    }
    result.map(|_| ())
}

pub async fn upload(
    sftp: &SftpSession,
    local_path: &Path,
    remote_dir: &str,
    cancel: &AtomicBool,
    on_progress: impl FnMut(TransferProgress),
) -> AppResult<()> {
    let metadata = tokio::fs::metadata(local_path).await?;
    if metadata.is_dir() {
        return Err(AppError::message("Enviar pastas ainda não é suportado."));
    }
    let name = local_path
        .file_name()
        .ok_or_else(|| AppError::message("Caminho de arquivo inválido."))?
        .to_string_lossy();
    let mut local = tokio::fs::File::open(local_path).await?;
    let mut remote = sftp.create(join_remote(remote_dir, &name)).await?;
    copy_with_progress(&mut local, &mut remote, metadata.len(), cancel, on_progress).await?;
    Ok(())
}

pub async fn copy_with_progress<R, W>(
    reader: &mut R,
    writer: &mut W,
    total: u64,
    cancel: &AtomicBool,
    mut on_progress: impl FnMut(TransferProgress),
) -> AppResult<u64>
where
    R: AsyncRead + Unpin,
    W: AsyncWrite + Unpin,
{
    let mut buffer = vec![0u8; CHUNK_SIZE];
    let mut transferred = 0u64;
    loop {
        if cancel.load(Ordering::Relaxed) {
            return Err(AppError::message("Transferência cancelada."));
        }
        let read = reader.read(&mut buffer).await?;
        if read == 0 {
            break;
        }
        writer.write_all(&buffer[..read]).await?;
        transferred += read as u64;
        on_progress(TransferProgress { transferred, total });
    }
    writer.shutdown().await?;
    Ok(transferred)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn copies_all_bytes_and_reports_progress() {
        let source = vec![7u8; CHUNK_SIZE + 10];
        let mut reader = source.as_slice();
        let mut writer: Vec<u8> = Vec::new();
        let mut reports = Vec::new();

        let copied = copy_with_progress(&mut reader, &mut writer, source.len() as u64, &AtomicBool::new(false), |p| reports.push(p))
            .await
            .unwrap();

        assert_eq!(copied, source.len() as u64);
        assert_eq!(writer, source);
        assert_eq!(reports.last().unwrap().transferred, source.len() as u64);
        assert!(reports.len() >= 2);
        assert!(reports.iter().all(|p| p.total == source.len() as u64));
    }

    #[tokio::test]
    async fn stops_when_cancelled() {
        let source = vec![1u8; 1024];
        let mut reader = source.as_slice();
        let mut writer: Vec<u8> = Vec::new();

        let result = copy_with_progress(&mut reader, &mut writer, 1024, &AtomicBool::new(true), |_| {}).await;

        assert_eq!(result.unwrap_err().to_string(), "Transferência cancelada.");
        assert!(writer.is_empty());
    }

    #[tokio::test]
    async fn copies_empty_input() {
        let mut reader: &[u8] = &[];
        let mut writer: Vec<u8> = Vec::new();
        let copied = copy_with_progress(&mut reader, &mut writer, 0, &AtomicBool::new(false), |_| {}).await.unwrap();
        assert_eq!(copied, 0);
    }
}
