import { useState, useEffect, useCallback } from 'react';
import { JournalEntry } from '@/src/types/journal';
import { ObservationSession } from '@/src/types/observation';
import {
  getJournalEntries,
  saveJournalEntry,
  deleteJournalEntry,
} from '@/src/lib/storage';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

export function useJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await getJournalEntries();
    setEntries(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(
    async (session: ObservationSession, notes?: string) => {
      const entry: JournalEntry = {
        id: generateId(),
        session,
        created_at: Date.now(),
        notes,
      };
      await saveJournalEntry(entry);
      await refresh();
      return entry;
    },
    [refresh]
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteJournalEntry(id);
      await refresh();
    },
    [refresh]
  );

  return {
    entries,
    loading,
    save,
    remove,
    refresh,
  };
}
