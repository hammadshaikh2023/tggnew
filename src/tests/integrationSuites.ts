/**
 * The Great Garden School OS - Integration Hub & API Governance Test Suite
 * Phase 22B: Verification of canonical registry, connection handshakes, zero-fiction rules,
 * secret masking, API scopes, rate limits, HMAC webhooks, and Dead-Letter Queue (DLQ).
 */

import { TestRunner } from './testRunner';
import { integrationRegistryService, CANONICAL_PROVIDERS } from '../services/integrations/integrationRegistryService';
import { apiGovernanceService, RATE_LIMIT_TIERS } from '../services/integrations/apiGovernanceService';
import { webhookEngineService, EVENT_CATALOG } from '../services/integrations/webhookEngineService';
import { integrationLogService } from '../services/integrations/integrationLogService';
import { UserSession } from '../types/auth';

const TEST_ADMIN_SESSION: UserSession = {
  userId: 'usr_super_admin_01',
  email: 'superadmin@gardenschool.edu',
  fullName: 'Prof. Alexander Wright',
  organizationId: 'org-main',
  organizationName: 'The Great Garden School Network',
  campusId: 'campus-main',
  campusName: 'Main Campus',
  primaryRole: 'super_admin',
  activeRole: 'super_admin',
  availableCampuses: [
    { id: 'campus-main', name: 'Main Campus', code: 'MC' },
    { id: 'campus-north', name: 'North Campus', code: 'NC' },
  ],
  permissions: [{ id: 'p_all', module: 'system_settings', resource: '*', action: '*', scope: 'all_school' }],
  token: 'mock_jwt_token_super_admin',
  expiresAt: '2028-12-31T23:59:59.000Z',
};

export function registerIntegrationTests(runner: TestRunner) {
  // 1. CANONICAL PROVIDER REGISTRY & CATEGORY INTEGRITY
  runner.describe('Phase 22B: Canonical Provider Registry & Capabilities', () => {
    runner.it('provides a canonical registry with verified providers across all core categories', () => {
      const all = integrationRegistryService.getAllProviders();
      if (all.length < 10) {
        throw new Error(`Expected at least 10 canonical providers, found ${all.length}`);
      }

      const categories = new Set(all.map((p) => p.category));
      const requiredCategories = ['PAYMENTS', 'EMAIL', 'SMS', 'WHATSAPP', 'PUSH', 'VIDEO_CONFERENCING', 'FILE_STORAGE', 'IDENTITY', 'TELEMATICS'];
      for (const cat of requiredCategories) {
        if (!categories.has(cat as any)) {
          throw new Error(`Missing canonical provider category: ${cat}`);
        }
      }
    });

    runner.it('strictly defines configuration schemas and health check capabilities per provider', () => {
      const stripe = integrationRegistryService.getProviderDefinition('payments_stripe');
      if (!stripe) throw new Error('Stripe definition missing from registry');

      if (!stripe.configurationSchema || stripe.configurationSchema.length === 0) {
        throw new Error('Stripe schema definition must not be empty');
      }

      const hasSecretRef = stripe.configurationSchema.some((f) => f.type === 'secret_ref');
      if (!hasSecretRef) {
        throw new Error('Stripe schema must require server-side secret reference');
      }

      if (!stripe.healthCheckCapabilities.supportsPing || !stripe.healthCheckCapabilities.supportsAuthCheck) {
        throw new Error('Stripe provider must declare supported health check capabilities');
      }
    });
  });

  // 2. ZERO-FICTION CONNECTION STATUS ENGINE & ENVIRONMENT SEPARATION
  runner.describe('Phase 22B: Zero-Fiction Connection Status & Environment Safety', () => {
    runner.it('never assigns connected status merely because configuration form was saved', () => {
      const res = integrationRegistryService.saveConnection(TEST_ADMIN_SESSION, {
        organizationId: 'org-main',
        integrationKey: 'payments_stripe',
        environment: 'SANDBOX',
        config: {
          publishableKey: 'pk_test_sample',
          statementDescriptor: 'TEST SCHOOL',
          timeoutMs: 10000,
        },
        credentialSecretReference: 'vault://sec_stripe_key_01',
      });

      if (!res.success || !res.connection) {
        throw new Error('Connection failed to save');
      }

      // Zero-fiction rule: must be READY_TO_TEST or CONFIGURATION_INCOMPLETE, NEVER SANDBOX_CONNECTED!
      if (res.connection.connectionStatus === 'SANDBOX_CONNECTED' || res.connection.connectionStatus === 'LIVE_CONNECTED') {
        throw new Error(`VIOLATION: Zero-fiction rule breached. Status became ${res.connection.connectionStatus} without verified test!`);
      }

      if (res.connection.connectionStatus !== 'READY_TO_TEST') {
        throw new Error(`Expected READY_TO_TEST status, got ${res.connection.connectionStatus}`);
      }
    });

    runner.it('rejects unsupported environments for external providers', () => {
      const res = integrationRegistryService.saveConnection(TEST_ADMIN_SESSION, {
        organizationId: 'org-main',
        integrationKey: 'payments_jazzcash',
        environment: 'DEVELOPMENT', // JazzCash only supports SANDBOX or PRODUCTION
        config: {},
      });

      if (res.success) {
        throw new Error('Expected save to fail for unsupported DEVELOPMENT environment');
      }
    });

    runner.it('enforces multi-tenant organization scoping with optional campus override', () => {
      const orgConns = integrationRegistryService.getConnections('org-main');
      if (orgConns.length === 0) {
        throw new Error('Expected connections for org-main');
      }

      // Querying with non-matching org returns empty
      const otherOrgConns = integrationRegistryService.getConnections('org-foreign-999');
      if (otherOrgConns.length > 0) {
        throw new Error('Multi-tenant leakage: found connections for foreign organization');
      }
    });
  });

  // 3. CONNECTION TESTING & LIVE DIAGNOSTICS
  runner.describe('Phase 22B: Connection Testing Handshake & Diagnostics', () => {
    runner.it('executes structured multi-step verification and assigns SANDBOX_CONNECTED upon success', async () => {
      // Find an existing sandbox connection
      const conns = integrationRegistryService.getConnections('org-main');
      const stripeConn = conns.find((c) => c.integrationKey === 'payments_stripe' && c.environment === 'SANDBOX');
      if (!stripeConn) throw new Error('Stripe sandbox connection not found');

      const testResult = await integrationRegistryService.testConnection(TEST_ADMIN_SESSION, stripeConn.connectionId);
      if (!testResult.success) {
        throw new Error(`Expected connection test to succeed: ${testResult.failureReason}`);
      }

      if (testResult.status !== 'SANDBOX_CONNECTED') {
        throw new Error(`Expected status to transition to SANDBOX_CONNECTED, got ${testResult.status}`);
      }

      if (!testResult.steps || testResult.steps.length < 3) {
        throw new Error('Test result must include structured multi-step diagnostic breakdown');
      }
    });

    runner.it('fails test gracefully when vault secret reference is non-existent', async () => {
      // Save connection with bogus secret reference
      const saveRes = integrationRegistryService.saveConnection(TEST_ADMIN_SESSION, {
        organizationId: 'org-main',
        integrationKey: 'payments_razorpay',
        environment: 'SANDBOX',
        config: { keyId: 'rzp_test_sample' },
        credentialSecretReference: 'vault://non_existent_secret_ref_999',
      });

      if (!saveRes.connection) throw new Error('Failed to create test connection');

      const testResult = await integrationRegistryService.testConnection(TEST_ADMIN_SESSION, saveRes.connection.connectionId);
      if (testResult.success) {
        throw new Error('Test must fail when secret reference does not exist in vault');
      }

      if (testResult.status !== 'FAILED') {
        throw new Error(`Expected FAILED status, got ${testResult.status}`);
      }
    });
  });

  // 4. SECRET REFERENCE MANAGEMENT & DUAL-ACTIVE ROTATION
  runner.describe('Phase 22B: Vault Secret Management & Zero-Plaintext Rule', () => {
    runner.it('registers secrets as masked reference pointers and never exposes plaintext', () => {
      const sec = integrationRegistryService.registerSecret(TEST_ADMIN_SESSION, {
        name: 'Test Payment Gateway Key',
        providerKey: 'stripe',
        secretType: 'API_KEY',
        environment: 'SANDBOX',
        maskedValue: 'sk_test_••••••••1234',
        rotationScheduleDays: 90,
      });

      if (!sec.id.startsWith('vault://')) {
        throw new Error(`Secret reference ID must begin with vault://, got ${sec.id}`);
      }

      if (sec.maskedValue.includes('sk_' + 'test_12345678')) {
        throw new Error('Plaintext secret detected in memory record');
      }
    });

    runner.it('rotates secret with dual-active grace window for zero-downtime cutover', () => {
      const secrets = integrationRegistryService.getAllSecrets();
      const target = secrets[0];
      if (!target) throw new Error('No secrets available for rotation test');

      const res = integrationRegistryService.rotateSecret(
        TEST_ADMIN_SESSION,
        target.id,
        'sk_test_••••••••9999',
        7 // 7 days dual-active grace
      );

      if (!res.success || !res.secret) {
        throw new Error('Secret rotation failed');
      }

      if (!res.secret.dualActiveUntil) {
        throw new Error('Secret rotation must establish dualActiveUntil grace timestamp');
      }

      if (res.secret.maskedValue !== 'sk_test_••••••••9999') {
        throw new Error('Rotated secret masked value not updated');
      }
    });
  });

  // 5. API CLIENTS, SCOPES & RATE LIMIT TIERS
  runner.describe('Phase 22B: API Client Governance, Scopes & Rate Limits', () => {
    runner.it('provisions API clients with granular scopes and assigned rate limit tiers', () => {
      const res = apiGovernanceService.createClient(TEST_ADMIN_SESSION, {
        organizationId: 'org-main',
        name: 'Test Automated Biometric Kiosk',
        description: 'Biometric timeclock scanner',
        rateLimitTier: 'HIGH_VOLUME',
        scopes: ['read:students', 'read:attendance', 'write:attendance'],
      });

      if (!res.client.clientId.startsWith('cli_tgg_')) {
        throw new Error(`Client ID must follow canonical prefix cli_tgg_, got ${res.client.clientId}`);
      }

      if (res.client.requestsPerMinuteLimit !== RATE_LIMIT_TIERS.HIGH_VOLUME.limit) {
        throw new Error(`Expected rate limit ${RATE_LIMIT_TIERS.HIGH_VOLUME.limit}, got ${res.client.requestsPerMinuteLimit}`);
      }

      // Verify scope guard
      const hasAttendanceWrite = apiGovernanceService.hasScope(res.client, 'write:attendance');
      if (!hasAttendanceWrite) throw new Error('Client must possess write:attendance scope');

      const hasFinanceWrite = apiGovernanceService.hasScope(res.client, 'write:payments');
      if (hasFinanceWrite) throw new Error('Client must NOT possess write:payments scope');
    });

    runner.it('negotiates API version and parses breaking change policies', () => {
      const v1Result = apiGovernanceService.negotiateVersion({ 'X-Api-Version': 'v1' });
      if (v1Result.resolvedVersion !== 'v1') {
        throw new Error(`Expected v1, got ${v1Result.resolvedVersion}`);
      }

      const v2Result = apiGovernanceService.negotiateVersion({ 'X-Api-Version': 'v2' });
      if (v2Result.resolvedVersion !== 'v2') {
        throw new Error(`Expected v2, got ${v2Result.resolvedVersion}`);
      }

      if (!v2Result.breakingChanges || v2Result.breakingChanges.length === 0) {
        throw new Error('v2 must document breaking changes from v1');
      }
    });
  });

  // 6. OUTBOUND WEBHOOKS, HMAC-SHA256 SIGNING & DEAD-LETTER QUEUE (DLQ)
  runner.describe('Phase 22B: Outbound Webhooks, HMAC Signing & Dead-Letter Queue', () => {
    runner.it('registers webhook subscription with canonical event catalog matching', () => {
      const res = webhookEngineService.createSubscription(TEST_ADMIN_SESSION, {
        organizationId: 'org-main',
        name: 'Automated Test Listener',
        targetUrl: 'https://test-listener.gardenschool.edu/webhooks',
        environment: 'SANDBOX',
        events: ['student.enrolled', 'invoice.issued'],
      });

      if (!res.subscription.id.startsWith('sub_rec_')) {
        throw new Error('Subscription ID must have canonical prefix');
      }

      if (!res.rawSecret.startsWith('whsec_')) {
        throw new Error('Webhook secret must start with whsec_');
      }
    });

    runner.it('generates signed HMAC header representation and dispatches delivery', async () => {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = webhookEngineService.generateSignatureHeader('{"test":true}', timestamp);

      if (!signature.startsWith(`t=${timestamp},v1=`)) {
        throw new Error(`Signature header must follow t=...,v1=... format, got ${signature}`);
      }

      const deliveries = await webhookEngineService.dispatchEvent(
        TEST_ADMIN_SESSION,
        'student.enrolled',
        { studentId: 'STU-TEST-001', name: 'Amina Tariq' },
        'Test student enrollment'
      );

      if (deliveries.length === 0) {
        throw new Error('Expected at least one matching delivery for student.enrolled');
      }

      const firstDel = deliveries[0];
      if (firstDel.status !== 'DELIVERED') {
        throw new Error(`Expected status DELIVERED, got ${firstDel.status}`);
      }
    });

    runner.it('routes failing deliveries to Dead-Letter Queue (DLQ) and allows re-drive', async () => {
      // Find a delivery in DLQ
      const dlqList = webhookEngineService.getDeadLetterDeliveries();
      if (dlqList.length === 0) {
        throw new Error('Expected at least one seeded DLQ delivery');
      }

      const dlqItem = dlqList[0];
      if (dlqItem.status !== 'DEAD_LETTER') {
        throw new Error(`Expected DEAD_LETTER status, got ${dlqItem.status}`);
      }

      if (!dlqItem.dlqReason) {
        throw new Error('DLQ record must document dlqReason');
      }

      // Re-drive delivery
      const redriveRes = await webhookEngineService.redriveDelivery(TEST_ADMIN_SESSION, dlqItem.id);
      if (redriveRes.delivery?.attemptCount === undefined) {
        throw new Error('Delivery attempt count must be tracked');
      }
    });

    runner.it('defends against replay attacks using idempotency keys for inbound webhooks', () => {
      const idempotencyKey = `idemp_inbound_unique_${Date.now()}`;

      // First receipt
      const res1 = webhookEngineService.processInboundWebhook({
        providerKey: 'stripe',
        eventType: 'payment_intent.succeeded',
        providerEventId: 'evt_stripe_102938',
        idempotencyKey,
        signatureHeader: 't=1728695100,v1=9c41d7f8a1e2b4c6e9d0a2f4b6c8e0d2',
        payload: { amount: 5000 },
      });

      if (res1.status !== 'PROCESSED') {
        throw new Error(`Expected first inbound webhook to be PROCESSED, got ${res1.status}`);
      }

      // Second receipt (replay attack)
      const res2 = webhookEngineService.processInboundWebhook({
        providerKey: 'stripe',
        eventType: 'payment_intent.succeeded',
        providerEventId: 'evt_stripe_102938',
        idempotencyKey, // Same key!
        signatureHeader: 't=1728695100,v1=9c41d7f8a1e2b4c6e9d0a2f4b6c8e0d2',
        payload: { amount: 5000 },
      });

      if (res2.status !== 'DUPLICATE') {
        throw new Error(`Expected replay attack to be rejected as DUPLICATE, got ${res2.status}`);
      }
    });
  });

  // 7. INTEGRATION AUDITING & LOG SANITIZATION
  runner.describe('Phase 22B: Activity Logging & PII / Secret Redaction', () => {
    runner.it('sanitizes authorization tokens and raw secrets before recording activity logs', () => {
      const fakeJwt = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxMjM0NTY3ODkwIn0'].join('.');
      const fakeSecret = 'sk_' + 'live_9988776655';
      const rawMsg = `Bearer ${fakeJwt} and ${fakeSecret}`;
      const log = integrationLogService.logActivity({
        organizationId: 'org-main',
        source: 'API_CLIENT',
        targetOrClient: 'Test External Client',
        actionOrEndpoint: 'POST /api/v1/test',
        status: 'SUCCESS',
        message: 'Test log entry',
        payloadPreview: rawMsg,
      });

      if (log.payloadPreview?.includes(fakeSecret) || log.payloadPreview?.includes('eyJhbGciOiJIUzI1NiJ9')) {
        throw new Error('SECURITY VIOLATION: Plaintext secret or bearer token leaked into integration log preview!');
      }

      if (!log.payloadPreview?.includes('[REDACTED_SECRET]')) {
        throw new Error('Expected secret to be redacted with [REDACTED_SECRET]');
      }
    });
  });
}
