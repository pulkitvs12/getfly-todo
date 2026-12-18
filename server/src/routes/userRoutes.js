const express = require('express');
const auth = require('../middleware/auth');
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');

const router = express.Router();

router.use(auth);

router.route('/me').get(getProfile).patch(updateProfile);
router.patch('/me/password', changePassword);

module.exports = router;
