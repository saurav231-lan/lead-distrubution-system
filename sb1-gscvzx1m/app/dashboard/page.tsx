'use client';

import { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, RefreshCw, Users, FileText, TrendingUp, CircleCheck as CheckCircle2, Clock, User, Activity, ChevronDown, ChevronUp, CircleAlert as AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Provider {
  id: number;
  name: string;
  email: string;
  monthlyQuota: number;
  monthlyAssignments: number;
  quotaRemaining: number;
  active: boolean;
}

interface Service {
  id: number;
  name: string;
}

interface Assignment {
  provider: Provider;
  assignedAt: string;
}

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: string;
  notes: string;
  createdAt: string;
  service: Service;
  assignments: Assignment[];
}

interface DashboardData {
  leads: Lead[];
  providers: Provider[];
  stats: {
    totalLeads: number;
    monthLeads: number;
    serviceBreakdown: { serviceId: number; serviceName: string; count: number }[];
  };
}

const SERVICE_COLORS: Record<number, string> = {
  1: 'bg-blue-100 text-blue-700',
  2: 'bg-emerald-100 text-emerald-700',
  3: 'bg-amber-100 text-amber-700',
};

function StatCard({ label, value, icon: Icon, sub }: { label: string; value: string | number; icon: any; sub?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

function QuotaBar({ used, total }: { used: number; total: number }) {
  const pct = Math.min((used / total) * 100, 100);
  const color = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-muted-foreground whitespace-nowrap">{used}/{total}</span>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedLead, setExpandedLead] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load dashboard');
      const json = await res.json();
      setData(json);
      setLastUpdated(new Date());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 gap-3 text-muted-foreground">
        <RefreshCw className="w-5 h-5 animate-spin" />
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-6">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <div>
          <p className="font-semibold">Failed to load dashboard</p>
          <p className="text-sm mt-1">{error}</p>
          <button onClick={() => fetchData()} className="text-sm underline mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { leads, providers, stats } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <LayoutDashboard className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Provider Dashboard</h1>
            {lastUpdated && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Activity className="w-3 h-3" />
                Last updated {lastUpdated.toLocaleTimeString()} — auto-refreshes every 10s
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="flex items-center gap-2 border border-border bg-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted transition-colors disabled:opacity-60"
        >
          <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Leads" value={stats.totalLeads} icon={FileText} />
        <StatCard label="This Month" value={stats.monthLeads} icon={TrendingUp} sub="leads received" />
        <StatCard label="Active Providers" value={providers.length} icon={Users} />
        <StatCard
          label="Avg Monthly"
          value={providers.length > 0 ? (stats.monthLeads / providers.length).toFixed(1) : 0}
          icon={Activity}
          sub="leads per provider"
        />
      </div>

      {/* Service breakdown + Providers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Service breakdown */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Leads by Service</h2>
          {stats.serviceBreakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No leads yet</p>
          ) : (
            <div className="space-y-3">
              {stats.serviceBreakdown.map((s) => {
                const pct = stats.totalLeads > 0 ? (s.count / stats.totalLeads) * 100 : 0;
                return (
                  <div key={s.serviceId} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${SERVICE_COLORS[s.serviceId] ?? 'bg-gray-100 text-gray-700'}`}>
                        {s.serviceName}
                      </span>
                      <span className="font-medium text-foreground">{s.count}</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.serviceId === 1 ? 'bg-blue-500' : s.serviceId === 2 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Provider quota grid */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Provider Monthly Quota</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {providers.map((p) => (
              <div key={p.id} className="flex flex-col gap-1.5 p-3 border border-border rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {p.id}
                    </div>
                    <span className="text-sm font-medium text-foreground">{p.name}</span>
                  </div>
                  <span className={cn(
                    'text-xs px-2 py-0.5 rounded-full font-medium',
                    p.quotaRemaining <= 0
                      ? 'bg-red-100 text-red-700'
                      : p.quotaRemaining <= 3
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                  )}>
                    {p.quotaRemaining <= 0 ? 'Full' : `${p.quotaRemaining} left`}
                  </span>
                </div>
                <QuotaBar used={p.monthlyAssignments} total={p.monthlyQuota} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leads table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold text-foreground">Recent Leads</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Showing up to 20 most recent leads</p>
        </div>
        {leads.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground text-sm">
            No leads yet. <a href="/request-service" className="text-primary underline">Submit the first one</a>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {leads.map((lead) => (
              <div key={lead.id}>
                <button
                  onClick={() => setExpandedLead(expandedLead === lead.id ? null : lead.id)}
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-muted/40 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground text-sm truncate">{lead.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${SERVICE_COLORS[lead.service.id] ?? 'bg-gray-100 text-gray-700'}`}>
                        {lead.service.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                      <span>{lead.phone}</span>
                      <span>{lead.email}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex gap-1">
                      {lead.assignments.map((a) => (
                        <span
                          key={a.provider.id}
                          className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium"
                          title={a.provider.name}
                        >
                          P{a.provider.id}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    {expandedLead === lead.id
                      ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                      : <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    }
                  </div>
                </button>
                {expandedLead === lead.id && (
                  <div className="px-5 pb-5 bg-muted/20 border-t border-border">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Lead ID</p>
                        <p className="font-mono text-xs text-foreground mt-1">{lead.id.slice(0, 16)}...</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Address</p>
                        <p className="text-foreground mt-1">{lead.address || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Notes</p>
                        <p className="text-foreground mt-1">{lead.notes || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Submitted</p>
                        <p className="text-foreground mt-1">{new Date(lead.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">Assigned Providers</p>
                      <div className="flex flex-wrap gap-2">
                        {lead.assignments.map((a) => (
                          <div key={a.provider.id} className="flex items-center gap-2 bg-white border border-border rounded-lg px-3 py-1.5 text-sm">
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                              {a.provider.id}
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{a.provider.name}</p>
                              <p className="text-xs text-muted-foreground">{a.provider.email}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
