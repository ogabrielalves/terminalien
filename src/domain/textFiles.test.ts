import { describe, expect, it } from 'vitest'
import { isEditableTextFile } from './textFiles'

describe('isEditableTextFile', () => {
  it('accepts common text and config extensions', () => {
    for (const name of ['notas.txt', 'app.log', 'app.log.1.txt', 'application.yml', 'docker-compose.yaml', 'deploy.sh', 'README.md', 'config.JSON', 'nginx.conf']) {
      expect(isEditableTextFile(name)).toBe(true)
    }
  })

  it('accepts dotfiles such as .env and .bashrc', () => {
    for (const name of ['.env', '.env.production', '.bashrc', '.gitignore']) {
      expect(isEditableTextFile(name)).toBe(true)
    }
  })

  it('accepts well known names without extension', () => {
    for (const name of ['Dockerfile', 'Makefile', 'hosts', 'fstab']) {
      expect(isEditableTextFile(name)).toBe(true)
    }
  })

  it('rejects binaries, archives and unknown files', () => {
    for (const name of ['pagamentos.jar', 'layout.pdf', 'backup.tar.gz', 'photo.png', 'dump.bin', 'noextension']) {
      expect(isEditableTextFile(name)).toBe(false)
    }
  })
})
