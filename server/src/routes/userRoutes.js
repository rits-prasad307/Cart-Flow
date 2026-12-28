import { Router } from 'express';
import {
  updateProfile,
  changePassword,
  listAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateProfileSchema,
  changePasswordSchema,
  addressSchema,
} from '../validators/authValidators.js';

const router = Router();

router.use(authenticate);

router.patch('/profile', validate(updateProfileSchema), updateProfile);
router.post('/change-password', validate(changePasswordSchema), changePassword);
router.get('/addresses', listAddresses);
router.post('/addresses', validate(addressSchema), addAddress);
router.put('/addresses/:addressId', validate(addressSchema), updateAddress);
router.patch('/addresses/:addressId/default', setDefaultAddress);
router.delete('/addresses/:addressId', deleteAddress);

export default router;
