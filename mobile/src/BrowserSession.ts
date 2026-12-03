const sessionKey = "cuidali.browser-session";
const notificationOwnerKey = "cuidali.web-notification-owner";
const scopePattern = /^[a-f0-9]{32}$/;
let scope: string | null = null;
let releaseScope: (() => void) | undefined;

async function reserveScope(value: string): Promise<boolean> {
  if (!navigator.locks) return true;
  return new Promise<boolean>((resolve) => {
    navigator.locks.request(`cuidali-session-${value}`, { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(false);
        return;
      }
      return new Promise<void>((release) => {
        releaseScope = release;
        resolve(true);
      });
    }).catch(() => resolve(true));
  });
}

export async function restoreBrowserSession(): Promise<boolean> {
  let saved: string | null = null;
  try { saved = window.sessionStorage.getItem(sessionKey); } catch { /* Storage may be blocked. */ }
  if (!saved || !scopePattern.test(saved)) return false;
  if (!(await reserveScope(saved))) {
    try { window.sessionStorage.removeItem(sessionKey); } catch { /* Storage may be blocked. */ }
    return false;
  }
  scope = saved;
  return true;
}

export async function browserSessionId(): Promise<string> {
  if (scope) return scope;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  scope = id;
  try { window.sessionStorage.setItem(sessionKey, id); } catch { /* Keep it in memory. */ }
  await reserveScope(id);
  return id;
}

export function forgetBrowserSession() {
  scope = null;
  releaseScope?.();
  releaseScope = undefined;
  try { window.sessionStorage.removeItem(sessionKey); } catch { /* Storage may be blocked. */ }
}

export function ownsBrowserNotifications(): boolean {
  try { return !!scope && window.localStorage.getItem(notificationOwnerKey) === scope; }
  catch { return false; }
}

export async function claimBrowserNotifications(register: () => Promise<unknown>) {
  const owner = scope;
  if (!owner) throw new Error("Entre na sua conta para ativar os avisos.");
  try { void window.localStorage.getItem(notificationOwnerKey); }
  catch { throw new Error("Permita o armazenamento do navegador para ativar os avisos."); }
  await register();
  if (scope === owner) window.localStorage.setItem(notificationOwnerKey, owner);
}

export function releaseBrowserNotifications() {
  if (ownsBrowserNotifications()) {
    try { window.localStorage.removeItem(notificationOwnerKey); } catch { /* Storage may be blocked. */ }
  }
}
