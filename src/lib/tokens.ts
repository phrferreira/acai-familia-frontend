const ACCESS = 'acai.access'
const REFRESH = 'acai.refresh'
const DEVICE = 'acai.device'

const safe = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* noop */ } },
  del: (k: string) => { try { localStorage.removeItem(k) } catch { /* noop */ } },
}

export const tokens = {
  access: () => safe.get(ACCESS),
  refresh: () => safe.get(REFRESH),
  /** O refresh gira a cada uso: sempre guarde o par novo inteiro. */
  save: (access: string, refresh: string) => { safe.set(ACCESS, access); safe.set(REFRESH, refresh) },
  clear: () => { safe.del(ACCESS); safe.del(REFRESH) },

  /** Token do celular pareado (aparece uma única vez no pareamento). */
  device: () => safe.get(DEVICE),
  saveDevice: (t: string) => safe.set(DEVICE, t),
  clearDevice: () => safe.del(DEVICE),
}
