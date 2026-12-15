use std::io::ErrorKind;
use std::time::{Duration, Instant};
use tokio::net::TcpStream;

pub fn describe_connect_error(kind: ErrorKind, port: u16) -> String {
    match kind {
        ErrorKind::TimedOut => format!("Tempo esgotado ao conectar na porta {port}."),
        ErrorKind::ConnectionRefused => format!("Conexão recusada na porta {port}."),
        _ => format!("Não foi possível alcançar o servidor na porta {port}."),
    }
}

pub async fn probe(host: &str, port: u16, timeout: Duration) -> Result<u64, String> {
    let started = Instant::now();
    match tokio::time::timeout(timeout, TcpStream::connect((host, port))).await {
        Err(_) => Err(describe_connect_error(ErrorKind::TimedOut, port)),
        Ok(Err(error)) => Err(describe_connect_error(error.kind(), port)),
        Ok(Ok(_)) => Ok(started.elapsed().as_millis() as u64),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::net::TcpListener;

    #[test]
    fn describes_known_failures() {
        assert_eq!(describe_connect_error(ErrorKind::TimedOut, 22), "Tempo esgotado ao conectar na porta 22.");
        assert_eq!(describe_connect_error(ErrorKind::ConnectionRefused, 2222), "Conexão recusada na porta 2222.");
        assert_eq!(describe_connect_error(ErrorKind::Other, 22), "Não foi possível alcançar o servidor na porta 22.");
    }

    #[tokio::test]
    async fn reports_latency_for_open_port() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        assert!(probe("127.0.0.1", port, Duration::from_secs(2)).await.is_ok());
    }

    #[tokio::test]
    async fn reports_refusal_for_closed_port() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        drop(listener);
        let error = probe("127.0.0.1", port, Duration::from_secs(2)).await.unwrap_err();
        assert!(error.starts_with("Conexão recusada"));
    }
}
