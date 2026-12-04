import { useCallback, useEffect, useState } from 'react';
import { getReadings, getSensors, isApiConfigured } from '../services/api.js';

const EMPTY = { data: null, error: null, updatedAt: null };

// Runs `request` now and every `interval` ms. Pass null to do nothing.
export function usePolling(request, interval = 30000) {
  const [state, setState] = useState({ ...EMPTY, request });

  useEffect(() => {
    if (!request || !isApiConfigured) return;
    const controller = new AbortController();
    let timer;

    async function load() {
      try {
        const data = await request(controller.signal);
        if (controller.signal.aborted) return;
        setState({ request, data, error: null, updatedAt: Date.now() });
      } catch (error) {
        if (controller.signal.aborted) return;
        // Keep the last good data, but flag the problem
        setState((s) => (s.request === request ? { ...s, error } : { ...EMPTY, request, error }));
      }
      timer = setTimeout(load, interval);
    }

    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [request, interval]);

  // Never show data that belongs to a previous request
  return state.request === request ? state : EMPTY;
}

export function useSensors() {
  const { data, error, updatedAt } = usePolling(getSensors);

  // Re-render so "x min ago" stays accurate
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  return { sensors: data?.sensors ?? null, thresholds: data?.thresholds ?? null, error, updatedAt };
}

export function useReadings(sensorId) {
  const request = useCallback((signal) => getReadings(sensorId, signal), [sensorId]);
  const { data, error } = usePolling(sensorId ? request : null);
  return { readings: data, error };
}