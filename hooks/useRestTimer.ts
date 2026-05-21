"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { vibrate } from "@/lib/utils";

export function useRestTimer() {
  const workerRef = useRef<Worker | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const worker = new Worker("/workers/restTimer.js");
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { type, remaining: rem } = e.data;
      if (type === "tick") {
        setRemaining(rem);
        if (rem <= 0) setActive(false);
        // Pulse vibration at 10s and 5s remaining
        if (rem === 10 || rem === 5) vibrate(30);
      }
      if (type === "done") {
        setActive(false);
        setRemaining(0);
        vibrate([100, 50, 100, 50, 200]);
        // Play a subtle beep if supported
        try {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 880;
          gain.gain.value = 0.1;
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
        } catch {}
      }
    };

    return () => worker.terminate();
  }, []);

  const start = useCallback((secs: number) => {
    workerRef.current?.postMessage({ type: "start", seconds: secs });
    setRemaining(secs);
    setActive(true);
  }, []);

  const stop = useCallback(() => {
    workerRef.current?.postMessage({ type: "stop" });
    setActive(false);
    setRemaining(0);
  }, []);

  const adjust = useCallback((delta: number) => {
    workerRef.current?.postMessage({ type: "adjust", seconds: delta });
  }, []);

  return { remaining, active, start, stop, adjust };
}
