const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(name) {
  const value = name.trim();
  if (!value) return 'Name is required';
  if (value.length < 2 || value.length > 50) return 'Name must be between 2 and 50 characters';
  return undefined;
}

export function validateEmail(email) {
  const value = email.trim();
  if (!value) return 'Email is required';
  if (!EMAIL_REGEX.test(value)) return 'Please enter a valid email address';
  return undefined;
}

export function validatePassword(password) {
  if (!password) return 'Password is required';
  if (password.length < 8 || password.length > 128) return 'Password must be between 8 and 128 characters';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number';
  }
  return undefined;
}

export function compact(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, value]) => value));
}
