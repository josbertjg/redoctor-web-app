/*
 * The seam between the web and the error-reporting service. Callers report
 * through these functions; app/lib/observability/sentry.ts registers the
 * reporters when NEXT_PUBLIC_SENTRY_DSN is set, and without it (development,
 * tests) reports go nowhere.
 *
 * In the browser, Sentry downloads asynchronously in its own chunk
 * (instrumentation-client.ts). While that chunk is on the wire,
 * `enableEarlyReportBuffer()` holds early person/error signals in a small
 * bounded buffer and flushes them as soon as `initSentry` registers its
 * handlers.
 *
 * A report carries the method, the route template, the status and the code.
 * Never a body, a token or a real path (AGENTS.md §5, §11).
 *
 * The reporters live on globalThis: instrumentation.ts and the app's code can
 * be separate bundles in one process, and must see the same registration.
 */

export type ApiErrorReport = {
  method: string;
  path: string;
  status: number | undefined;
  code: string | undefined;
  kind: string;
};

/** The signed-in person as the reports may know them: id and role, nothing else. */
export type ReportedPerson = { id: string; role: string };

const MAX_EARLY_REPORTS = 16;

type Reporters = {
  apiError?: ((report: ApiErrorReport) => void) | undefined;
  error?: ((error: unknown) => void) | undefined;
  person?: ((person: ReportedPerson | null) => void) | undefined;
  buffering?: boolean | undefined;
  pendingApiErrors?: ApiErrorReport[] | undefined;
  pendingErrors?: unknown[] | undefined;
  hasPendingPerson?: boolean | undefined;
  pendingPerson?: ReportedPerson | null | undefined;
};

const key: unique symbol = Symbol.for('redoctor.observability.reporters');
const registry = globalThis as unknown as { [key]?: Reporters | undefined };

function reporters(): Reporters {
  registry[key] ??= {};
  return registry[key];
}

/** Buffers early browser reports until Sentry's async chunk finishes loading. */
export function enableEarlyReportBuffer(): void {
  reporters().buffering = true;
}

/** Stops buffering and discards queued items (e.g. if the Sentry chunk failed to load). */
export function disableEarlyReportBuffer(): void {
  const state = reporters();
  state.buffering = false;
  state.pendingApiErrors = undefined;
  state.pendingErrors = undefined;
  state.hasPendingPerson = false;
  state.pendingPerson = undefined;
}

export function setApiErrorReporter(
  next: ((report: ApiErrorReport) => void) | undefined,
): void {
  const state = reporters();
  state.apiError = next;
  if (next && state.pendingApiErrors && state.pendingApiErrors.length > 0) {
    const queued = state.pendingApiErrors;
    state.pendingApiErrors = undefined;
    for (const report of queued) next(report);
  }
}

export function setErrorReporter(
  next: ((error: unknown) => void) | undefined,
): void {
  const state = reporters();
  state.error = next;
  if (next && state.pendingErrors && state.pendingErrors.length > 0) {
    const queued = state.pendingErrors;
    state.pendingErrors = undefined;
    for (const error of queued) next(error);
  }
}

export function setPersonReporter(
  next: ((person: ReportedPerson | null) => void) | undefined,
): void {
  const state = reporters();
  state.person = next;
  if (next && state.hasPendingPerson) {
    const person = state.pendingPerson ?? null;
    state.hasPendingPerson = false;
    state.pendingPerson = undefined;
    next(person);
  }
}

/** An API failure worth a look: unknown codes and broken contracts. */
export function reportApiError(report: ApiErrorReport): void {
  const state = reporters();
  if (state.apiError) {
    state.apiError(report);
    return;
  }
  if (state.buffering) {
    state.pendingApiErrors ??= [];
    if (state.pendingApiErrors.length < MAX_EARLY_REPORTS) {
      state.pendingApiErrors.push(report);
    }
  }
}

/** Who the next reports belong to; `null` once they sign out. */
export function reportPerson(person: ReportedPerson | null): void {
  const state = reporters();
  if (state.person) {
    state.person(person);
    return;
  }
  if (state.buffering) {
    state.hasPendingPerson = true;
    state.pendingPerson = person;
  }
}

/** An error a boundary caught (error.tsx, global-error.tsx). */
export function reportError(error: unknown): void {
  const state = reporters();
  if (state.error) {
    state.error(error);
    return;
  }
  if (state.buffering) {
    state.pendingErrors ??= [];
    if (state.pendingErrors.length < MAX_EARLY_REPORTS) {
      state.pendingErrors.push(error);
    }
  }
}
