import Anthropic from '@anthropic-ai/sdk';
import * as SecureStore from 'expo-secure-store';

const API_KEY_STORE = 'sporadic_anthropic_api_key';

let clientInstance: Anthropic | null = null;

export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(API_KEY_STORE);
}

export async function setApiKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(API_KEY_STORE, key);
  clientInstance = null; // reset client so it picks up new key
}

export async function getClient(): Promise<Anthropic | null> {
  if (clientInstance) return clientInstance;

  const apiKey = await getApiKey();
  if (!apiKey) return null;

  clientInstance = new Anthropic({ apiKey });
  return clientInstance;
}

export async function getSocraticFeedback(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const client = await getClient();
  if (!client) {
    throw new Error('No API key configured');
  }

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const textBlock = response.content.find(block => block.type === 'text');
  return textBlock?.text || 'Unable to generate feedback.';
}
