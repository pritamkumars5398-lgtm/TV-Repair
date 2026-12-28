export interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutParams {
  key?: string;
  amount: number;
  currency?: string;
  name?: string;
  description: string;
  orderId: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  onSuccess: (response: RazorpaySuccessResponse) => Promise<void> | void;
  onDismiss?: () => void;
  onFailed?: (reason: string) => void;
}

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof (window as any).Razorpay === 'function') return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof (window as any).Razorpay === 'function'), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      // In case script already finished loading just before listener attached
      setTimeout(() => resolve(typeof (window as any).Razorpay === 'function'), 400);
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(typeof (window as any).Razorpay === 'function');
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout(params: RazorpayCheckoutParams): Promise<void> {
  const loaded = await loadRazorpayScript();
  const RazorpayCtor = (window as any).Razorpay;
  if (!loaded || typeof RazorpayCtor !== 'function') {
    throw new Error('Unable to load Razorpay Checkout. Please check your internet connection and retry.');
  }

  const key = params.key || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!key) {
    throw new Error('Razorpay Key ID is not configured.');
  }

  const rzp = new RazorpayCtor({
    key,
    amount: params.amount,
    currency: params.currency || 'INR',
    name: params.name || 'RC RepairCart',
    description: params.description,
    order_id: params.orderId,
    prefill: params.prefill,
    theme: { color: '#2563eb' },
    handler: params.onSuccess,
    modal: {
      ondismiss: params.onDismiss,
    },
  });

  if (typeof rzp.on === 'function' && params.onFailed) {
    rzp.on('payment.failed', (resp: any) => {
      const msg =
        resp?.error?.description ||
        resp?.error?.reason ||
        'Payment failed. Please try again.';
      params.onFailed?.(msg);
    });
  }

  rzp.open();
}
