// The Host filesystem (`dsh-fs-local`) resolves every path with Windows
// semantics. A Linux path that reaches it from a WSL tool
// (`/home/yesus/...`) is therefore rewritten to `\home\yesus\...`, the file is
// never found, and the UI reports `File not found: \home\yesus\...`.
//
// The working directory of a WSL workspace is a UNC share
// (`\\wsl.localhost\Debian\home\...`), so the distribution is known from it:
// map a Linux path back onto that share and the Host opens the file again.
const PATCH = Symbol.for('dsh-wsl/fs-host')

const UNC_PREFIX = /^(\\\\[?]?(?:wsl\.localhost|wsl\$)\\[^\\]+)(?=\\|$)/i

/** The `\\wsl.localhost\Distro` prefix of a UNC path, if any. */
export function wslUncPrefix(value) {
  const match = UNC_PREFIX.exec(String(value ?? ''))
  return match ? match[1] : undefined
}

/**
 * The UNC host path of a Linux path that lives in the same distribution as
 * `cwd`.
 *
 * @returns the host path, or `undefined` when the path is not Linux-like or
 * the working directory is not inside a distribution.
 */
export function hostPathForLinux(linuxPath, cwd) {
  const raw = String(linuxPath ?? '')
  if (!raw.startsWith('/')) return undefined
  const prefix = wslUncPrefix(cwd)
  if (prefix === undefined) return undefined
  const rest = raw.replace(/^\/+/, '').replace(/\//g, '\\')
  return rest === '' ? prefix : `${prefix}\\${rest}`
}

function unwrap(value) {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) return value
  try { return value[Symbol.for('cordis.original')] ?? value } catch { return value }
}

/**
 * Patch the Host filesystem so Linux paths inside a WSL workspace resolve on
 * the distribution's UNC share. Windows workspaces keep their behaviour: the
 * mapping only happens for a posix-absolute path under a WSL working
 * directory.
 *
 * @returns `{ installed, dispose }`; `installed` is a live getter.
 */
export function installWslHostFs(ctx) {
  const disposers = []
  let installed = false

  const install = (service) => {
    if (installed) return true
    const raw = unwrap(service)
    if (!raw || typeof raw.resolve !== 'function') return false
    // The WSL filesystem of the preset is already Linux-native.
    if (raw.impl !== undefined) return false
    if (raw[PATCH]) { installed = true; return true }

    const originalResolve = raw.resolve
    const originalLstat = typeof raw.lstat === 'function' ? raw.lstat : undefined
    const resolveDescriptor = Object.getOwnPropertyDescriptor(raw, 'resolve')
    const lstatDescriptor = Object.getOwnPropertyDescriptor(raw, 'lstat')

    const resolve = async function resolvePatched(path, opts) {
      const mapped = hostPathForLinux(path, opts?.cwd) ?? path
      return originalResolve.call(raw, mapped, opts)
    }
    const lstat = async function lstatPatched(path, opts, signal) {
      const mapped = hostPathForLinux(path, opts?.cwd) ?? path
      return originalLstat.call(raw, mapped, opts, signal)
    }

    try {
      Object.defineProperty(raw, 'resolve', { configurable: true, enumerable: false, writable: true, value: resolve })
      if (originalLstat) Object.defineProperty(raw, 'lstat', { configurable: true, enumerable: false, writable: true, value: lstat })
    } catch {
      return false
    }
    const dispose = () => {
      try { if (resolveDescriptor) Object.defineProperty(raw, 'resolve', resolveDescriptor) } catch {}
      try { if (lstatDescriptor) Object.defineProperty(raw, 'lstat', lstatDescriptor) } catch {}
      try { delete raw[PATCH] } catch {}
    }
    Object.defineProperty(raw, PATCH, { configurable: true, enumerable: false, writable: true, value: dispose })
    disposers.push(dispose)
    installed = true
    return true
  }

  let current
  try { current = ctx.get('fs') } catch { current = undefined }
  if (current) install(current)
  else ctx.on('internal/service', (name, value) => { if (name === 'fs') install(value) })

  return {
    get installed() { return installed },
    dispose() {
      for (const dispose of disposers.splice(0)) dispose()
      installed = false
    },
  }
}