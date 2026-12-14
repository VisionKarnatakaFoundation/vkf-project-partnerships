/* Populate only with VKF-confirmed institutional receiving details.
   Set verified to true only after the account/QR and payee name are checked.
   No payment completion is inferred or confirmed by this static website. */
window.VKFPayments = {
  apiBaseUrl: '',
  paymentButtons: {
    1: 'pl_UBpDfBMQ7AcHZP',
    2: 'pl_UBpX7KL1jBjrAw',
    3: 'pl_UBqT4QqW8EPYT3',
    4: 'pl_UBqVqEMNr7pmmb',
    5: 'pl_UBqY2Ok5vHE9Np',
    6: 'pl_UBqaJtgfRpOjwH',
    7: 'pl_UBrdKie3ZgXIfg',
    8: 'pl_UBrfwMxv8Fp7QW',
    9: 'pl_UBrhipfsyBM57R',
    10: 'pl_UBrjiAUFAsjfu6',
    11: 'pl_UBrmhweGIfl1Ga',
    12: 'pl_UBrp5DmcCReib0',
    13: 'pl_UBrqzaBEUdqgfM',
    14: 'pl_UBrsnSGox2zE6c',
    15: 'pl_UBruesAl96HAeT'
  },
  verified: false,
  qrImage: null,
  qrPayeeName: null,
  bank: null
  /* bank: {
    beneficiary: "", bankName: "", accountNumber: "", ifsc: "", branch: ""
  } */
};
