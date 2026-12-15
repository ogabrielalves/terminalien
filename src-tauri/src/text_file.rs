use crate::error::{AppError, AppResult};
use std::path::Path;

pub const MAX_TEXT_BYTES: u64 = 1024 * 1024;

pub fn ensure_size_allowed(size: u64) -> AppResult<()> {
    if size > MAX_TEXT_BYTES {
        return Err(AppError::message("Arquivo grande demais para o editor (limite de 1 MB)."));
    }
    Ok(())
}

pub fn decode_text(bytes: Vec<u8>) -> AppResult<String> {
    ensure_size_allowed(bytes.len() as u64)?;
    if bytes.contains(&0) {
        return Err(AppError::message("Este arquivo não é um arquivo de texto."));
    }
    String::from_utf8(bytes).map_err(|_| AppError::message("Este arquivo não está em UTF-8."))
}

pub fn read_local(path: &Path) -> AppResult<String> {
    ensure_size_allowed(std::fs::metadata(path)?.len())?;
    decode_text(std::fs::read(path)?)
}

pub fn write_local(path: &Path, content: &str) -> AppResult<()> {
    std::fs::write(path, content)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_utf8_text() {
        assert_eq!(decode_text("olá mundo\n".as_bytes().to_vec()).unwrap(), "olá mundo\n");
    }

    #[test]
    fn rejects_binary_and_invalid_utf8() {
        assert!(decode_text(vec![0x50, 0x4b, 0x00, 0x01]).is_err());
        assert!(decode_text(vec![0xff, 0xfe, 0x41]).is_err());
    }

    #[test]
    fn rejects_files_over_the_limit() {
        assert!(decode_text(vec![b'a'; MAX_TEXT_BYTES as usize + 1]).is_err());
        assert!(decode_text(vec![b'a'; MAX_TEXT_BYTES as usize]).is_ok());
    }

    #[test]
    fn writes_and_reads_back_local_files() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("notes.txt");
        write_local(&path, "linha 1\nlinha 2").unwrap();
        assert_eq!(read_local(&path).unwrap(), "linha 1\nlinha 2");
    }

    #[test]
    fn fails_for_missing_local_files() {
        assert!(read_local(Path::new("/definitely/not/here.txt")).is_err());
    }
}
