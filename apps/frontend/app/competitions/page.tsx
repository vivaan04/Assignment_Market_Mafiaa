'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function CompetitionsPage() {
  const [comps, setComps] = useState<any[]>([]);
  const [msg, setMsg] = useState<string>('');

  async function load() {
    const res = await fetch(`${API}/api/competitions`);
    const data = await res.json();
    setComps(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function createCompetition(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg('');
    const form = new FormData(e.currentTarget);
    const token = localStorage.getItem('token') || '';
    const body = {
      title: form.get('title'),
      description: form.get('description'),
      capacity: Number(form.get('capacity') || 0),
      regDeadline: form.get('regDeadline'),
      startTime: form.get('startTime'),
      tags: (form.get('tags') as string || '').split(',').map(t => t.trim()).filter(Boolean),
    };
    const res = await fetch(`${API}/api/competitions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(JSON.stringify(data));
      return;
    }
    setMsg('Created competition ' + data.id);
    load();
  }

  async function register(id: number) {
    setMsg('');
    const token = localStorage.getItem('token') || '';
    const res = await fetch(`${API}/api/competitions/${id}/register`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(JSON.stringify(data));
      return;
    }
    setMsg('Registered with id ' + data.id);
  }

  return (
    <div>
      <h1>Competitions</h1>
      <h2>Create (Organizer only)</h2>
      <form onSubmit={createCompetition}>
        <div><input name="title" placeholder="Title" required /></div>
        <div><textarea name="description" placeholder="Description" required /></textarea></div>
        <div><input name="capacity" type="number" placeholder="Capacity" required /></div>
        <div><input name="regDeadline" type="datetime-local" required /></div>
        <div><input name="startTime" type="datetime-local" required /></div>
        <div><input name="tags" placeholder="tags (comma separated)" /></div>
        <button type="submit">Create</button>
      </form>

      <h2>All competitions</h2>
      <ul>
        {comps.map(c => (
          <li key={c.id}>
            <strong>{c.title}</strong> (cap {c.capacity}){' '}
            <button onClick={() => register(c.id)}>Register</button>
          </li>
        ))}
      </ul>

      {msg && <pre>{msg}</pre>}
    </div>
  );
}
