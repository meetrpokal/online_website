import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signAccessToken } from '../middleware/authMiddleware.js';
import {
  validateLoginInput,
  validateProfileUpdate,
  validateRegisterInput,
} from '../utils/validators.js';

const SALT_ROUNDS = 10;

export const register = async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateRegisterInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
    }

    const existingEmail = await User.findOne({ email: data.email });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }

    const existingMobile = await User.findOne({ mobile: data.mobile });
    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: 'An account with this mobile number already exists.',
        errors: { mobile: 'Mobile number is already registered.' },
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

    const user = await User.create({
      fullName: data.fullName,
      email: data.email,
      mobile: data.mobile,
      password: hashedPassword,
      role: 'customer', // Always assign customer role on self-registration
    });

    const token = signAccessToken(user, false);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateLoginInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please enter valid login details.',
        errors,
      });
    }

    const user = await User.findOne(data.query).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/mobile or password.',
      });
    }

    const passwordMatches = await user.comparePassword(data.password);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/mobile or password.',
      });
    }

    const token = signAccessToken(user, data.rememberMe);

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

export const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateProfileUpdate(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
    }

    const emailTaken = await User.findOne({
      email: data.email,
      _id: { $ne: req.user._id },
    });
    if (emailTaken) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already in use by another account.',
        errors: { email: 'Email address is already in use.' },
      });
    }

    const mobileTaken = await User.findOne({
      mobile: data.mobile,
      _id: { $ne: req.user._id },
    });
    if (mobileTaken) {
      return res.status(409).json({
        success: false,
        message: 'This mobile number is already in use by another account.',
        errors: { mobile: 'Mobile number is already in use.' },
      });
    }

    req.user.fullName = data.fullName;
    req.user.email = data.email;
    req.user.mobile = data.mobile;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};
