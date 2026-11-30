const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('INR Storefront: ₹299/₹499/₹699/₹99, Coupon KARAN@89, Digital Print, POD, Admin & QR Calling', async (t) => {
  const app = createApp({ dbPath: ':memory:', adminPasscode: 'testpass99' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Catalog — INR prices
  const catalogRes = await fetch(`${baseUrl}/api/store/bundles`);
  assert.equal(catalogRes.status, 200);
  const { bundles, currency } = await catalogRes.json();
  assert.equal(currency, 'INR');
  const single = bundles.find((b) => b.id === 'single_1');
  const quad = bundles.find((b) => b.id === 'bundle_4');
  const fleet = bundles.find((b) => b.id === 'bundle_10');
  const temp = bundles.find((b) => b.id === 'temp_4');
  assert.equal(single.priceInr, 299);
  assert.equal(quad.priceInr, 499);
  assert.equal(fleet.priceInr, 699);
  assert.equal(temp.priceInr, 99);

  // 2. Digital Checkout — 4-Sticker ₹499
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
  const mintedQrs = app.locals.store.listQrs({ orderId: order4.orderId });
  assert.equal(mintedQrs.length, 4);
  const permId = mintedQrs[0].id;

  // Claim & Call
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

  // 3. POD Checkout — ₹299 + ₹49 shipping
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

  // Order Lookup
  const lookup = await fetch(`${baseUrl}/api/orders/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: podOrder.orderId, email: 'neha@example.com' }),
  });
  assert.equal(lookup.status, 200);

  // 4. Coupon KARAN@89 → Free Order
  const ckFree = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      fulfillmentType: 'digital',
      couponCode: 'KARAN@89',
      customerName: 'VIP Tester',
      customerEmail: 'vip@example.com',
    }),
  });
  assert.equal(ckFree.status, 201);
  const freeOrder = await ckFree.json();
  assert.ok(freeOrder.orderId.startsWith('ORD-'));

  // Invalid coupon still charges
  const ckBad = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      fulfillmentType: 'digital',
      couponCode: 'WRONG_CODE',
      customerName: 'Normal User',
      customerEmail: 'norm@example.com',
    }),
  });
  assert.equal(ckBad.status, 201);

  // 5. Temporary Pack + Expiry → 9084718407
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

  // 6. Admin Dashboard — INR revenue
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
  assert.equal(dash.stats.totalOrders, 5);
  assert.ok(dash.stats.revenueInr);

  const shipRes = await fetch(`${baseUrl}/api/admin/orders/${podOrder.orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({ trackingNumber: 'IND-998877' }),
  });
  assert.equal(shipRes.status, 200);
  assert.equal((await shipRes.json()).order.pod_status, 'shipped');
});
