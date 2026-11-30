const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('Emergency Storefront: Scan. Call. Inform., INR (299/499/699/99), Business Custom, KARAN@89 & QR Calling', async (t) => {
  const app = createApp({ dbPath: ':memory:', adminPasscode: 'testpass99' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Homepage check: Scan. Call. Inform. storytelling + no POD/Order Tracking clutter
  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes('Scan. Call.'));
  assert.ok(homeHtml.includes('Inform In Emergency'));
  assert.ok(!homeHtml.includes('Print-on-Demand'));
  assert.ok(!homeHtml.includes('Find My Order'));

  // 2. Catalog — ₹299 / ₹499 / ₹699 / ₹99 Business Custom
  const catalogRes = await fetch(`${baseUrl}/api/store/bundles`);
  assert.equal(catalogRes.status, 200);
  const { bundles, currency } = await catalogRes.json();
  assert.equal(currency, 'INR');
  assert.equal(bundles.find((b) => b.id === 'single_1').priceInr, 299);
  assert.equal(bundles.find((b) => b.id === 'bundle_4').priceInr, 499);
  assert.equal(bundles.find((b) => b.id === 'bundle_10').priceInr, 699);
  const customPack = bundles.find((b) => b.id === 'business_custom');
  assert.equal(customPack.name, 'Business Custom');
  assert.equal(customPack.priceInr, 99);
  assert.equal(customPack.customizable, true);

  // 3. Digital Checkout — 4-Sticker Family Pack ₹499
  const ck4 = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'bundle_4',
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
  assert.ok(hubHtml.includes('₹499'));
  assert.ok(hubHtml.includes('DIGITAL READY'));

  // Order-scoped Print Sheet token protection
  const badPrint = await fetch(`${baseUrl}/print?orderId=${order4.orderId}&token=wrong`);
  assert.equal(badPrint.status, 403);
  const goodPrint = await fetch(`${baseUrl}/print?orderId=${order4.orderId}&token=${order4.accessToken}`);
  assert.equal(goodPrint.status, 200);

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

  const scanHtml = await (await fetch(`${baseUrl}/q/${permId}`)).text();
  assert.ok(!scanHtml.includes('9876543210'));

  const callRes = await fetch(`${baseUrl}/api/q/${permId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'emergency' }),
  });
  assert.equal(callRes.status, 200);
  assert.equal((await callRes.json()).dialUri, 'tel:+919876500002');

  // 4. Business Custom Checkout with permanent override & requirement note
  const ckCust = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'business_custom',
      customQrType: 'permanent',
      customNote: 'Society Main Gate',
      customerName: 'Neha Singh',
      customerEmail: 'neha@example.com',
    }),
  });
  assert.equal(ckCust.status, 201);
  const custOrder = await ckCust.json();
  const custQrs = app.locals.store.listQrs({ orderId: custOrder.orderId });
  assert.equal(custQrs.length, 4);
  assert.equal(custQrs[0].qr_type, 'permanent');
  const custHubHtml = await (await fetch(`${baseUrl}${custOrder.orderUrl}`)).text();
  assert.ok(custHubHtml.includes('Society Main Gate'));

  // 5. Coupon KARAN@89 → Free Order (₹0 FREE)
  const ckFree = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      couponCode: 'KARAN@89',
      customerName: 'VIP Tester',
      customerEmail: 'vip@example.com',
    }),
  });
  assert.equal(ckFree.status, 201);
  const freeOrder = await ckFree.json();
  const freeHubHtml = await (await fetch(`${baseUrl}${freeOrder.orderUrl}`)).text();
  assert.ok(freeHubHtml.includes('₹0 FREE'));

  // 6. Business Custom Temporary mode + Auto-Expiry -> 9084718407
  const ckTemp = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'business_custom',
      customQrType: 'temporary',
      customNote: 'Valet Parking',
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

  // 7. Admin Dashboard — INR revenue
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
  assert.equal(dash.stats.totalOrders, 4);
  assert.equal(dash.stats.revenueInr, '697.00');
});
