import { Payment, Customer, DiagnosisOutput, DiagnosisClassification } from '@/types';

export function runDiagnosisAgent(payment: Payment, customer?: Customer): DiagnosisOutput {
  const reason = payment.failureReason;
  const failureCode = payment.failureCode || '';
  const successRate = customer ? customer.successRate : 0.8;
  const subAge = customer ? customer.subscriptionAgeMonths : 1;
  const churnScore = customer ? customer.churnScore : 0.2;

  switch (reason) {
    case 'Insufficient Funds':
      if (churnScore > 0.65) {
        return {
          rootCause: 'Intentional balance avoidance / Soft churn',
          classification: 'POTENTIALLY_RECOVERABLE',
          confidence: 0.78,
          severity: 'HIGH',
          explanation: 'Customer displays elevated churn indicators. Balance depletion may reflect soft payment avoidance.',
        };
      }
      if (subAge >= 6 || successRate >= 0.88) {
        return {
          rootCause: 'Temporary liquidity & salary cycle mismatch',
          classification: 'RECOVERABLE',
          confidence: 0.94,
          severity: 'LOW',
          explanation: `Customer maintains ${(successRate * 100).toFixed(0)}% historical payment completion over ${subAge} billing cycles. Failure is transient liquidity timing rather than churn intent.`,
        };
      }
      return {
        rootCause: 'Temporary insufficient balance',
        classification: 'RECOVERABLE',
        confidence: 0.86,
        severity: 'MEDIUM',
        explanation: 'Standard temporary balance shortfall. Recoverable through flexible 1-click alternate payment links.',
      };

    case 'Card Expired':
      return {
        rootCause: 'Card validity lifecycle expiration',
        classification: 'RECOVERABLE',
        confidence: 0.96,
        severity: 'MEDIUM',
        explanation: 'Saved payment instrument validity expired. Active subscription status confirms high willingness to update payment method.',
      };

    case 'Temporary Bank Failure':
    case 'Bank Declined':
      if (failureCode.includes('DOWNTIME') || failureCode.includes('TIMEOUT') || reason === 'Temporary Bank Failure') {
        return {
          rootCause: 'Issuer bank switch downtime / NPCI maintenance',
          classification: 'RECOVERABLE',
          confidence: 0.92,
          severity: 'LOW',
          explanation: 'Transient interbank switch decline. Gateway telemetry indicates temporary NPCI/Issuer switch degradation during authorization.',
        };
      }
      return {
        rootCause: 'Issuer authorization decline',
        classification: 'POTENTIALLY_RECOVERABLE',
        confidence: 0.76,
        severity: 'MEDIUM',
        explanation: 'Bank declined debit without specific switch code. Alternate payment rail or delayed retry recommended.',
      };

    case 'Network Timeout':
      return {
        rootCause: 'Gateway 3DS authentication handshake timeout',
        classification: 'RECOVERABLE',
        confidence: 0.95,
        severity: 'LOW',
        explanation: 'Network packet drop during OTP/3DS verification. Zero credit risk; secondary gateway retry or direct link recommended.',
      };

    case 'Authentication Failed':
      return {
        rootCause: 'OTP / Biometric 2FA challenge drop-off',
        classification: 'RECOVERABLE',
        confidence: 0.88,
        severity: 'MEDIUM',
        explanation: 'Customer initiated checkout but dropped off during secondary authentication challenge. High completion intent remains.',
      };

    case 'Recurring Payment Failed':
      return {
        rootCause: 'E-mandate velocity limit / auto-debit friction',
        classification: 'RECOVERABLE',
        confidence: 0.89,
        severity: 'MEDIUM',
        explanation: 'Recurring auto-debit mandate execution rejected at bank level due to regulatory renewal friction or debit ceiling.',
      };

    case 'Multiple Retry Failure':
      return {
        rootCause: 'Exhausted automated attempts / Gateway rate limit',
        classification: (customer?.lifetimeValue || 0) > 30000 ? 'POTENTIALLY_RECOVERABLE' : 'NON_RECOVERABLE',
        confidence: 0.84,
        severity: 'CRITICAL',
        explanation: 'Repeated automated attempts hit issuer fraud velocity block. Requires human review or alternate payment channel.',
      };

    case 'Payment Abandoned':
      return {
        rootCause: 'Checkout modal drop-off before submission',
        classification: 'RECOVERABLE',
        confidence: 0.80,
        severity: 'MEDIUM',
        explanation: 'Customer opened Razorpay checkout modal but exited prior to authorizing. High intent remains.',
      };

    default:
      return {
        rootCause: 'Unclassified payment gateway decline',
        classification: 'UNKNOWN',
        confidence: 0.70,
        severity: 'MEDIUM',
        explanation: 'Raw payment state decline. Analyzing fallback recovery channels based on customer history.',
      };
  }
}
