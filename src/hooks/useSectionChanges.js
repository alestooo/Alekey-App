import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

export default function useSectionChanges({ section, tables = [], enabled = true, onExternalChange }) {
  const [hasChanges, setHasChanges] = useState(false);
  const mutedUntil = useRef(0);
  const callbackRef = useRef(onExternalChange);
  callbackRef.current = onExternalChange;

  const muteOwnChanges = (milliseconds = 2200) => {
    mutedUntil.current = Date.now() + milliseconds;
  };

  useEffect(() => {
    if (!enabled || tables.length === 0) return undefined;
    const channel = supabase.channel(`alekey-${section}-${Math.random().toString(36).slice(2)}`);
    tables.forEach((table) => {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        if (Date.now() <= mutedUntil.current) return;
        setHasChanges(true);
        callbackRef.current?.(payload, table);
      });
    });
    channel.subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [enabled, section, tables.join("|")]);

  return {
    hasChanges,
    clearChanges: () => setHasChanges(false),
    muteOwnChanges,
  };
}
