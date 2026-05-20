import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { assignProvidersToLead } from '@/lib/lead-distribution';
import { transformLead, type LeadRow } from '@/lib/transform';
import { z } from 'zod';

const CreateLeadSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(7),
  address: z.string().optional().default(''),
  serviceId: z.number().int().min(1).max(3),
  notes: z.string().optional().default(''),
});

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*, service:services(*), assignments:lead_assignments(*, provider:providers(*))')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;
    return NextResponse.json((data ?? []).map((l: LeadRow) => transformLead(l)));
  } catch (error) {
    console.error('GET /api/leads error:', error);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, phone, address, serviceId, notes } = parsed.data;

    // Check for duplicate phone + service
    const { data: existing } = await supabase
      .from('leads')
      .select('*, service:services(*), assignments:lead_assignments(*, provider:providers(*))')
      .eq('phone', phone)
      .eq('service_id', serviceId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'Duplicate lead: same phone and service already exists', existing: transformLead(existing as LeadRow) },
        { status: 409 }
      );
    }

    // Create lead
    const { data: newLead, error: leadError } = await supabase
      .from('leads')
      .insert({ name, email, phone, address, service_id: serviceId, notes, status: 'assigned' })
      .select()
      .single();

    if (leadError) {
      if (leadError.code === '23505') {
        return NextResponse.json(
          { error: 'Duplicate lead: same phone and service already exists' },
          { status: 409 }
        );
      }
      throw leadError;
    }

    // Assign providers
    await assignProvidersToLead(newLead.id, serviceId);

    // Fetch the lead with relations
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*, service:services(*), assignments:lead_assignments(*, provider:providers(*))')
      .eq('id', newLead.id)
      .single();

    if (fetchError) throw fetchError;

    return NextResponse.json(transformLead(lead as LeadRow), { status: 201 });
  } catch (error: any) {
    console.error('POST /api/leads error:', error);
    if (error?.code === '23505') {
      return NextResponse.json(
        { error: 'Duplicate lead: same phone and service already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}
