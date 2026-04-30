import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Stammdaten, Angebotserstellung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [stammdaten, setStammdaten] = useState<Stammdaten[]>([]);
  const [angebotserstellung, setAngebotserstellung] = useState<Angebotserstellung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [stammdatenData, angebotserstellungData] = await Promise.all([
        LivingAppsService.getStammdaten(),
        LivingAppsService.getAngebotserstellung(),
      ]);
      setStammdaten(stammdatenData);
      setAngebotserstellung(angebotserstellungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [stammdatenData, angebotserstellungData] = await Promise.all([
          LivingAppsService.getStammdaten(),
          LivingAppsService.getAngebotserstellung(),
        ]);
        setStammdaten(stammdatenData);
        setAngebotserstellung(angebotserstellungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { stammdaten, setStammdaten, angebotserstellung, setAngebotserstellung, loading, error, fetchAll };
}