import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { normalizeServer } from "./server";
import { browserDemoRequest, DemoRequestError, isBrowserDemo } from "./demo";
import { browserSessionId, forgetBrowserSession, restoreBrowserSession } from "./BrowserSession";
export type User = {
  id: number;
  name: string;
  phone: string;
  role: "elder" | "caregiver";
  sex?: "male" | "female" | null;
};
export type CareChange = {
  id: number;
  action: "medication_saved" | "medication_deactivated" | "appointment_saved" |
    "appointment_cancelled" | "contact_saved" | "contact_deleted";
  actor_name: string;
  created_at: string;
  details: {
    label: string;
    created?: boolean;
    dosage?: { before: string; after: string };
    primary?: boolean;
  } | null;
};
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const buildAddress = process.env.EXPO_PUBLIC_API_URL || "";
export const androidWebPackage = buildAddress === "cuidali-android-same-origin" && Platform.OS === "web";
let base = (Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : buildAddress).replace(/\/$/, "");
export function getServer() { return base; }
export async function restoreServer() {
  if (Platform.OS !== "web") {
    const stored = await SecureStore.getItemAsync("cuidali.server");
    if (stored) base = normalizeServer(stored);
  }
  return base;
}
export async function checkServer(value: string) {
  const address = normalizeServer(value);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${address}/health`, { signal: controller.signal });
    const result = await response.json();
    if (!response.ok || result.status !== "ok") throw new Error();
    return address;
  } catch {
    throw new Error("Servidor indisponível. Confira sua conexão e tente novamente.");
  } finally { clearTimeout(timer); }
}
export async function saveServer(value: string) {
  const address = normalizeServer(value);
  // A sessão de um servidor nunca deve ser enviada a outro.
  await saveToken(null);
  if (Platform.OS !== "web") await SecureStore.setItemAsync("cuidali.server", address);
  base = address;
}
let token: string | null = null;
let usingCookie = false;
let sessionRevision = 0;
const isBrowser = () => Platform.OS === "web" && typeof window !== "undefined" && !window.CuidaliNative;
let storageQueue: Promise<void> = Promise.resolve();
const deniedListeners = new Set<(path: string, status: number) => void>();
export function onAccessDenied(
  listener: (path: string, status: number) => void,
) {
  deniedListeners.add(listener);
  return () => {
    deniedListeners.delete(listener);
  };
}
let onExpired: () => void = () => {};
export function setExpiredHandler(handler: () => void) {
  onExpired = handler;
}
export async function restoreToken() {
  if (Platform.OS === "web" && isBrowserDemo()) return "demo";
  if (isBrowser()) {
    usingCookie = await restoreBrowserSession();
    return usingCookie ? "cookie" : null;
  }
  token =
    Platform.OS === "web"
      ? (window.CuidaliNative?.restoreSession() || null)
      : await SecureStore.getItemAsync("cuidali.session");
  return token;
}
export async function saveToken(value: string | null | undefined) {
  sessionRevision++;
  if (isBrowser()) {
    usingCookie = value !== null;
    if (!usingCookie) forgetBrowserSession();
    return;
  }
  token = value ?? null;
  usingCookie = false;
  if (Platform.OS === "web" && typeof window !== "undefined" && window.CuidaliNative) window.CuidaliNative.configureSession(value || "");
  if (Platform.OS !== "web") {
    storageQueue = storageQueue
      .catch(() => {})
      .then(() =>
        value
          ? SecureStore.setItemAsync("cuidali.session", value)
          : SecureStore.deleteItemAsync("cuidali.session"),
      );
    await storageQueue;
  }
}
export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (Platform.OS === "web" && isBrowserDemo()) {
    try {
      return browserDemoRequest(path,method,body) as T;
    } catch (error) {
      if (error instanceof DemoRequestError) throw new ApiError(error.status,error.message);
      throw error;
    }
  }
  if (!base)
    throw new Error(
      "Não foi possível conectar ao Cuidali. Tente novamente em instantes.",
    );
  const requestToken = /^\/auth\/(login|register)$/.test(path) ? null : token;
  const openingSession = path === "/auth/login";
  const cookieRequest = usingCookie && !openingSession;
  const requestRevision = sessionRevision;
  const sessionId = isBrowser() && (openingSession || cookieRequest) ? await browserSessionId() : null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${base}${path}`, {
      method,
      signal: controller.signal,
      ...(isBrowser() && !sessionId ? { credentials: "omit" as const } : {}),
      headers: {
        "Content-Type": "application/json",
        ...(sessionId ? { "X-Cuidali-Session": sessionId } : {}),
        ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (
      !response.ok &&
      !isBrowserDemo() &&
      (requestToken || cookieRequest) &&
      sessionRevision === requestRevision &&
      token === requestToken &&
      [401, 403, 404].includes(response.status)
    ) {
      deniedListeners.forEach((listener) => listener(path, response.status));
      if (response.status === 401) {
        const clearing = saveToken(null);
        onExpired();
        await clearing.catch(() => {});
      }
    }
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error(
        "A API retornou uma resposta inválida. Verifique a conexão.",
      );
    }
    if (!response.ok) {
      throw new ApiError(
        response.status,
        result.error || "Não foi possível concluir.",
      );
    }
    return result;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (
      error instanceof Error &&
      /Configure|resposta inválida/.test(error.message)
    )
      throw error;
    throw new Error(
      "Não foi possível conectar à API. Verifique sua conexão e tente novamente.",
    );
  } finally {
    clearTimeout(timer);
  }
}
