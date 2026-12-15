use crate::error::{AppError, AppResult};
use crate::files::{sort_entries, unique_copy_name, validate_entry_name, DirectoryListing, FileEntry};
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

pub fn home_dir() -> AppResult<PathBuf> {
    dirs::home_dir().ok_or_else(|| AppError::message("Pasta pessoal não encontrada."))
}

pub fn expand_home(path: &str, home: &Path) -> PathBuf {
    if path == "~" {
        return home.to_path_buf();
    }
    match path.strip_prefix("~/") {
        Some(rest) => home.join(rest),
        None => PathBuf::from(path),
    }
}

#[cfg(unix)]
fn local_permissions(metadata: &std::fs::Metadata) -> String {
    use std::os::unix::fs::PermissionsExt;
    crate::files::format_mode(Some(metadata.permissions().mode()), metadata.is_dir())
}

#[cfg(not(unix))]
fn local_permissions(metadata: &std::fs::Metadata) -> String {
    if metadata.is_dir() { "Pasta" } else { "Normal" }.to_string()
}

pub fn list_dir(path: &Path) -> AppResult<DirectoryListing> {
    let resolved = std::fs::canonicalize(path)?;
    let mut entries = Vec::new();
    for item in std::fs::read_dir(&resolved)? {
        let item = item?;
        let Ok(metadata) = std::fs::metadata(item.path()) else {
            continue;
        };
        let modified = metadata
            .modified()
            .ok()
            .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
            .map(|duration| duration.as_secs() as i64);
        entries.push(FileEntry::new(
            item.file_name().to_string_lossy().into_owned(),
            item.path().to_string_lossy().into_owned(),
            metadata.is_dir(),
            if metadata.is_dir() { 0 } else { metadata.len() },
            modified,
            local_permissions(&metadata),
        ));
    }
    sort_entries(&mut entries);
    Ok(DirectoryListing { path: resolved.to_string_lossy().into_owned(), entries })
}

pub fn rename_entry(path: &Path, new_name: &str) -> AppResult<()> {
    let name = validate_entry_name(new_name)?;
    let parent = path.parent().ok_or_else(|| AppError::message("Caminho inválido."))?;
    let target = parent.join(name);
    if target.exists() {
        return Err(AppError::message("Já existe um item com esse nome."));
    }
    std::fs::rename(path, target)?;
    Ok(())
}

pub fn delete_entry(path: &Path, is_dir: bool) -> AppResult<()> {
    if is_dir {
        std::fs::remove_dir_all(path)?;
    } else {
        std::fs::remove_file(path)?;
    }
    Ok(())
}

pub fn copy_entry(source: &Path, destination_dir: &Path) -> AppResult<()> {
    let name = source
        .file_name()
        .ok_or_else(|| AppError::message("Caminho inválido."))?
        .to_string_lossy()
        .into_owned();
    let existing: Vec<String> = std::fs::read_dir(destination_dir)?
        .filter_map(|item| item.ok())
        .map(|item| item.file_name().to_string_lossy().into_owned())
        .collect();
    let target = destination_dir.join(unique_copy_name(&name, &existing));
    if source.is_dir() {
        if target.starts_with(source) {
            return Err(AppError::message("Não é possível copiar uma pasta para dentro dela mesma."));
        }
        copy_dir_recursive(source, &target)
    } else {
        std::fs::copy(source, target)?;
        Ok(())
    }
}

fn copy_dir_recursive(source: &Path, target: &Path) -> AppResult<()> {
    std::fs::create_dir(target)?;
    for item in std::fs::read_dir(source)? {
        let item = item?;
        let destination = target.join(item.file_name());
        if item.path().is_dir() {
            copy_dir_recursive(&item.path(), &destination)?;
        } else {
            std::fs::copy(item.path(), destination)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn expands_tilde_prefixes() {
        let home = Path::new("/home/gabriel");
        assert_eq!(expand_home("~", home), PathBuf::from("/home/gabriel"));
        assert_eq!(expand_home("~/.ssh/id_ed25519", home), PathBuf::from("/home/gabriel/.ssh/id_ed25519"));
        assert_eq!(expand_home("/etc/hosts", home), PathBuf::from("/etc/hosts"));
    }

    #[test]
    fn lists_directories_before_files_with_sizes() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir(dir.path().join("docs")).unwrap();
        fs::write(dir.path().join("b.txt"), "12345").unwrap();
        fs::write(dir.path().join(".env"), "x").unwrap();

        let listing = list_dir(dir.path()).unwrap();
        let names: Vec<_> = listing.entries.iter().map(|e| e.name.as_str()).collect();

        assert_eq!(names, ["docs", ".env", "b.txt"]);
        assert!(listing.entries[0].is_dir);
        assert!(listing.entries[1].is_hidden);
        assert_eq!(listing.entries[2].size, 5);
        assert_eq!(listing.entries[0].permissions.len(), 10);
        assert!(listing.entries[0].permissions.starts_with('d'));
        assert!(listing.entries[2].modified.is_some());
    }

    #[test]
    fn fails_for_missing_directory() {
        assert!(list_dir(Path::new("/definitely/not/here")).is_err());
    }

    #[test]
    fn renames_entries_and_refuses_existing_names() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("a.txt"), "1").unwrap();
        fs::write(dir.path().join("b.txt"), "2").unwrap();

        rename_entry(&dir.path().join("a.txt"), "c.txt").unwrap();

        assert!(dir.path().join("c.txt").exists());
        assert!(!dir.path().join("a.txt").exists());
        assert!(rename_entry(&dir.path().join("c.txt"), "b.txt").is_err());
        assert!(rename_entry(&dir.path().join("c.txt"), "x/y").is_err());
    }

    #[test]
    fn deletes_files_and_non_empty_folders() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir_all(dir.path().join("tree/inner")).unwrap();
        fs::write(dir.path().join("tree/inner/f.txt"), "x").unwrap();
        fs::write(dir.path().join("file.txt"), "x").unwrap();

        delete_entry(&dir.path().join("tree"), true).unwrap();
        delete_entry(&dir.path().join("file.txt"), false).unwrap();

        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 0);
    }

    #[test]
    fn copies_files_with_unique_names_in_the_same_folder() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("a.txt"), "data").unwrap();

        copy_entry(&dir.path().join("a.txt"), dir.path()).unwrap();

        assert_eq!(fs::read_to_string(dir.path().join("a (cópia).txt")).unwrap(), "data");
    }

    #[test]
    fn copies_folders_recursively_into_another_folder() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir_all(dir.path().join("src/inner")).unwrap();
        fs::write(dir.path().join("src/inner/f.txt"), "deep").unwrap();
        fs::create_dir(dir.path().join("dest")).unwrap();

        copy_entry(&dir.path().join("src"), &dir.path().join("dest")).unwrap();

        assert_eq!(fs::read_to_string(dir.path().join("dest/src/inner/f.txt")).unwrap(), "deep");
    }

    #[test]
    fn refuses_to_copy_a_folder_into_itself() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir(dir.path().join("src")).unwrap();
        assert!(copy_entry(&dir.path().join("src"), &dir.path().join("src")).is_err());
    }
}
