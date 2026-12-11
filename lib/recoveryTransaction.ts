import {
  RECOVERY_EXCHANGE_ERROR,
  RECOVERY_LINK_ERROR,
  RECOVERY_SESSION_ERROR,
  grantMatchesSession,
  isProvenRecoveryExchange,
} from "./authRecovery";
import type { RecoveryGrant, RecoveryLink } from "./authRecovery";

export type RecoveryState = "checking" | "ready" | "invalid" | "complete";

export type RecoverySessionLike =
  | {
      access_token?: string | null;
      user?: { id?: string | null } | null;
    }
  | null
  | undefined;

export type RecoveryExchangeResult =
  | { ok: true; redirectType: string | null; userId: string; accessToken: string }
  | { ok: false };

export type RecoveryTicket = { generation: number; barrier: number };

export type RecoveryUpdateResult = { ok: boolean; message: string };

export type RecoveryControllerDeps = {
  exchange: (code: string) => Promise<RecoveryExchangeResult>;
  awaitImplicit: (
    link: Extract<RecoveryLink, { kind: "implicit" }>,
    isLive: () => boolean
  ) => Promise<RecoveryGrant | null>;
  getSession: () => Promise<{ session: RecoverySessionLike; error: unknown }>;
  updatePassword: (password: string) => Promise<{ error: { message: string } | null }>;
  discardExchangeCache?: () => void;
  now?: () => number;
};

export const RECOVERY_DUPLICATE_SUBMIT_ERROR =
  "A password update is already in progress. Please wait for it to finish.";

export class ExchangeCache {
  private entries = new Map<string, Promise<RecoveryExchangeResult>>();

  constructor(
    private readonly exchange: (code: string) => Promise<RecoveryExchangeResult>,
    private readonly limit: number = 4
  ) {}

  get(code: string): Promise<RecoveryExchangeResult> {
    const existing = this.entries.get(code);
    if (existing) return existing;

    if (this.entries.size >= this.limit) {
      const oldest = this.entries.keys().next().value;
      if (oldest) this.entries.delete(oldest);
    }

    const pending = Promise.resolve()
      .then(() => this.exchange(code))
      .catch((): RecoveryExchangeResult => ({ ok: false }));
    this.entries.set(code, pending);
    // Share only an in-flight exchange. A resolved recovery result must never
    // become a reusable grant on a later mount or extend the recovery TTL.
    void pending.then(() => {
      if (this.entries.get(code) === pending) this.entries.delete(code);
    });
    return pending;
  }

  clear(): void {
    this.entries.clear();
  }
}

export class RecoveryController {
  private generation = 0;
  private barrier = 0;
  private grant: RecoveryGrant | null = null;
  private ticket: RecoveryTicket | null = null;
  private state: RecoveryState = "checking";
  private error = "";
  private submitting = false;
  private listeners = new Set<() => void>();

  constructor(private readonly deps: RecoveryControllerDeps) {}

  private now(): number {
    return this.deps.now ? this.deps.now() : Date.now();
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  private settle(next: RecoveryState, message: string): void {
    this.state = next;
    this.error = message;
    this.emit();
  }

  private live(ticket: RecoveryTicket | null): boolean {
    return (
      !!ticket &&
      ticket.generation === this.generation &&
      ticket.barrier === this.barrier
    );
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): RecoveryState {
    return this.state;
  }

  getError(): string {
    return this.error;
  }

  invalidate(message: string): void {
    this.generation += 1;
    this.barrier += 1;
    this.grant = null;
    this.ticket = null;
    if (this.deps.discardExchangeCache) this.deps.discardExchangeCache();
    this.settle("invalid", message);
  }

  cancel(): void {
    this.generation += 1;
    this.barrier += 1;
    this.grant = null;
    this.ticket = null;
  }

  start(link: RecoveryLink): Promise<void> {
    this.generation += 1;
    const ticket: RecoveryTicket = {
      generation: this.generation,
      barrier: this.barrier,
    };
    this.grant = null;
    this.ticket = ticket;
    this.settle("checking", "");
    return this.run(ticket, link);
  }

  private fail(ticket: RecoveryTicket, message: string): void {
    if (!this.live(ticket)) return;
    this.invalidate(message);
  }

  private async run(ticket: RecoveryTicket, link: RecoveryLink): Promise<void> {
    try {
      if (link.kind === "none" || link.kind === "error") {
        this.fail(ticket, RECOVERY_LINK_ERROR);
        return;
      }

      if (link.kind === "implicit") {
        const grant = await this.deps.awaitImplicit(link, () => this.live(ticket));
        if (!this.live(ticket)) return;
        if (
          !grant ||
          !grantMatchesSession(grant, {
            access_token: link.accessToken,
            user: { id: grant.userId },
          }, this.now())
        ) {
          this.fail(ticket, RECOVERY_LINK_ERROR);
          return;
        }
        await this.confirmGrant(ticket, grant, false);
        return;
      }

      const outcome = await this.deps.exchange(link.code);
      if (!this.live(ticket)) return;
      if (!outcome.ok || !isProvenRecoveryExchange(outcome.redirectType)) {
        this.fail(ticket, RECOVERY_EXCHANGE_ERROR);
        return;
      }

      await this.confirmGrant(
        ticket,
        {
          userId: outcome.userId,
          accessToken: outcome.accessToken,
          createdAt: this.now(),
        },
        true
      );
    } catch {
      this.fail(ticket, RECOVERY_LINK_ERROR);
    }
  }

  private async confirmGrant(
    ticket: RecoveryTicket,
    grant: RecoveryGrant,
    verifyLiveSession: boolean
  ): Promise<void> {
    if (!this.live(ticket)) return;
    if (!grant.userId || !grant.accessToken) {
      this.fail(ticket, RECOVERY_EXCHANGE_ERROR);
      return;
    }

    this.grant = grant;

    if (!verifyLiveSession) {
      this.settle("ready", "");
      return;
    }

    const { session, error } = await this.deps.getSession();
    if (!this.live(ticket)) return;
    if (error || !grantMatchesSession(this.grant, session, this.now())) {
      this.fail(ticket, RECOVERY_SESSION_ERROR);
      return;
    }

    this.settle("ready", "");
  }

  handleAuthEvent(event: string, session: RecoverySessionLike): void {
    if (event === "SIGNED_OUT") {
      this.invalidate(RECOVERY_SESSION_ERROR);
      return;
    }

    const grant = this.grant;
    if (!grant) return;

    // A matching user ID alone does not prove continuity of the recovery
    // session. Fail closed on a different token, including token refresh.
    if (!grantMatchesSession(grant, session, this.now())) {
      this.invalidate(RECOVERY_SESSION_ERROR);
    }
  }

  async verifyBeforeUpdate(): Promise<boolean> {
    if (this.state !== "ready") return false;
    const ticket = this.ticket;
    if (!this.live(ticket) || !this.grant) {
      this.invalidate(RECOVERY_SESSION_ERROR);
      return false;
    }

    try {
      const { session, error } = await this.deps.getSession();
      if (!this.live(ticket)) return false;
      if (error || !this.grant || !grantMatchesSession(this.grant, session, this.now())) {
        this.invalidate(RECOVERY_SESSION_ERROR);
        return false;
      }
      return true;
    } catch {
      if (this.live(ticket)) this.invalidate(RECOVERY_SESSION_ERROR);
      return false;
    }
  }

  async updatePassword(password: string): Promise<RecoveryUpdateResult> {
    if (this.submitting) {
      return { ok: false, message: RECOVERY_DUPLICATE_SUBMIT_ERROR };
    }

    const ticket = this.ticket;
    const grant = this.grant;
    this.submitting = true;
    try {
      const verified = await this.verifyBeforeUpdate();
      if (!verified) {
        return { ok: false, message: this.error || RECOVERY_SESSION_ERROR };
      }

      if (!this.live(ticket) || this.state !== "ready" || this.grant !== grant) {
        return { ok: false, message: RECOVERY_SESSION_ERROR };
      }

      const { error } = await this.deps.updatePassword(password);
      if (!this.live(ticket)) {
        return { ok: false, message: RECOVERY_SESSION_ERROR };
      }
      if (error) {
        return { ok: false, message: error.message };
      }

      this.complete();
      return { ok: true, message: "" };
    } catch {
      if (this.live(ticket)) this.invalidate(RECOVERY_SESSION_ERROR);
      return { ok: false, message: RECOVERY_SESSION_ERROR };
    } finally {
      this.submitting = false;
    }
  }

  complete(): void {
    if (this.state === "complete") return;
    this.generation += 1;
    this.barrier += 1;
    this.grant = null;
    this.ticket = null;
    this.settle("complete", "");
    if (this.deps.discardExchangeCache) this.deps.discardExchangeCache();
  }
}