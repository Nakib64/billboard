export interface SslInitResult {
  mode: 'sslcommerz' | 'mock';
  gatewayUrl: string;
  sessionKey?: string;
}

export interface SslValidationResult {
  valid: boolean;
  valId: string;
  amount: number;
  paymentMethod: string;
  raw: string;
}

export function isSslCommerzConfigured(): boolean {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASS);
}

function getBaseUrls() {
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === 'true';
  return {
    initUrl: isLive
      ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php',
    validationUrl: isLive
      ? 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php'
      : 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php',
  };
}

export async function initiateSslCommerzPayment(params: {
  tranId: string;
  amountBdt: number;
  customerName: string;
  customerEmail: string;
  appBaseUrl: string;
}): Promise<SslInitResult> {
  if (!isSslCommerzConfigured()) {
    return {
      mode: 'mock',
      gatewayUrl: `${params.appBaseUrl}/takeover/mock-pay?tran_id=${encodeURIComponent(params.tranId)}`,
    };
  }

  const { initUrl } = getBaseUrls();
  const form = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID!,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASS!,
    total_amount: String(params.amountBdt),
    currency: 'BDT',
    tran_id: params.tranId,
    success_url: `${params.appBaseUrl}/api/payment/callback?status=success&tran_id=${encodeURIComponent(params.tranId)}`,
    fail_url: `${params.appBaseUrl}/api/payment/callback?status=fail&tran_id=${encodeURIComponent(params.tranId)}`,
    cancel_url: `${params.appBaseUrl}/api/payment/callback?status=cancel&tran_id=${encodeURIComponent(params.tranId)}`,
    ipn_url: `${params.appBaseUrl}/api/payment/ipn`,
    shipping_method: 'NO',
    product_name: 'BangladeshiValoManush Billboard Title',
    product_category: 'Digital',
    product_profile: 'non-physical-goods',
    cus_name: params.customerName || 'Anonymous',
    cus_email: params.customerEmail,
    cus_add1: 'Dhaka',
    cus_city: 'Dhaka',
    cus_postcode: '1200',
    cus_country: 'Bangladesh',
    cus_phone: '01700000000',
  });

  const res = await fetch(initUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const data = (await res.json()) as {
    status?: string;
    GatewayPageURL?: string;
    sessionkey?: string;
    failedreason?: string;
  };

  if (data.status !== 'SUCCESS' || !data.GatewayPageURL) {
    throw new Error(data.failedreason || 'SSLCommerz session initiation failed');
  }

  return {
    mode: 'sslcommerz',
    gatewayUrl: data.GatewayPageURL,
    sessionKey: data.sessionkey,
  };
}

export async function validateSslCommerzOnServer(params: {
  valId: string;
  tranId: string;
  expectedAmountBdt: number;
}): Promise<SslValidationResult> {
  if (!isSslCommerzConfigured()) {
    // Development mock validation when credentials aren't set
    if (params.valId.startsWith('MOCK-VAL-')) {
      return {
        valid: true,
        valId: params.valId,
        amount: params.expectedAmountBdt,
        paymentMethod: 'bKash (Sandbox Mock)',
        raw: JSON.stringify({ mock: true, tran_id: params.tranId, val_id: params.valId }),
      };
    }
    return {
      valid: false,
      valId: params.valId,
      amount: 0,
      paymentMethod: 'unknown',
      raw: JSON.stringify({ error: 'Invalid mock val_id' }),
    };
  }

  const { validationUrl } = getBaseUrls();
  const url = `${validationUrl}?val_id=${encodeURIComponent(params.valId)}&store_id=${encodeURIComponent(
    process.env.SSLCOMMERZ_STORE_ID!
  )}&store_passwd=${encodeURIComponent(process.env.SSLCOMMERZ_STORE_PASS!)}&format=json`;

  const res = await fetch(url, { method: 'GET', cache: 'no-store' });
  const data = (await res.json()) as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency?: string;
    card_type?: string;
  };

  const statusOk = data.status === 'VALID' || data.status === 'VALIDATED';
  const tranOk = data.tran_id === params.tranId;
  const amountNum = Number(data.amount ?? 0);
  const amountOk = amountNum >= params.expectedAmountBdt - 0.01;
  const currencyOk = !data.currency || data.currency === 'BDT';

  return {
    valid: Boolean(statusOk && tranOk && amountOk && currencyOk),
    valId: data.val_id || params.valId,
    amount: amountNum,
    paymentMethod: data.card_type || 'SSLCommerz',
    raw: JSON.stringify(data),
  };
}
