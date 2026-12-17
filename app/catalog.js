/* The published catalogue: what a phone loads the first time it opens Liwa Basket.
   The hub edits producers, products, prices, fees and its WhatsApp number in the app
   (Team → Setup). Setup → "Download catalog.js" writes a new version of this file:
   replace this file with it and redeploy so every phone, and every stall QR code, gets it.
   Prices are in AED. shelfDays: how long a product keeps; shippable:false means stall-only. */
window.LB_CATALOG = {
  settings: {
    hubWhatsApp: '971561230200',   // the hub's WhatsApp: every connect and order is sent here
    runDay: 4,                      // weekly Liwa Run leaves on this day at 15:00 (0 = Sunday … 4 = Thursday)
    cutoffHours: 24,                // orders close this many hours before the run
    deliveryFees: { ADH: 10, AUH: 20, AAN: 25, DXB: 25, SHJ: 30, AJM: 30, UAQ: 35, RAK: 35, FUJ: 35, other: 35 },
    freeDeliveryOver: 300,
    payPerParcel: 5,                // paid to the young packer per parcel
    payPerStop: 10                  // paid to the young runner per drop
  },
  producers: []
};
