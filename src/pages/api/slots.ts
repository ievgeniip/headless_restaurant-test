import type { APIRoute } from 'astro';
import { timeSlots } from '@wix/table-reservations';

export const GET: APIRoute = async ({ url }) => {
  const locationId = url.searchParams.get('locationId') ?? '';
  const dateStr = url.searchParams.get('date') ?? '';
  const partySize = parseInt(url.searchParams.get('partySize') ?? '2', 10);

  if (!locationId || !dateStr) {
    return new Response(JSON.stringify({ slots: [] }), { status: 400 });
  }

  try {
    // date param must be a Date object (not ISO string) per the SDK contract
    const { timeSlots: raw = [] } = await timeSlots.getTimeSlots(
      locationId,
      new Date(dateStr + 'T17:00:00'),
      partySize,
      { slotsBefore: 0, slotsAfter: 20 }
    );

    const available = raw
      .filter((s: any) => s.status === 'AVAILABLE')
      .map((s: any) => ({
        startIso: s.startDate instanceof Date ? s.startDate.toISOString() : String(s.startDate),
        label: (s.startDate instanceof Date ? s.startDate : new Date(s.startDate))
          .toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Paris' }),
        duration: s.duration,
      }));

    return new Response(JSON.stringify({ slots: available }), { status: 200 });
  } catch (err: any) {
    console.error('Slots API error:', err?.message ?? err);
    return new Response(JSON.stringify({ slots: [], error: err?.message }), { status: 500 });
  }
};
