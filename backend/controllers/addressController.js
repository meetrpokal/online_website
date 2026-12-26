import mongoose from 'mongoose';
import Address from '../models/Address.js';
import { checkServiceability } from '../config/storePolicy.js';
import { validateAddressInput } from '../utils/validators.js';

export const listAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({
      isDefault: -1,
      updatedAt: -1,
    });
    return res.status(200).json({
      success: true,
      addresses: addresses.map((a) => a.toSafeObject()),
    });
  } catch (error) {
    return next(error);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateAddressInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted address fields.',
        errors,
      });
    }

    const serviceCheck = checkServiceability(data.state, data.pincode);
    if (!serviceCheck.serviceable) {
      return res.status(400).json({
        success: false,
        message: serviceCheck.reason,
        errors: { pincode: serviceCheck.reason },
      });
    }

    const existingCount = await Address.countDocuments({ user: req.user._id });
    const shouldBeDefault = data.isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    }

    const address = await Address.create({
      ...data,
      user: req.user._id,
      isDefault: shouldBeDefault,
    });

    return res.status(201).json({
      success: true,
      message: 'Address saved successfully.',
      address: address.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid address ID.' });
    }

    const existing = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Address not found.' });
    }

    const { isValid, errors, data } = validateAddressInput({
      ...existing.toSafeObject(),
      ...req.body,
    });
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted address fields.',
        errors,
      });
    }

    const serviceCheck = checkServiceability(data.state, data.pincode);
    if (!serviceCheck.serviceable) {
      return res.status(400).json({
        success: false,
        message: serviceCheck.reason,
        errors: { pincode: serviceCheck.reason },
      });
    }

    if (data.isDefault) {
      await Address.updateMany(
        { user: req.user._id, _id: { $ne: existing._id } },
        { $set: { isDefault: false } }
      );
    }

    Object.assign(existing, data);
    await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Address updated successfully.',
      address: existing.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid address ID.' });
    }

    const deleted = await Address.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Address not found.' });
    }

    // If the default address was removed, promote the newest remaining one
    if (deleted.isDefault) {
      const nextDefault = await Address.findOne({ user: req.user._id }).sort({ updatedAt: -1 });
      if (nextDefault) {
        nextDefault.isDefault = true;
        await nextDefault.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Address deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
