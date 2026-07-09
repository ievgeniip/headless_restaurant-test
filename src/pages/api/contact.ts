import type { APIRoute } from 'astro';
import { submissions } from '@wix/forms';

const FORM_ID = '42cf1e7c-b289-4303-a773-ff4b0c8124f5';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { first_name, email, subject, message } = body;

    if (!first_name || !email || !message) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
    }

    await submissions.createSubmission(
      {
        formId: FORM_ID,
        submissions: { first_name, email, subject: subject ?? '', message },
      },
      { namespace: 'wix.form_app.form' }
    );

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err: any) {
    console.error('Contact form error:', err?.message ?? err);
    return new Response(JSON.stringify({ error: 'Submission failed' }), { status: 500 });
  }
};
