const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { validateProfileUpdate, validatePasswordChange } = require('../utils/validators');

const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const update = validateProfileUpdate(req.body);

  if (update.email && update.email !== req.user.email) {
    const taken = await User.exists({ email: update.email, _id: { $ne: req.user._id } });
    if (taken) {
      throw new HttpError(409, 'An account with this email already exists', {
        email: 'An account with this email already exists',
      });
    }
  }

  Object.assign(req.user, update);
  await req.user.save();
  res.json({ user: req.user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = validatePasswordChange(req.body);

  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await user.comparePassword(currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect', {
      currentPassword: 'Current password is incorrect',
    });
  }

  user.password = newPassword;
  user.tokenVersion += 1;
  await user.save();

  res.json({ message: 'Password updated successfully', token: signToken(user), user });
});

module.exports = { getProfile, updateProfile, changePassword };
