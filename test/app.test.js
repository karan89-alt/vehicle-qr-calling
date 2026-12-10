const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('AROHA MVP: Hidden Secrets, UPI Phone Verification, Admin Approval, Funnel Analytics & QR Calling', async (t) => {
  const app = createApp({
    dbPath: ':memory:',
    adminPasscode: 'testpass99',
    freeCoupons: 'TESTFREE99',
    freeAccessMode: false,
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
  const svgText = await svgDl.text();
  assert.ok(svgText.includes('MANTRA HAPPY HOMES'));
  assert.ok(svgText.includes('PERMANENT ACCESS'));
  assert.ok(svgText.includes('Scan to Connect'));
  assert.ok(svgText.includes('data:image/jpeg;base64,'));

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

test('AROHA Temporary Free Access Mode (default): anyone can generate & download QRs without payment', async (t) => {
  const prevEnv = process.env.FREE_ACCESS_MODE;
  delete process.env.FREE_ACCESS_MODE;
  t.after(() => {
    if (prevEnv === undefined) delete process.env.FREE_ACCESS_MODE;
    else process.env.FREE_ACCESS_MODE = prevEnv;
  });

  const app = createApp({
    dbPath: ':memory:',
    adminPasscode: 'testpass99',
  });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Storefront bundles report freeAccess: true and free_open paymentMode
  const bundlesRes = await fetch(`${baseUrl}/api/store/bundles`);
  assert.equal(bundlesRes.status, 200);
  const bundlesJson = await bundlesRes.json();
  assert.equal(bundlesJson.freeAccess, true);
  assert.equal(bundlesJson.paymentMode, 'free_open');
  assert.ok(bundlesJson.bundles.length >= 4);

  // 2. Homepage renders free access support
  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.ok(homeHtml.includes('freeAccessBanner'));
  assert.ok(homeHtml.includes('applyPaymentModeUi'));

  // 3. Checkout with NO phone and NO coupon succeeds immediately & mints QRs
  const ckRes = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'bundle_4' }),
  });
  assert.equal(ckRes.status, 201);
  const order = await ckRes.json();
  assert.equal(order.mode, 'instant');
  assert.ok(order.orderUrl.startsWith('/order/'));

  const statusRes = await fetch(`${baseUrl}/api/orders/${order.orderId}/status?token=${order.accessToken}`);
  const statusJson = await statusRes.json();
  assert.equal(statusJson.paymentStatus, 'paid');
  assert.equal(statusJson.qrCount, 4);

  // 4. Order hub, print sheet, PNG, and SVG downloads work right away
  const hubHtml = await (await fetch(`${baseUrl}${order.orderUrl}`)).text();
  assert.ok(hubHtml.includes('STICKERS READY TO DOWNLOAD'));
  assert.ok(hubHtml.includes('₹0 FREE'));

  const printRes = await fetch(`${baseUrl}/print?orderId=${order.orderId}&token=${order.accessToken}`);
  assert.equal(printRes.status, 200);
  const printHtml = await printRes.text();
  assert.ok(printHtml.includes('AROHA Sticker Sheet'));

  const qrs = app.locals.store.listQrs({ orderId: order.orderId });
  assert.equal(qrs.length, 4);

  const pngDl = await fetch(`${baseUrl}/api/qrs/${qrs[0].id}/download?format=png`);
  assert.equal(pngDl.status, 200);
  assert.equal(pngDl.headers.get('content-type'), 'image/png');

  const svgDl = await fetch(`${baseUrl}/api/qrs/${qrs[0].id}/download?format=svg`);
  assert.equal(svgDl.status, 200);
  const svgBody = await svgDl.text();
  assert.ok(svgBody.includes('Mantra Happy Homes'));
  assert.ok(svgBody.includes('data:image/jpeg;base64,'));

  // 5. Activated QR works end-to-end
  const actRes = await fetch(`${baseUrl}/api/q/${qrs[0].id}/activate-permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vehicleNumber: 'DL01AB9999',
      mobileNumber: '9876543210',
      emergencyNumber: '9876543211',
    }),
  });
  assert.equal(actRes.status, 201);
  const callRes = await fetch(`${baseUrl}/api/q/${qrs[0].id}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'primary' }),
  });
  assert.equal(callRes.status, 200);
  assert.equal((await callRes.json()).dialUri, 'tel:+919876543210');

  // 6. Admin dashboard reports freeOpenOrders and freeAccessMode
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'testpass99' }),
  });
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];
  const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Cookie: cookie } });
  const dash = await dashRes.json();
  assert.equal(dash.stats.freeOpenOrders, 1);
  assert.equal(dash.stats.freeCouponOrders, 0);
  assert.equal(dash.integrations.freeAccessMode, true);
  assert.equal(dash.integrations.paymentMode, 'free_open');
});

test('FREE_ACCESS_MODE=false restores payment requirement via environment variable', async (t) => {
  const prevEnv = process.env.FREE_ACCESS_MODE;
  process.env.FREE_ACCESS_MODE = 'false';
  t.after(() => {
    if (prevEnv === undefined) delete process.env.FREE_ACCESS_MODE;
    else process.env.FREE_ACCESS_MODE = prevEnv;
  });

  const app = createApp({ dbPath: ':memory:' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const bundlesJson = await (await fetch(`${baseUrl}/api/store/bundles`)).json();
  assert.equal(bundlesJson.freeAccess, false);
  assert.equal(bundlesJson.paymentMode, 'upi_manual');

  const noPhoneCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'single_1' }),
  });
  assert.equal(noPhoneCk.status, 400);
});

test('AROHA Tier-2 Society Page (/society): free Permanent & Temporary QRs always unlocked', async (t) => {
  const app = createApp({
    dbPath: ':memory:',
    adminPasscode: 'testpass99',
    freeAccessMode: false, // Even if B2C store is in paid mode, Society page remains free
  });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Main storefront links to /society at top right
  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.ok(homeHtml.includes('href="/society"'));
  assert.ok(homeHtml.includes('For Societies'));

  // 2. Society page renders Tier-2 residential copy & links back to /
  const socRes = await fetch(`${baseUrl}/society`);
  assert.equal(socRes.status, 200);
  const socHtml = await socRes.text();
  assert.ok(socHtml.includes('TIER-2 RESIDENTIAL SOCIETIES'));
  assert.ok(socHtml.includes('For Individuals'));
  assert.ok(socHtml.includes('/images/society-hero.jpg'));
  assert.ok(socHtml.includes('/images/society-visitor.jpg'));

  // 3. Society bundles endpoint exposes both permanent & temporary packs
  const socBundles = await (await fetch(`${baseUrl}/api/society/bundles`)).json();
  assert.equal(socBundles.freeAccess, true);
  assert.ok(socBundles.bundles.some((b) => b.id === 'society_perm_test' && b.qrType === 'permanent'));
  assert.ok(socBundles.bundles.some((b) => b.id === 'society_temp_test' && b.qrType === 'temporary'));

  // 4. Instant free checkout for Test Permanent Society QR
  const permCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'society_perm_test',
      customNote: 'Shanti Niketan Colony',
      trafficSource: 'society',
    }),
  });
  assert.equal(permCk.status, 201);
  const permOrder = await permCk.json();
  assert.equal(permOrder.mode, 'instant');
  const permQrs = app.locals.store.listQrs({ orderId: permOrder.orderId });
  assert.equal(permQrs.length, 1);
  assert.equal(permQrs[0].qr_type, 'permanent');

  // 5. Instant free checkout for Temporary Society Pack (4 QRs)
  const tempCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bundleId: 'society_temp_4',
      customNote: 'Vasant Vihar Gate 1',
    }),
  });
  assert.equal(tempCk.status, 201);
  const tempOrder = await tempCk.json();
  assert.equal(tempOrder.mode, 'instant');

  const tempHubHtml = await (await fetch(`${baseUrl}${tempOrder.orderUrl}`)).text();
  assert.ok(tempHubHtml.includes('STICKERS READY TO DOWNLOAD'));
  assert.ok(tempHubHtml.includes('Back to Society Page'));
  assert.ok(tempHubHtml.includes('TEMPORARY'));
  assert.ok(tempHubHtml.includes('Vasant Vihar Gate 1'));

  const tempQrs = app.locals.store.listQrs({ orderId: tempOrder.orderId });
  assert.equal(tempQrs.length, 4);
  assert.equal(tempQrs[0].qr_type, 'temporary');

  // Activate temporary visitor QR & verify call works
  const actTemp = await fetch(`${baseUrl}/api/q/${tempQrs[0].id}/activate-temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: '9876500111', durationHours: 4 }),
  });
  assert.equal(actTemp.status, 201);

  const callTemp = await fetch(`${baseUrl}/api/q/${tempQrs[0].id}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'primary' }),
  });
  assert.equal(callTemp.status, 200);
  assert.equal((await callTemp.json()).dialUri, 'tel:+919876500111');

  // 6. Admin dashboard tracks societyFreeOrders separately
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'testpass99' }),
  });
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];
  const dash = await (await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Cookie: cookie } })).json();
  assert.equal(dash.stats.societyFreeOrders, 2);
  assert.equal(dash.stats.freeCouponOrders, 0);
});

test('Mantra Happy Homes Stickers & Activation Fields (Permanent & Temporary)', async (t) => {
  const app = createApp({
    dbPath: ':memory:',
    adminPasscode: 'testpass99',
  });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Create 1 Permanent and 1 Temporary QR
  const permCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'society_perm_test' }),
  });
  assert.equal(permCk.status, 201);
  const permOrder = await permCk.json();
  const permQr = app.locals.store.listQrs({ orderId: permOrder.orderId })[0];

  const tempCk = await fetch(`${baseUrl}/api/orders/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundleId: 'society_temp_test' }),
  });
  assert.equal(tempCk.status, 201);
  const tempOrder = await tempCk.json();
  const tempQr = app.locals.store.listQrs({ orderId: tempOrder.orderId })[0];

  // 2. Verify SVG & PNG downloads embed the exact 935x1024 template and generate unique QR matrices per ID
  const permSvg = await (await fetch(`${baseUrl}/api/qrs/${permQr.id}/download?format=svg`)).text();
  assert.ok(permSvg.includes('viewBox="0 0 935 1024"'));
  assert.ok(permSvg.includes('MANTRA HAPPY HOMES'));
  assert.ok(permSvg.includes('PERMANENT ACCESS'));
  assert.ok(permSvg.includes('Scan to Connect'));
  assert.ok(permSvg.includes('data:image/jpeg;base64,'));

  const tempSvg = await (await fetch(`${baseUrl}/api/qrs/${tempQr.id}/download?format=svg`)).text();
  assert.ok(tempSvg.includes('viewBox="0 0 935 1024"'));
  assert.ok(tempSvg.includes('MANTRA HAPPY HOMES'));
  assert.ok(tempSvg.includes('TEMPORARY ACCESS'));
  assert.ok(tempSvg.includes('Scan to Connect'));
  assert.ok(tempSvg.includes('data:image/jpeg;base64,'));
  assert.notEqual(permSvg.match(/<path d="([^"]+)"/)?.[1], tempSvg.match(/<path d="([^"]+)"/)?.[1]);

  const permPngRes = await fetch(`${baseUrl}/api/qrs/${permQr.id}/download?format=png`);
  assert.equal(permPngRes.status, 200);
  assert.equal(permPngRes.headers.get('content-type'), 'image/png');
  const permPngBuf = Buffer.from(await permPngRes.arrayBuffer());
  assert.deepEqual(permPngBuf.subarray(0, 4), Buffer.from([137, 80, 78, 71]));
  assert.equal(permPngBuf.readUInt32BE(16), 935);
  assert.equal(permPngBuf.readUInt32BE(20), 1024);

  const tempPngRes = await fetch(`${baseUrl}/api/qrs/${tempQr.id}/download?format=png`);
  assert.equal(tempPngRes.status, 200);
  const tempPngBuf = Buffer.from(await tempPngRes.arrayBuffer());
  assert.deepEqual(tempPngBuf.subarray(0, 4), Buffer.from([137, 80, 78, 71]));
  assert.equal(tempPngBuf.readUInt32BE(16), 935);
  assert.equal(tempPngBuf.readUInt32BE(20), 1024);
  assert.notEqual(Buffer.compare(permPngBuf, tempPngBuf), 0);

  // 3. Scan page contains Mantra Happy Homes header, Access Labels, and Exact Requested Form Fields
  const permScanHtml = await (await fetch(`${baseUrl}/q/${permQr.id}`)).text();
  assert.ok(permScanHtml.includes('Mantra Happy Homes'));
  assert.ok(permScanHtml.includes('PERMANENT ACCESS'));
  assert.ok(permScanHtml.includes('Your Name'));
  assert.ok(permScanHtml.includes('Vehicle No.'));
  assert.ok(permScanHtml.includes('Flat / Villa No.'));
  assert.ok(permScanHtml.includes('Mob. No.'));
  assert.ok(permScanHtml.includes('Alt No.'));
  assert.ok(permScanHtml.includes('Are you Tenant or Flat / Villa Owner?'));
  assert.ok(permScanHtml.includes('Flat / Villa Owner'));
  assert.ok(permScanHtml.includes('Tenant'));

  const tempScanHtml = await (await fetch(`${baseUrl}/q/${tempQr.id}`)).text();
  assert.ok(tempScanHtml.includes('Mantra Happy Homes'));
  assert.ok(tempScanHtml.includes('TEMPORARY ACCESS'));
  assert.ok(tempScanHtml.includes('Vehicle No.'));
  assert.ok(tempScanHtml.includes('Mob. No.'));
  assert.ok(tempScanHtml.includes('(Optional)'));
  assert.ok(tempScanHtml.includes('Flat / Villa No.'));

  // 4. Reject invalid residentType on permanent activation
  const badResType = await fetch(`${baseUrl}/api/q/${permQr.id}/activate-permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ownerName: 'Rohan Mehta',
      vehicleNumber: 'RJ14AB4321',
      flatNumber: 'B-402',
      mobileNumber: '9876543210',
      altNumber: '9876543219',
      residentType: 'guest',
    }),
  });
  assert.equal(badResType.status, 400);

  // 5. Activate Permanent QR with all new Mantra Happy Homes fields
  const actPerm = await fetch(`${baseUrl}/api/q/${permQr.id}/activate-permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ownerName: 'Rohan Mehta',
      vehicleNumber: 'rj14ab4321',
      flatNumber: 'Villa 14',
      mobileNumber: '9876543210',
      altNumber: '9876543219',
      residentType: 'owner',
    }),
  });
  assert.equal(actPerm.status, 201);
  const permBody = await actPerm.json();
  assert.equal(permBody.qr.owner_name, 'Rohan Mehta');
  assert.equal(permBody.qr.vehicle_number, 'RJ14AB4321');
  assert.equal(permBody.qr.flat_number, 'Villa 14');
  assert.equal(permBody.qr.resident_type, 'owner');
  assert.equal(permBody.qr.has_alt, true);
  assert.equal(permBody.qr.mobile_number, undefined);

  // 6. Activate Temporary QR with vehicleNumber, mobileNumber, optional altNumber & flatNumber
  const actTemp = await fetch(`${baseUrl}/api/q/${tempQr.id}/activate-temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vehicleNumber: 'dl08ca1122',
      mobileNumber: '9811122334',
      altNumber: '',
      flatNumber: 'A-105',
      durationHours: 6,
    }),
  });
  assert.equal(actTemp.status, 201);
  const tempBody = await actTemp.json();
  assert.equal(tempBody.qr.vehicle_number, 'DL08CA1122');
  assert.equal(tempBody.qr.flat_number, 'A-105');
  assert.equal(tempBody.qr.has_alt, false);

  // 7. Admin dashboard, CSV export & Reset reflect new fields cleanly
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'testpass99' }),
  });
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];

  const dash = await (await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Cookie: cookie } })).json();
  const dashPerm = dash.qrs.find((q) => q.id === permQr.id);
  assert.equal(dashPerm.owner_name, 'Rohan Mehta');
  assert.equal(dashPerm.flat_number, 'Villa 14');
  assert.equal(dashPerm.resident_type, 'owner');
  assert.equal(dashPerm.mobile_number, '+919876543210');

  const csvText = await (await fetch(`${baseUrl}/api/admin/qrs/export.csv`, { headers: { Cookie: cookie } })).text();
  assert.ok(csvText.includes('owner_name,vehicle_number,flat_number,resident_type'));
  assert.ok(csvText.includes('Rohan Mehta,RJ14AB4321,Villa 14,owner'));
  assert.ok(csvText.includes('DL08CA1122,A-105'));

  const resetRes = await fetch(`${baseUrl}/api/admin/qrs/${permQr.id}/reset`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  assert.equal(resetRes.status, 200);
  const resetQr = (await resetRes.json()).qr;
  assert.equal(resetQr.status, 'unclaimed');
  assert.equal(resetQr.owner_name, '');
  assert.equal(resetQr.flat_number, '');
  assert.equal(resetQr.resident_type, '');
});
