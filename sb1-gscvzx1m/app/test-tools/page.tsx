'use client';

import { useState } from 'react';
import { Wrench, Zap, Webhook, CircleAlert as AlertCircle, CircleCheck as CheckCircle2, Loader as Loader2, Trash2, RefreshCw } from 'lucide-react';

interface TestResult {
  ok: boolean;
  status: number;
  data: any;
  timestamp: string;
}

const FIRST_NAMES = ['Alice', 'Bob', 'Carol', 'David', 'Eva', 'Frank', 'Grace', 'Henry'];
const LAST_NAMES = ['Smith', 'Jones', 'Williams', 'Brown', 'Davis', 'Miller', 'Wilson', 'Moore'];
const SERVICES = [
  { id: 1, name: 'Plumbing' },
  { id: 2, name: 'Electrical' },
  { id: 3, name: 'HVAC' },
];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomPhone() {
  return `555-${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

function randomEmail(name: string) {
  return `${name.toLowerCase().replace(' ', '.')}${Math.floor(Math.random() * 999)}@test.example.com`;
}

function randomIdempotencyKey() {
  return `webhook_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function TestToolsPage() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  const [batchCount, setBatchCount] = useState(5);
  const [batchService, setBatchService] = useState(0);

  const [webhookForm, setWebhookForm] = useState({
    idempotencyKey: randomIdempotencyKey(),
    name: '',
    email: '',
    phone: '',
    serviceId: 1,
  });

  const addResult = (result: TestResult) => {
    setResults((prev) => [result, ...prev].slice(0, 50));
  };

  const runRequest = async (url: string, method: string, body?: any): Promise<TestResult> => {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data, timestamp: new Date().toLocaleTimeString() };
  };

  const handleSingleLead = async () => {
    setLoading('single');
    const name = `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}`;
    const service = rand(SERVICES);
    const body = {
      name,
      email: randomEmail(name),
      phone: randomPhone(),
      address: `${Math.floor(Math.random() * 9000) + 100} Test St`,
      serviceId: service.id,
      notes: `Test lead for ${service.name}`,
    };
    try {
      const result = await runRequest('/api/leads', 'POST', body);
      addResult(result);
    } finally {
      setLoading(null);
    }
  };

  const handleBatchLeads = async () => {
    setLoading('batch');
    const count = Math.min(batchCount, 20);
    for (let i = 0; i < count; i++) {
      const name = `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}`;
      const service = batchService === 0 ? rand(SERVICES) : SERVICES.find((s) => s.id === batchService)!;
      const body = {
        name,
        email: randomEmail(name),
        phone: randomPhone(),
        address: `${Math.floor(Math.random() * 9000) + 100} Batch Ln`,
        serviceId: service.id,
        notes: `Batch test lead ${i + 1}`,
      };
      try {
        const result = await runRequest('/api/leads', 'POST', body);
        addResult(result);
      } catch {
        addResult({ ok: false, status: 0, data: { error: 'Network error' }, timestamp: new Date().toLocaleTimeString() });
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    setLoading(null);
  };

  const handleWebhook = async (duplicate = false) => {
    setLoading(duplicate ? 'webhook-dup' : 'webhook');
    const body = {
      ...webhookForm,
      idempotencyKey: duplicate ? webhookForm.idempotencyKey : randomIdempotencyKey(),
    };
    if (!duplicate) {
      const name = `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}`;
      body.name = name;
      body.email = randomEmail(name);
      body.phone = randomPhone();
      setWebhookForm((prev) => ({ ...prev, ...body, idempotencyKey: body.idempotencyKey }));
    }
    try {
      const result = await runRequest('/api/webhook', 'POST', body);
      addResult(result);
    } finally {
      setLoading(null);
    }
  };

  const handleDuplicateTest = async () => {
    setLoading('dup');
    const name = `${rand(FIRST_NAMES)} ${rand(LAST_NAMES)}`;
    const phone = randomPhone();
    const service = rand(SERVICES);
    const body = { name, email: randomEmail(name), phone, address: '', serviceId: service.id };

    const r1 = await runRequest('/api/leads', 'POST', body);
    addResult(r1);
    await new Promise((r) => setTimeout(r, 200));
    const r2 = await runRequest('/api/leads', 'POST', { ...body, name: 'Duplicate Test' });
    addResult(r2);
    setLoading(null);
  };

  const handleGetLeads = async () => {
    setLoading('get-leads');
    try {
      const result = await runRequest('/api/leads', 'GET');
      addResult({ ...result, data: { count: result.data?.length, sample: result.data?.slice(0, 2) } });
    } finally {
      setLoading(null);
    }
  };

  const handleGetProviders = async () => {
    setLoading('get-providers');
    try {
      const result = await runRequest('/api/providers', 'GET');
      addResult(result);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
          <Wrench className="w-5 h-5 text-amber-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Test Tools</h1>
          <p className="text-muted-foreground text-sm">Generate test data and validate distribution logic</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left col: actions */}
        <div className="space-y-4">
          {/* Single lead */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600" />
              <h2 className="font-semibold text-foreground">Single Lead</h2>
            </div>
            <p className="text-sm text-muted-foreground">Submit one random lead to the system.</p>
            <button
              onClick={handleSingleLead}
              disabled={loading !== null}
              className="flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {loading === 'single' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              Submit Random Lead
            </button>
          </div>

          {/* Batch leads */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-emerald-600" />
              <h2 className="font-semibold text-foreground">Batch Leads</h2>
            </div>
            <p className="text-sm text-muted-foreground">Submit multiple random leads at once to test round-robin fairness.</p>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">Count:</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={batchCount}
                  onChange={(e) => setBatchCount(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 border border-border rounded-md text-sm text-center"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">Service:</label>
                <select
                  value={batchService}
                  onChange={(e) => setBatchService(Number(e.target.value))}
                  className="border border-border rounded-md px-2 py-1.5 text-sm bg-white"
                >
                  <option value={0}>Random</option>
                  {SERVICES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={handleBatchLeads}
              disabled={loading !== null}
              className="flex items-center gap-2 bg-emerald-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors"
            >
              {loading === 'batch' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Submit Batch
            </button>
          </div>

          {/* Webhook test */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Webhook className="w-4 h-4 text-amber-600" />
              <h2 className="font-semibold text-foreground">Webhook Test</h2>
            </div>
            <p className="text-sm text-muted-foreground">Test idempotent webhook endpoint — first call creates, second returns duplicate.</p>
            <div className="flex items-center gap-2 text-xs font-mono bg-muted px-3 py-2 rounded-lg text-muted-foreground truncate">
              Key: {webhookForm.idempotencyKey}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleWebhook(false)}
                disabled={loading !== null}
                className="flex items-center gap-2 bg-amber-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-amber-700 disabled:opacity-60 transition-colors"
              >
                {loading === 'webhook' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Webhook className="w-4 h-4" />}
                New Webhook
              </button>
              <button
                onClick={() => handleWebhook(true)}
                disabled={loading !== null}
                className="flex items-center gap-2 border border-amber-600 text-amber-700 text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-amber-50 disabled:opacity-60 transition-colors"
              >
                {loading === 'webhook-dup' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Resend (idempotent)
              </button>
            </div>
          </div>

          {/* Duplicate test */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <h2 className="font-semibold text-foreground">Duplicate Detection</h2>
            </div>
            <p className="text-sm text-muted-foreground">Submit the same phone+service twice. Second attempt should return 409 Conflict.</p>
            <button
              onClick={handleDuplicateTest}
              disabled={loading !== null}
              className="flex items-center gap-2 border border-red-300 text-red-700 text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
            >
              {loading === 'dup' ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertCircle className="w-4 h-4" />}
              Test Duplicate
            </button>
          </div>

          {/* Fetch endpoints */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <h2 className="font-semibold text-foreground">Fetch Endpoints</h2>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleGetLeads}
                disabled={loading !== null}
                className="flex items-center gap-1.5 border border-border text-sm font-medium px-3 py-2 rounded-lg hover:bg-muted disabled:opacity-60 transition-colors"
              >
                {loading === 'get-leads' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                GET /api/leads
              </button>
              <button
                onClick={handleGetProviders}
                disabled={loading !== null}
                className="flex items-center gap-1.5 border border-border text-sm font-medium px-3 py-2 rounded-lg hover:bg-muted disabled:opacity-60 transition-colors"
              >
                {loading === 'get-providers' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                GET /api/providers
              </button>
            </div>
          </div>
        </div>

        {/* Right col: results log */}
        <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground">Response Log</h2>
            <button
              onClick={() => setResults([])}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
          <div className="flex-1 overflow-y-auto max-h-[600px]">
            {results.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-sm text-muted-foreground">
                Run a test to see results here
              </div>
            ) : (
              <div className="divide-y divide-border">
                {results.map((r, i) => (
                  <div key={i} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {r.ok
                          ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          : <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                        }
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${r.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {r.status}
                        </span>
                        <span className="text-xs text-muted-foreground">{r.timestamp}</span>
                      </div>
                    </div>
                    <pre className="text-xs bg-muted rounded-lg p-3 overflow-auto max-h-40 text-foreground font-mono">
                      {JSON.stringify(r.data, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
