import express from 'express';
import { registerUser, loginUser, loginAdmin, refreshToken, getMe } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { logAudit } from '../middlewares/auditMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/admin-login', loginAdmin);
router.post('/refresh', refreshToken);
router.get('/me', protect, getMe);

export default router;
