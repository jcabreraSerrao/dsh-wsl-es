// Keep the diff card's paths usable.
//
// The Host recorder resolves the paths a WSL tool reports (`/home/yesus/...`)
// with Windows semantics, so they arrive here as `\home\yesus\...` — a path
// that opens nowhere, and that the Web client joins onto the working
// directory a second time. The `display` field is a label, but `path` is what
// the client opens the file through, so both are translated here: labels stay
// Linux and the openable path becomes the UNC share of the distribution.
import { isWslPreset, linuxPathFromUnc } from './preset-default.mjs'
import { hostPathForLinux, wslUncPrefix } from './fs-host.mjs'

export const WSL_PRESET = 'wsl'
const PATCH = Symbol.for('dsh-wsl/changes-paths')

/** `/home/...` for an absolute WSL UNC display path; otherwise the input. */
export function mapDisplayPath(value) {
  const raw = String(value ?? '')
  const linux = linuxPathFromUnc(raw)
  if (linux !== undefined && linux !== null) return linux
  // `\home\yesus\...`: a Linux path that the Host rewrote with Windows
  // separators and lost its leading slash.
  if (/^\\(?!\\)/.test(raw)) return `/${raw.replace(/\\/g, '/').replace(/^\/+/, '')}`
  return value
}

/**
 * The path the client opens the file through: a UNC path of the
 * distribution when the working directory lives in one, otherwise the input.
 */
export function mapOpenPath(value, cwd) {
  const raw = String(value ?? '')
  if (raw === '') return value
  if (wslUncPrefix(raw) !== undefined) return raw
  const linux = mapDisplayPath(raw)
  const typed = String(linux ?? '')
  if (!typed.startsWith('/')) return value
  return hostPathForLinux(typed, cwd) ?? typed
}

function unwrap(value) {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) return value
  try { return value[Symbol.for('cordis.original')] ?? value } catch { return value }
}

/**
 * Install the path translation on the Host `workspaceChanges` service.
 * Only summaries/diffs owned by a WSL-preset Session are touched.
 *
 * @returns `{ installed, dispose }`; `installed` is a live getter.
 */
export function installWorkspaceChangesPaths(ctx) {
  const disposers = []
  let installed = false

  const sessionOf = (sessionId) => {
    try {
      const agent = ctx.get('agents')?.get?.(sessionId)
      return agent?.session
    } catch {
      return undefined
    }
  }

  const presetOfSession = (sessionId) => {
    try {
      return ctx.get('agentPresets')?.presetForSession?.(sessionOf(sessionId))
    } catch {
      return undefined
    }
  }

  const cwdOfSession = (sessionId) => {
    try {
      return sessionOf(sessionId)?.header?.cwd
    } catch {
      return undefined
    }
  }

  const install = (service) => {
    if (installed) return true
    const raw = unwrap(service)
    if (!raw || typeof raw.summary !== 'function' || typeof raw.diff !== 'function') return false
    if (raw[PATCH]) { installed = true; return true }

    const originalSummary = raw.summary
    const originalDiff = raw.diff
    const summaryDescriptor = Object.getOwnPropertyDescriptor(raw, 'summary')
    const diffDescriptor = Object.getOwnPropertyDescriptor(raw, 'diff')
    const summary = function summaryPatched(sessionId, seq) {
      const value = originalSummary.call(raw, sessionId, seq)
      if (!value || !isWslPreset(presetOfSession(sessionId)) || !Array.isArray(value.files)) return value
      const cwd = cwdOfSession(sessionId)
      return {
        ...value,
        files: value.files.map((file) => ({
          ...file,
          display: mapDisplayPath(file.display),
          path: mapOpenPath(file.path, cwd),
        })),
      }
    }
    const diff = async function diffPatched(sessionId, seq, index, signal) {
      const value = await originalDiff.call(raw, sessionId, seq, index, signal)
      if (!value || !isWslPreset(presetOfSession(sessionId))) return value
      const cwd = cwdOfSession(sessionId)
      return { ...value, display: mapDisplayPath(value.display), path: mapOpenPath(value.path, cwd) }
    }

    try {
      Object.defineProperty(raw, 'summary', { configurable: true, enumerable: false, writable: true, value: summary })
      Object.defineProperty(raw, 'diff', { configurable: true, enumerable: false, writable: true, value: diff })
    } catch {
      return false
    }
    const dispose = () => {
      try { if (summaryDescriptor) Object.defineProperty(raw, 'summary', summaryDescriptor) } catch {}
      try { if (diffDescriptor) Object.defineProperty(raw, 'diff', diffDescriptor) } catch {}
      try { delete raw[PATCH] } catch {}
    }
    Object.defineProperty(raw, PATCH, { configurable: true, enumerable: false, writable: true, value: dispose })
    disposers.push(dispose)
    installed = true
    return true
  }

  const current = ctx.get('workspaceChanges')
  if (current) install(current)
  else ctx.on('internal/service', (name, value) => { if (name === 'workspaceChanges') install(value) })

  return {
    get installed() { return installed },
    dispose() {
      for (const dispose of disposers.splice(0)) dispose()
      installed = false
    },
  }
}