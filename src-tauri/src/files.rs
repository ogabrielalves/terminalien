use crate::error::{AppError, AppResult};
use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub is_hidden: bool,
    pub size: u64,
    pub modified: Option<i64>,
    pub permissions: String,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryListing {
    pub path: String,
    pub entries: Vec<FileEntry>,
}

impl FileEntry {
    pub fn new(name: String, path: String, is_dir: bool, size: u64, modified: Option<i64>, permissions: String) -> Self {
        let is_hidden = name.starts_with('.');
        FileEntry { name, path, is_dir, is_hidden, size, modified, permissions }
    }
}

pub fn format_mode(mode: Option<u32>, is_dir: bool) -> String {
    let Some(mode) = mode else {
        return "—".to_string();
    };
    let kind = if is_dir { 'd' } else { '-' };
    let bits = [(0o400, 'r'), (0o200, 'w'), (0o100, 'x'), (0o040, 'r'), (0o020, 'w'), (0o010, 'x'), (0o004, 'r'), (0o002, 'w'), (0o001, 'x')];
    let flags: String = bits.iter().map(|(bit, letter)| if mode & bit != 0 { *letter } else { '-' }).collect();
    format!("{kind}{flags}")
}

pub fn sort_entries(entries: &mut [FileEntry]) {
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
}

pub fn join_remote(base: &str, name: &str) -> String {
    if base.ends_with('/') {
        format!("{base}{name}")
    } else {
        format!("{base}/{name}")
    }
}

pub fn resolve_remote_path(home: &str, path: &str) -> String {
    if path == "~" {
        return home.to_string();
    }
    match path.strip_prefix("~/") {
        Some(rest) => join_remote(home, rest),
        None => path.to_string(),
    }
}

pub fn remote_file_name(path: &str) -> &str {
    path.trim_end_matches('/').rsplit('/').next().unwrap_or(path)
}

pub fn validate_entry_name(name: &str) -> AppResult<&str> {
    let trimmed = name.trim();
    let is_invalid = trimmed.is_empty() || trimmed == "." || trimmed == ".." || trimmed.contains('/') || trimmed.contains('\\');
    if is_invalid {
        return Err(AppError::message("Nome inválido."));
    }
    Ok(trimmed)
}

pub fn remote_parent(path: &str) -> &str {
    match path.trim_end_matches('/').rsplit_once('/') {
        Some(("", _)) => "/",
        Some((parent, _)) => parent,
        None => ".",
    }
}

pub fn unique_copy_name(name: &str, existing: &[String]) -> String {
    if !existing.iter().any(|item| item == name) {
        return name.to_string();
    }
    let (stem, extension) = match name.rfind('.') {
        Some(index) if index > 0 => (&name[..index], &name[index..]),
        _ => (name, ""),
    };
    let mut attempt = 1;
    loop {
        let suffix = if attempt == 1 { " (cópia)".to_string() } else { format!(" (cópia {attempt})") };
        let candidate = format!("{stem}{suffix}{extension}");
        if !existing.iter().any(|item| item == &candidate) {
            return candidate;
        }
        attempt += 1;
    }
}

pub fn shell_quote(value: &str) -> String {
    format!("'{}'", value.replace('\'', "'\\''"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(name: &str, is_dir: bool) -> FileEntry {
        FileEntry::new(name.to_string(), format!("/x/{name}"), is_dir, 0, None, String::new())
    }

    #[test]
    fn marks_dotfiles_as_hidden() {
        assert!(entry(".env", false).is_hidden);
        assert!(!entry("README.md", false).is_hidden);
    }

    #[test]
    fn sorts_directories_first_then_by_name_ignoring_case() {
        let mut entries = vec![entry("b.txt", false), entry("Zeta", true), entry("a.txt", false), entry("alpha", true)];
        sort_entries(&mut entries);
        let names: Vec<_> = entries.iter().map(|e| e.name.as_str()).collect();
        assert_eq!(names, ["alpha", "Zeta", "a.txt", "b.txt"]);
    }

    #[test]
    fn joins_remote_paths_without_duplicating_slashes() {
        assert_eq!(join_remote("/home/a", "b"), "/home/a/b");
        assert_eq!(join_remote("/", "b"), "/b");
    }

    #[test]
    fn resolves_tilde_against_home() {
        assert_eq!(resolve_remote_path("/home/gabriel", "~"), "/home/gabriel");
        assert_eq!(resolve_remote_path("/home/gabriel", "~/apps"), "/home/gabriel/apps");
        assert_eq!(resolve_remote_path("/home/gabriel", "/var/log"), "/var/log");
    }

    #[test]
    fn extracts_remote_file_name() {
        assert_eq!(remote_file_name("/var/log/app.log"), "app.log");
        assert_eq!(remote_file_name("/var/log/"), "log");
        assert_eq!(remote_file_name("file"), "file");
    }

    #[test]
    fn formats_unix_modes() {
        assert_eq!(format_mode(Some(0o755), true), "drwxr-xr-x");
        assert_eq!(format_mode(Some(0o644), false), "-rw-r--r--");
        assert_eq!(format_mode(Some(0o600), false), "-rw-------");
        assert_eq!(format_mode(Some(0o100755), false), "-rwxr-xr-x");
        assert_eq!(format_mode(None, false), "—");
    }

    #[test]
    fn validates_entry_names() {
        assert_eq!(validate_entry_name("  logs ").unwrap(), "logs");
        assert!(validate_entry_name("").is_err());
        assert!(validate_entry_name("..").is_err());
        assert!(validate_entry_name("a/b").is_err());
        assert!(validate_entry_name("a\\b").is_err());
    }

    #[test]
    fn finds_remote_parents() {
        assert_eq!(remote_parent("/home/a/b"), "/home/a");
        assert_eq!(remote_parent("/home"), "/");
        assert_eq!(remote_parent("/home/a/"), "/home");
        assert_eq!(remote_parent("file"), ".");
    }

    #[test]
    fn picks_unique_copy_names() {
        let existing = vec!["a.txt".to_string(), "a (cópia).txt".to_string(), "docs".to_string()];
        assert_eq!(unique_copy_name("b.txt", &existing), "b.txt");
        assert_eq!(unique_copy_name("a.txt", &existing), "a (cópia 2).txt");
        assert_eq!(unique_copy_name("docs", &existing), "docs (cópia)");
        assert_eq!(unique_copy_name(".env", &[".env".to_string()]), ".env (cópia)");
    }

    #[test]
    fn quotes_shell_arguments() {
        assert_eq!(shell_quote("a b"), "'a b'");
        assert_eq!(shell_quote("it's"), "'it'\\''s'");
    }
}
