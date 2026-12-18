const mongoose = require('mongoose');
const HttpError = require('../utils/HttpError');

module.exports = (param = 'id') => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return next(new HttpError(404, 'Task not found'));
  }
  next();
};
