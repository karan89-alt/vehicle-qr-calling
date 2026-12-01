const BUNDLES = [
  {
    id: 'single_1_monthly',
    tierGroup: 'single',
    tierTitle: 'Single Vehicle',
    tierSubtitle: '1 Vehicle · Emergency Shield',
    billingCycle: 'monthly',
    billingLabel: 'Monthly',
    priceSuffix: '/ month',
    name: 'Single Vehicle (Monthly)',
    subtitle: '1 Vehicle · 30-Day Active Shield',
    qrType: 'permanent',
    durationHours: 720,
    customizable: false,
    quantity: 1,
    priceInr: 99,
    pricePaise: 9900,
    badge: 'MONTHLY · 1 QR',
    highlight: false,
    features: [
      { text: '1 Active QR Sticker (30 Days)', included: true },
      { text: '30 Call Every Month', included: true },
      { text: 'Unlimited Service', included: false },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: false },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'single_1',
    tierGroup: 'single',
    tierTitle: 'Single Vehicle',
    tierSubtitle: '1 Vehicle · Emergency Shield',
    billingCycle: 'lifetime',
    billingLabel: 'Lifetime',
    priceSuffix: 'one-time',
    name: 'Single Vehicle',
    subtitle: '1 Vehicle · Lifetime Shield',
    qrType: 'permanent',
    durationHours: null,
    customizable: false,
    quantity: 1,
    priceInr: 199,
    pricePaise: 19900,
    badge: 'LIFETIME · 1 QR',
    highlight: false,
    features: [
      { text: '1 Lifetime QR Sticker', included: true },
      { text: 'Unlimited Call', included: true },
      { text: 'Unlimited Service', included: true },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: false },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'bundle_4_monthly',
    tierGroup: 'family',
    tierTitle: '4-Sticker Family Pack',
    tierSubtitle: 'Cars, Bikes & Parents',
    billingCycle: 'monthly',
    billingLabel: 'Monthly',
    priceSuffix: '/ month',
    name: '4-Sticker Family Pack (Monthly)',
    subtitle: '4 QRs · 30-Day Active Shield',
    qrType: 'permanent',
    durationHours: 720,
    customizable: false,
    quantity: 4,
    priceInr: 159,
    pricePaise: 15900,
    badge: 'MONTHLY · 4 QRs',
    highlight: false,
    features: [
      { text: '4 Active QR Stickers (30 Days)', included: true },
      { text: '120 Call Every Month', included: true },
      { text: 'Unlimited Service', included: false },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: true },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'bundle_4',
    tierGroup: 'family',
    tierTitle: '4-Sticker Family Pack',
    tierSubtitle: 'Cars, Bikes & Parents · Most Popular',
    billingCycle: 'lifetime',
    billingLabel: 'Lifetime',
    priceSuffix: 'one-time',
    name: '4-Sticker Family Pack',
    subtitle: 'Cars, Bikes & Parents · Save 50%',
    qrType: 'permanent',
    durationHours: null,
    customizable: false,
    quantity: 4,
    priceInr: 399,
    pricePaise: 39900,
    badge: 'MOST CHOSEN · LIFETIME',
    highlight: true,
    features: [
      { text: '4 Lifetime QR Stickers (₹100 each)', included: true },
      { text: 'Unlimited Call', included: true },
      { text: 'Unlimited Service', included: true },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: true },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'bundle_10_monthly',
    tierGroup: 'fleet',
    tierTitle: '10-Sticker Fleet',
    tierSubtitle: 'Multi-Car & Commercial Fleet',
    billingCycle: 'monthly',
    billingLabel: 'Monthly',
    priceSuffix: '/ month',
    name: '10-Sticker Fleet (Monthly)',
    subtitle: '10 QRs · 30-Day Active Shield',
    qrType: 'permanent',
    durationHours: 720,
    customizable: false,
    quantity: 10,
    priceInr: 249,
    pricePaise: 24900,
    badge: 'MONTHLY · 10 QRs',
    highlight: false,
    features: [
      { text: '10 Active QR Stickers (30 Days)', included: true },
      { text: '400 Call Every Month', included: true },
      { text: 'Unlimited Service', included: false },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: true },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'bundle_10',
    tierGroup: 'fleet',
    tierTitle: '10-Sticker Fleet',
    tierSubtitle: 'Multi-Car & Commercial Fleet',
    billingCycle: 'lifetime',
    billingLabel: 'Lifetime',
    priceSuffix: 'one-time',
    name: '10-Sticker Fleet',
    subtitle: 'Multi-Car & Commercial Fleet',
    qrType: 'permanent',
    durationHours: null,
    customizable: false,
    quantity: 10,
    priceInr: 699,
    pricePaise: 69900,
    badge: 'BEST VALUE · LIFETIME',
    highlight: true,
    features: [
      { text: '10 Lifetime QR Stickers', included: true },
      { text: 'Unlimited Call', included: true },
      { text: 'Unlimited Service', included: true },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: true },
      { text: 'Instant Download', included: true },
    ],
  },
  {
    id: 'business_custom',
    tierGroup: 'custom',
    tierTitle: 'Business Custom',
    tierSubtitle: 'Tailored to Your Enterprise Requirement',
    billingCycle: 'custom',
    billingLabel: 'Enterprise',
    priceSuffix: 'one-time',
    name: 'Business Custom',
    subtitle: 'Tailored to Your Requirement',
    qrType: 'temporary',
    durationHours: null,
    customizable: true,
    quantity: 4,
    priceInr: 9999,
    pricePaise: 999900,
    badge: 'ENTERPRISE · 4 QRs',
    highlight: false,
    features: [
      { text: '4 Custom QRs (Timed or Lifetime)', included: true },
      { text: 'Unlimited Call', included: true },
      { text: 'Unlimited Service', included: true },
      { text: 'Owner + Alternate + Family Emergency', included: true },
      { text: 'Cover Family Car', included: true },
      { text: 'Instant Download', included: true },
    ],
  },
];

function getFreeCouponCodes(overrideCoupons) {
  const raw =
    overrideCoupons !== undefined
      ? overrideCoupons
      : process.env.VIP_COUPON_CODES || process.env.VIP_COUPON_CODE || '';
  if (Array.isArray(raw)) {
    return raw.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean);
  }
  return String(raw)
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
}

function getBundleById(id) {
  if (id === 'temp_4') return BUNDLES.find((b) => b.id === 'business_custom') || null;
  return BUNDLES.find((b) => b.id === id) || null;
}

function validateCoupon(code, overrideCoupons) {
  if (!code) return null;
  const upper = String(code).trim().toUpperCase();
  if (!upper) return null;
  const allowed = getFreeCouponCodes(overrideCoupons);
  if (!allowed.includes(upper)) return null;
  return { code: upper, type: 'free', label: 'VIP Pass — 100% OFF' };
}

module.exports = {
  BUNDLES,
  getBundleById,
  getFreeCouponCodes,
  validateCoupon,
};
