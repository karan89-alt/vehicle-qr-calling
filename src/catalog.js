const BUNDLES = [
  {
    id: 'single_1',
    name: 'Single Sticker',
    subtitle: '1 Vehicle · Lifetime',
    qrType: 'permanent',
    quantity: 1,
    priceInr: 299,
    pricePaise: 29900,
    podShippingPaise: 4900,
    badge: 'STARTER',
    highlight: false,
    features: ['1 Permanent QR', 'Vehicle + Mobile + Emergency', 'Instant Digital Download'],
  },
  {
    id: 'bundle_4',
    name: '4-Sticker Pack',
    subtitle: 'Best Value · Family Deal',
    qrType: 'permanent',
    quantity: 4,
    priceInr: 499,
    pricePaise: 49900,
    podShippingPaise: 4900,
    badge: 'BEST VALUE',
    highlight: true,
    features: ['4 Permanent QRs (₹125 each)', 'Cars · Bikes · Family', 'Digital + POD Eligible'],
  },
  {
    id: 'bundle_10',
    name: '10-Sticker Fleet',
    subtitle: 'Commercial · Fleet Pack',
    qrType: 'permanent',
    quantity: 10,
    priceInr: 699,
    pricePaise: 69900,
    podShippingPaise: 0,
    badge: 'FREE SHIPPING',
    highlight: false,
    features: ['10 Permanent QRs', 'Free Physical Shipping', 'Bulk PDF Print Sheet'],
  },
  {
    id: 'temp_4',
    name: 'Temporary 4-Pass',
    subtitle: 'Auto-Expiry Timed QRs',
    qrType: 'temporary',
    quantity: 4,
    priceInr: 99,
    pricePaise: 9900,
    podShippingPaise: 4900,
    badge: 'TIMED',
    highlight: false,
    features: ['4 Temporary QRs', 'Custom Expiry Hours', 'Auto-Locks After Expiry'],
  },
];

// Valid coupon codes — value = { type: 'free' } means 100% off
const COUPONS = {
  'KARAN@89': { type: 'free', label: 'VIP Pass — 100% OFF' },
};

function getBundleById(id) {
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
