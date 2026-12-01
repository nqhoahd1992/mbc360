import { useCallback, useEffect, useState } from 'react';

// Cosmetri connection status, read from the backend (apps/api/src/cosmetri/).
// Never carries tokens — those stay server-side (A3). Any signed-in user can
// read this (e.g. to decide whether "Import from Cosmetri" should be
// offered); connecting/disconnecting is admin-only (enforced server-side).
export interface CosmetriStatus {
  connected: boolean;
  baseUrl?: string;
  accessTokenExpiresAt?: string;
  refreshTokenExpiresAt?: string;
  connectedAt?: string;
  lastRefreshedAt?: string | null;
  lastRefreshError?: string | null;
  // `connected` only says a token pair was once saved. `usable` is false once the access token has expired and the last refresh failed: every
  // picker then returns nothing, which looks like an empty catalogue. `problem` says so in words, for the pickers' notices.
  usable?: boolean;
  problem?: string;
}

function withHealth(s: CosmetriStatus): CosmetriStatus {
  if (!s.connected) return { ...s, usable: false, problem: 'Cosmetri is not connected — connect it on the Integrations page.' };
  const expired = !!s.accessTokenExpiresAt && Date.parse(s.accessTokenExpiresAt) < Date.now();
  if (s.lastRefreshError && expired) {
    return { ...s, usable: false, problem: 'The Cosmetri token has expired and could not be renewed — an administrator reconnects it on the Integrations page.' };
  }
  return { ...s, usable: true };
}

export function useCosmetriStatus() {
  const [status, setStatus] = useState<CosmetriStatus>({ connected: false });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/integrations/cosmetri/status');
      setStatus(withHealth(res.ok ? await res.json() : { connected: false }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, loading, refresh };
}
