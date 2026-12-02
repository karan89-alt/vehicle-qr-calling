const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('AROHA MVP: Hidden Secrets, UPI Phone Verification, Admin Approval, Funnel Analytics & QR Calling', async (t) => {
  const app = createApp({
    dbPath: ':memory:',
    adminPasscode: 'testpass99',
    freeCoupons: 'TESTFREE99',
  });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Homepage check with source tracking (?src=insta_reel1)
  const home = await fetch(`${baseUrl}/?src=insta_reel1`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(!homeHtml.includes('KARAN@89'));
  assert.ok(!homeHtml.includes('KARAN@ASWAL'));
  assert.ok(!homeHtml.includes('TESTFREE99'));
  assert.ok(!homeHtml.includes('ckName'));
  assert.ok(!homeHtml.includes('ckEmail'));
  assert.ok(homeHtml.includes('verifyPhone'));
  assert.ok(homeHtml.includes('PhonePe'));
  assert.ok(homeHtml.includes('Google Pay'));
  assert.ok(homeHtml.includes('Paytm'));
  assert.ok(homeHtml.includes('Inform.'));
  assert.ok(homeHtml.includes('TWO IMPORTANT WAYS TO CONNECT.'));
  assert.ok(homeHtml.includes('01 — A BETTER WAY TO HANDLE PARKING'));
  assert.ok(homeHtml.includes('02 — FOR THE PEOPLE WAITING AT HOME'));
  assert.ok(homeHtml.includes('WE SHARE THE SAME ROADS.'));

  // 2. Server-side coupon validation (no hardcoded old secret works)
  const oldCoup = await fetch(`${baseUrl}/api/store/validate-coupon`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ couponCode: 'KARAN@89' }),
  });
  assert.equal((await oldCoup.json()).valid, false);

  const okCoup = await fetch(`${baseUrl}/api/store/validate-coupon`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ couponCode: 'testfree99' }),
  });
  const coupData = await okCoup.json();
  assert.equal(coupData.valid, true);
  assert.equal(coupData.free, true);

  // 3. Funnel click tracking events
  for (const [eventName, bundleId] of [
    ['pack_click', 'bundle_4'],
    ['checkout_continue', 'bundle_4'],
    ['proceed_to_pay', 'bundle_4'],
    ['upi_app_click', 'bundle_4'],
    ['i_have_paid_click', 'bundle_4'],
    ['payment_submitted', 'bundle_4'],
  ]) {
    const ev = await fetch(`${baseUrl}/api/analytics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventName, bundleId, source: 'insta_reel1' }),
    });
    assert.equal(ev.status, 200);
  }

  // 4. Paid UPI Checkout MUST require valid mobile number
  const noPhoneCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'bundle_4', trafficSource: 'insta_reel1' }),
  });
  assert.equal(noPhoneCk.status, 400);

  // 5. Paid UPI Checkout WITH phone -> Pending Approval (0 QRs minted yet)
  const ck4 = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'bundle_4',
      customerPhone: '9876543210',
      paymentRefInput: 'UTR4821',
      trafficSource: 'insta_reel1',
    }),
  });
  assert.equal(ck4.status, 201);
  const order4 = await ck4.json();
  assert.equal(order4.mode, 'pending_approval');
  assert.ok(order4.orderId.startsWith('ORD-'));
  assert.equal(app.locals.store.listQrs({ orderId: order4.orderId }).length, 0);

  // Order hub shows pending verification, WhatsApp fast-approval option, and print is blocked until approved
  const pendingHtml = await (await fetch(`${baseUrl}${order4.orderUrl}`)).text();
  assert.ok(pendingHtml.includes('PAYMENT VERIFICATION PENDING'));
  assert.ok(pendingHtml.includes('https://wa.me/919456161548?text='));
  assert.ok(!pendingHtml.includes('STICKERS READY TO DOWNLOAD'));

  const pendingPrint = await fetch(`${baseUrl}/print?orderId=${order4.orderId}&token=${order4.accessToken}`);
  assert.equal(pendingPrint.status, 403);

  const stPending = await (await fetch(`${baseUrl}/api/orders/${order4.orderId}/status?token=${order4.accessToken}`)).json();
  assert.equal(stPending.paymentStatus, 'pending');
  assert.equal(stPending.qrCount, 0);

  // 6. Admin login + Approve Order -> Mints 4 QRs and unlocks order page
  const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'KARAN@ASWAL' }),
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'testpass99' }),
  });
  assert.equal(goodLogin.status, 200);
  const adminCookie = goodLogin.headers.get('set-cookie').split(';')[0];

  const approveRes = await fetch(`${baseUrl}/api/admin/orders/${order4.orderId}/approve`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(approveRes.status, 200);

  const stPaid = await (await fetch(`${baseUrl}/api/orders/${order4.orderId}/status?token=${order4.accessToken}`)).json();
  assert.equal(stPaid.paymentStatus, 'paid');
  assert.equal(stPaid.qrCount, 4);

  const hubHtml = await (await fetch(`${baseUrl}${order4.orderUrl}`)).text();
  assert.ok(hubHtml.includes('STICKERS READY TO DOWNLOAD'));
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

  const scanHtml = await (await fetch(`${baseUrl}/q/${permId}`)).text();
  assert.ok(scanHtml.includes('Call Owner Politely'));
  assert.ok(scanHtml.includes('Call Waiting Family Now'));

  const pngDl = await fetch(`${baseUrl}/api/qrs/${permId}/download?format=png`);
  assert.equal(pngDl.status, 200);
  assert.equal(pngDl.headers.get('content-type'), 'image/png');
  const svgDl = await fetch(`${baseUrl}/api/qrs/${permId}/download?format=svg`);
  assert.equal(svgDl.status, 200);
  assert.ok((await svgDl.text()).includes('Call Family'));

  // 7. Reject Order Flow
  const ckRej = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'single_1', customerPhone: '9876543211' }),
  });
  const rejOrder = await ckRej.json();
  const rejRes = await fetch(`${baseUrl}/api/admin/orders/${rejOrder.orderId}/reject`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(rejRes.status, 200);
  const rejHtml = await (await fetch(`${baseUrl}${rejOrder.orderUrl}`)).text();
  assert.ok(rejHtml.includes('PAYMENT NOT VERIFIED'));
  assert.equal(app.locals.store.listQrs({ orderId: rejOrder.orderId }).length, 0);

  // 8. Free VIP Coupon Checkout -> Instant Paid (₹0 FREE)
  const ckFree = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'single_1',
      couponCode: 'TESTFREE99',
    }),
  });
  assert.equal(ckFree.status, 201);
  const freeOrder = await ckFree.json();
  assert.equal(freeOrder.mode, 'instant');
  const freeHubHtml = await (await fetch(`${baseUrl}${freeOrder.orderUrl}`)).text();
  assert.ok(freeHubHtml.includes('₹0 FREE'));

  // 9. Business Custom Coupon Checkout with Temporary expiry -> 9084718407
  const ckTemp = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'business_custom',
      customQrType: 'temporary',
      couponCode: 'TESTFREE99',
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

  // 10. Admin Dashboard Analytics check
  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(dash.stats.approvedPaidOrders, 1);
  assert.equal(dash.stats.freeCouponOrders, 2);
  assert.equal(dash.stats.rejectedOrders, 1);
  assert.equal(dash.analytics.funnel.i_have_paid_click.total, 1);
  assert.equal(dash.analytics.funnel.payment_submitted.total, 1);
  const instaRow = dash.analytics.bySource.find((s) => s.source === 'insta_reel1');
  assert.ok(instaRow);
  assert.equal(instaRow.approvedPaidOrders, 1);
});

test('Admin login fails safely with 503 if ADMIN_PASSCODE is unconfigured', async (t) => {
  const app = createApp({ dbPath: ':memory:', adminPasscode: '' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'anything' }),
  });
  assert.equal(res.status, 503);
});
