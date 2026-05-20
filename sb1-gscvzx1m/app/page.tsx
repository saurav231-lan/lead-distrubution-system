import Link from 'next/link';
import { ClipboardList, LayoutDashboard, Wrench, ArrowRight, Users, Zap, Shield } from 'lucide-react';

export default function Home() {
  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="text-center pt-12 pb-8 space-y-6">
        <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-4 py-1.5 rounded-full text-sm font-medium">
          <Zap className="w-4 h-4" />
          Intelligent Lead Distribution
        </div>
        <h1 className="text-5xl font-bold tracking-tight text-foreground">
          Smart leads. Fair distribution.
          <br />
          <span className="text-primary">Every time.</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          LeadFlow automatically assigns each lead to exactly 3 providers using
          service-specific rules and a fair persistent round-robin algorithm.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/request-service"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
          >
            Submit a Lead
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 border border-border bg-white text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-muted transition-colors"
          >
            View Dashboard
          </Link>
        </div>
      </section>

      {/* Feature cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: ClipboardList,
            href: '/request-service',
            title: 'Request Service',
            desc: 'Submit a new service lead with customer details. Assignments are instant and automatic.',
            color: 'text-blue-600 bg-blue-50',
          },
          {
            icon: LayoutDashboard,
            href: '/dashboard',
            title: 'Provider Dashboard',
            desc: 'Live view of all leads, provider assignments, quota usage, and monthly statistics.',
            color: 'text-emerald-600 bg-emerald-50',
          },
          {
            icon: Wrench,
            href: '/test-tools',
            title: 'Test Tools',
            desc: 'Generate test leads, simulate webhooks, and verify the distribution logic.',
            color: 'text-amber-600 bg-amber-50',
          },
        ].map(({ icon: Icon, href, title, desc, color }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col gap-4 p-6 bg-card border border-border rounded-xl hover:border-primary/40 hover:shadow-md transition-all"
          >
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-foreground">{title}</h3>
              <p className="text-muted-foreground text-sm mt-1">{desc}</p>
            </div>
            <div className="flex items-center gap-1 text-primary text-sm font-medium mt-auto group-hover:gap-2 transition-all">
              Go to {title} <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        ))}
      </section>

      {/* Rules */}
      <section className="bg-card border border-border rounded-xl p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Shield className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Distribution Rules</h2>
            <p className="text-muted-foreground text-sm">Business logic governing lead assignment</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: 'Service 1 — Plumbing', rule: 'Always assigns Provider 1, plus 2 round-robin', badge: 'bg-blue-100 text-blue-700' },
            { label: 'Service 2 — Electrical', rule: 'Always assigns Provider 5, plus 2 round-robin', badge: 'bg-emerald-100 text-emerald-700' },
            { label: 'Service 3 — HVAC', rule: 'Always assigns Providers 1 and 4, plus 1 round-robin', badge: 'bg-amber-100 text-amber-700' },
            { label: 'All Services', rule: 'Exactly 3 providers per lead, monthly quota of 10', badge: 'bg-slate-100 text-slate-700' },
          ].map(({ label, rule, badge }) => (
            <div key={label} className="flex flex-col gap-1.5 p-4 bg-muted/40 rounded-lg">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full w-fit ${badge}`}>{label}</span>
              <p className="text-sm text-foreground">{rule}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 pt-2 border-t border-border">
          <Users className="w-5 h-5 text-muted-foreground shrink-0" />
          <p className="text-sm text-muted-foreground">
            Monthly quota: <strong className="text-foreground">10 leads per provider</strong> — round-robin skips providers at quota.
            Duplicate phone+service leads are rejected automatically.
          </p>
        </div>
      </section>
    </div>
  );
}
