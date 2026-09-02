import type { DecisionInput } from "./types";

// A shared link reproduces the same starting universe: the decision + seed are
// enough because generation is fully deterministic from them.
interface ShareState {
  text: string;
  when: string;
  importance: number;
  seed: number;
  locale: "en" | "tr";
}

export function encodeShare(state: ShareState): string {
  const json = JSON.stringify([state.text, state.when, state.importance, state.seed, state.locale]);
  return b64urlEncode(json);
}

export function decodeShare(hash: string): ShareState | null {
  try {
    const json = b64urlDecode(hash);
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return null;
    return {
      text: String(arr[0] ?? ""),
      when: String(arr[1] ?? "today"),
      importance: Number(arr[2] ?? 3),
      seed: Number(arr[3] ?? 0),
      locale: arr[4] === "tr" ? "tr" : "en",
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(input: DecisionInput, seed: number, locale: "en" | "tr" = "en"): string {
  const code = encodeShare({ text: input.text, when: input.when, importance: input.importance, seed, locale });
  const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  return `${base}#s=${code}`;
}

export function readShareFromUrl(): ShareState | null {
  if (typeof window === "undefined") return null;
  const m = window.location.hash.match(/s=([^&]+)/);
  if (!m) return null;
  return decodeShare(m[1]);
}

function b64urlEncode(str: string): string {
  const utf8 = new TextEncoder().encode(str);
  let bin = "";
  utf8.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str: string): string {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
