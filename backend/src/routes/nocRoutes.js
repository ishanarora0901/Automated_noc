import express from 'express';
import {
  createNocRequest,
  getNocRequests,
  getNocRequestById,
  verifyAndForwardNoc,
  policeActionNoc,
  releaseBody,
} from '../controllers/nocController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { logAudit } from '../middlewares/auditMiddleware.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

// Public / Protected routes for fetching requests
router.get('/requests', protect, getNocRequests);
router.get('/request/:id', protect, getNocRequestById);

// User (Family Member) routes
router.post(
  '/request',
  protect,
  authorize('Family'),
  upload.array('documents', 5),
  logAudit('Create NOC Request', 'NocRequest'),
  createNocRequest
);

// Hospital Staff routes
router.put(
  '/request/:id/verify-forward',
  protect,
  authorize('Hospital'),
  upload.array('documents', 5),
  logAudit('Verify & Forward NOC', 'NocRequest'),
  verifyAndForwardNoc
);

router.put(
  '/request/:id/release-body',
  protect,
  authorize('Hospital'),
  logAudit('Release Deceased Body', 'NocRequest'),
  releaseBody
);

// Police Officer routes
router.put(
  '/request/:id/police-action',
  protect,
  authorize('Police'),
  logAudit('Police Action on NOC', 'NocRequest'),
  policeActionNoc
);

export default router;
