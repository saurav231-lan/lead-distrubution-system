import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { transformLead, transformProvider, type LeadRow, type ProviderRow } from '@/lib/transform';

export async function GET() {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();

    // Fetch leads with relations
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('*, service:services(*), assignments:lead_assignments(*, provider:providers(*))')
      .order('created_at', { ascending: false })
      .limit(20);

    if (leadsError) throw leadsError;

    // Fetch providers
    const { data: providers, error: providersError } = await supabase
      .from('providers')
      .select('*')
      .eq('active', true)
      .order('id', { ascending: true });

    if (providersError) throw providersError;

    // Month assignments for quota
    const { data: monthAssignments, error: monthError } = await supabase
      .from('lead_assignments')
      .select('provider_id')
      .gte('assigned_at', monthStart)
      .lt('assigned_at', monthEnd);

    if (monthError) throw monthError;

    const countMap = new Map<number, number>();
    for (const row of monthAssignments ?? []) {
      countMap.set(row.provider_id, (countMap.get(row.provider_id) ?? 0) + 1);
    }

    const providersWithStats = (providers ?? []).map((p: ProviderRow) =>
      transformProvider({
        ...p,
        monthlyAssignments: countMap.get(p.id) ?? 0,
        quotaRemaining: p.monthly_quota - (countMap.get(p.id) ?? 0),
      })
    );

    // Total leads count
    const { count: totalLeads, error: totalError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true });

    if (totalError) throw totalError;

    // Month leads count
    const { count: monthLeads, error: monthLeadsError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', monthStart);

    if (monthLeadsError) throw monthLeadsError;

    // Service breakdown
    const { data: allLeads, error: allLeadsError } = await supabase
      .from('leads')
      .select('service_id');

    if (allLeadsError) throw allLeadsError;

    const serviceCountMap = new Map<number, number>();
    for (const row of allLeads ?? []) {
      serviceCountMap.set(row.service_id, (serviceCountMap.get(row.service_id) ?? 0) + 1);
    }

    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*')
      .order('id', { ascending: true });

    if (servicesError) throw servicesError;

    const serviceBreakdown = (services ?? []).map((s) => ({
      serviceId: s.id,
      serviceName: s.name,
      count: serviceCountMap.get(s.id) ?? 0,
    }));

    return NextResponse.json({
      leads: (leads ?? []).map((l: LeadRow) => transformLead(l)),
      providers: providersWithStats,
      stats: {
        totalLeads: totalLeads ?? 0,
        monthLeads: monthLeads ?? 0,
        serviceBreakdown,
      },
    });
  } catch (error) {
    console.error('GET /api/dashboard error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
