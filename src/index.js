const os = require('node:os');

// Load local .env file if present (never required in production where Railway sets env vars)
try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile();
  }
} catch {
  // Ignore missing .env file
}

const { createApp } = require('./app');

function getLanIps() {
  const out = [];
  for (const [iface, list] of Object.entries(os.networkInterfaces())) {
    for (const entry of list || []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        out.push({ iface, ip: entry.address });
      }
    }
  }
  return out;
}

const PORT = Number(process.env.PORT) || 4500;
const app = createApp();

const server = app.listen(PORT, () => {
  console.log('\n================================================');
  console.log(' Simple Vehicle QR Calling System Running');
  console.log('================================================');
  console.log(` Generator Page : http://localhost:${PORT}/`);
  for (const item of getLanIps()) {
    console.log(` Phone Wi-Fi    : http://${item.ip}:${PORT}/ (${item.iface})`);
  }
  console.log('================================================\n');
});

function shutdown() {
  server.close(() => {
    app.locals.store.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
