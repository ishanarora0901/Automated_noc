import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userRole: {
      type: String,
      required: true,
    },
    targetResource: {
      type: String, // e.g., 'NocRequest', 'User', 'Settings'
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
    },
    ipAddress: {
      type: String,
    },
    details: {
      type: Object,
    },
  },
  { timestamps: true }
);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
