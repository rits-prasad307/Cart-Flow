const REDACTED_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'secret',
  'authorization',
  'cookie',
  'razorpay_signature',
  'razorpaykeysecret',
  'resetpasswordtoken',
]);

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = REDACTED_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : redact(v);
    }
    return out;
  }
  return value;
}

export const logger = {
  info: (msg, meta) => {
    if (process.env.NODE_ENV === 'test') return;
    if (meta !== undefined) console.log(`[INFO] ${msg}`, redact(meta));
    else console.log(`[INFO] ${msg}`);
  },
  warn: (msg, meta) => {
    if (process.env.NODE_ENV === 'test') return;
    if (meta !== undefined) console.warn(`[WARN] ${msg}`, redact(meta));
    else console.warn(`[WARN] ${msg}`);
  },
  error: (msg, meta) => {
    if (meta !== undefined) console.error(`[ERROR] ${msg}`, redact(meta));
    else console.error(`[ERROR] ${msg}`);
  },
};
