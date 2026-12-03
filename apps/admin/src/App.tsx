import { useEffect, useState } from 'react';

interface Summary {
  users: number;
  confessions: number;
  published: number;
  pending: number;
  openReports: number;
}

export default function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/analytics/summary')
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then(setSummary)
      .catch((e) => setError(String(e)));
  }, []);

  if (error) return <p style={{ padding: 24 }}>API unavailable ({error}). Sign-in is required for analytics.</p>;
  if (!summary) return <p style={{ padding: 24 }}>Loading…</p>;

  return (
    <main style={{ fontFamily: 'system-ui', padding: 24, maxWidth: 720 }}>
      <h1>DBU Confessions — Admin</h1>
      <ul>
        <li>Users: {summary.users}</li>
        <li>Confessions: {summary.confessions}</li>
        <li>Published: {summary.published}</li>
        <li>Pending: {summary.pending}</li>
        <li>Open reports: {summary.openReports}</li>
      </ul>
    </main>
  );
}
