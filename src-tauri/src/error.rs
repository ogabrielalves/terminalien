use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("{0}")]
    Message(String),
    #[error("Erro de arquivo: {0}")]
    Io(#[from] std::io::Error),
    #[error("Dados inválidos: {0}")]
    Json(#[from] serde_json::Error),
    #[error("SSH: {0}")]
    Ssh(#[from] russh::Error),
    #[error("Chave SSH: {0}")]
    Key(#[from] russh::keys::Error),
    #[error("SFTP: {0}")]
    Sftp(#[from] russh_sftp::client::error::Error),
    #[error("Chaveiro do sistema: {0}")]
    Keyring(#[from] keyring::Error),
}

pub type AppResult<T> = Result<T, AppError>;

impl AppError {
    pub fn message(text: impl Into<String>) -> Self {
        AppError::Message(text.into())
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_as_plain_message() {
        let error = AppError::message("Falhou");
        assert_eq!(serde_json::to_string(&error).unwrap(), "\"Falhou\"");
    }

    #[test]
    fn wraps_io_errors_with_prefix() {
        let error: AppError = std::io::Error::new(std::io::ErrorKind::NotFound, "missing").into();
        assert_eq!(error.to_string(), "Erro de arquivo: missing");
    }
}
