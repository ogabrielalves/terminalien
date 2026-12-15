# Terminalien

Cliente SSH para desktop com terminal em abas, navegador de arquivos via SFTP, servidores salvos e regras de destaque no terminal. Inspirado no MobaXterm, feito com Tauri 2, Rust e React.

## Recursos

- Terminal SSH em abas, com cores, redimensionamento automático e menu de botão direito para copiar e colar.
- Autenticação por senha, chave privada (com frase secreta opcional) ou agente SSH.
- Verificação de host key no primeiro uso, gravada em `~/.ssh/known_hosts`. Chaves alteradas são recusadas.
- Senhas e frases secretas guardadas no chaveiro do sistema, nunca em arquivo.
- Lista de servidores por grupo, com status online e latência.
- Painel de arquivos ao lado do terminal e modo de dois painéis (Meu PC e servidor), com envio e download.
- Navegação com voltar, subir, caminho editável à mão, ordenação por coluna e permissões dos itens.
- Botão direito em arquivos e pastas: renomear, excluir, copiar nome, copiar diretório, copiar e colar.
- Editor de texto em janela para arquivos como `.txt`, `.log` e `.env` (duplo clique), com localizar, filtro de linhas, marcações coloridas e salvar com `Ctrl+S`.
- Editar e excluir servidores pelo menu de cada cartão, com confirmação por nome e opção de desfazer.
- Regras de destaque no terminal (erros, avisos, comandos perigosos, IPs, caminhos) com cor, fundo e animação.
- Atalhos: `Ctrl+B` servidores, `Ctrl+J` arquivos, `Ctrl+Shift+F` modo foco.

## Requisitos mínimos

### Para usar o executável

| Sistema | Requisito |
| --- | --- |
| Linux | Distribuição com WebKitGTK 4.1 (Ubuntu 22.04 ou superior, Debian 12 ou superior, Fedora 38 ou superior) e um serviço de chaveiro compatível com Secret Service (GNOME Keyring ou KWallet) |
| Windows | Windows 10 ou superior com WebView2 (já vem no Windows 11) |
| macOS | macOS 10.15 ou superior |

Hardware sugerido: 4 GB de RAM e 300 MB livres em disco.

### Para compilar o projeto

| Ferramenta | Versão |
| --- | --- |
| Node.js | 22 ou superior (Vite 8 exige 20.19 ou superior) |
| npm | 10 ou superior |
| Rust | toolchain estável recente, testado com 1.99 |
| Git | qualquer versão atual |

Também são necessárias as dependências nativas de cada sistema, listadas abaixo. Reserve cerca de 5 GB de disco e 4 GB de RAM livres para a primeira compilação, que é demorada.

#### Linux (Debian e Ubuntu)

```bash
sudo apt update
sudo apt install -y build-essential curl wget file pkg-config \
  libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev \
  libjavascriptcoregtk-4.1-dev libappindicator3-dev librsvg2-dev \
  libdbus-1-dev libssl-dev patchelf
```

Em outras distribuições, instale os pacotes equivalentes. A lista oficial está em https://tauri.app/start/prerequisites/.

#### Windows

1. Instale o Microsoft C++ Build Tools, marcando a carga "Desenvolvimento para desktop com C++".
2. Garanta que o WebView2 esteja instalado (já vem no Windows 11).

#### macOS

```bash
xcode-select --install
```

#### Node.js e Rust

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Para o Node.js, use o instalador de https://nodejs.org ou um gerenciador de versões como `nvm`.

## Clonar

```bash
git clone https://github.com/ogabrielalves/terminalien.git
cd terminalien
```

## Instalar dependências

```bash
npm install
```

As dependências do Rust são baixadas automaticamente na primeira execução.

## Rodar em desenvolvimento

```bash
npm run tauri dev
```

Esse comando sobe o Vite em `http://localhost:1420`, compila o backend em Rust e abre a janela do aplicativo. Alterações no frontend recarregam sozinhas. Alterações no Rust recompilam e reabrem a janela.

Para ver só a interface no navegador, sem o backend, use `npm run dev`. Nesse modo as chamadas ao Rust não funcionam.

## Testes

```bash
npm test
npm run typecheck
cargo test --manifest-path src-tauri/Cargo.toml
```

- `npm test` roda os testes do frontend com Vitest.
- `npm run typecheck` verifica os tipos do TypeScript.
- `cargo test` roda os testes do backend.

## Gerar o executável

```bash
npm run tauri build
```

O comando compila o frontend, compila o Rust em modo release e gera os instaladores do sistema em que você está rodando. Não é possível gerar o instalador do Windows a partir do Linux, por exemplo. Para isso, use o fluxo de release descrito abaixo.

Os arquivos ficam em `src-tauri/target/release/bundle/`:

| Sistema | Saída |
| --- | --- |
| Linux | `deb/*.deb`, `rpm/*.rpm` e `appimage/*.AppImage` |
| Windows | `msi/*.msi` e `nsis/*.exe` |
| macOS | `dmg/*.dmg` e `macos/Terminalien.app` |

O binário solto fica em `src-tauri/target/release/terminalien`.

Para gerar apenas um formato, por exemplo o AppImage:

```bash
npm run tauri build -- --bundles appimage
```

Se o computador tiver pouca memória, limite os processos de compilação:

```bash
CARGO_BUILD_JOBS=2 npm run tauri build
```

## Publicar uma release no GitHub

O workflow `.github/workflows/release.yml` roda os testes e gera os instaladores de Linux, Windows e macOS (Apple Silicon e Intel). Para disparar:

```bash
git tag v0.1.0
git push origin v0.1.0
```

A release é criada como rascunho. Revise os arquivos em Releases e publique. Antes de criar uma tag nova, atualize a versão em `package.json` e `src-tauri/tauri.conf.json`.

Os instaladores não são assinados. Windows e macOS vão exibir um aviso de aplicativo de origem desconhecida na primeira abertura.

## Estrutura do projeto

```
src/                  Frontend React e TypeScript
  api/                Única camada que fala com o Rust
  components/         Atomic Design: atoms, molecules, organisms, templates, pages
  domain/             Funções puras (formatação, caminhos, ordenação, destaques)
  hooks/              Hooks de diretório, atalhos e ações de arquivos
  store/              Estado global com zustand
  styles/             Tokens de design e estilos globais
src-tauri/            Backend em Rust
  src/ssh.rs          Conexão SSH, autenticação e verificação de host key
  src/sftp.rs         Listagem, transferência, renomear e excluir via SFTP
  src/local_fs.rs     Operações no computador local
  src/servers.rs      Servidores salvos
  src/secrets.rs      Chaveiro do sistema
  src/commands.rs     Comandos expostos ao frontend
```

As regras de código do projeto estão em `CLAUDE.md`.

## Onde ficam os dados

- Servidores: arquivo `servers.json` na pasta de configuração do aplicativo.
- Senhas e frases secretas: chaveiro do sistema, no serviço `terminalien`.
- Regras de destaque: armazenamento local da interface.
- Hosts conhecidos: `~/.ssh/known_hosts`.

## Limitações conhecidas

- Envio e download funcionam com arquivos. Pastas ainda não são transferidas.
- O editor abre arquivos de texto UTF-8 de até 1 MB.
- O negrito das regras de destaque aparece só na pré-visualização, não no terminal.
- Copiar e colar entre itens do servidor usa `cp -R` por SSH e precisa de shell no servidor.
- A tela de chaves SSH ainda não existe.

## Solução de problemas

- **Erro de `webkit2gtk` ou `libsoup` ao compilar no Linux:** instale os pacotes da seção de requisitos.
- **Erro de `dbus` ao compilar no Linux:** instale `libdbus-1-dev`.
- **Porta 1420 em uso:** feche o outro processo do Vite. A porta é fixa.
- **Falha ao salvar a senha:** verifique se há um serviço de chaveiro ativo (GNOME Keyring ou KWallet).
- **Colar não funciona no terminal:** use `Ctrl+Shift+V`. O sistema pode bloquear a leitura da área de transferência.
