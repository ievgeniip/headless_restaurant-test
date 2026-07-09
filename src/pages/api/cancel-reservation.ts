import type { APIRoute } from 'astro';
import { reservations } from '@wix/table-reservations';

export const POST: APIRoute = async ({ request }) => {
  try {
    const { reservationId, revision } = await request.json();

    if (!reservationId || !revision) {
      return new Response(JSON.stringify({ error: 'Missing reservationId or revision' }), { status: 400 });
    }

    // SDK cancel — positional args: (reservationId, revision)
    await (reservations as any).cancelReservation(reservationId, revision);

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err: any) {
    console.error('Cancel reservation error:', err?.message ?? err);
    return new Response(
      JSON.stringify({ error: err?.message ?? 'Cancellation failed' }),
      { status: 500 }
    );
  }
};
