use crate::error::{AppError, AppResult};
use crate::local_fs::{expand_home, home_dir};
use crate::probe::describe_connect_error;
use crate::servers::{AuthMethod, Server};
use russh::client::{self, Handle, Msg};
use russh::keys::agent::client::AgentClient;
use russh::keys::agent::client::AgentStream;
use russh::keys::agent::AgentIdentity;
use russh::keys::known_hosts::learn_known_hosts;
use russh::keys::{check_known_hosts, load_secret_key, PrivateKeyWithHashAlg, PublicKeyOrCertificate};
use russh::{Channel, ChannelMsg};
use std::io::ErrorKind;
use std::sync::Arc;
use std::time::Duration;

const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const KEEPALIVE_INTERVAL: Duration = Duration::from_secs(30);
const TERMINAL_TYPE: &str = "xterm-256color";
#[cfg(windows)]
const WINDOWS_AGENT_PIPE: &str = r"\\.\pipe\openssh-ssh-agent";

pub struct HostKeyHandler {
    host: String,
    port: u16,
}

#[derive(Debug, PartialEq)]
pub enum HostKeyDecision {
    Trust,
    Learn,
    Reject(String),
}

pub fn decide_host_key(check: Result<bool, russh::keys::Error>) -> HostKeyDecision {
    match check {
        Ok(true) => HostKeyDecision::Trust,
        Ok(false) => HostKeyDecision::Learn,
        Err(russh::keys::Error::KeyChanged { line }) => HostKeyDecision::Reject(format!(
            "A chave do servidor mudou (linha {line} de known_hosts). Conexão recusada por segurança."
        )),
        Err(_) => HostKeyDecision::Learn,
    }
}

impl client::Handler for HostKeyHandler {
    type Error = AppError;

    async fn check_server_key(&mut self, key: &PublicKeyOrCertificate) -> Result<bool, Self::Error> {
        let PublicKeyOrCertificate::PublicKey { key, .. } = key else {
            return Err(AppError::message("Certificados de servidor não são suportados."));
        };
        match decide_host_key(check_known_hosts(&self.host, self.port, key)) {
            HostKeyDecision::Trust => Ok(true),
            HostKeyDecision::Learn => {
                learn_known_hosts(&self.host, self.port, key)?;
                Ok(true)
            }
            HostKeyDecision::Reject(reason) => Err(AppError::message(reason)),
        }
    }
}

pub async fn connect(server: &Server, secret: Option<&str>) -> AppResult<Handle<HostKeyHandler>> {
    let config = Arc::new(client::Config {
        keepalive_interval: Some(KEEPALIVE_INTERVAL),
        keepalive_max: 3,
        ..Default::default()
    });
    let handler = HostKeyHandler { host: server.host.clone(), port: server.port };
    let connecting = client::connect(config, (server.host.as_str(), server.port), handler);
    let mut handle = tokio::time::timeout(CONNECT_TIMEOUT, connecting)
        .await
        .map_err(|_| AppError::message(describe_connect_error(ErrorKind::TimedOut, server.port)))??;
    authenticate(&mut handle, server, secret).await?;
    Ok(handle)
}

async fn authenticate(handle: &mut Handle<HostKeyHandler>, server: &Server, secret: Option<&str>) -> AppResult<()> {
    let username = server.username.as_str();
    let accepted = match &server.auth {
        AuthMethod::Password => handle
            .authenticate_password(username, secret.unwrap_or_default())
            .await?
            .success(),
        AuthMethod::PrivateKey { key_path } => {
            let key = load_secret_key(expand_home(key_path, &home_dir()?), secret.filter(|value| !value.is_empty()))?;
            let hash_alg = handle.best_supported_rsa_hash().await?.flatten();
            handle
                .authenticate_publickey(username, PrivateKeyWithHashAlg::new(Arc::new(key), hash_alg))
                .await?
                .success()
        }
        AuthMethod::Agent => authenticate_with_agent(handle, username).await?,
    };
    if accepted {
        Ok(())
    } else {
        Err(AppError::message("Autenticação recusada pelo servidor."))
    }
}

#[cfg(unix)]
async fn connect_agent() -> AppResult<AgentClient<Box<dyn AgentStream + Send + Unpin>>> {
    let agent = AgentClient::connect_env()
        .await
        .map_err(|_| AppError::message("Agente SSH não encontrado. Verifique a variável SSH_AUTH_SOCK."))?;
    Ok(agent.dynamic())
}

#[cfg(windows)]
async fn connect_agent() -> AppResult<AgentClient<Box<dyn AgentStream + Send + Unpin>>> {
    let agent = AgentClient::connect_named_pipe(WINDOWS_AGENT_PIPE)
        .await
        .map_err(|_| AppError::message("Agente SSH não encontrado. Inicie o serviço OpenSSH Authentication Agent do Windows."))?;
    Ok(agent.dynamic())
}

async fn authenticate_with_agent(handle: &mut Handle<HostKeyHandler>, username: &str) -> AppResult<bool> {
    let mut agent = connect_agent().await?;
    let hash_alg = handle.best_supported_rsa_hash().await?.flatten();
    for identity in agent.request_identities().await? {
        let AgentIdentity::PublicKey { key, .. } = identity else {
            continue;
        };
        let result = handle
            .authenticate_publickey_with(username, key, hash_alg, &mut agent)
            .await
            .map_err(|error| AppError::message(error.to_string()))?;
        if result.success() {
            return Ok(true);
        }
    }
    Ok(false)
}

pub async fn open_shell(handle: &Handle<HostKeyHandler>, columns: u32, rows: u32) -> AppResult<Channel<Msg>> {
    let channel = handle.channel_open_session().await?;
    channel.request_pty(false, TERMINAL_TYPE, columns, rows, 0, 0, &[]).await?;
    channel.request_shell(false).await?;
    Ok(channel)
}

pub async fn run_command(handle: &Handle<HostKeyHandler>, command: &str) -> AppResult<()> {
    let mut channel = handle.channel_open_session().await?;
    channel.exec(true, command).await?;
    let mut error_output = Vec::new();
    let mut exit_status = 0;
    while let Some(message) = channel.wait().await {
        match message {
            ChannelMsg::ExtendedData { data, .. } => error_output.extend_from_slice(&data),
            ChannelMsg::ExitStatus { exit_status: status } => exit_status = status,
            _ => {}
        }
    }
    if exit_status != 0 {
        let reason = String::from_utf8_lossy(&error_output).trim().to_string();
        return Err(AppError::message(if reason.is_empty() { "Falha ao copiar no servidor.".to_string() } else { reason }));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trusts_known_host_keys() {
        assert_eq!(decide_host_key(Ok(true)), HostKeyDecision::Trust);
    }

    #[test]
    fn learns_unknown_host_keys() {
        assert_eq!(decide_host_key(Ok(false)), HostKeyDecision::Learn);
    }

    #[test]
    fn rejects_changed_host_keys_and_names_the_line() {
        let decision = decide_host_key(Err(russh::keys::Error::KeyChanged { line: 7 }));
        match decision {
            HostKeyDecision::Reject(reason) => assert!(reason.contains("linha 7")),
            other => panic!("unexpected decision: {other:?}"),
        }
    }

    #[test]
    fn learns_when_known_hosts_cannot_be_read() {
        let missing = std::io::Error::new(ErrorKind::NotFound, "no known_hosts");
        assert_eq!(decide_host_key(Err(missing.into())), HostKeyDecision::Learn);
    }
}
