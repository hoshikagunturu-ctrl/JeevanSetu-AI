import type { SyntheticBill } from '../types';

export const SYNTHETIC_BILLS: SyntheticBill[] = [
  {
    id: 'bill-cardiac-sample',
    label: 'Sample Bill A — Cardiac Ward Stay (Fictional)',
    hospitalName: 'Surya Multispecialty Hospital (Fictional Sample)',
    patientAlias: 'Patient Alias: Ramesh Rao (Synthetic Demo)',
    admissionPeriod: '12 Oct – 16 Oct (4 Nights · Demo)',
    billNumber: 'DEMO-INV-2026-0418',
    items: [
      {
        id: 'i1',
        category: 'Room & ICU',
        description: 'Step-down Cardiac Bed Charges (4 Days)',
        date: '12 Oct – 16 Oct',
        quantity: 4,
        unitAmount: 4500,
        totalAmount: 18000,
      },
      {
        id: 'i2',
        category: 'Diagnostics',
        description: 'Comprehensive Metabolic & Lipid Panel (Lab Code #402)',
        date: '13 Oct',
        quantity: 1,
        unitAmount: 3200,
        totalAmount: 3200,
        flag: 'duplicate-check',
        flagNote:
          'Potential Duplicate Entry to Clarify: Same lab panel code (#402) appears twice on 13 Oct. Ask billing desk if two separate timed draws occurred.',
      },
      {
        id: 'i3',
        category: 'Diagnostics',
        description: 'Comprehensive Metabolic & Lipid Panel (Lab Code #402)',
        date: '13 Oct',
        quantity: 1,
        unitAmount: 3200,
        totalAmount: 3200,
        flag: 'duplicate-check',
        flagNote:
          'Second entry on 13 Oct for Lab Code #402. Request timestamped lab report copy before final settlement.',
      },
      {
        id: 'i4',
        category: 'Pharmacy & Consumables',
        description: 'Ward Consumables & Sterile Dressing Kit Bundle',
        date: '14 Oct',
        quantity: 1,
        unitAmount: 8600,
        totalAmount: 8600,
        flag: 'bundled-item',
        flagNote:
          'Bundled Charge to Clarify: Combined consumables lump sum without item split. You may request an itemized pharmacy slip.',
      },
      {
        id: 'i5',
        category: 'Procedure',
        description: '2D Echocardiography & Cardiologist Consultation',
        date: '13 Oct',
        quantity: 1,
        unitAmount: 6500,
        totalAmount: 6500,
      },
      {
        id: 'i6',
        category: 'Administration',
        description: 'Documentation & Bio-waste Handling Fee',
        date: '16 Oct',
        quantity: 1,
        unitAmount: 2400,
        totalAmount: 2400,
        flag: 'clarify-code',
        flagNote:
          'Administrative Charge: Ask whether documentation fees are already covered under your room tariff or scheme package.',
      },
    ],
    summaryPlainEn:
      'In this fictional ₹41,900 sample statement, three items warrant polite clarification at the hospital billing counter: two identical Lab Code #402 entries on 13 Oct (₹3,200 each), one unsplit consumables bundle (₹8,600), and a documentation fee (₹2,400). These are illustrative questions to ask, not confirmed billing errors.',
    summaryPlainTe:
      'ఈ నమూనా ₹41,900 ఆసుపత్రి బిల్లులో మూడు అంశాలపై బిల్లింగ్ కౌంటర్‌లో వివరణ అడగవచ్చు: అక్టోబర్ 13న ఒకే ల్యాబ్ కోడ్ (#402) రెండుసార్లు నమోదు కావడం (₹3,200 చొప్పున), విడివిడిగా లేని కన్జ్యూమబుల్స్ ప్యాకేజీ (₹8,600), మరియు డాక్యుమెంటేషన్ రుసుము (₹2,400). ఇవి కేవలం స్పష్టత కోసం అడిగే ప్రశ్నలు మాత్రమే.',
    summaryPlainHi:
      'इस काल्पनिक ₹41,900 के नमूना बिल में तीन मदों पर बिलिंग डेस्क से स्पष्टीकरण पूछा जा सकता है: 13 अक्टूबर को एक ही लैब कोड (#402) की दो प्रविष्टियाँ (₹3,200 प्रत्येक), बिना विवरण वाला कंज्यूमेबल्स बंडल (₹8,600), और दस्तावेज़ शुल्क (₹2,400)। यह केवल जानकारी के लिए है, पुष्ट त्रुटि नहीं।',
  },
  {
    id: 'bill-maternity-sample',
    label: 'Sample Bill B — General Surgery Stay (Fictional)',
    hospitalName: 'Kaveri Care Institute (Fictional Sample)',
    patientAlias: 'Patient Alias: Lakshmi Devi (Synthetic Demo)',
    admissionPeriod: '02 Nov – 05 Nov (3 Nights · Demo)',
    billNumber: 'DEMO-INV-2026-0891',
    items: [
      {
        id: 'm1',
        category: 'Room & ICU',
        description: 'Semi-Private Surgical Ward (3 Days)',
        date: '02 Nov – 05 Nov',
        quantity: 3,
        unitAmount: 3800,
        totalAmount: 11400,
      },
      {
        id: 'm2',
        category: 'Procedure',
        description: 'Surgical Theatre Package & Anaesthesia Support',
        date: '03 Nov',
        quantity: 1,
        unitAmount: 22000,
        totalAmount: 22000,
      },
      {
        id: 'm3',
        category: 'Pharmacy & Consumables',
        description: 'Post-Op Medication & IV Fluids',
        date: '03 Nov',
        quantity: 1,
        unitAmount: 5400,
        totalAmount: 5400,
      },
      {
        id: 'm4',
        category: 'Pharmacy & Consumables',
        description: 'Surgical Suture & Kit Overcharge Check (Duplicate Entry)',
        date: '03 Nov',
        quantity: 1,
        unitAmount: 4200,
        totalAmount: 4200,
        flag: 'duplicate-check',
        flagNote:
          'Potential Overlap to Clarify: Ask if surgical sutures were already included in the 03 Nov Surgical Theatre Package.',
      },
    ],
    summaryPlainEn:
      'In this fictional ₹43,000 surgical stay demo, the primary item to clarify with the billing coordinator is whether the ₹4,200 surgical suture kit on 03 Nov is already bundled inside the ₹22,000 Surgical Theatre Package.',
    summaryPlainTe:
      'ఈ నమూనా ₹43,000 సర్జరీ బిల్లులో, నవంబర్ 03న ఉన్న ₹4,200 సర్జికల్ సూచర్ కిట్ ఇప్పటికే ₹22,000 ఆపరేషన్ థియేటర్ ప్యాకేజీలో భాగమా కాదా అని బిల్లింగ్ విభాగాన్ని అడగడం ఉపయోగకరం.',
    summaryPlainHi:
      'इस काल्पनिक ₹43,000 के सर्जरी बिल में मुख्य प्रश्न यह पूछना उपयोगी होगा कि 03 नवंबर की ₹4,200 की सर्जिकल किट क्या ₹22,000 के ऑपरेशन थिएटर पैकेज में पहले से शामिल थी।',
  },
];
