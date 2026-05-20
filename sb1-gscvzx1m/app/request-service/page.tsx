'use client';

import { useState, useEffect } from 'react';
import { ClipboardList, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, Loader as Loader2, User, Phone, Mail, MapPin, FileText } from 'lucide-react';

interface Service {
  id: number;
  name: string;
  description: string;
}

interface AssignedProvider {
  provider: { id: number; name: string; email: string };
}

interface LeadResult {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: Service;
  assignments: AssignedProvider[];
  createdAt: string;
}

const initialForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  serviceId: '',
  notes: '',
};

export default function RequestServicePage() {
  const [form, setForm] = useState(initialForm);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<LeadResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/services')
      .then((r) => r.json())
      .then(setServices)
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, serviceId: Number(form.serviceId) }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.');
      } else {
        setSuccess(data);
        setForm(initialForm);
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const field = (
    id: keyof typeof form,
    label: string,
    icon: React.ReactNode,
    type = 'text',
    placeholder = ''
  ) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          {icon}
        </span>
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={form[id]}
          onChange={(e) => setForm((prev) => ({ ...prev, [id]: e.target.value }))}
          required={id !== 'notes' && id !== 'address'}
          className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
          <ClipboardList className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Request a Service</h1>
          <p className="text-muted-foreground text-sm">
            Fill in the details below. Your request will be assigned to 3 providers automatically.
          </p>
        </div>
      </div>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            Lead submitted successfully!
          </div>
          <p className="text-sm text-emerald-600">
            Your lead (ID: <code className="font-mono text-xs bg-emerald-100 px-1 rounded">{success.id.slice(0, 8)}...</code>)
            has been assigned to the following providers:
          </p>
          <div className="flex flex-wrap gap-2">
            {success.assignments.map((a) => (
              <span
                key={a.provider.id}
                className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-medium px-3 py-1.5 rounded-full"
              >
                <User className="w-3 h-3" />
                {a.provider.name}
              </span>
            ))}
          </div>
          <button
            onClick={() => setSuccess(null)}
            className="text-sm text-emerald-700 underline hover:no-underline"
          >
            Submit another lead
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-4 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {field('name', 'Full Name', <User className="w-4 h-4" />, 'text', 'John Smith')}
            {field('phone', 'Phone Number', <Phone className="w-4 h-4" />, 'tel', '(555) 000-0000')}
            {field('email', 'Email Address', <Mail className="w-4 h-4" />, 'email', 'john@example.com')}
            {field('address', 'Address (optional)', <MapPin className="w-4 h-4" />, 'text', '123 Main St, City, ST')}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="serviceId" className="text-sm font-medium text-foreground">
              Service Type
            </label>
            <select
              id="serviceId"
              required
              value={form.serviceId}
              onChange={(e) => setForm((prev) => ({ ...prev, serviceId: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-foreground"
            >
              <option value="">Select a service...</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  Service {s.id} — {s.name}: {s.description}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="notes" className="text-sm font-medium text-foreground">
              Additional Notes (optional)
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <textarea
                id="notes"
                rows={3}
                placeholder="Any specific requirements or details..."
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground resize-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-border text-xs text-muted-foreground">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Duplicate submissions (same phone + service) will be rejected automatically.
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Submitting...' : 'Submit Service Request'}
          </button>
        </form>
      )}
    </div>
  );
}
