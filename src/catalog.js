const BUNDLES = [
  {
    id: 'single_1',
    name: 'Single Sticker',
    subtitle: '1 Vehicle · Lifetime Active',
    qrType: 'permanent',
    quantity: 1,
    priceUsd: 2.99,
    priceCents: 299,
    podShippingCents: 199,
    badge: 'STARTER',
    highlight: false,
    features: ['1 Permanent QR Sticker', 'Vehicle + Mob + Alt + Emergency', 'Instant Digital Print Ready'],
  },
  {
    id: 'bundle_4',
    name: '4-Sticker Bundle',
    subtitle: 'Tier 2 Deal · Get 4 Stickers',
    qrType: 'permanent',
    quantity: 4,
    priceUsd: 4.0,
    priceCents: 400,
    podShippingCents: 199,
    badge: 'MOST POPULAR',
    highlight: true,
    features: ['4 Permanent QR Stickers ($1.00 each)', 'Cars, Bikes & Family Vehicles', 'Instant Digital + POD Eligible'],
  },
  {
    id: 'bundle_10',
    name: '10-Sticker Fleet',
    subtitle: 'Multi-Car / Commercial Pack',
    qrType: 'permanent',
    quantity: 10,
    priceUsd: 7.99,
    priceCents: 799,
    podShippingCents: 0,
    badge: 'FREE SHIPPING',
    highlight: false,
    features: ['10 Permanent QR Stickers', 'Free POD Physical Shipping', 'Bulk PDF Print Sheet Included'],
  },
  {
    id: 'temp_4',
    name: '4-Pass Temporary Pack',
    subtitle: 'Auto-Expiring Timed QRs',
    qrType: 'temporary',
    quantity: 4,
    priceUsd: 2.99,
    priceCents: 299,
    podShippingCents: 199,
    badge: 'TIMED PASSES',
    highlight: false,
    features: ['4 Temporary Timed QR Stickers', 'Custom Expiry Hours per Scan', 'Auto-Locks to 9084718407'],
  },
];

function getBundleById(id) {
  return BUNDLES.find((b) => b.id === id) || null;
}

module.exports = {
  BUNDLES,
  getBundleById,
};
