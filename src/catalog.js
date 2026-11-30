const BUNDLES = [
  {
    id: 'single_1',
    name: 'Single Vehicle',
    subtitle: '1 Vehicle · Lifetime Shield',
    qrType: 'permanent',
    customizable: false,
    quantity: 1,
    priceInr: 299,
    pricePaise: 29900,
    badge: '1 VEHICLE',
    highlight: false,
    features: [
      '1 Lifetime Permanent QR Sticker',
      'Owner + Alternate + Emergency SOS',
      'Instant PNG, SVG & Print PDF',
    ],
  },
  {
    id: 'bundle_4',
    name: '4-Sticker Family Pack',
    subtitle: 'Cars, Bikes & Parents · Save 58%',
    qrType: 'permanent',
    customizable: false,
    quantity: 4,
    priceInr: 499,
    pricePaise: 49900,
    badge: 'MOST CHOSEN',
    highlight: true,
    features: [
      '4 Lifetime Permanent QRs (₹125 each)',
      'Front & Back Windshield Coverage',
      'Instant High-Res Print Sheet',
    ],
  },
  {
    id: 'bundle_10',
    name: '10-Sticker Fleet',
    subtitle: 'Multi-Car & Commercial Fleet',
    qrType: 'permanent',
    customizable: false,
    quantity: 10,
    priceInr: 699,
    pricePaise: 69900,
    badge: 'BEST VALUE · ₹70/QR',
    highlight: false,
    features: [
      '10 Lifetime Permanent QR Stickers',
      'Cover Family Cars, Helmets & Vans',
      'Bulk A4 Print Sheet Included',
    ],
  },
  {
    id: 'business_custom',
    name: 'Business Custom',
    subtitle: 'Tailored to Your Requirement',
    qrType: 'temporary',
    customizable: true,
    quantity: 4,
    priceInr: 99,
    pricePaise: 9900,
    badge: 'CUSTOM',
    highlight: false,
    features: [
      '4 Custom QRs (Timed or Permanent)',
      'Custom Purpose / Gate Note Support',
      'Ideal for Valet, Dealers & Visitors',
    ],
  },
];

const COUPONS = {
  'KARAN@89': { type: 'free', label: 'VIP Pass — 100% OFF' },
};

function getBundleById(id) {
  if (id === 'temp_4') return BUNDLES.find((b) => b.id === 'business_custom') || null;
  return BUNDLES.find((b) => b.id === id) || null;
}

function validateCoupon(code) {
  if (!code) return null;
  const upper = String(code).trim().toUpperCase();
  return COUPONS[upper] ? { code: upper, ...COUPONS[upper] } : null;
}

module.exports = {
  BUNDLES,
  COUPONS,
  getBundleById,
  validateCoupon,
};
