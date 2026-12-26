/**
 * Configurable Store Policy for Checkout, Shipping, Coupons & Delivery Serviceability.
 * Centralizes business rules so values can be tuned without changing controllers or UI.
 */
export const STORE_POLICY = {
  currency: 'INR',
  shipping: {
    freeShippingThreshold: 1499,
    flatShippingFee: 99,
    // Keep null unless a reliable courier estimate is connected (e.g., Shiprocket in a later step)
    estimatedDeliveryMessage: null,
  },
  coupons: {
    FESTIVE15: {
      code: 'FESTIVE15',
      type: 'percent',
      value: 15,
      minOrder: 0,
      active: true,
    },
  },
  paymentMethods: [
    {
      id: 'cod',
      label: 'Cash on Delivery (COD)',
      description: 'Pay when your parcel is delivered (subject to courier confirmation).',
      enabled: true,
    },
    {
      id: 'online',
      label: 'Online Payment (UPI / Card / NetBanking)',
      description: 'Razorpay checkout connects in Step 10. Orders are saved as payment pending.',
      enabled: true,
    },
  ],
  serviceability: {
    allowedStates: ['gujarat'],
    // Configurable 3-digit Gujarat postal prefixes (do not assume every Gujarat PIN code is serviceable)
    serviceablePrefixes: [
      '360', // Rajkot
      '361', // Jamnagar
      '362', // Junagadh
      '363', // Surendranagar / Morbi
      '364', // Bhavnagar
      '380', // Ahmedabad
      '382', // Gandhinagar / Ahmedabad rural
      '384', // Mehsana
      '388', // Anand
      '390', // Vadodara
      '392', // Bharuch
      '395', // Surat
      '396', // Navsari / Valsad
    ],
    // Optional exact overrides for PINs excluded or specifically enabled
    blockedPincodes: [],
    allowedPincodes: [],
  },
};

export const checkServiceability = (state = '', pincode = '') => {
  const normalizedState = String(state || '').trim().toLowerCase();
  const cleanPin = String(pincode || '').replace(/\D/g, '');

  if (!/^\d{6}$/.test(cleanPin)) {
    return { serviceable: false, reason: 'Please enter a valid 6-digit PIN code.' };
  }

  const { allowedStates, serviceablePrefixes, blockedPincodes, allowedPincodes } =
    STORE_POLICY.serviceability;

  if (!allowedStates.includes(normalizedState)) {
    return {
      serviceable: false,
      reason: 'Currently, delivery is restricted to selected serviceable locations in Gujarat.',
    };
  }

  if (blockedPincodes.includes(cleanPin)) {
    return {
      serviceable: false,
      reason: `Delivery is currently unavailable for PIN code ${cleanPin}.`,
    };
  }

  if (allowedPincodes.includes(cleanPin)) {
    return { serviceable: true, reason: null };
  }

  const prefix = cleanPin.slice(0, 3);
  if (!serviceablePrefixes.includes(prefix)) {
    return {
      serviceable: false,
      reason: `PIN code ${cleanPin} is outside our currently configured Gujarat delivery zones.`,
    };
  }

  return { serviceable: true, reason: null };
};
