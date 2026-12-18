const HttpError = require('./HttpError');
const { PRIORITIES } = require('../models/Task');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function fail(errors) {
  const keys = Object.keys(errors);
  if (keys.length) {
    throw new HttpError(400, errors[keys[0]], errors);
  }
}

function validateName(name, errors) {
  if (!isNonEmptyString(name)) {
    errors.name = 'Name is required';
  } else if (name.trim().length < 2 || name.trim().length > 50) {
    errors.name = 'Name must be between 2 and 50 characters';
  }
}

function validateEmail(email, errors) {
  if (!isNonEmptyString(email)) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(email.trim()) || email.length > 254) {
    errors.email = 'Please provide a valid email address';
  }
}

function validateNewPassword(password, errors, field = 'password') {
  if (typeof password !== 'string' || password.length === 0) {
    errors[field] = 'Password is required';
  } else if (password.length < 8 || password.length > 128) {
    errors[field] = 'Password must be between 8 and 128 characters';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors[field] = 'Password must contain at least one letter and one number';
  }
}

function validateRegister(body) {
  const errors = {};
  validateName(body.name, errors);
  validateEmail(body.email, errors);
  validateNewPassword(body.password, errors);
  fail(errors);
  return {
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    password: body.password,
  };
}

function validateLogin(body) {
  const errors = {};
  if (!isNonEmptyString(body.email)) errors.email = 'Email is required';
  if (typeof body.password !== 'string' || !body.password) errors.password = 'Password is required';
  fail(errors);
  return { email: body.email.trim().toLowerCase(), password: body.password };
}

function validateProfileUpdate(body) {
  const errors = {};
  const update = {};
  if (body.name !== undefined) {
    validateName(body.name, errors);
    if (!errors.name) update.name = body.name.trim();
  }
  if (body.email !== undefined) {
    validateEmail(body.email, errors);
    if (!errors.email) update.email = body.email.trim().toLowerCase();
  }
  fail(errors);
  if (!Object.keys(update).length) {
    throw new HttpError(400, 'Nothing to update');
  }
  return update;
}

function validatePasswordChange(body) {
  const errors = {};
  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    errors.currentPassword = 'Current password is required';
  }
  validateNewPassword(body.newPassword, errors, 'newPassword');
  if (!errors.newPassword && body.newPassword === body.currentPassword) {
    errors.newPassword = 'New password must be different from the current password';
  }
  fail(errors);
  return { currentPassword: body.currentPassword, newPassword: body.newPassword };
}

function parseDate(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function validateTask(body, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (body.title !== undefined || !partial) {
    if (!isNonEmptyString(body.title)) {
      errors.title = 'Title is required';
    } else if (body.title.trim().length > 120) {
      errors.title = 'Title must be at most 120 characters';
    } else {
      data.title = body.title.trim();
    }
  }

  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      errors.description = 'Description must be text';
    } else if (body.description.trim().length > 2000) {
      errors.description = 'Description must be at most 2000 characters';
    } else {
      data.description = body.description.trim();
    }
  }

  if (body.priority !== undefined || !partial) {
    const priority = body.priority === undefined ? 'medium' : body.priority;
    if (!PRIORITIES.includes(priority)) {
      errors.priority = 'Priority must be low, medium or high';
    } else {
      data.priority = priority;
    }
  }

  if (body.dueDate !== undefined || !partial) {
    const dueDate = parseDate(body.dueDate);
    if (!dueDate) {
      errors.dueDate = 'A valid due date and time is required';
    } else {
      data.dueDate = dueDate;
    }
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== 'boolean') {
      errors.completed = 'Completed must be true or false';
    } else {
      data.completed = body.completed;
    }
  }

  fail(errors);

  if (partial && !Object.keys(data).length) {
    throw new HttpError(400, 'Nothing to update');
  }

  return data;
}

module.exports = {
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
  validateTask,
};
