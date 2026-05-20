// Transform Supabase snake_case rows to camelCase for the frontend

export interface ProviderRow {
  id: number;
  name: string;
  email: string;
  monthly_quota: number;
  active: boolean;
  created_at: string;
}

export interface ServiceRow {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface AssignmentRow {
  id: string;
  lead_id: string;
  provider_id: number;
  assigned_at: string;
  provider: ProviderRow;
}

export interface LeadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  service_id: number;
  status: string;
  idempotency_key: string | null;
  notes: string;
  created_at: string;
  service: ServiceRow;
  assignments: AssignmentRow[];
}

export function transformProvider(p: ProviderRow & { monthlyAssignments?: number; quotaRemaining?: number }) {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    monthlyQuota: p.monthly_quota,
    active: p.active,
    createdAt: p.created_at,
    monthlyAssignments: p.monthlyAssignments ?? 0,
    quotaRemaining: p.quotaRemaining ?? p.monthly_quota,
  };
}

export function transformService(s: ServiceRow) {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    createdAt: s.created_at,
  };
}

export function transformAssignment(a: AssignmentRow) {
  return {
    id: a.id,
    leadId: a.lead_id,
    providerId: a.provider_id,
    assignedAt: a.assigned_at,
    provider: transformProvider(a.provider),
  };
}

export function transformLead(l: LeadRow) {
  return {
    id: l.id,
    name: l.name,
    email: l.email,
    phone: l.phone,
    address: l.address,
    serviceId: l.service_id,
    status: l.status,
    idempotencyKey: l.idempotency_key,
    notes: l.notes,
    createdAt: l.created_at,
    service: transformService(l.service),
    assignments: (l.assignments ?? [])
      .sort((a, b) => new Date(a.assigned_at).getTime() - new Date(b.assigned_at).getTime())
      .map(transformAssignment),
  };
}
