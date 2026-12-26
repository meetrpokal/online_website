const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

export const sanitizeText = (value) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

export const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

export const normalizeMobile = (value) => {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  let digits = String(value).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
};

export const isValidEmail = (email) => EMAIL_REGEX.test(email);
export const isValidMobile = (mobile) => MOBILE_REGEX.test(mobile);

export const validateRegisterInput = (body = {}) => {
  const fullName = sanitizeText(body.fullName);
  const email = normalizeEmail(body.email);
  const mobile = normalizeMobile(body.mobile);
  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : undefined;

  const errors = {};

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > 80) {
    errors.fullName = 'Full name cannot exceed 80 characters.';
  }

  if (!email || !isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!mobile || !isValidMobile(mobile)) {
    errors.mobile = 'Please enter a valid 10-digit Indian mobile number.';
  }

  if (!password || password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must include at least one letter and one number.';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { fullName, email, mobile, password },
  };
};

export const validateLoginInput = (body = {}) => {
  const rawIdentifier =
    typeof body.identifier === 'string'
      ? body.identifier
      : typeof body.email === 'string'
        ? body.email
        : '';
  const identifier = rawIdentifier.trim();
  const password = typeof body.password === 'string' ? body.password : '';
  const rememberMe = Boolean(body.rememberMe);

  const errors = {};
  let query = null;

  if (!identifier) {
    errors.identifier = 'Please enter your email address or mobile number.';
  } else if (identifier.includes('@')) {
    const email = normalizeEmail(identifier);
    if (!isValidEmail(email)) {
      errors.identifier = 'Please enter a valid email address.';
    } else {
      query = { email };
    }
  } else {
    const mobile = normalizeMobile(identifier);
    if (!isValidMobile(mobile)) {
      errors.identifier = 'Please enter a valid email address or 10-digit mobile number.';
    } else {
      query = { mobile };
    }
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { query, password, rememberMe },
  };
};

export const validateProfileUpdate = (body = {}) => {
  const fullName = sanitizeText(body.fullName);
  const email = normalizeEmail(body.email);
  const mobile = normalizeMobile(body.mobile);
  const errors = {};

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (fullName.length > 80) {
    errors.fullName = 'Full name cannot exceed 80 characters.';
  }

  if (!email || !isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!mobile || !isValidMobile(mobile)) {
    errors.mobile = 'Please enter a valid 10-digit Indian mobile number.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { fullName, email, mobile },
  };
};

export const validateAddressInput = (body = {}) => {
  const fullName = sanitizeText(body.fullName);
  const mobile = normalizeMobile(body.mobile);
  const houseNo = sanitizeText(body.houseNo);
  const street = sanitizeText(body.street);
  const landmark = sanitizeText(body.landmark || '');
  const city = sanitizeText(body.city);
  const district = sanitizeText(body.district || '');
  const state = sanitizeText(body.state);
  const pincode = String(body.pincode || '').replace(/\D/g, '');
  const addressType = body.addressType === 'Work' ? 'Work' : 'Home';
  const isDefault = Boolean(body.isDefault);

  const errors = {};

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Please enter the recipient full name.';
  }
  if (!mobile || !isValidMobile(mobile)) {
    errors.mobile = 'Please enter a valid 10-digit Indian mobile number.';
  }
  if (!houseNo) {
    errors.houseNo = 'Please enter House / Flat / Building number.';
  }
  if (!street || street.length < 3) {
    errors.street = 'Please enter street, society, or area name.';
  }
  if (!city || city.length < 2) {
    errors.city = 'Please enter a valid city name.';
  }
  if (!state) {
    errors.state = 'Please select or enter a state.';
  }
  if (!/^\d{6}$/.test(pincode)) {
    errors.pincode = 'Please enter a valid 6-digit PIN code.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      fullName,
      mobile,
      houseNo,
      street,
      landmark,
      city,
      district,
      state,
      pincode,
      addressType,
      isDefault,
    },
  };
};
