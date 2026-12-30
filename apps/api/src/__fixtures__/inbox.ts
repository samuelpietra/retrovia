// Mailpit, from docker-compose.yml.
const INBOX_URL = 'http://localhost:8025/api/v1';

interface Email {
  Subject: string;
  Text: string;
  HTML: string;
}

async function read<Answer>(path: string) {
  const response = await fetch(`${INBOX_URL}${path}`);
  return (await response.json()) as Answer;
}

/** The newest first. */
export async function getEmails(address: string) {
  const query = new URLSearchParams({ query: `to:"${address}"` });
  const { messages } = await read<{ messages: { ID: string }[] }>(
    `/search?${query}`,
  );
  return Promise.all(messages.map(({ ID }) => read<Email>(`/message/${ID}`)));
}
