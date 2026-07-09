import type { APIRoute } from 'astro';
import { reservations } from '@wix/table-reservations';
import { createCheckout } from '@wix/auto_sdk_ecom_checkout';
import { redirects } from '@wix/redirects';

export const POST: APIRoute = async ({ request, url: reqUrl }) => {
  try {
    const body = await request.json();
    const {
      locationId,
      startDate,
      partySize,
      firstName,
      lastName,
      phone,
      email,
      specialRequests,
      experienceId,
      experienceName,
      pricePerGuest,
    } = body;

    if (!locationId || !startDate || !partySize || !firstName || !phone) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
    }

    const details: any = {
      reservationLocationId: locationId,
      startDate: new Date(startDate),
      partySize: parseInt(String(partySize), 10),
    };
    if (experienceId) details.experienceId = experienceId;

    const customFields: Array<{name: string; value: string}> = [];
    if (specialRequests) customFields.push({ name: 'Special requests', value: specialRequests });
    if (experienceId) customFields.push({ name: 'Experience ID', value: experienceId });

    const reservation = await reservations.createReservation({
      details,
      reservee: {
        firstName,
        lastName: lastName ?? undefined,
        phone,
        email: email ?? undefined,
        customFields: customFields.length > 0 ? customFields : undefined,
      },
    });

    const reservationId = (reservation as any)?._id ?? (reservation as any)?.id ?? '';
    const price = parseFloat(String(pricePerGuest ?? '0'));
    const guests = parseInt(String(partySize), 10);

    if (experienceId && price > 0 && !isNaN(price)) {
      const checkout = await (createCheckout as any)({
        channelType: 'OTHER_PLATFORM',
        checkoutInfo: {
          buyerInfo: {
            email: email ?? undefined,
            contactDetails: {
              firstName,
              lastName: lastName ?? undefined,
              phone,
            },
          },
        },
        customLineItems: [{
          itemType: { preset: 'SERVICE' },
          productName: { original: experienceName ?? 'Experience Reservation' },
          price: price.toFixed(2),
          quantity: guests,
        }],
      });

      const checkoutId = checkout._id ?? checkout.checkoutId;
      const origin = reqUrl.origin;

      const { redirectSession } = await (redirects.createRedirectSession as any)({
        ecomCheckout: { checkoutId },
        callbacks: {
          postFlowUrl: { url: `${origin}/reserve/confirmed?ok=1&reservationId=${reservationId}` },
        },
      });

      return new Response(
        JSON.stringify({ redirect: (redirectSession as any).fullUrl, reservationId }),
        { status: 200 }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, status: (reservation as any)?.status }),
      { status: 200 }
    );
  } catch (err: any) {
    console.error('Reserve API error:', err?.message ?? err);
    return new Response(JSON.stringify({ error: err?.message ?? 'Reservation failed' }), { status: 500 });
  }
};
