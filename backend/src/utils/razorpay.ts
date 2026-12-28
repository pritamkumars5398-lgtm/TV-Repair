import crypto from 'crypto';
import Razorpay from 'razorpay';
import AppSetting from '../models/AppSetting';

export interface PaymentConfig {
  visitFee: number;
  taxPercent: number;
  includeGstInVisitFee: boolean;
  transportFeeSmall: number;
  transportFeeLarge: number;
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  visitFee: 250,
  taxPercent: 18,
  includeGstInVisitFee: false,
  transportFeeSmall: 450,
  transportFeeLarge: 750,
};

const isPlaceholder = (val?: string): boolean => {
  if (!val) return true;
  const trimmed = val.trim();
  return !trimmed || trimmed.includes('XXXXXXX') || trimmed.includes('dummy');
};

export const getRazorpayKeyId = (): string => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  return isPlaceholder(keyId) ? '' : keyId;
};

export const isRazorpayConfigured = (): boolean => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return !isPlaceholder(keyId) && !isPlaceholder(keySecret);
};

export const isWebhookConfigured = (): boolean => {
  return !isPlaceholder(process.env.RAZORPAY_WEBHOOK_SECRET);
};

export const getMaskedRazorpayStatus = () => {
  const keyId = getRazorpayKeyId();
  const keyIdMasked = keyId
    ? `${keyId.slice(0, 10)}...${keyId.slice(-4)}`
    : '';
  return {
    isConfigured: isRazorpayConfigured(),
    webhookConfigured: isWebhookConfigured(),
    keyIdMasked,
    mode: keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : 'unconfigured',
  };
};

export const getRazorpayClient = (): Razorpay | null => {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!.trim(),
    key_secret: process.env.RAZORPAY_KEY_SECRET!.trim(),
  });
};

export const createRazorpayOrder = async (params: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ orderId: string; amountInPaise: number; isMock: boolean }> => {
  const amountInPaise = Math.max(100, Math.round(params.amountInRupees * 100));
  const client = getRazorpayClient();

  if (!client) {
    return {
      orderId: `order_mock_${crypto.randomBytes(8).toString('hex')}`,
      amountInPaise,
      isMock: true,
    };
  }

  const order = await client.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: params.receipt.slice(0, 40),
    notes: params.notes,
  });

  return {
    orderId: order.id,
    amountInPaise: Number(order.amount) || amountInPaise,
    isMock: false,
  };
};

const safeHexCompare = (expected: string, actual: string): boolean => {
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(actual, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const verifyCheckoutSignature = (
  orderId: string,
  paymentId: string,
  signature: string
): boolean => {
  if (!isRazorpayConfigured()) {
    return true;
  }
  if (!orderId || !paymentId || !signature) return false;
  const generated = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!.trim())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeHexCompare(generated, signature.trim());
};

export const verifyWebhookSignature = (
  rawBody: Buffer | string,
  signature: string
): boolean => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || isPlaceholder(secret) || !signature) return false;
  const generated = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  return safeHexCompare(generated, signature.trim());
};

const sanitizeNonNegative = (val: unknown, fallback: number): number => {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : fallback;
};

export const getPaymentConfig = async (): Promise<PaymentConfig> => {
  const doc = await AppSetting.findOne({ key: 'payment_config' }).lean();
  const saved = (doc?.value || {}) as Partial<PaymentConfig>;
  return {
    visitFee: sanitizeNonNegative(saved.visitFee, DEFAULT_PAYMENT_CONFIG.visitFee),
    taxPercent: Math.min(100, sanitizeNonNegative(saved.taxPercent, DEFAULT_PAYMENT_CONFIG.taxPercent)),
    includeGstInVisitFee:
      typeof saved.includeGstInVisitFee === 'boolean'
        ? saved.includeGstInVisitFee
        : DEFAULT_PAYMENT_CONFIG.includeGstInVisitFee,
    transportFeeSmall: sanitizeNonNegative(saved.transportFeeSmall, DEFAULT_PAYMENT_CONFIG.transportFeeSmall),
    transportFeeLarge: sanitizeNonNegative(saved.transportFeeLarge, DEFAULT_PAYMENT_CONFIG.transportFeeLarge),
  };
};

export const savePaymentConfig = async (
  input: Partial<PaymentConfig>
): Promise<PaymentConfig> => {
  const current = await getPaymentConfig();
  const next: PaymentConfig = {
    visitFee: input.visitFee !== undefined ? sanitizeNonNegative(input.visitFee, current.visitFee) : current.visitFee,
    taxPercent:
      input.taxPercent !== undefined
        ? Math.min(100, sanitizeNonNegative(input.taxPercent, current.taxPercent))
        : current.taxPercent,
    includeGstInVisitFee:
      typeof input.includeGstInVisitFee === 'boolean'
        ? input.includeGstInVisitFee
        : current.includeGstInVisitFee,
    transportFeeSmall:
      input.transportFeeSmall !== undefined
        ? sanitizeNonNegative(input.transportFeeSmall, current.transportFeeSmall)
        : current.transportFeeSmall,
    transportFeeLarge:
      input.transportFeeLarge !== undefined
        ? sanitizeNonNegative(input.transportFeeLarge, current.transportFeeLarge)
        : current.transportFeeLarge,
  };

  await AppSetting.findOneAndUpdate(
    { key: 'payment_config' },
    { $set: { value: next } },
    { upsert: true, new: true }
  );
  return next;
};

export const calculateVisitFeeRupees = (config: PaymentConfig): number => {
  if (!config.includeGstInVisitFee) {
    return config.visitFee;
  }
  return Math.round(config.visitFee * (1 + config.taxPercent / 100));
};

export const calculateTransportFeeRupees = (
  tvSize: string | null | undefined,
  config: PaymentConfig
): number => {
  const match = String(tvSize || '').match(/\d+/);
  const inches = match ? parseInt(match[0], 10) : 0;
  const base = inches > 55 ? config.transportFeeLarge : config.transportFeeSmall;
  return Math.round(base * (1 + config.taxPercent / 100));
};
