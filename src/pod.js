/**
 * Print-on-Demand (POD) fulfillment adapter.
 * Supports Printful API, custom POD webhook (Printify/Gelato/Zapier), or manual print queue.
 */
async function submitToPrintOnDemand({ order, qrs, baseUrl }) {
  const provider = (process.env.POD_PROVIDER || 'manual_queue').toLowerCase();
  const printFiles = qrs.map((q) => ({
    qrId: q.id,
    qrType: q.qr_type,
    pngUrl: `${baseUrl}/api/qrs/${q.id}/download?format=png`,
    scanUrl: `${baseUrl}/q/${q.id}`,
  }));

  if (provider === 'printful' && process.env.PRINTFUL_API_KEY) {
    const variantId = Number(process.env.PRINTFUL_STICKER_VARIANT_ID || 10163);
    const body = {
      external_id: order.id,
      recipient: {
        name: order.customer_name,
        address1: order.shipping_address,
        city: order.shipping_city,
        state_code: order.shipping_state,
        country_code: order.shipping_country || 'US',
        zip: order.shipping_zip,
        email: order.customer_email,
        phone: order.customer_phone,
      },
      items: printFiles.map((f) => ({
        variant_id: variantId,
        quantity: 1,
        name: `Vehicle QR Sticker (${f.qrId})`,
        files: [{ type: 'default', url: f.pngUrl }],
      })),
    };

    const res = await fetch('https://api.printful.com/orders', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PRINTFUL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        provider: 'printful',
        podStatus: 'pod_error',
        error: json.error?.message || `Printful HTTP ${res.status}`,
      };
    }
    return {
      ok: true,
      provider: 'printful',
      podStatus: 'submitted_to_pod',
      externalOrderId: String(json.result?.id || ''),
    };
  }

  if (provider === 'webhook' && process.env.POD_WEBHOOK_URL) {
    const res = await fetch(process.env.POD_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.POD_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.POD_WEBHOOK_TOKEN}` } : {}),
      },
      body: JSON.stringify({ order, printFiles }),
    });
    if (!res.ok) {
      return {
        ok: false,
        provider: 'webhook',
        podStatus: 'pod_error',
        error: `POD webhook HTTP ${res.status}`,
      };
    }
    const json = await res.json().catch(() => ({}));
    return {
      ok: true,
      provider: 'webhook',
      podStatus: 'submitted_to_pod',
      externalOrderId: String(json.id || order.id),
    };
  }

  return {
    ok: true,
    provider: 'manual_queue',
    podStatus: 'queued_for_print',
    externalOrderId: null,
  };
}

module.exports = { submitToPrintOnDemand };
