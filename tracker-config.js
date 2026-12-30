/* =====================================================================
   IRON ROOTS DIGITAL TRACKER ORDERING: THE ONE FILE TO EDIT
   ---------------------------------------------------------------------
   This is the only file you need to change to:
     1) switch tracker ordering on or off (CHECKOUT_ENABLED),
     2) set the PayPal Merchant ID,
     3) change a tracker's price.

   It works the same way as book-config.js, which is left as it is.
   Keep the quote marks, colons and commas exactly as they are. Only change
   the words true/false, the numbers, and the text inside the quote marks
   after PAYPAL_MERCHANT_ID.
   ===================================================================== */
window.IR_TRACKERS = {

  /* MASTER SWITCH.
     false = every Buy button shows "Ordering opens soon" and nothing is
             sent to PayPal.
     true  = buttons work (only if a real PayPal Merchant ID is set below).
     Leave this false until the owner says to turn ordering on, and until
     someone is ready to email each buyer their files after payment. */
  CHECKOUT_ENABLED: true,

  /* PayPal Merchant ID (the secure account ID) of the PayPal Business
     account that receives the money. Do NOT put an email address here.
     PASTE_MERCHANT_ID_HERE is a placeholder. While it is still here,
     ordering stays off even if the switch above is true.
     This is the same ID that goes in book-config.js. */
  PAYPAL_MERCHANT_ID: "4P35A2E3RX3MU",

  /* Prices in US dollars, one per product code. These are the amounts sent
     to PayPal. The page text should show the same numbers. */
  PRICES: {
    "TRK-RESELLER-PL": "9.99",
    "TRK-STAMP": "6.99",
    "TRK-TCG": "7.99",
    "TRK-TCG-PREP": "6.99",
    "TRK-STAMP-LEDGER": "4.99"
  },

  /* Pages PayPal sends buyers back to after paying or cancelling.
     Leave as is unless these pages move. */
  THANKS_PAGE_PATH: "/trackers/thank-you/",
  TRACKERS_PAGE_PATH: "/trackers/"
};
