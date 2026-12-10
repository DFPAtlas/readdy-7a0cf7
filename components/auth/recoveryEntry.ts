"use client";

import { parseRecoveryLink, safeRecoveryPath } from "@/lib/authRecovery";
import type { RecoveryLink } from "@/lib/authRecovery";

type CapturedRecovery = {
  link: RecoveryLink;
  path: string;
};

let captured: CapturedRecovery | null = null;

if (typeof window !== "undefined" && captured === null) {
  const path = safeRecoveryPath(window.location.pathname);
  const link = parseRecoveryLink(window.location.search, window.location.hash);
  captured = { link, path };
  if (link.kind !== "none") {
    try {
      window.history.replaceState(null, "", path);
    } catch {
      // The captured link stays in memory even if the URL could not be cleaned.
    }
  }
}

export function getCapturedRecoveryLink(): RecoveryLink {
  return captured?.link ?? { kind: "none" };
}