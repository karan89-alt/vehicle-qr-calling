const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

test('Simple Vehicle QR Calling: Permanent, Temporary + Expiry Message (9084718407), Print & Download', async (t) => {
  const app = createApp({ dbPath: ':memory:' });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.store.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Generator UI loads
  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes('Permanent QR Generator'));
  assert.ok(homeHtml.includes('Temporary QR Generator'));

  // 2. Generate Permanent QR -> 1st scan registration (Vehicle, Mobile, Alt, Emergency) -> Call works
  const permRes = await fetch(`${baseUrl}/api/qrs/permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: 1 }),
  });
  assert.equal(permRes.status, 201);
  const permId = (await permRes.json()).qrs[0].id;

  const actPerm = await fetch(`${baseUrl}/api/q/${permId}/activate-permanent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vehicleNumber: 'MH12AB1234',
      mobileNumber: '9876543210',
      altNumber: '9876500001',
      emergencyNumber: '9876500002',
    }),
  });
  assert.equal(actPerm.status, 201);

  // Verify raw numbers never appear in scan HTML
  const permScanHtml = await (await fetch(`${baseUrl}/q/${permId}`)).text();
  assert.ok(!permScanHtml.includes('9876543210'));
  assert.ok(!permScanHtml.includes('9876500001'));
  assert.ok(!permScanHtml.includes('9876500002'));

  // Primary, Alt, and Emergency calls return tel: URIs
  for (const [targetType, expected] of [
    ['primary', 'tel:+919876543210'],
    ['alt', 'tel:+919876500001'],
    ['emergency', 'tel:+919876500002'],
  ]) {
    const cRes = await fetch(`${baseUrl}/api/q/${permId}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetType }),
    });
    assert.equal(cRes.status, 200);
    assert.equal((await cRes.json()).dialUri, expected);
  }

  // 3. Temporary QR (Blank -> 1st scan sets Mobile, Alt, Expiry Hours) -> Expires -> Shows 9084718407
  const tempRes = await fetch(`${baseUrl}/api/qrs/temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: 1 }),
  });
  assert.equal(tempRes.status, 201);
  const tempId = (await tempRes.json()).qrs[0].id;

  const actTemp = await fetch(`${baseUrl}/api/q/${tempId}/activate-temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobileNumber: '9811122233',
      altNumber: '9811122244',
      durationHours: 2,
    }),
  });
  assert.equal(actTemp.status, 201);

  const tempCallOk = await fetch(`${baseUrl}/api/q/${tempId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'alt' }),
  });
  assert.equal(tempCallOk.status, 200);
  assert.equal((await tempCallOk.json()).dialUri, 'tel:+919811122244');

  // Force expiration on tempId -> verify calling blocked (410) & screen payload has status === 'expired' + 9084718407
  app.locals.store.rawDb
    .prepare('UPDATE qr_codes SET expires_at = ? WHERE id = ?')
    .run(new Date(Date.now() - 60000).toISOString(), tempId);

  const expiredCall = await fetch(`${baseUrl}/api/q/${tempId}/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'primary' }),
  });
  assert.equal(expiredCall.status, 410);
  const expJson = await expiredCall.json();
  assert.equal(expJson.reason, 'expired');
  assert.ok(expJson.error.includes('9084718407'));

  const expiredScanHtml = await (await fetch(`${baseUrl}/q/${tempId}`)).text();
  assert.ok(expiredScanHtml.includes('"status":"expired"'));
  assert.ok(expiredScanHtml.includes('9084718407'));

  // Pre-filled Temporary QR creation from Generator page also works
  const preTemp = await fetch(`${baseUrl}/api/qrs/temporary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: '9822233344', durationHours: 1 }),
  });
  assert.equal(preTemp.status, 201);
  const preTempId = (await preTemp.json()).qrs[0].id;

  // 4. Print & Download PNG / SVG / CSV
  const pngRes = await fetch(`${baseUrl}/api/qrs/${permId}/download?format=png`);
  assert.equal(pngRes.status, 200);
  assert.equal(pngRes.headers.get('content-type'), 'image/png');
  const buf = Buffer.from(await pngRes.arrayBuffer());
  assert.ok(buf.length > 500);

  const printRes = await fetch(`${baseUrl}/print?ids=${permId},${tempId}`);
  assert.equal(printRes.status, 200);
  const printHtml = await printRes.text();
  assert.ok(printHtml.includes(permId));
  assert.ok(printHtml.includes(tempId));
  assert.ok(printHtml.includes('PERMANENT QR'));
  assert.ok(printHtml.includes('TEMPORARY QR'));

  const csvRes = await fetch(`${baseUrl}/api/qrs/export.csv`);
  assert.equal(csvRes.status, 200);
  const csv = await csvRes.text();
  assert.ok(csv.includes(`/q/${permId}`));
  assert.ok(csv.includes(`/q/${preTempId}`));
});
