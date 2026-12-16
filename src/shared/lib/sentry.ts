/**
 * 7.7 — Error tracking for the web app (Sentry). Off unless VITE_SENTRY_DSN is
 * set at build time; the SDK is then loaded as its own chunk after startup,
 * so a build without a DSN ships none of it.
 *
 * Screens here show patient and billing data, so events carry only the error,
 * its stack, the page path (ids kept, query string, hash and share tokens
 * removed) and internal ids (user, business, role). No request bodies, no
 * console breadcrumbs, no session replay, no performance tracing. 4xx API
 * errors are the server's normal answers and are not reported.
 */
import type { ErrorEvent, EventHint, Breadcrumb } from '@sentry/react';

type SentryModule = typeof import('@sentry/react');

const DSN: string = import.meta.env.VITE_SENTRY_DSN || '';

let sentry: SentryModule | null = null;
let pendingUser: SentryUser | null | undefined;

export interface SentryUser {
  id: string;
  businessId?: string;
  role?: string;
}

/** Path only, with secrets taken out: query string, hash, public share tokens. */
export function scrubUrl(url: string): string {
  let path = url.split('#')[0].split('?')[0];
  path = path.replace(/\/invoice\/s\/[^/]+/g, '/invoice/s/:token');
  return path;
}

/** HTTP status of an axios-style error, if there is one. */
function httpStatus(err: unknown): number | undefined {
  const status = (err as { response?: { status?: unknown } } | null)?.response?.status;
  return typeof status === 'number' ? status : undefined;
}

export function scrubEvent(event: ErrorEvent, hint?: EventHint): ErrorEvent | null {
  const status = httpStatus(hint?.originalException);
  if (status !== undefined && status < 500) return null;

  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.query_string;
    if (event.request.url) event.request.url = scrubUrl(event.request.url);
  }
  if (event.user) {
    delete event.user.ip_address;
    delete event.user.email;
    delete event.user.username;
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs
      .map((b) => scrubBreadcrumb(b))
      .filter((b): b is Breadcrumb => b !== null);
  }
  return event;
}

export function scrubBreadcrumb(b: Breadcrumb): Breadcrumb | null {
  if (b.category === 'console') return null;
  if (b.data) {
    const data = { ...b.data };
    for (const key of ['url', 'from', 'to']) {
      if (typeof data[key] === 'string') data[key] = scrubUrl(data[key] as string);
    }
    // Request / response bodies are never needed to place an error.
    delete data.body;
    delete data.request_body;
    delete data.response_body;
    b = { ...b, data };
  }
  // Typing breadcrumbs point at form fields (patient names, phones); drop them.
  if (b.category === 'ui.input') return null;
  return b;
}

function applyUser(mod: SentryModule, user: SentryUser | null) {
  if (!user) {
    mod.setUser(null);
    mod.setTag('businessId', undefined);
    mod.setTag('role', undefined);
    return;
  }
  mod.setUser({ id: user.id });
  mod.setTag('businessId', user.businessId);
  mod.setTag('role', user.role);
}

/** Starts Sentry if a DSN was configured. Safe to call more than once. */
export async function initSentry(): Promise<void> {
  if (!DSN || sentry) return;
  const mod = await import('@sentry/react');
  if (sentry) return;
  mod.init({
    dsn: DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    tracesSampleRate: 0,
    integrations: (defaults) =>
      defaults.filter((i) => i.name !== 'Replay' && i.name !== 'BrowserTracing'),
    beforeSend: (event, hint) => scrubEvent(event, hint),
    beforeBreadcrumb: (b) => scrubBreadcrumb(b),
  });
  sentry = mod;
  if (pendingUser !== undefined) applyUser(mod, pendingUser);
}

/** Tags later events with who was signed in (ids only), or clears it. */
export function setSentryUser(user: SentryUser | null): void {
  if (sentry) applyUser(sentry, user);
  else pendingUser = user;
}

/** Reports an error caught by a React error boundary. No-op when Sentry is off. */
export function captureBoundaryError(error: unknown, componentStack?: string | null): void {
  if (!sentry) return;
  sentry.captureException(error, {
    contexts: componentStack ? { react: { componentStack } } : undefined,
  });
}

export const isSentryConfigured = () => Boolean(DSN);
