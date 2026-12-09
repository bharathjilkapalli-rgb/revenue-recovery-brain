import { AuditLogRecord } from '@/types';

export function createAuditLog(
  action: string,
  resourceType: AuditLogRecord['resourceType'],
  resourceId: string,
  details: string,
  actorType: AuditLogRecord['actorType'] = 'AI_AGENT',
  actorId: string = 'RevenueRecoveryBrain',
  metadata?: Record<string, unknown>
): AuditLogRecord {
  return {
    id: `aud_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
    actorType,
    actorId,
    action,
    resourceType,
    resourceId,
    details,
    metadata,
    createdAt: new Date().toISOString(),
  };
}
