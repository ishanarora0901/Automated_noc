import { AuditLog } from '../models/AuditLog.js';

export const logAudit = (action, targetResource) => {
  return async (req, res, next) => {
    // Intercept response finish to ensure we log after action completes successfully
    res.on('finish', async () => {
      if (res.statusCode >= 200 && res.statusCode < 400 && req.user) {
        try {
          await AuditLog.create({
            action,
            performedBy: req.user._id,
            userRole: req.user.role,
            targetResource,
            resourceId: req.params.id || req.body.id || null,
            ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
            details: {
              method: req.method,
              originalUrl: req.originalUrl,
              body: req.method !== 'GET' ? req.body : undefined,
            },
          });
        } catch (error) {
          console.error('Failed to create audit log:', error);
        }
      }
    });
    next();
  };
};
