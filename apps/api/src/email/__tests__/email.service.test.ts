import { once } from 'node:events';
import { type AddressInfo, createServer } from 'node:net';
import { afterEach, expect, test, vi } from 'vitest';
import { EmailService } from '../email.service.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

test('gives no password or email to a server without encryption', async () => {
  let received = '';
  const server = createServer((socket) => {
    socket.write('220 ready\r\n');
    socket.on('data', (data) => {
      const command = data.toString();
      received += command;
      const answer = command.startsWith('STARTTLS')
        ? '502 no'
        : '250 AUTH PLAIN';
      socket.write(`${answer}\r\n`);
    });
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  // Only the name `localhost` is trusted.
  vi.stubEnv('SMTP_URL', `smtp://user:secret@127.0.0.1:${port}`);

  const sending = new EmailService().send('ana@example.com', {
    subject: 'Confirm',
    html: 'link',
    text: 'link',
  });

  await expect(sending).rejects.toMatchObject({ code: 'ETLS' });
  expect(received).not.toMatch(/AUTH|MAIL FROM/);
  server.close();
});
