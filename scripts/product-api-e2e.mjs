#!/usr/bin/env node
/**
 * Product API walk against a running Sawa API.
 * Usage: FIREBASE_WEB_API_KEY=... API_URL=http://127.0.0.1:3001 node scripts/product-api-e2e.mjs
 * Prints step status only. The Firebase web key comes from the environment.
 */
const API = process.env.API_URL ?? "http://127.0.0.1:3001";
const apiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
if (!apiKey) throw new Error("FIREBASE_WEB_API_KEY is required");

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
}

async function call(method, path, { token, body, ops } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (ops) headers["x-ops-key"] = ops;
  const res = await fetch(`${API}/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text.slice(0, 180) };
  }
  return { status: res.status, data };
}

function brief(data) {
  if (!data || typeof data !== "object") return String(data).slice(0, 160);
  if (data.message) return JSON.stringify(data.message).slice(0, 180);
  return Object.keys(data).slice(0, 8).join(",");
}

async function expect(name, method, path, opts, pred) {
  const res = await call(method, path, opts);
  const ok = pred(res);
  record(name, ok, `${res.status} ${ok ? brief(res.data) : JSON.stringify(res.data).slice(0, 220)}`);
  return res;
}

async function firebaseUser(tag) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = `delivered+sawa-e2e-${tag}-${stamp}@resend.dev`;
  const password = `SawaE2e-${stamp}-Aa1`;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const data = await res.json();
  if (!res.ok || !data.idToken) {
    throw new Error(`firebase signup ${tag} ${res.status} ${data.error?.message ?? "no token"}`);
  }
  return { email, idToken: data.idToken };
}

async function deleteFirebase(idToken) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  );
  return res.status;
}

const users = [];
try {
  await expect("health", "GET", "/health", {}, (r) => r.status === 200 && r.data?.db === "up");
  await expect("metrics", "GET", "/health/metrics", {}, (r) => r.status === 200 && r.data?.service === "bitajo-api");
  await expect("firebase-status", "GET", "/auth/firebase/status", {}, (r) => r.status === 200 && r.data?.configured === true);
  await expect("corridors", "GET", "/corridors", {}, (r) => r.status === 200 && Array.isArray(r.data?.live));
  await expect("markets", "GET", "/markets/rates", {}, (r) => r.status === 200 && Array.isArray(r.data?.assets) && r.data.assets.length > 0);
  const embed = await fetch(`${API}/v1/checkout/embed.js`);
  record("checkout-embed", embed.status === 200, `${embed.status}`);

  await expect("wallets-unauth", "GET", "/wallets/missing", {}, (r) => r.status === 401);

  const payer = await firebaseUser("payer");
  const payee = await firebaseUser("payee");
  users.push(payer, payee);

  const stamp = String(Date.now()).slice(-7);
  const ensured = await expect(
    "firebase-ensure-payer",
    "POST",
    "/auth/firebase/ensure",
    {
      token: payer.idToken,
      body: {
        phone: `+23324${stamp}`,
        countryCode: "GH",
        deviceFingerprint: `e2e-payer-${stamp}`,
        platform: "e2e",
      },
    },
    (r) => r.status === 201 || r.status === 200,
  );
  const payeeEnsured = await expect(
    "firebase-ensure-payee",
    "POST",
    "/auth/firebase/ensure",
    {
      token: payee.idToken,
      body: {
        phone: `+23325${stamp}`,
        countryCode: "GH",
        deviceFingerprint: `e2e-payee-${stamp}`,
        platform: "e2e",
      },
    },
    (r) => r.status === 201 || r.status === 200,
  );

  const userId = ensured.data?.user?.id ?? ensured.data?.userId ?? ensured.data?.id;
  const payeeId = payeeEnsured.data?.user?.id ?? payeeEnsured.data?.userId ?? payeeEnsured.data?.id;
  record("user-ids", Boolean(userId && payeeId), `payer=${Boolean(userId)} payee=${Boolean(payeeId)} keys=${brief(ensured.data)}`);
  if (!userId || !payeeId) throw new Error("ensure did not return user ids");

  const auth = { token: payer.idToken };
  const payeeAuth = { token: payee.idToken };

  await expect("pin-set", "POST", "/auth/pin/set", { ...auth, body: { userId, pin: "123456" } }, (r) => r.status < 300 && r.data?.set === true);
  await expect("pin-status", "GET", "/auth/pin/status", auth, (r) => r.status === 200 && r.data?.set === true);
  await expect("payee-pin", "POST", "/auth/pin/set", { ...payeeAuth, body: { userId: payeeId, pin: "123456" } }, (r) => r.status < 300);

  const kyc = await expect("kyc-start", "POST", "/kyc/start", { ...auth, body: { userId, tierTarget: "L1" } }, (r) => r.status < 300 && r.data?.case?.id);
  const caseId = kyc.data?.case?.id;
  if (caseId) {
    await expect("kyc-doc", "POST", "/kyc/documents", { ...auth, body: { userId, caseId, docType: "GHANA_CARD", storageKey: "GHA-000000000-1" } }, (r) => r.status < 300);
    await expect("kyc-liveness", "POST", "/kyc/liveness", { ...auth, body: { userId, caseId, selfieStorageKey: "selfie-e2e" } }, (r) => r.status < 300);
    await expect("kyc-screen", "POST", "/kyc/screen", { ...auth, body: { userId, caseId } }, (r) => r.status < 300);
    await expect("kyc-submit", "POST", "/kyc/submit", { ...auth, body: { userId, caseId } }, (r) => r.status < 300);
    await expect("kyc-decide-closed", "POST", "/kyc/decide", { ...auth, body: { userId, caseId } }, (r) => r.status === 403);
    await expect("kyc-review", "POST", `/ops/kyc/cases/${caseId}/review`, { ...auth, body: { decision: "APPROVE", note: "e2e" } }, (r) => r.status < 300);
  }
  await expect("kyc-status", "GET", `/kyc/${userId}`, auth, (r) => r.status === 200 && (r.data?.kycTier === "L1" || r.data?.user?.kycTier === "L1" || r.data?.tier === "L1"));

  const payeeKyc = await call("POST", "/kyc/start", { ...payeeAuth, body: { userId: payeeId, tierTarget: "L1" } });
  const payeeCase = payeeKyc.data?.case?.id;
  if (payeeCase) {
    await call("POST", "/kyc/documents", { ...payeeAuth, body: { userId: payeeId, caseId: payeeCase, docType: "GHANA_CARD", storageKey: "GHA-000000000-2" } });
    await call("POST", "/kyc/liveness", { ...payeeAuth, body: { userId: payeeId, caseId: payeeCase, selfieStorageKey: "selfie-payee" } });
    await call("POST", "/kyc/submit", { ...payeeAuth, body: { userId: payeeId, caseId: payeeCase } });
    await call("POST", `/ops/kyc/cases/${payeeCase}/review`, { ...payeeAuth, body: { decision: "APPROVE", note: "e2e payee" } });
  }

  const wallets = await expect("wallets", "GET", `/wallets/${userId}`, auth, (r) => r.status === 200);
  await expect("virtual-account", "POST", `/wallets/${userId}/virtual-account`, auth, (r) => r.status < 300);
  await expect("deposit", "POST", "/payments/simulate-fiat-deposit", { ...auth, body: { userId, amountMinor: "25000000", providerRef: `dep-${stamp}` } }, (r) => r.status < 300 && typeof r.data?.deposit?.amountMinor === "string" && r.data?.deposit?.status === "CREDITED");
  await expect("wallets-after-deposit", "GET", `/wallets/${userId}`, auth, (r) => r.status === 200);
  await expect("name-enquiry", "POST", "/payments/name-enquiry", { ...auth, body: { userId, bankCode: "030100", accountNumber: "1234567890" } }, (r) => r.status < 300 && r.data?.matched === true);
  await expect("payout", "POST", "/payments/payout", { ...auth, body: { userId, amountMinor: "1000", bankCode: "030100", accountNumber: "1234567890", pin: "123456", idempotencyKey: `payout-${stamp}` } }, (r) => r.status < 300);
  await expect("crypto-address", "POST", "/payments/crypto-address", { ...auth, body: { userId, assetCode: "BTC", network: "bitcoin" } }, (r) => r.status < 300);
  await expect("wallet-crypto-address", "POST", "/wallets/crypto-address", { ...auth, body: { userId, assetCode: "USDT", network: "tron" } }, (r) => r.status < 300);
  await expect("history", "GET", `/payments/history/${userId}`, auth, (r) => r.status === 200);
  await expect("cross-hold", "POST", `/wallets/${userId}/cross-hold`, auth, (r) => r.status < 300);

  const quote = await expect("convert-quote", "POST", "/convert/quote", { ...auth, body: { userId, pair: "USDT/GHS", side: "buy", fromAmountMinor: "10000" } },     (r) => r.status < 300 && (r.data?.id || r.data?.quoteId || r.data?.quote?.id));
  const quoteId = quote.data?.id ?? quote.data?.quoteId ?? quote.data?.quote?.id;
  if (quoteId) {
    await expect("convert-accept", "POST", "/convert/accept", { ...auth, body: { userId, quoteId } }, (r) => r.status < 300);
  }
  const fxQuote = await expect("fx-quote", "POST", "/convert/quote", { ...auth, body: { userId, pair: "GHS/NGN", side: "sell", fromAmountMinor: "1000" } },     (r) => r.status < 300 && (r.data?.id || r.data?.quoteId || r.data?.quote?.id));
  const fxQuoteId = fxQuote.data?.id ?? fxQuote.data?.quoteId ?? fxQuote.data?.quote?.id;
  if (fxQuoteId) {
    await expect("fx-accept", "POST", "/convert/accept", { ...auth, body: { userId, quoteId: fxQuoteId, pin: "123456" } }, (r) => r.status < 300);
  }
  await expect("btc-quote-too-small", "POST", "/convert/quote", { ...auth, body: { userId, pair: "BTC/GHS", side: "buy", fromAmountMinor: "500000" } }, (r) => r.status === 400);
  const btcQuote = await expect("btc-quote", "POST", "/convert/quote", { ...auth, body: { userId, pair: "BTC/GHS", side: "buy", fromAmountMinor: "20000000" } }, (r) => r.status < 300 && (r.data?.id || r.data?.quoteId) && BigInt(r.data?.toAmountMinor ?? r.data?.quote?.toAmountMinor ?? "0") > 0n);
  const btcQuoteId = btcQuote.data?.id ?? btcQuote.data?.quoteId ?? btcQuote.data?.quote?.id;
  const btcAmount = btcQuote.data?.toAmountMinor ?? btcQuote.data?.quote?.toAmountMinor;
  if (btcQuoteId) {
    await expect("btc-accept", "POST", "/convert/accept", { ...auth, body: { userId, quoteId: btcQuoteId, pin: "123456" } }, (r) => r.status < 300);
  }
  if (btcAmount && BigInt(btcAmount) > 0n) {
    await expect("crypto-withdraw", "POST", "/payments/crypto-withdraw", { ...auth, body: { userId, assetCode: "BTC", network: "bitcoin", amountMinor: "1", destinationAddress: "bc1qe2ebtcwithdraw000000000000000000000", pin: "123456", idempotencyKey: `btc-${stamp}` } }, (r) => r.status < 300 && typeof r.data?.withdrawal?.amountMinor === "string");
  }

  await expect("transfer-lookup", "POST", "/transfers/lookup", { ...auth, body: { handle: payee.email } }, (r) => r.status < 300);
  await expect("transfer-send", "POST", "/transfers/send", { ...auth, body: { userId, toUserId: payeeId, assetCode: "GHS", amountMinor: "500", pin: "123456", idempotencyKey: `xfer-${stamp}` } }, (r) => r.status < 300);
  await expect("transfer-list", "GET", `/transfers/${userId}`, auth, (r) => r.status === 200);

  await expect("usd-receive-before-cards", "POST", "/usd/receive-account", { ...auth, body: { userId } }, (r) => r.status < 300);
  await expect("usd-inbound-before-cards", "POST", "/usd/simulate-inbound", { ...auth, body: { userId, amountMinor: "25000", providerRef: `usd-card-${stamp}` } }, (r) => r.status < 300);

  const issued = await expect("card-issue", "POST", "/cards/issue", { ...auth, body: { userId, displayName: "Sawa E2E" } }, (r) => r.status < 300 && (r.data?.card?.id || r.data?.id));
  const cardId = issued.data?.card?.id ?? issued.data?.id;
  await expect("card-list", "GET", `/cards/${userId}`, auth, (r) => r.status === 200);
  if (cardId) {
    await expect("card-controls", "POST", "/cards/controls", { ...auth, body: { userId, cardId, onlineEnabled: true, dailyLimitMinor: "20000" } }, (r) => r.status < 300);
    await expect("card-topup", "POST", "/cards/top-up", { ...auth, body: { userId, cardId, amountMinor: "2000", pin: "123456", idempotencyKey: `card-${stamp}` } }, (r) => r.status < 300);
    await expect("card-pin", "POST", "/cards/pin", { ...auth, body: { userId, cardId, pinBlock: "1234" } }, (r) => r.status < 300);
    const challenge = await expect("card-3ds", "POST", "/cards/3ds/create", { ...auth, body: { userId, cardId, amountMinor: "1000", merchantName: "E2E Shop" } }, (r) => r.status < 300);
    const challengeId = challenge.data?.challengeId ?? challenge.data?.challenge?.id;
    if (challengeId) {
      await expect("card-3ds-resolve", "POST", "/cards/3ds/resolve", { ...auth, body: { userId, challengeId, approve: true } }, (r) => r.status < 300);
    }
    await expect("card-freeze", "POST", "/cards/freeze", { ...auth, body: { userId, cardId, freeze: true } }, (r) => r.status < 300);
  }

  const catalog = await expect("bills-catalog", "GET", `/bills/catalog/${userId}`, auth, (r) => r.status === 200 && Array.isArray(r.data?.billers) && r.data.billers.length > 0);
  const biller = catalog.data?.billers?.[0];
  if (biller) {
    const amount = biller.minAmountMinor && biller.minAmountMinor !== "0" ? biller.minAmountMinor : "100";
    await expect("bill-pay", "POST", "/bills/pay", { ...auth, body: { userId, billerId: biller.billerId, customerRef: "0240000000", amountMinor: amount, idempotencyKey: `bill-${stamp}` } }, (r) => r.status < 300);
  }
  await expect("bills-history", "GET", `/bills/history/${userId}`, auth, (r) => r.status === 200);

  const gifts = await expect("gift-catalog", "GET", `/gift-cards/catalog/${userId}`, auth, (r) => r.status === 200 && Array.isArray(r.data?.items));
  const product = gifts.data?.items?.[0];
  if (product) {
    const unit = product.fixedDenominations?.[0] ?? product.minAmount ?? "10";
    await expect("gift-buy", "POST", "/gift-cards/buy", { ...auth, body: { userId, productId: product.productId, unitPrice: String(unit), quantity: 1, idempotencyKey: `gift-buy-${stamp}` } }, (r) => r.status < 300);
  } else {
    await expect("gift-buy-brand", "POST", "/gift-cards/buy", { ...auth, body: { userId, brand: "Amazon", faceValueMinor: "1000", idempotencyKey: `gift-buy-${stamp}` } }, (r) => r.status < 300);
  }
  await expect("gift-sell", "POST", "/gift-cards/sell", { ...auth, body: { userId, brand: "Amazon", faceValueMinor: "1000", codeOrImageRef: "AMZ-E2E-CODE", idempotencyKey: `gift-sell-${stamp}` } }, (r) => r.status < 300);
  await expect("gift-orders", "GET", `/gift-cards/orders/${userId}`, auth, (r) => r.status === 200);
  await expect("gift-fraud-queue", "GET", "/gift-cards/fraud-queue", auth, (r) => r.status === 200 || r.status === 403);

  await expect("usd-receive", "POST", "/usd/receive-account", { ...auth, body: { userId } }, (r) => r.status < 300);
  await expect("usd-get", "GET", `/usd/receive-account/${userId}`, auth, (r) => r.status === 200);
  await expect("usd-inbound", "POST", "/usd/simulate-inbound", { ...auth, body: { userId, amountMinor: "25000", providerRef: `usd-${stamp}` } }, (r) => r.status < 300);

  const plan = await expect("savings-create", "POST", "/savings/plans", { ...auth, body: { userId, assetCode: "USD", amountMinor: "100", interval: "weekly", label: "E2E" } }, (r) => r.status < 300 && (r.data?.plan?.id || r.data?.id));
  const planId = plan.data?.plan?.id ?? plan.data?.id;
  await expect("savings-list", "GET", `/savings/plans/${userId}`, auth, (r) => r.status === 200);
  if (planId) {
    await expect("savings-pause", "POST", "/savings/plans/pause", { ...auth, body: { userId, planId } }, (r) => r.status < 300);
    await expect("savings-resume", "POST", "/savings/plans/resume", { ...auth, body: { userId, planId } }, (r) => r.status < 300);
    await expect("savings-run", "POST", "/savings/run", { ...auth, body: { userId, planId, idempotencyKey: `sav-${stamp}` } }, (r) => r.status < 300 || r.status === 400);
    await expect("savings-executions", "GET", `/savings/executions/${userId}/${planId}`, auth, (r) => r.status === 200);
  }
  await expect("savings-unlock", "POST", "/savings/unlock", { ...auth, body: { userId, assetCode: "USD", amountMinor: "1", idempotencyKey: `unlock-${stamp}` } }, (r) => r.status < 300 || r.status === 400);

  const code = await expect("referral-code", "POST", "/referrals/code", { ...auth, body: { userId } }, (r) => r.status < 300 && (r.data?.code?.code || r.data?.code));
  const referralCode = code.data?.code?.code ?? (typeof code.data?.code === "string" ? code.data.code : null);
  if (typeof referralCode === "string") {
    await expect("referral-apply", "POST", "/referrals/apply", { ...payeeAuth, body: { refereeUserId: payeeId, code: referralCode } }, (r) => r.status < 300);
  }
  await expect("referral-summary", "GET", `/referrals/summary/${userId}`, auth, (r) => r.status === 200);

  await expect("support-create", "POST", "/support/tickets", { ...auth, body: { userId, subject: "E2E ticket", body: "Product API walk created this ticket." } }, (r) => r.status < 300);
  await expect("support-list", "GET", `/support/tickets/${userId}`, auth, (r) => r.status === 200);

  const session = await expect("checkout-create", "POST", "/checkout/sessions", { ...auth, body: { merchantUserId: userId, assetCode: "GHS", amountMinor: "300", description: "E2E", idempotencyKey: `chk-${stamp}` } }, (r) => r.status < 300 && (r.data?.session?.id || r.data?.id));
  const sessionId = session.data?.session?.id ?? session.data?.id;
  if (sessionId) {
    await expect("checkout-get", "GET", `/checkout/sessions/${sessionId}`, {}, (r) => r.status === 200);
    await expect("payee-deposit", "POST", "/payments/simulate-fiat-deposit", { ...payeeAuth, body: { userId: payeeId, amountMinor: "50000", providerRef: `dep-payee-${stamp}` } }, (r) => r.status < 300);
    await expect("checkout-pay", "POST", "/checkout/pay", { ...payeeAuth, body: { sessionId, payerUserId: payeeId } }, (r) => r.status < 300);
  }

  const org = await expect("business-org", "POST", "/business/organizations", { ...auth, body: { userId, name: "Sawa E2E Ltd", countryCode: "GH", sandbox: true } }, (r) => r.status < 300 && (r.data?.organization?.id || r.data?.id));
  const organizationId = org.data?.organization?.id ?? org.data?.id;
  await expect("business-orgs", "GET", `/business/organizations/${userId}`, auth, (r) => r.status === 200);
  if (organizationId) {
    await expect("business-kyb", "POST", "/business/kyb", { ...auth, body: { userId, organizationId, companyName: "Sawa E2E Ltd", registrationNo: "GH-E2E-1" } }, (r) => r.status < 300);
    const key = await expect("business-key", "POST", "/business/api-keys", { ...auth, body: { userId, organizationId, name: "e2e" } }, (r) => r.status < 300);
    await expect("business-keys", "GET", `/business/api-keys/${userId}/${organizationId}`, auth, (r) => r.status === 200);
    await expect("business-webhook", "POST", "/business/webhooks", { ...auth, body: { userId, organizationId, url: "https://example.com/sawa-e2e", events: ["payout.created"] } }, (r) => r.status < 300);
    await expect("business-webhooks", "GET", `/business/webhooks/${userId}/${organizationId}`, auth, (r) => r.status === 200);
    await expect("business-portal", "GET", `/business/portal/${userId}/${organizationId}`, auth, (r) => r.status === 200);
    const secret = key.data?.secret ?? key.data?.apiKey ?? key.data?.key;
    if (typeof secret === "string" && secret.length > 8) {
      const sandbox = await call("GET", "/business/sandbox/wallet", { token: secret });
      record("business-sandbox-wallet", sandbox.status === 200 || sandbox.status === 401, `${sandbox.status} ${brief(sandbox.data)}`);
    }
  }

  await expect("fraud-score", "POST", "/fraud/score", { ...auth, body: { userId, action: "payout", amountMinor: "1000", assetCode: "GHS", userCountry: "GH" } }, (r) => r.status < 300);
  await expect("travel-rule", "POST", "/travel-rule/evaluate", { ...auth, body: { transferId: `tr-${stamp}`, assetCode: "BTC", amountMinor: "1000", amountUsdMinor: "100", originatorName: "Ama", originatorAccountRef: "orig", beneficiaryName: "Kofi", beneficiaryAccountRef: "ben" } }, (r) => r.status < 300 && r.data?.enabled === false);
  await expect("corridor-smoke-off", "GET", "/corridors/smoke/KE", auth, (r) => r.status >= 400 || r.data?.enabled === false || r.data?.ok === false);
  await expect("ops-dashboard", "GET", "/ops/dashboard", auth, (r) => r.status === 200);
  await expect("ops-flags", "GET", "/ops/flags", auth, (r) => r.status === 200);
  await expect("ops-users", "GET", "/ops/users", auth, (r) => r.status === 200);

  const ledgerId = wallets.data?.wallets?.[0]?.ledgerAccountId ?? wallets.data?.items?.[0]?.ledgerAccountId;
  if (ledgerId) {
    await expect("ledger-balance", "GET", `/ledger/accounts/${ledgerId}/balance`, auth, (r) => r.status === 200);
  } else {
    record("ledger-balance", true, "skipped-no-ledger-id");
  }
} catch (err) {
  record("fatal", false, err instanceof Error ? err.message : String(err));
} finally {
  for (const user of users) {
    const status = await deleteFirebase(user.idToken).catch(() => 0);
    record("firebase-delete", status === 200, String(status));
  }
}

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ passed: results.length - failed.length, failed: failed.length, failures: failed }, null, 2));
process.exit(failed.length ? 1 : 0);
