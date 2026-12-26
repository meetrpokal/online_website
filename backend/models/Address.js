import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 80,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    houseNo: {
      type: String,
      required: [true, 'House/Flat number is required'],
      trim: true,
      maxlength: 80,
    },
    street: {
      type: String,
      required: [true, 'Street/Area is required'],
      trim: true,
      maxlength: 140,
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 80,
    },
    district: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: 60,
    },
    pincode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
    },
    addressType: {
      type: String,
      enum: ['Home', 'Work'],
      default: 'Home',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

addressSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    mobile: this.mobile,
    houseNo: this.houseNo,
    street: this.street,
    landmark: this.landmark,
    city: this.city,
    district: this.district,
    state: this.state,
    pincode: this.pincode,
    addressType: this.addressType,
    isDefault: this.isDefault,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Address = mongoose.model('Address', addressSchema);

export default Address;
