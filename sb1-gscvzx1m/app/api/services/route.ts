import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { transformService, type ServiceRow } from '@/lib/transform';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;
    return NextResponse.json((data ?? []).map((s: ServiceRow) => transformService(s)));
  } catch (error) {
    console.error('GET /api/services error:', error);
    return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
  }
}
