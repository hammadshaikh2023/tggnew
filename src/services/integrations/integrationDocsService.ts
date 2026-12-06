/**
 * The Great Garden School OS - Integration Documentation & OpenAPI Service
 * Phase 22B: Developer documentation, OpenAPI specs, webhook security guides, and provider setup playbooks.
 */

export interface ApiEndpointSpec {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  summary: string;
  description: string;
  category: string;
  requiredScope: string;
  rateLimitTier: string;
  parameters?: { name: string; in: 'query' | 'header' | 'path'; required: boolean; description: string; type: string }[];
  requestBodyExample?: any;
  response200Example: any;
  errorExamples?: { code: number; message: string }[];
}

export interface ProviderSetupGuide {
  providerKey: string;
  displayName: string;
  category: string;
  prerequisites: string[];
  steps: {
    stepNumber: number;
    title: string;
    instructions: string;
    codeSnippet?: string;
    cautionNote?: string;
  }[];
}

export const API_ENDPOINTS_SPEC: ApiEndpointSpec[] = [
  {
    method: 'GET',
    path: '/api/v1/students',
    summary: 'List Enrolled Students',
    description: 'Retrieves a paginated list of active students with campus, grade, and guardian references.',
    category: 'Students',
    requiredScope: 'read:students',
    rateLimitTier: 'Standard (60/min)',
    parameters: [
      { name: 'campusId', in: 'query', required: false, description: 'Filter by specific campus identifier', type: 'string' },
      { name: 'gradeLevel', in: 'query', required: false, description: 'Filter by grade level (e.g. Grade 5)', type: 'string' },
      { name: 'limit', in: 'query', required: false, description: 'Number of records (max 100)', type: 'number' },
    ],
    response200Example: {
      data: [
        {
          id: 'STU-2026-0012',
          fullName: 'Zainab Ahmed',
          gradeLevel: 'Grade 5',
          campusId: 'campus-main',
          status: 'ACTIVE',
          enrollmentDate: '2026-08-15',
        },
      ],
      meta: { total: 1840, page: 1, limit: 20 },
    },
  },
  {
    method: 'POST',
    path: '/api/v1/attendance/punch',
    summary: 'Ingest Attendance Punch',
    description: 'Hardware kiosk endpoint for turnstile RFID or facial biometric entry/exit punches.',
    category: 'Attendance',
    requiredScope: 'write:attendance',
    rateLimitTier: 'High Volume (300/min)',
    requestBodyExample: {
      cardUid: 'E200001928374',
      gateId: 'GATE_02_MAIN',
      punchType: 'ENTRY',
      timestamp: '2026-10-12T08:14:22.000Z',
    },
    response200Example: {
      success: true,
      studentId: 'STU-2026-0104',
      studentName: 'Bilal Khan',
      status: 'PRESENT',
      recordedAt: '2026-10-12T08:14:22.120Z',
    },
  },
  {
    method: 'GET',
    path: '/api/v1/finance/invoices',
    summary: 'Query Invoices & Balances',
    description: 'Inspect tuition fee bills, due dates, outstanding balances, and payment status.',
    category: 'Finance',
    requiredScope: 'read:finance',
    rateLimitTier: 'Standard (60/min)',
    parameters: [
      { name: 'studentId', in: 'query', required: false, description: 'Filter by student ID', type: 'string' },
      { name: 'status', in: 'query', required: false, description: 'UNPAID | PAID | OVERDUE', type: 'string' },
    ],
    response200Example: {
      invoices: [
        {
          invoiceNumber: 'INV-2026-0091',
          studentId: 'STU-2026-0012',
          amountMinor: 450000,
          amountPaidMinor: 450000,
          currency: 'USD',
          status: 'PAID',
          dueDate: '2026-10-31',
        },
      ],
    },
  },
  {
    method: 'POST',
    path: '/api/v1/payments/intent',
    summary: 'Create Payment Intent',
    description: 'Initializes a secure server-side payment intent for tuition or school store checkout.',
    category: 'Finance',
    requiredScope: 'write:payments',
    rateLimitTier: 'Standard (60/min)',
    requestBodyExample: {
      invoiceId: 'INV-2026-0091',
      amountMinor: 450000,
      currency: 'USD',
      provider: 'stripe',
    },
    response200Example: {
      intentId: 'pi_3Pz981048291',
      clientSecret: 'pi_3Pz981048291_secret_masked',
      amountMinor: 450000,
      status: 'REQUIRES_PAYMENT_METHOD',
    },
  },
];

export const PROVIDER_SETUP_GUIDES: ProviderSetupGuide[] = [
  {
    providerKey: 'stripe',
    displayName: 'Stripe Payments',
    category: 'PAYMENTS',
    prerequisites: [
      'Active Stripe account with administrator credentials',
      'Completed institutional identity verification',
      'School bank account linked for automatic payouts',
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Generate Restricted API Key',
        instructions:
          'Log into Stripe Dashboard > Developers > API Keys. Create a Restricted Key with Read/Write permissions only for PaymentIntents, Customers, and Refunds.',
        cautionNote: 'Never use the root Secret Key with full account access for ordinary integrations.',
      },
      {
        stepNumber: 2,
        title: 'Register Webhook Endpoint in Stripe',
        instructions:
          'Navigate to Developers > Webhooks. Add an endpoint pointing to: https://api.gardenschool.edu/api/finance/stripe/webhook. Select events: payment_intent.succeeded, payment_intent.payment_failed, and charge.refunded.',
      },
      {
        stepNumber: 3,
        title: 'Store Secrets in Secret Vault',
        instructions:
          'In The Great Garden School OS > Integrations > Security & Secrets, create a new secret reference with your secret key (sk_...) and webhook secret (whsec_...).',
      },
      {
        stepNumber: 4,
        title: 'Run Connection Handshake Test',
        instructions:
          'Open Integrations > Connections > Stripe Payments and click "Run Connection Test". The system will verify TLS handshake and API permissions.',
      },
    ],
  },
  {
    providerKey: 'twilio_sms',
    displayName: 'Twilio SMS',
    category: 'SMS',
    prerequisites: [
      'Twilio account with funded credit balance',
      'Registered Alphanumeric Sender ID (or 10DLC brand registration for US/Canada)',
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Locate Account SID & Create API Key',
        instructions:
          'In Twilio Console, copy your Account SID. Generate an API Key and Secret (SK...) under Account > API Keys & Tokens rather than using the master Auth Token.',
      },
      {
        stepNumber: 2,
        title: 'Bind Phone Number / Sender ID',
        instructions:
          'Ensure your purchased E.164 phone number (e.g. +15550293847) is configured to handle outgoing messaging and set as the default sender in configuration.',
      },
      {
        stepNumber: 3,
        title: 'Execute Provider Connectivity Test',
        instructions:
          'Run a connection test. The adapter will verify Twilio credentials, balance availability, and carrier regulatory compliance.',
      },
    ],
  },
  {
    providerKey: 'meta_whatsapp',
    displayName: 'Meta WhatsApp Cloud API',
    category: 'WHATSAPP',
    prerequisites: [
      'Meta Business Manager account with Verified Business status',
      'WhatsApp Business Account (WABA) with official school phone number',
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Generate System User Access Token',
        instructions:
          'In Meta Business Settings > Users > System Users, create an admin system user. Assign permissions: whatsapp_business_messaging and whatsapp_business_management. Generate a permanent token.',
      },
      {
        stepNumber: 2,
        title: 'Configure Webhook Verification Challenge',
        instructions:
          'Set callback URL to https://api.gardenschool.edu/api/communications/whatsapp/webhook with your verified challenge token.',
      },
      {
        stepNumber: 3,
        title: 'Test Sandbox Dispatch',
        instructions:
          'Add a test phone number in Meta App dashboard and execute an automated test dispatch from the Integration Control Center.',
      },
    ],
  },
];

export const WEBHOOK_SIGNING_SNIPPETS = {
  nodejs: `// Node.js (Crypto) Webhook Signature Verification
const crypto = require('crypto');

function verifyGardenWebhook(rawBody, signatureHeader, secret) {
  // Format: "t=1728695100,v1=9c41d7f8..."
  const parts = signatureHeader.split(',').reduce((acc, part) => {
    const [k, v] = part.split('=');
    acc[k] = v;
    return acc;
  }, {});

  const timestamp = parts['t'];
  const expectedSig = parts['v1'];

  // Prevent replay attacks (reject timestamps older than 5 minutes)
  const currentTimestamp = Math.floor(Date.now() / 1000);
  if (Math.abs(currentTimestamp - Number(timestamp)) > 300) {
    throw new Error('Webhook timestamp outside acceptable drift window (5 min)');
  }

  // Compute expected HMAC SHA-256
  const signedPayload = \`\${timestamp}.\${rawBody}\`;
  const computedSig = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex');

  // Constant-time comparison
  return crypto.timingSafeEqual(
    Buffer.from(computedSig, 'utf8'),
    Buffer.from(expectedSig, 'utf8')
  );
}`,
  python: `# Python Webhook Signature Verification
import hmac
import hashlib
import time

def verify_garden_webhook(raw_body: str, signature_header: str, secret: str) -> bool:
    # Header format: "t=1728695100,v1=9c41d7f8..."
    parts = dict(item.split('=', 1) for item in signature_header.split(','))
    timestamp = parts.get('t')
    signature = parts.get('v1')

    if not timestamp or not signature:
        return False

    # Check drift (max 300 seconds)
    if abs(time.time() - int(timestamp)) > 300:
        raise ValueError("Timestamp drift exceeds 5 minutes")

    signed_payload = f"{timestamp}.{raw_body}".encode('utf-8')
    computed_signature = hmac.new(
        secret.encode('utf-8'),
        signed_payload,
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(computed_signature, signature)`,
  php: `<?php
// PHP Webhook Signature Verification
function verify_garden_webhook($rawBody, $signatureHeader, $secret) {
    $pairs = explode(',', $signatureHeader);
    $parts = [];
    foreach ($pairs as $pair) {
        list($k, $v) = explode('=', $pair, 2);
        $parts[$k] = $v;
    }

    $timestamp = $parts['t'] ?? null;
    $signature = $parts['v1'] ?? null;

    if (!$timestamp || !$signature) return false;

    // Check drift (300 sec)
    if (abs(time() - (int)$timestamp) > 300) {
        throw new Exception("Timestamp drift exceeded");
    }

    $signedPayload = $timestamp . '.' . $rawBody;
    $computedSig = hash_hmac('sha256', $signedPayload, $secret);

    return hash_equals($computedSig, $signature);
}
?>`,
  curl: `# Test API Client with Header Authentication
curl -X GET "https://portal.gardenschool.edu/api/v1/students" \\
  -H "Authorization: Bearer cli_tgg_mobile_app_prod" \\
  -H "X-Api-Version: v1" \\
  -H "Accept: application/json"`,
};

export const ERROR_CATALOG = [
  { code: 'AUTH_INVALID_SECRET', httpStatus: 401, description: 'The provided API key or client secret is invalid, expired, or revoked.' },
  { code: 'SCOPE_UNAUTHORIZED', httpStatus: 403, description: 'The authenticated API client does not possess the required scope for this endpoint.' },
  { code: 'RATE_LIMIT_EXCEEDED', httpStatus: 429, description: 'Client has exceeded the requests-per-minute ceiling for its assigned tier.' },
  { code: 'ENVIRONMENT_MISMATCH', httpStatus: 400, description: 'Sandbox credentials cannot be deployed into a Production environment.' },
  { code: 'SCHEMA_VALIDATION_FAILED', httpStatus: 422, description: 'Required configuration fields are missing or format validation failed.' },
  { code: 'WEBHOOK_SIGNATURE_INVALID', httpStatus: 400, description: 'HMAC signature verification failed or timestamp drift exceeded 300 seconds.' },
  { code: 'IDEMPOTENCY_REPLAY_DETECTED', httpStatus: 409, description: 'An event with this idempotency key was already acknowledged and processed.' },
  { code: 'PROVIDER_TIMEOUT', httpStatus: 504, description: 'External service gateway did not respond within configured timeout policy.' },
];
