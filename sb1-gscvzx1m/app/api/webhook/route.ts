import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { assignProvidersToLead } from '@/lib/lead-distribution';
import { transformLead, type LeadRow } from '@/lib/transform';
import { z } from 'zod';

const WebhookSchema = z.object({
  idempotencyKey: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(7),
  address: z.string().optional().default(''),
  serviceId: z.number().int().min(1).max(3),
  notes: z.string().optional().default(''),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = WebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { idempotencyKey, name, email, phone, address, serviceId, notes } = parsed.data;

    // Idempotency: return existing if already processed
    const { data: existing } = await supabase
      .from('leads')
      .select('*, service:services(*), assignments:lead_assignments(*, provider:providers(*))')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { duplicate: true, lead: transformLead(existing as LeadRow) },
        { status: 200 }
      );
    }

    // Check for duplicate phone + service
    const { data: phoneDup } = await supabase
      .from('leads')
      .select('id')
      .eq('phone', phone)
      .eq('service_id', serviceId)
      .maybeSingle();

    if (phoneDup) {
      return NextResponse.json(
        { error: 'Duplicate lead: same phone and service already exists' },
        { status: 409 }
      );
    }

    // Create lead
    const { data: newLead, error: leadError } = await supabase
      .from('leads')
      .insert({
        name,
        email,
        phone,
        address,
        service_id: serviceId,
        notes,
        status: 'assigned',
        idempotency_key: idempotencyKey,
      })
      .select()
      .single();

    if (leadError) {
      if (leadError.code === '23505') {
        return NextResponse.json({ error: 'Duplicate lead' }, { status: 409 });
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

    return NextResponse.json(
      { duplicate: false, lead: transformLead(lead as LeadRow) },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/webhook error:', error);
    if (error?.code === '23505') {
      return NextResponse.json({ error: 'Duplicate lead' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
