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
    15: 'pl_UBruesAl96HAeT',
    16: 'pl_UBrxGHfvts5HsJ',
    17: 'pl_UBrzSD44GpNpg1',
    18: 'pl_UBs15XSHwCJqA1',
    19: 'pl_UBs4p4QkGNJhAh',
    20: 'pl_UBs98KYxcARugb',
    21: 'pl_UBsB1QQkevt2aZ',
    22: 'pl_UBsCZ5c6pBuYJL',
    23: 'pl_UBsEPVOUcPGlbc',
    24: 'pl_UBsFzkks64966v',
    25: 'pl_UBsHu00zYzWg94',
    26: 'pl_UBsOBISEJjhbzL',
    27: 'pl_UBsPtU5LnEE2nd',
    28: 'pl_UBsVCxgETache1',
    29: 'pl_UBsWgRU0RCLjyh',
    30: 'pl_UBsZxEi42pke2s',
    31: 'pl_UBscZIcnzdgnln',
    32: 'pl_UBseHgpGvgg5fH',
    33: 'pl_UBsgHQ9rNR4CCx',
    34: 'pl_UBsi5dKAbkpr2B',
    35: 'pl_UBsk7SeTqXUbS6',
    36: 'pl_UBsqiebzuiZv7i',
    37: 'pl_UBssJYzvtkpHUb',
    38: 'pl_UBstpQtCBgJ5Ka',
    39: 'pl_UBsvUQePi3YyDF',
    40: 'pl_UBsx6M928lzJuw'
  },
  verified: false,
  qrImage: null,
  qrPayeeName: null,
  bank: null
  /* bank: {
    beneficiary: "", bankName: "", accountNumber: "", ifsc: "", branch: ""
  } */
};
