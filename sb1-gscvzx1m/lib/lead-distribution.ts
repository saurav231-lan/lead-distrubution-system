import { supabase } from './supabase';

const SERVICE_MANDATORY: Record<number, number[]> = {
  1: [1],
  2: [5],
  3: [1, 4],
};

const LEADS_PER_ASSIGNMENT = 3;

export async function assignProvidersToLead(
  leadId: string,
  serviceId: number
): Promise<number[]> {
  const mandatory = SERVICE_MANDATORY[serviceId] ?? [];
  const needed = LEADS_PER_ASSIGNMENT - mandatory.length;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();

  // Get all active providers
  const { data: allProviders } = await supabase
    .from('providers')
    .select('*')
    .eq('active', true)
    .order('id', { ascending: true });

  if (!allProviders || allProviders.length === 0) {
    throw new Error('No active providers available');
  }

  // Count current month assignments per provider
  const { data: monthAssignments } = await supabase
    .from('lead_assignments')
    .select('provider_id')
    .gte('assigned_at', monthStart)
    .lt('assigned_at', monthEnd);

  const assignmentCounts = new Map<number, number>();
  for (const row of monthAssignments ?? []) {
    assignmentCounts.set(row.provider_id, (assignmentCounts.get(row.provider_id) ?? 0) + 1);
  }

  // Filter eligible round-robin providers (not mandatory, under quota)
  const eligible = allProviders.filter(
    (p) =>
      !mandatory.includes(p.id) &&
      (assignmentCounts.get(p.id) ?? 0) < p.monthly_quota
  );

  // Read current round-robin pointer
  const { data: rrState } = await supabase
    .from('round_robin_state')
    .select('last_provider_index')
    .eq('id', 1)
    .single();

  let index = rrState?.last_provider_index ?? 0;

  const roundRobinPicks: number[] = [];

  if (eligible.length > 0) {
    let attempts = 0;
    while (roundRobinPicks.length < needed && attempts < eligible.length * 2) {
      const wrappedIndex = index % eligible.length;
      const provider = eligible[wrappedIndex];
      if (provider) {
        roundRobinPicks.push(provider.id);
        index = wrappedIndex + 1;
      }
      attempts++;
    }
  }

  // Persist updated round-robin pointer
  await supabase
    .from('round_robin_state')
    .update({ last_provider_index: index, updated_at: new Date().toISOString() })
    .eq('id', 1);

  const assignedIds = [...mandatory, ...roundRobinPicks];

  // Create assignments
  const assignments = assignedIds.map((providerId) => ({
    lead_id: leadId,
    provider_id: providerId,
  }));

  const { error } = await supabase
    .from('lead_assignments')
    .insert(assignments);

  if (error) throw error;

  return assignedIds;
}
