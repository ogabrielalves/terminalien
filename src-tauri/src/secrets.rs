use crate::error::AppResult;

const SERVICE: &str = "terminalien";

pub fn store(server_id: &str, secret: &str) -> AppResult<()> {
    keyring::Entry::new(SERVICE, server_id)?.set_password(secret)?;
    Ok(())
}

pub fn load(server_id: &str) -> AppResult<Option<String>> {
    match keyring::Entry::new(SERVICE, server_id)?.get_password() {
        Ok(secret) => Ok(Some(secret)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(error.into()),
    }
}

pub fn remove(server_id: &str) -> AppResult<()> {
    match keyring::Entry::new(SERVICE, server_id)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.into()),
    }
}
