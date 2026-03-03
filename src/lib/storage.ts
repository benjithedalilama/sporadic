import AsyncStorage from '@react-native-async-storage/async-storage';
import { JournalEntry } from '@/src/types/journal';

const JOURNAL_KEY = 'sporadic_journal';
const API_KEY_STORE = 'sporadic_api_key';

export async function getJournalEntries(): Promise<JournalEntry[]> {
  const raw = await AsyncStorage.getItem(JOURNAL_KEY);
  if (!raw) return [];
  return JSON.parse(raw);
}

export async function saveJournalEntry(entry: JournalEntry): Promise<void> {
  const entries = await getJournalEntries();
  entries.unshift(entry); // newest first
  await AsyncStorage.setItem(JOURNAL_KEY, JSON.stringify(entries));
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const entries = await getJournalEntries();
  const filtered = entries.filter(e => e.id !== id);
  await AsyncStorage.setItem(JOURNAL_KEY, JSON.stringify(filtered));
}

export async function getJournalEntry(id: string): Promise<JournalEntry | null> {
  const entries = await getJournalEntries();
  return entries.find(e => e.id === id) || null;
}
