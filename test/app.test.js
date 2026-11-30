const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('E-Commerce Storefront: Bundles ($2.99 & $4.00), Digital Print, POD Shipping, Admin & QR Calling', async (t) => {
  const app = createApp({ dbPath: ':memory:', adminPasscode: 'testpass99' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Public Storefront & Catalog Bundles
  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes('Sticker Bundles'));

  const catalogRes = await fetch(`${baseUrl}/api/store/bundles`);
  assert.equal(catalogRes.status, 200);
  const { bundles } = await catalogRes.json();
  const single = bundles.find((b) => b.id === 'single_1');
  const quad = bundles.find((b) => b.id === 'bundle_4');
  assert.equal(single.quantity, 1);
  assert.equal(single.priceUsd, 2.99);
  assert.equal(quad.quantity, 4);
  assert.equal(quad.priceUsd, 4);

  // 2. Digital Bundle Checkout (4-Sticker Bundle for $4.00) -> Instant Digital Print Hub
  const ck4 = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'bundle_4',
      fulfillmentType: 'digital',
      customerName: 'Aarav Patel',
      customerEmail: 'aarav@example.com',
      customerPhone: '9876543210',
    }),
  });
  assert.equal(ck4.status, 201);
  const order4 = await ck4.json();
  assert.ok(order4.orderId.startsWith('ORD-'));

  const hubRes = await fetch(`${baseUrl}${order4.orderUrl}`);
  assert.equal(hubRes.status, 200);
  const hubHtml = await hubRes.text();
  assert.ok(hubHtml.includes('4-Sticker Bundle (4 QR)'));
  assert.ok(hubHtml.includes('$4.00'));

  // Order-scoped Print Sheet requires valid token
  const badPrint = await fetch(`${baseUrl}/print?orderId=${order4.orderId}&token=wrong`);
  assert.equal(badPrint.status, 403);
  const goodPrint = await fetch(`${baseUrl}/print?orderId=${order4.orderId}&token=${order4.accessToken}`);
  assert.equal(goodPrint.status, 200);
  const printHtml = await goodPrint.text();
  assert.ok(printHtml.includes('PERMANENT QR'));

  // Extract QR IDs minted for this 4-sticker order
  const mintedQrs = app.locals.store.listQrs({ orderId: order4.orderId });
  assert.equal(mintedQrs.length, 4);
  const permId = mintedQrs[0].id;

  // Claim 1st sticker from bundle -> Call works, no phone digits leaked in /q/:id HTML
  const claim = await fetch(`${baseUrl}/api/q/${permId}/activate-permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vehicleNumber: 'MH12AB1234',
      mobileNumber: '9876543210',
      altNumber: '9876500001',
      emergencyNumber: '9876500002',
    }),
  });
  assert.equal(claim.status, 201);

  const scanHtml = await (await fetch(`${baseUrl}/q/${permId}`)).text();
  assert.ok(!scanHtml.includes('9876543210'));

  const callRes = await fetch(`${baseUrl}/api/q/${permId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'emergency' }),
  });
  assert.equal(callRes.status, 200);
  assert.equal((await callRes.json()).dialUri, 'tel:+919876500002');

  // 3. Physical Print-on-Demand Checkout ($2.99 + $1.99 POD shipping)
  const badPod = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      fulfillmentType: 'pod_physical',
      customerName: 'Neha Singh',
      customerEmail: 'neha@example.com',
    }),
  });
  assert.equal(badPod.status, 400);

  const okPod = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      fulfillmentType: 'pod_physical',
      customerName: 'Neha Singh',
      customerEmail: 'neha@example.com',
      shippingAddress: '221B MG Road',
      shippingCity: 'Pune',
      shippingState: 'MH',
      shippingZip: '411001',
      shippingCountry: 'IN',
    }),
  });
  assert.equal(okPod.status, 201);
  const podOrder = await okPod.json();

  // Order Lookup works
  const lookup = await fetch(`${baseUrl}/api/orders/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: podOrder.orderId, email: 'neha@example.com' }),
  });
  assert.equal(lookup.status, 200);
  assert.ok((await lookup.json()).orderUrl.includes(podOrder.orderId));

  // 4. Temporary Pack Checkout + Auto-Expiry -> 9084718407
  const ckTemp = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'temp_4',
      fulfillmentType: 'digital',
      customerName: 'Gate User',
      customerEmail: 'gate@example.com',
    }),
  });
  assert.equal(ckTemp.status, 201);
  const tempOrder = await ckTemp.json();
  const tempQrs = app.locals.store.listQrs({ orderId: tempOrder.orderId });
  assert.equal(tempQrs.length, 4);
  const tempId = tempQrs[0].id;

  const actTemp = await fetch(`${baseUrl}/api/q/${tempId}/activate-temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: '9811122233', durationHours: 2 }),
  });
  assert.equal(actTemp.status, 201);

  app.locals.store.rawDb
    .prepare('UPDATE qr_codes SET expires_at = ? WHERE id = ?')
    .run(new Date(Date.now() - 60000).toISOString(), tempId);

  const expCall = await fetch(`${baseUrl}/api/q/${tempId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'primary' }),
  });
  assert.equal(expCall.status, 410);
  assert.ok((await expCall.json()).error.includes('9084718407'));

  // 5. PNG Sticker Download works
  const pngRes = await fetch(`${baseUrl}/api/qrs/${permId}/download?format=png`);
  assert.equal(pngRes.status, 200);
  assert.equal(pngRes.headers.get('content-type'), 'image/png');

  // 6. Store Admin Protection & POD Ship Tracking Update
  const unauthDash = await fetch(`${baseUrl}/api/admin/dashboard`);
  assert.equal(unauthDash.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'testpass99' }),
  });
  assert.equal(loginRes.status, 200);
  const cookieHeader = loginRes.headers.getSetCookie()[0].split(';')[0];

  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(dash.stats.totalOrders, 3);
  assert.equal(dash.stats.revenueUsd, '11.97');

  const shipRes = await fetch(`${baseUrl}/api/admin/orders/${podOrder.orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({ trackingNumber: 'IND-998877' }),
  });
  assert.equal(shipRes.status, 200);
  assert.equal((await shipRes.json()).order.pod_status, 'shipped');
});
