'use client';

import { useState } from 'react';

type Summary = {
  totalUsers: number;
  totalChecks: number;
  totalPracticeSessions: number;
  totalSecondOpinions: number;
  eventsByType: { event_type: string; count: number }[];
  dailyActivity: { day: string; count: number }[];
};

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load usage stats.');
      setSummary(data.summary);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Could not load usage stats.');
    } finally {
      setLoading(false);
    }
  };

  const maxDaily = summary ? Math.max(1, ...summary.dailyActivity.map((d) => d.count)) : 1;

  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold">Usage Dashboard</h1>

      {!summary ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4 max-w-md">
          <p className="text-lg text-slate-600">Enter the admin password to view aggregate usage.</p>
          {errorMsg && <div className="bg-red-100 text-red-800 p-3 rounded-lg font-bold">{errorMsg}</div>}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            placeholder="Admin password"
          />
          <button
            onClick={load}
            disabled={loading || !password}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xl font-bold py-3 rounded-lg"
          >
            {loading ? 'Loading…' : 'View Stats'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="Users" value={summary.totalUsers} />
            <MetricCard label="Messages Checked" value={summary.totalChecks} />
            <MetricCard label="Practice Sessions" value={summary.totalPracticeSessions} />
            <MetricCard label="Second Opinions" value={summary.totalSecondOpinions} />
          </section>

          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md">
            <h2 className="text-2xl font-bold mb-4">Activity (last 14 days)</h2>
            {summary.dailyActivity.length === 0 ? (
              <p className="text-slate-500">No activity recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {summary.dailyActivity.map((d) => (
                  <div key={d.day} className="flex items-center gap-3">
                    <span className="text-sm text-slate-600 w-24 shrink-0">{d.day}</span>
                    <div className="flex-1 bg-slate-100 rounded h-6 overflow-hidden">
                      <div className="bg-blue-600 h-6" style={{ width: `${(d.count / maxDaily) * 100}%` }}></div>
                    </div>
                    <span className="text-sm font-bold w-10 text-right">{d.count}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md">
            <h2 className="text-2xl font-bold mb-4">Events by type</h2>
            <div className="space-y-1">
              {summary.eventsByType.map((e) => (
                <div key={e.event_type} className="flex justify-between text-lg border-b border-slate-100 py-1">
                  <span className="font-mono text-slate-700">{e.event_type}</span>
                  <span className="font-bold">{e.count}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-md text-center">
      <p className="text-3xl font-black text-blue-700">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </div>
  );
}
