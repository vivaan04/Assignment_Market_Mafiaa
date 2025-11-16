'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [msg, setMsg] = useState<string>('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg('');
    const form = new FormData(e.currentTarget);
    const body: any = {
      email: form.get('email'),
      password: form.get('password'),
    };
    if (mode === 'signup') {
      body.name = form.get('name');
      body.role = form.get('role');
    }
    const res = await fetch(`${API}/api/auth/${mode === 'login' ? 'login' : 'signup'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(JSON.stringify(data));
      return;
    }
    localStorage.setItem('token', data.token);
    setMsg('Success! Token stored in localStorage.');
  }

  return (
    <div>
      <h1>{mode === 'login' ? 'Login' : 'Signup'}</h1>
      <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        Switch to {mode === 'login' ? 'Signup' : 'Login'}
      </button>
      <form onSubmit={handleSubmit}>
        {mode === 'signup' && (
          <>
            <div><input name="name" placeholder="Name" required /></div>
          </>
        )}
        <div><input name="email" placeholder="Email" type="email" required /></div>
        <div><input name="password" placeholder="Password" type="password" required /></div>
        {mode === 'signup' && (
          <div>
            <select name="role">
              <option value="PARTICIPANT">Participant</option>
              <option value="ORGANIZER">Organizer</option>
            </select>
          </div>
        )}
        <button type="submit">Submit</button>
      </form>
      {msg && <pre>{msg}</pre>}
    </div>
  );
}
