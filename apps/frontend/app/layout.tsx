import React from 'react';

export const metadata = {
  title: 'Mini Compete',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', margin: 0, padding: '1rem' }}>
        <nav style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <a href="/">Home</a>
          <a href="/auth">Auth</a>
          <a href="/competitions">Competitions</a>
          <a href="/mailbox">Mailbox</a>
        </nav>
        {children}
      </body>
    </html>
  );
}
