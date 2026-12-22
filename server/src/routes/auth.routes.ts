import { Router } from 'express';
import * as authCtrl from '../controllers/auth.controller';
import { verifyJWT } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/schemas';

const router = Router();

router.get('/csrf', asyncHandler(authCtrl.getCsrf));
router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(authCtrl.register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(authCtrl.login));
router.post('/google', authLimiter, asyncHandler(authCtrl.googleLogin));
router.post('/refresh', authLimiter, asyncHandler(authCtrl.refresh));
router.post('/logout', asyncHandler(authCtrl.logout));
router.get('/me', verifyJWT, asyncHandler(authCtrl.me));
router.patch('/me', verifyJWT, validate({ body: updateProfileSchema }), asyncHandler(authCtrl.updateMe));
router.patch(
  '/me/password',
  verifyJWT,
  validate({ body: changePasswordSchema }),
  asyncHandler(authCtrl.changePassword)
);

export default router;
