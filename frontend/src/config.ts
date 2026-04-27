/**
 * Single source of truth for runtime endpoints.
 * In dev, Vite proxies /api and /ws to the backend (see vite.config.ts).
 * In production, set VITE_API_URL to the absolute backend URL.
 */

const fromEnv = (import.meta.env.VITE_API_URL ?? '').trim();
export const API_BASE_URL = fromEnv || ''; // empty string means same-origin / vite proxy
export const WS_PATH = '/ws';
