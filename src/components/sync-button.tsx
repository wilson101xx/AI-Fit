"use client";

import { useState } from "react";
import { runProviderSync } from "@/actions/sync";
import type { ProviderId } from "@/integrations/types";

export function SyncButton({ provider }: { provider: ProviderId }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          const result = await runProviderSync(provider);
          setMessage(result.message);
          setPending(false);
        }}
        className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:border-ember disabled:opacity-50"
      >
        {pending ? "Running sync job…" : `Run ${provider} sync job`}
      </button>
      {message ? <p className="text-sm leading-6 text-muted">{message}</p> : null}
    </div>
  );
}
