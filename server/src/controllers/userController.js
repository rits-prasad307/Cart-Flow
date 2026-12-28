import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAuthToken, setAuthCookie } from '../services/tokenService.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  // Explicitly disallow role, status, email tampering via profile update
  req.user.name = name;
  req.user.phone = phone || '';
  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: req.user },
  });
});

export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    return next(new AppError('Your current password is incorrect.', 400, 'INVALID_PASSWORD'));
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();

  // Refresh session cookie with new tokenVersion so user stays signed in on this device
  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Password changed successfully.',
  });
});

export const listAddresses = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { addresses: req.user.addresses || [] },
  });
});

export const addAddress = asyncHandler(async (req, res) => {
  const payload = req.body;

  if (req.user.addresses.length === 0 || payload.isDefault) {
    req.user.addresses.forEach((a) => {
      a.isDefault = false;
    });
    payload.isDefault = true;
  }

  req.user.addresses.push(payload);
  await req.user.save();

  res.status(201).json({
    success: true,
    message: 'Address saved.',
    data: { addresses: req.user.addresses },
  });
});

export const updateAddress = asyncHandler(async (req, res, next) => {
  const address = req.user.addresses.id(req.params.addressId);
  if (!address) {
    return next(new AppError('Address not found.', 404, 'NOT_FOUND'));
  }

  const fields = [
    'label',
    'fullName',
    'phone',
    'line1',
    'line2',
    'city',
    'state',
    'postalCode',
    'country',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      address[field] = req.body[field];
    }
  }

  if (req.body.isDefault === true) {
    req.user.addresses.forEach((a) => {
      a.isDefault = String(a._id) === String(address._id);
    });
  }

  await req.user.save();

  res.json({
    success: true,
    message: 'Address updated.',
    data: { addresses: req.user.addresses },
  });
});

export const deleteAddress = asyncHandler(async (req, res, next) => {
  const address = req.user.addresses.id(req.params.addressId);
  if (!address) {
    return next(new AppError('Address not found.', 404, 'NOT_FOUND'));
  }

  const wasDefault = address.isDefault;
  address.deleteOne();

  if (wasDefault && req.user.addresses.length > 0) {
    req.user.addresses[0].isDefault = true;
  }

  await req.user.save();

  res.json({
    success: true,
    message: 'Address deleted.',
    data: { addresses: req.user.addresses },
  });
});

export const setDefaultAddress = asyncHandler(async (req, res, next) => {
  const address = req.user.addresses.id(req.params.addressId);
  if (!address) {
    return next(new AppError('Address not found.', 404, 'NOT_FOUND'));
  }

  req.user.addresses.forEach((a) => {
    a.isDefault = String(a._id) === String(address._id);
  });
  await req.user.save();

  res.json({
    success: true,
    message: 'Default address updated.',
    data: { addresses: req.user.addresses },
  });
});
