"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  ExchangeCache,
  RecoveryController,
} from "@/lib/recoveryTransaction";
import type {
  RecoveryExchangeResult,
  RecoveryState,
  RecoveryUpdateResult,
} from "@/lib/recoveryTransaction";
import { fragmentCorrelatesWithSession } from "@/lib/authRecovery";
import type { RecoveryGrant, RecoveryLink } from "@/lib/authRecovery";
import { getCapturedRecoveryLink } from "@/components/auth/recoveryEntry";

export type RecoveryStatus = RecoveryState;

const IMPLICIT_EVENT_WINDOW_MS = 2500;

const exchangeCache = new ExchangeCache(
  async (code: string): Promise<RecoveryExchangeResult> => {
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error || !data?.session || !data?.user?.id) return { ok: false };
      const redirectType =
        (data as unknown as { redirectType?: string | null }).redirectType ?? null;
      return {
        ok: true,
        redirectType,
        userId: data.user.id,
        accessToken: data.session.access_token ?? "",
      };
    } catch {
      return { ok: false };
    }
  }
);

function waitForCorrelatedRecovery(
  link: Extract<RecoveryLink, { kind: "implicit" }>,
  isLive: () => boolean
): Promise<RecoveryGrant | null> {
  return new Promise((resolve) => {
    let settled = false;
    let subscription: { unsubscribe: () => void } | null = null;

    const finish = (grant: RecoveryGrant | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (subscription) subscription.unsubscribe();
      resolve(grant);
    };

    const timer = window.setTimeout(() => finish(null), IMPLICIT_EVENT_WINDOW_MS);

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (settled || !isLive()) return;
      if (event !== "PASSWORD_RECOVERY" || !session) return;
      if (!fragmentCorrelatesWithSession(link, session.access_token, session.user?.id)) {
        return;
      }
      finish({
        userId: session.user.id,
        accessToken: session.access_token,
        createdAt: Date.now(),
      });
    });
    subscription = listener.subscription;
    if (settled) subscription.unsubscribe();
  });
}

function createController(): RecoveryController {
  return new RecoveryController({
    exchange: (code: string) => exchangeCache.get(code),
    awaitImplicit: (link, isLive) => waitForCorrelatedRecovery(link, isLive),
    getSession: async () => {
      const { data, error } = await supabase.auth.getSession();
      return { session: data.session, error };
    },
    updatePassword: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password });
      return { error: error ? { message: error.message } : null };
    },
    discardExchangeCache: () => exchangeCache.clear(),
  });
}

export function useRecoverySession(): {
  status: RecoveryStatus;
  error: string;
  verifyBeforeUpdate: () => Promise<boolean>;
  updatePassword: (password: string) => Promise<RecoveryUpdateResult>;
  complete: () => void;
} {
  const controllerRef = useRef<RecoveryController | null>(null);
  if (!controllerRef.current) controllerRef.current = createController();
  const controller = controllerRef.current;

  const [status, setStatus] = useState<RecoveryStatus>(controller.getState());
  const [error, setError] = useState(controller.getError());

  useEffect(() => {
    const unsubscribe = controller.subscribe(() => {
      setStatus(controller.getState());
      setError(controller.getError());
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      controller.handleAuthEvent(event, session);
    });

    void controller.start(getCapturedRecoveryLink());

    return () => {
      unsubscribe();
      listener.subscription.unsubscribe();
      controller.cancel();
    };
  }, [controller]);

  const verifyBeforeUpdate = useCallback(
    () => controller.verifyBeforeUpdate(),
    [controller]
  );
  const updatePassword = useCallback(
    (password: string) => controller.updatePassword(password),
    [controller]
  );
  const complete = useCallback(() => controller.complete(), [controller]);

  return { status, error, verifyBeforeUpdate, updatePassword, complete };
}