const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('Airy Storefront: Scan. Call. Inform., Hidden Coupon API, Zero-Form Checkout & QR Calling', async (t) => {
  const app = createApp({ dbPath: ':memory:', adminPasscode: 'testpass99' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Homepage check: no left-top Inform In Emergency, no coupon secret leaked, no Name/Email fields
  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(!homeHtml.includes('Inform In Emergency'));
  assert.ok(!homeHtml.includes('INFORM IN EMERGENCY'));
  assert.ok(!homeHtml.includes('KARAN@89'));
  assert.ok(!homeHtml.includes('ckName'));
  assert.ok(!homeHtml.includes('ckEmail'));
  assert.ok(homeHtml.includes('Inform.'));
  assert.ok(homeHtml.includes('How To Activate After Download'));

  // 2. Server-side coupon validation endpoint
  const badCoup = await fetch(`${baseUrl}/api/store/validate-coupon`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ couponCode: 'INVALID123' }),
  });
  assert.equal((await badCoup.json()).valid, false);

  const okCoup = await fetch(`${baseUrl}/api/store/validate-coupon`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ couponCode: 'karan@89' }),
  });
  const coupData = await okCoup.json();
  assert.equal(coupData.valid, true);
  assert.equal(coupData.free, true);

  // 3. Zero-Form Checkout (no name/email required) -> ₹399 4-Sticker Pack
  const ck4 = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'bundle_4' }),
  });
  assert.equal(ck4.status, 201);
  const order4 = await ck4.json();
  assert.ok(order4.orderId.startsWith('ORD-'));

  const hubRes = await fetch(`${baseUrl}${order4.orderUrl}`);
  assert.equal(hubRes.status, 200);
  const hubHtml = await hubRes.text();
  assert.ok(hubHtml.includes('₹399'));

  const mintedQrs = app.locals.store.listQrs({ orderId: order4.orderId });
  assert.equal(mintedQrs.length, 4);
  const permId = mintedQrs[0].id;

  // Claim & Call -> Emergency number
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

  const callRes = await fetch(`${baseUrl}/api/q/${permId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'emergency' }),
  });
  assert.equal(callRes.status, 200);
  assert.equal((await callRes.json()).dialUri, 'tel:+919876500002');

  // 4. Business Custom Checkout with Permanent override & zero Name/Email
  const ckCust = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'business_custom',
      customQrType: 'permanent',
      customNote: 'Society Main Gate',
    }),
  });
  assert.equal(ckCust.status, 201);
  const custOrder = await ckCust.json();
  const custQrs = app.locals.store.listQrs({ orderId: custOrder.orderId });
  assert.equal(custQrs.length, 4);
  assert.equal(custQrs[0].qr_type, 'permanent');

  // 5. Coupon Checkout (zero Name/Email + KARAN@89 -> ₹0 FREE)
  const ckFree = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      couponCode: 'KARAN@89',
    }),
  });
  assert.equal(ckFree.status, 201);
  const freeOrder = await ckFree.json();
  const freeHubHtml = await (await fetch(`${baseUrl}${freeOrder.orderUrl}`)).text();
  assert.ok(freeHubHtml.includes('₹0 FREE'));

  // 6. Temporary expiry -> 9084718407
  const ckTemp = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'business_custom',
      customQrType: 'temporary',
    }),
  });
  assert.equal(ckTemp.status, 201);
  const tempQrs = app.locals.store.listQrs({ orderId: (await ckTemp.json()).orderId });
  const tempId = tempQrs[0].id;
  await fetch(`${baseUrl}/api/q/${tempId}/activate-temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: '9811122233', durationHours: 2 }),
  });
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
});
