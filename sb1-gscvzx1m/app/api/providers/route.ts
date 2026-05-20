import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { transformProvider, type ProviderRow } from '@/lib/transform';

export async function GET() {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();

    const { data: providers, error: providersError } = await supabase
      .from('providers')
      .select('*')
      .eq('active', true)
      .order('id', { ascending: true });

    if (providersError) throw providersError;

    const { data: monthAssignments, error: assignmentsError } = await supabase
      .from('lead_assignments')
      .select('provider_id')
      .gte('assigned_at', monthStart)
      .lt('assigned_at', monthEnd);

    if (assignmentsError) throw assignmentsError;

    const countMap = new Map<number, number>();
    for (const row of monthAssignments ?? []) {
      countMap.set(row.provider_id, (countMap.get(row.provider_id) ?? 0) + 1);
    }

    const result = (providers ?? []).map((p: ProviderRow) =>
      transformProvider({
        ...p,
        monthlyAssignments: countMap.get(p.id) ?? 0,
        quotaRemaining: p.monthly_quota - (countMap.get(p.id) ?? 0),
      })
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('GET /api/providers error:', error);
    return NextResponse.json({ error: 'Failed to fetch providers' }, { status: 500 });
  }
}
