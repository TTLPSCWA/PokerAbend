// Keep transport failures separate from deliberate server rejections.
export function sendRoomAction(page, event, data = {}, { timeoutMs = 10_000 } = {}) {
  return page.evaluate(async ({ event, data, timeoutMs }) => {
    let timer;
    try {
      const ack = await Promise.race([
        send(event, data),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(event + ': no server acknowledgement')), timeoutMs);
        }),
      ]);
      if (typeof ack?.ok !== 'boolean') throw new Error(event + ': invalid server acknowledgement');
      return ack;
    } finally {
      clearTimeout(timer);
    }
  }, { event, data, timeoutMs });
}

export async function expectRoomAction(page, event, data, { ok = true, timeoutMs } = {}) {
  const ack = await sendRoomAction(page, event, data, { timeoutMs });
  if (ack.ok !== ok) throw new Error(event + ': expected ok=' + ok + ', got ' + ack.ok + (ack.error ? ' (' + ack.error + ')' : ''));
  return ack;
}
