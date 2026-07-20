'use client';

import { useState } from 'react';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField } from '@/app/components/ui/TextField';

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
      <h1 className="text-xl font-bold">Usage Dashboard</h1>

      {!summary ? (
        <Card className="space-y-4 max-w-md">
          <p className="text-md text-muted-strong">Enter the admin password to view aggregate usage.</p>
          {errorMsg && <div className="bg-danger-bg text-danger-ink p-3 rounded-sm font-bold text-md">{errorMsg}</div>}
          <TextField
            label="Admin password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Admin password"
          />
          <Button onClick={load} disabled={loading || !password} className="w-full">
            {loading ? 'Loading…' : 'View Stats'}
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="Users" value={summary.totalUsers} />
            <MetricCard label="Messages Checked" value={summary.totalChecks} />
            <MetricCard label="Practice Sessions" value={summary.totalPracticeSessions} />
            <MetricCard label="Second Opinions" value={summary.totalSecondOpinions} />
          </section>

          <Card>
            <h2 className="text-lg font-bold mb-4">Activity (last 14 days)</h2>
            {summary.dailyActivity.length === 0 ? (
              <p className="text-muted">No activity recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {summary.dailyActivity.map((d) => (
                  <div key={d.day} className="flex items-center gap-3">
                    <span className="text-sm text-muted w-24 shrink-0">{d.day}</span>
                    <div className="flex-1 bg-border-subtle rounded h-6 overflow-hidden">
                      <div className="bg-primary h-6 transition-all duration-500 ease-out" style={{ width: `${(d.count / maxDaily) * 100}%` }}></div>
                    </div>
                    <span className="text-sm font-bold w-10 text-right">{d.count}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-bold mb-4">Events by type</h2>
            <div className="space-y-1">
              {summary.eventsByType.map((e) => (
                <div key={e.event_type} className="flex justify-between text-md border-b border-border-subtle py-1">
                  <span className="font-mono text-muted-strong">{e.event_type}</span>
                  <span className="font-bold">{e.count}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="text-center">
      <p className="text-xl font-bold text-primary">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </Card>
  );
}
