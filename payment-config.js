/* Populate only with VKF-confirmed institutional receiving details.
   Set verified to true only after the account/QR and payee name are checked.
   No payment completion is inferred or confirmed by this static website. */
window.VKFPayments = {
  apiBaseUrl: '',
  paymentButtons: {
    1: 'pl_U9V7LaPMM8UGnX',
    2: 'pl_UAhRt2ZBOzcahj',
    3: 'pl_U9q7GQVlMDMnqm',
    4: 'pl_UAhq69caaweXoM'
  },
  verified: false,
  qrImage: null,
  qrPayeeName: null,
  bank: null
  /* bank: {
    beneficiary: "", bankName: "", accountNumber: "", ifsc: "", branch: ""
  } */
};
