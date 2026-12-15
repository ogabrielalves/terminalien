use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum AuthMethod {
    Password,
    #[serde(rename_all = "camelCase")]
    PrivateKey { key_path: String },
    Agent,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Server {
    #[serde(default)]
    pub id: String,
    pub name: String,
    pub host: String,
    pub port: u16,
    pub username: String,
    pub group: String,
    pub auth: AuthMethod,
    pub initial_dir: String,
    #[serde(default)]
    pub pinned_dirs: Vec<String>,
    #[serde(default)]
    pub last_access: Option<i64>,
}

pub struct ServerStore {
    path: PathBuf,
    servers: Vec<Server>,
}

impl ServerStore {
    pub fn load(path: PathBuf) -> AppResult<Self> {
        let servers = match std::fs::read_to_string(&path) {
            Ok(content) => serde_json::from_str(&content)?,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => Vec::new(),
            Err(error) => return Err(error.into()),
        };
        Ok(ServerStore { path, servers })
    }

    pub fn all(&self) -> &[Server] {
        &self.servers
    }

    pub fn get(&self, id: &str) -> AppResult<&Server> {
        self.servers
            .iter()
            .find(|server| server.id == id)
            .ok_or_else(|| AppError::message("Servidor não encontrado."))
    }

    pub fn upsert(&mut self, mut server: Server) -> AppResult<Server> {
        if server.id.is_empty() {
            server.id = uuid::Uuid::new_v4().to_string();
        }
        if server.pinned_dirs.is_empty() && !server.initial_dir.is_empty() {
            server.pinned_dirs.push(server.initial_dir.clone());
        }
        match self.servers.iter_mut().find(|existing| existing.id == server.id) {
            Some(existing) => *existing = server.clone(),
            None => self.servers.push(server.clone()),
        }
        self.persist()?;
        Ok(server)
    }

    pub fn remove(&mut self, id: &str) -> AppResult<()> {
        self.servers.retain(|server| server.id != id);
        self.persist()
    }

    pub fn touch(&mut self, id: &str, at: i64) -> AppResult<()> {
        if let Some(server) = self.servers.iter_mut().find(|server| server.id == id) {
            server.last_access = Some(at);
        }
        self.persist()
    }

    fn persist(&self) -> AppResult<()> {
        if let Some(parent) = self.path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let temporary = self.path.with_extension("json.tmp");
        std::fs::write(&temporary, serde_json::to_string_pretty(&self.servers)?)?;
        std::fs::rename(temporary, &self.path)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample(name: &str) -> Server {
        Server {
            id: String::new(),
            name: name.to_string(),
            host: "10.0.4.21".to_string(),
            port: 22,
            username: "gabriel".to_string(),
            group: "Produção".to_string(),
            auth: AuthMethod::Password,
            initial_dir: "~/apps".to_string(),
            pinned_dirs: Vec::new(),
            last_access: None,
        }
    }

    fn store_in(dir: &tempfile::TempDir) -> ServerStore {
        ServerStore::load(dir.path().join("servers.json")).unwrap()
    }

    #[test]
    fn starts_empty_when_file_is_missing() {
        let dir = tempfile::tempdir().unwrap();
        assert!(store_in(&dir).all().is_empty());
    }

    #[test]
    fn assigns_id_and_pins_initial_dir_on_first_save() {
        let dir = tempfile::tempdir().unwrap();
        let saved = store_in(&dir).upsert(sample("api-prod-01")).unwrap();
        assert!(!saved.id.is_empty());
        assert_eq!(saved.pinned_dirs, ["~/apps"]);
    }

    #[test]
    fn persists_between_loads() {
        let dir = tempfile::tempdir().unwrap();
        let saved = store_in(&dir).upsert(sample("api-prod-01")).unwrap();
        let reloaded = store_in(&dir);
        assert_eq!(reloaded.get(&saved.id).unwrap().name, "api-prod-01");
    }

    #[test]
    fn updates_existing_server_instead_of_duplicating() {
        let dir = tempfile::tempdir().unwrap();
        let mut store = store_in(&dir);
        let mut saved = store.upsert(sample("api-prod-01")).unwrap();
        saved.name = "api-prod-02".to_string();
        store.upsert(saved).unwrap();
        assert_eq!(store.all().len(), 1);
        assert_eq!(store.all()[0].name, "api-prod-02");
    }

    #[test]
    fn removes_servers_and_reports_unknown_ids() {
        let dir = tempfile::tempdir().unwrap();
        let mut store = store_in(&dir);
        let saved = store.upsert(sample("api-prod-01")).unwrap();
        store.remove(&saved.id).unwrap();
        assert!(store.get(&saved.id).is_err());
    }

    #[test]
    fn records_last_access() {
        let dir = tempfile::tempdir().unwrap();
        let mut store = store_in(&dir);
        let saved = store.upsert(sample("api-prod-01")).unwrap();
        store.touch(&saved.id, 1_765_000_000).unwrap();
        assert_eq!(store.get(&saved.id).unwrap().last_access, Some(1_765_000_000));
    }

    #[test]
    fn serializes_auth_with_camel_case_tag() {
        let json = serde_json::to_value(AuthMethod::PrivateKey { key_path: "~/.ssh/id".into() }).unwrap();
        assert_eq!(json, serde_json::json!({ "kind": "privateKey", "keyPath": "~/.ssh/id" }));
    }
}
