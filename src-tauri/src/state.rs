use crate::error::{AppError, AppResult};
use crate::files::resolve_remote_path;
use crate::servers::ServerStore;
use crate::ssh::HostKeyHandler;
use russh::client::{Handle, Msg};
use russh::ChannelWriteHalf;
use russh_sftp::client::SftpSession;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

pub struct Session {
    pub handle: Handle<HostKeyHandler>,
    pub sftp: Option<SftpSession>,
    pub home: String,
    pub shell_writer: tokio::sync::Mutex<Option<ChannelWriteHalf<Msg>>>,
}

impl Session {
    pub fn sftp(&self) -> AppResult<&SftpSession> {
        self.sftp
            .as_ref()
            .ok_or_else(|| AppError::message("SFTP indisponível neste servidor."))
    }

    pub fn resolve(&self, path: &str) -> String {
        resolve_remote_path(&self.home, path)
    }
}

pub struct AppState {
    pub servers: Mutex<ServerStore>,
    sessions: Mutex<HashMap<String, Arc<Session>>>,
    transfers: Mutex<HashMap<String, Arc<AtomicBool>>>,
}

impl AppState {
    pub fn new(servers: ServerStore) -> Self {
        AppState {
            servers: Mutex::new(servers),
            sessions: Mutex::new(HashMap::new()),
            transfers: Mutex::new(HashMap::new()),
        }
    }

    pub fn add_session(&self, session: Session) -> String {
        let id = uuid::Uuid::new_v4().to_string();
        self.sessions.lock().unwrap().insert(id.clone(), Arc::new(session));
        id
    }

    pub fn session(&self, id: &str) -> AppResult<Arc<Session>> {
        self.sessions
            .lock()
            .unwrap()
            .get(id)
            .cloned()
            .ok_or_else(|| AppError::message("Sessão não encontrada ou já encerrada."))
    }

    pub fn remove_session(&self, id: &str) -> Option<Arc<Session>> {
        self.sessions.lock().unwrap().remove(id)
    }

    pub fn register_transfer(&self, id: &str) -> Arc<AtomicBool> {
        let flag = Arc::new(AtomicBool::new(false));
        self.transfers.lock().unwrap().insert(id.to_string(), flag.clone());
        flag
    }

    pub fn finish_transfer(&self, id: &str) {
        self.transfers.lock().unwrap().remove(id);
    }

    pub fn cancel_transfer(&self, id: &str) {
        if let Some(flag) = self.transfers.lock().unwrap().get(id) {
            flag.store(true, Ordering::Relaxed);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state() -> (AppState, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        let store = ServerStore::load(dir.path().join("servers.json")).unwrap();
        (AppState::new(store), dir)
    }

    #[test]
    fn reports_unknown_sessions() {
        let (state, _dir) = state();
        assert_eq!(state.session("missing").err().unwrap().to_string(), "Sessão não encontrada ou já encerrada.");
    }

    #[test]
    fn cancelling_a_transfer_raises_its_flag() {
        let (state, _dir) = state();
        let flag = state.register_transfer("t1");
        assert!(!flag.load(Ordering::Relaxed));
        state.cancel_transfer("t1");
        assert!(flag.load(Ordering::Relaxed));
    }

    #[test]
    fn finished_transfers_cannot_be_cancelled() {
        let (state, _dir) = state();
        let flag = state.register_transfer("t1");
        state.finish_transfer("t1");
        state.cancel_transfer("t1");
        assert!(!flag.load(Ordering::Relaxed));
    }
}
