function normalizePhone(input) {
  if (typeof input !== 'string') return '';
  let cleaned = input.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';

  if (cleaned.startsWith('00')) cleaned = `+${cleaned.slice(2)}`;
  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1).replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : '';
  }

  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return '';
}

function isValidPhone(input) {
  return normalizePhone(input).length > 0;
}

function maskPhone(normalized) {
  const phone = normalizePhone(normalized) || String(normalized || '');
  if (!phone) return '';
  const tail = phone.slice(-4);
  if (phone.startsWith('+91') && phone.length === 13) return `+91 ••••••${tail}`;
  return `••••••${tail}`;
}

function normalizeVehicleNumber(input) {
  if (typeof input !== 'string') return '';
  return input.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

module.exports = {
  normalizePhone,
  isValidPhone,
  maskPhone,
  normalizeVehicleNumber,
};
