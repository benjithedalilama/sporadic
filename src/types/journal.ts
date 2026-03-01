import { ObservationSession } from './observation';

export interface JournalEntry {
  id: string;
  session: ObservationSession;
  created_at: number;
  notes?: string;
}
