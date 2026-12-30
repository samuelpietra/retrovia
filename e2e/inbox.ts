import { expect } from '@playwright/test';

// Mailpit, from docker-compose.yml.
const INBOX_URL = 'http://localhost:8025/api/v1';

interface Email {
  Subject: string;
  Text: string;
}

async function read<Answer>(path: string) {
  const response = await fetch(`${INBOX_URL}${path}`);
  return (await response.json()) as Answer;
}

/** Waits for the inbox to have this many emails, and gives the newest. */
export async function getNewestEmail(address: string, count: number) {
  const query = new URLSearchParams({ query: `to:"${address}"` });
  let ids: string[] = [];
  await expect(async () => {
    const { messages } = await read<{ messages: { ID: string }[] }>(
      `/search?${query}`,
    );
    ids = messages.map(({ ID }) => ID);
    expect(ids).toHaveLength(count);
  }).toPass({ timeout: 5_000 });
  const email = await read<Email>(`/message/${ids[0]}`);
  return { ...email, link: /https?:\S+/.exec(email.Text)?.[0] ?? '' };
}
