const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { validateRegister, validateLogin } = require('../utils/validators');

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = validateRegister(req.body);

  const exists = await User.exists({ email });
  if (exists) {
    throw new HttpError(409, 'An account with this email already exists', {
      email: 'An account with this email already exists',
    });
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const user = await User.findOne({ email }).select('+password +tokenVersion');
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(user), user });
});

const logout = asyncHandler(async (req, res) => {
  req.user.tokenVersion += 1;
  await req.user.save();
  res.status(204).end();
});

module.exports = { register, login, logout };
