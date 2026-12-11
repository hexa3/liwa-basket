/* The catalogue every phone loads. During the pilot the hub edits this file
   with the real producers' details and redeploys. Prices are in AED.
   shelfDays: how long the product keeps; shippable:false means stall-only. */
window.LB_CATALOG = {
  sample: true, // set to false once these are replaced with the real pilot producers
  settings: {
    hubWhatsApp: '971500000000',   // Liwa Basket hub number (placeholder)
    runDay: 4,                      // weekly Liwa Run leaves Thursday 15:00
    cutoffHours: 24,                // orders close 24 h before the run
    deliveryFees: { ADH: 10, AUH: 20, AAN: 25, DXB: 25, SHJ: 30, AJM: 30, UAQ: 35, RAK: 35, FUJ: 35, other: 35 },
    freeDeliveryOver: 300,
    payPerParcel: 5,                // paid to the young packer per parcel
    payPerStop: 10                  // paid to the young runner per drop
  },
  producers: [
    {
      code: 'P01', name: 'Liwa Date Farm (sample)', nameAr: 'مزرعة تمور ليوا', village: 'Liwa', category: 'Dates', categoryAr: 'تمور', villageAr: 'ليوا',
      whatsapp: '971500000001', colour: '#f6c9a0',
      story: 'Family farm picking Khalas and Fard dates. Packed the week you order.',
      storyAr: 'مزرعة عائلية تقطف تمر الخلاص والفرض. نجهّز طلبك في نفس الأسبوع.',
      products: [
        { id: 'k1', name: 'Khalas dates', nameAr: 'تمر خلاص', unit: '1 kg', price: 40, shelfDays: 180 },
        { id: 'k2', name: 'Date paste', nameAr: 'معجون تمر', unit: '1 kg', price: 25, shelfDays: 180 },
        { id: 'k3', name: 'Date syrup (dibs)', nameAr: 'دبس التمر', unit: '500 ml', price: 30, shelfDays: 365 },
        { id: 'k4', name: 'Stuffed dates gift box', nameAr: 'علبة تمر محشي', unit: '24 pcs', price: 60, shelfDays: 20 }
      ]
    },
    {
      code: 'P02', name: "Mezaira'a Honey (sample)", nameAr: 'عسل المزيرعة', village: "Mezaira'a", category: 'Honey', categoryAr: 'عسل', villageAr: 'المزيرعة',
      whatsapp: '971500000002', colour: '#fbe29a',
      story: 'Sidr and samar honey from hives along the Liwa crescent.',
      storyAr: 'عسل سدر وسمر من مناحل على امتداد هلال ليوا.',
      products: [
        { id: 'h1', name: 'Sidr honey', nameAr: 'عسل سدر', unit: '500 g', price: 150, shelfDays: 720 },
        { id: 'h2', name: 'Samar honey', nameAr: 'عسل سمر', unit: '500 g', price: 120, shelfDays: 720 },
        { id: 'h3', name: 'Honeycomb', nameAr: 'شهد العسل', unit: '300 g', price: 90, shelfDays: 365 }
      ]
    },
    {
      code: 'P03', name: 'Bakhoor House (sample)', nameAr: 'بيت البخور', village: 'Liwa', category: 'Bakhoor & perfume', categoryAr: 'بخور وعطور', villageAr: 'ليوا',
      whatsapp: '971500000003', colour: '#ddcbef',
      story: 'Home-blended bakhoor and oils, the same recipe for three generations.',
      storyAr: 'بخور ودهون مخلوطة في البيت بنفس الوصفة منذ ثلاثة أجيال.',
      products: [
        { id: 'b1', name: 'Bakhoor mixture', nameAr: 'خلطة بخور', unit: '250 g tin', price: 80, shelfDays: 720 },
        { id: 'b2', name: 'Oud oil', nameAr: 'دهن عود', unit: '3 ml', price: 120, shelfDays: 720 },
        { id: 'b3', name: 'Mukhallat perfume', nameAr: 'عطر مخلّط', unit: '50 ml', price: 150, shelfDays: 720 }
      ]
    },
    {
      code: 'P04', name: 'Umm Hamad Kitchen (sample)', nameAr: 'مطبخ أم حمد', village: "Mezaira'a", category: 'Traditional food', categoryAr: 'أكلات شعبية', villageAr: 'المزيرعة',
      whatsapp: '971500000004', colour: '#f7c0b4',
      story: 'Spice mixes and sweets made at home. Fresh luqaimat at the stall only.',
      storyAr: 'خلطات بهارات وحلويات من البيت. اللقيمات الطازجة في البسطة فقط.',
      products: [
        { id: 'f1', name: 'Bzar spice mix', nameAr: 'بزار', unit: '250 g', price: 20, shelfDays: 180 },
        { id: 'f2', name: 'Balaleet kit', nameAr: 'خلطة بلاليط', unit: 'for 6', price: 25, shelfDays: 120 },
        { id: 'f3', name: 'Chebab mix', nameAr: 'خلطة جباب', unit: '1 kg', price: 30, shelfDays: 90 },
        { id: 'f4', name: 'Fresh luqaimat', nameAr: 'لقيمات طازجة', unit: 'box', price: 25, shippable: false },
        { id: 'f5', name: 'Khameer bread', nameAr: 'خبز خمير', unit: '6 pcs', price: 15, shelfDays: 2 }
      ]
    },
    {
      code: 'P05', name: 'Sadu Weavers (sample)', nameAr: 'نساجات السدو', village: 'Liwa', category: 'Crafts', categoryAr: 'حرف يدوية', villageAr: 'ليوا',
      whatsapp: '971500000005', colour: '#f4b6c6',
      story: 'Hand-woven Al Sadu pieces. Each one takes days on the loom.',
      storyAr: 'قطع سدو منسوجة يدويًا، كل قطعة تأخذ أيامًا على النول.',
      products: [
        { id: 's1', name: 'Sadu cushion cover', nameAr: 'غطاء وسادة سدو', unit: '45 cm', price: 90 },
        { id: 's2', name: 'Sadu coffee pot bag', nameAr: 'كيس دلّة سدو', unit: 'each', price: 70 },
        { id: 's3', name: 'Sadu keychain', nameAr: 'ميدالية سدو', unit: 'each', price: 15 }
      ]
    }
  ]
};
