import express from 'express';
import {
  getAnalytics,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

const router = express.Router();

// Every route in this file is strictly protected by protect and adminOnly middleware
router.use(protect, adminOnly);

router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.post('/users', logAudit('Create Staff User', 'User'), createUser);
router.put('/users/:id', logAudit('Update User Details', 'User'), updateUser);
router.delete('/users/:id', logAudit('Delete User', 'User'), deleteUser);
router.get('/audit-logs', getAuditLogs);

export default router;
