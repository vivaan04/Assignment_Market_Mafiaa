'use client';

import { useEffect, useState } from 'react';
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function MailboxPage() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState<string>('');

  async function load() {
    setMsg('');
    const token = localStorage.getItem('token') || '';
    const res = await fetch(`${API}/api/me/mailbox`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(JSON.stringify(data));
      return;
    }
    setItems(data);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <h1>Mailbox</h1>
      <button onClick={load}>Refresh</button>
      {msg && <pre>{msg}</pre>}
      <ul>
        {items.map((m: any) => (
          <li key={m.id}>
            <strong>{m.subject}</strong>
            <div>{m.body}</div>
            <small>{new Date(m.sentAt).toLocaleString()}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
