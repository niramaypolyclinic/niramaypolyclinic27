import type {
  ClinicPublicSettings,
  PublicDepartment,
  PublicDiagnosticService,
  PublicDoctor,
  PublicMedicine,
  PublicMedicineCategory,
} from "@/types/public";

/**
 * Phase 3 preview catalog matching the upcoming Phase 2 PostgreSQL/Prisma schema.
 * When Phase 2 is connected, `src/services/public-catalog.service.ts` will query
 * PostgreSQL via Prisma instead of reading from this preview module.
 */
export const PREVIEW_CLINIC_SETTINGS: ClinicPublicSettings = {
  clinicName: "Niramay Polyclinic",
  tagline: "Multi-Speciality OPD, Diagnostic Centre & Pharmacy",
  phone: "+91 8761835091",
  emergencyPhone: "+91 8761835091",
  whatsappNumber: "+91 8761835091",
  email: "care@niramaypolyclinic.in",
  address: "Tumni Kawahagi Bazar",
  city: "South Salmara",
  state: "Assam",
  pincode: "783127",
  timezone: "Asia/Kolkata",
  openingHours: [
    { days: "Multi-Speciality OPD & Doctor Chambers", hours: "8:00 AM - 9:00 PM (Mon - Sun)" },
    { days: "In-House Pharmacy (COD & Counter)", hours: "8:00 AM - 9:00 PM (Mon - Sun)" },
    {
      days: "X-Ray, USG, ECG & Pathology Lab",
      hours: "7:30 AM - 8:00 PM (Mon - Sat), 8:00 AM - 2:00 PM (Sun)",
    },
  ],
  mapEmbedUrl:
    "https://www.google.com/maps?q=Tumni+Kawahagi+Bazar,+South+Salmara,+Assam+783127&output=embed",
  mapDirectionsUrl:
    "https://maps.google.com/?q=Tumni+Kawahagi+Bazar+South+Salmara+Assam+783127",
  deliveryCharge: 40,
  freeDeliveryThreshold: 500,
  serviceablePincodes: ["783127", "783128", "783131", "783135", "783301", "783339"],
  cancellationPolicyHours: 4,
  socialLinks: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    linkedin: "https://linkedin.com",
  },
};

export const PREVIEW_DEPARTMENTS: PublicDepartment[] = [
  {
    id: "dept-general-medicine",
    slug: "general-medicine",
    name: "General Medicine",
    shortDescription:
      "Primary adult healthcare, fever evaluation, chronic diabetes and hypertension management.",
    description:
      "Our General Medicine department provides comprehensive primary and preventive care for acute illnesses, seasonal infections, diabetes, hypertension, thyroid disorders, and routine adult health checkups.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Stethoscope",
    highlights: [
      "Same-day fever & infection evaluations",
      "Long-term diabetes and blood pressure care plans",
      "Preventive annual wellness screenings",
    ],
    isActive: true,
  },
  {
    id: "dept-cardiology",
    slug: "cardiology",
    name: "Cardiology",
    shortDescription:
      "Preventive heart screening, hypertension control, lipid risk care, and cardiac follow-ups.",
    description:
      "Dedicated outpatient cardiology consultations focused on blood pressure management, chest pain evaluation, cholesterol control, arrhythmia follow-up, and lifestyle-guided cardiac rehabilitation.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "HeartPulse",
    highlights: [
      "Hypertension & lipid management",
      "Preventive cardiac risk assessments",
      "Post-discharge cardiac medication review",
    ],
    isActive: true,
  },
  {
    id: "dept-orthopedics",
    slug: "orthopedics",
    name: "Orthopedics",
    shortDescription:
      "Bone, joint, spine, arthritis, and sports injury care backed by on-site digital X-ray.",
    description:
      "Comprehensive musculoskeletal care for back pain, knee osteoarthritis, fractures, sprains, and posture-related joint strain with rapid access to our on-site X-ray suite.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Bone",
    highlights: [
      "On-site digital X-ray coordination",
      "Arthritis & knee joint preservation",
      "Sports & fracture rehabilitation guidance",
    ],
    isActive: true,
  },
  {
    id: "dept-dermatology",
    slug: "dermatology",
    name: "Dermatology",
    shortDescription:
      "Evidence-based skin, hair, allergy, acne, and eczema consultations for all ages.",
    description:
      "Clinical dermatology consultations covering acne, eczema, fungal infections, hair fall, allergies, and pediatric skin conditions.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Sparkles",
    highlights: [
      "Acne, eczema & allergy protocols",
      "Scalp & hair fall evaluation",
      "Safe pediatric skin care",
    ],
    isActive: true,
  },
  {
    id: "dept-pediatrics",
    slug: "pediatrics",
    name: "Pediatrics",
    shortDescription:
      "Child wellness, growth monitoring, immunization guidance, and pediatric acute care.",
    description:
      "Compassionate outpatient care for infants, children, and adolescents including growth tracking, nutritional guidance, and common childhood illness care.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Baby",
    highlights: [
      "Developmental & growth tracking",
      "Childhood fever & respiratory care",
      "Parent nutrition counseling",
    ],
    isActive: true,
  },
  {
    id: "dept-gynecology",
    slug: "gynecology",
    name: "Gynecology",
    shortDescription:
      "Women's health consultations, hormonal wellness, antenatal guidance, and preventive care.",
    description:
      "Confidential, respectful women's healthcare covering menstrual health, PCOS management, antenatal checkups, and preventive screenings.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Activity",
    highlights: [
      "PCOS & hormonal health management",
      "Antenatal & postnatal counseling",
      "Preventive women's wellness checks",
    ],
    isActive: true,
  },
  {
    id: "dept-ent",
    slug: "ent",
    name: "ENT",
    shortDescription:
      "Diagnosis and treatment for ear infections, sinusitis, throat pain, and allergy symptoms.",
    description:
      "Focused outpatient ear, nose, and throat consultations for sinusitis, allergic rhinitis, tonsillitis, vertigo, and hearing concerns.",
    imageUrl: "/images/departments/department-care.svg",
    iconName: "Ear",
    highlights: [
      "Sinus & allergy relief plans",
      "Earwax & infection management",
      "Voice & throat evaluation",
    ],
    isActive: true,
  },
];

export const PREVIEW_DOCTORS: PublicDoctor[] = [
  {
    id: "doc-rahul-sharma",
    slug: "dr-rahul-sharma",
    fullName: "Dr. Rahul Sharma",
    qualification: "MBBS, MD (General Medicine), DM (Cardiology)",
    specialization: "Consultant Cardiologist",
    departmentSlug: "cardiology",
    departmentName: "Cardiology",
    experienceYears: 14,
    consultationFee: 800,
    biography:
      "Dr. Rahul Sharma brings 14 years of clinical experience in preventive cardiology, resistant hypertension, lipid disorders, and chronic heart failure follow-up. He emphasizes clear, unhurried consultations and sustainable lifestyle care.",
    availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    workingHoursLabel: "10:00 AM - 2:00 PM",
    slotDurationMinutes: 15,
    breakTimeLabel: "12:00 PM - 12:15 PM",
    languages: ["English", "Hindi", "Bengali"],
    imageUrl: "/images/doctors/dr-rahul-sharma.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "doc-priya-nair",
    slug: "dr-priya-nair",
    fullName: "Dr. Priya Nair",
    qualification: "MBBS, MD (Internal Medicine)",
    specialization: "Senior Physician & Diabetologist",
    departmentSlug: "general-medicine",
    departmentName: "General Medicine",
    experienceYears: 11,
    consultationFee: 600,
    biography:
      "Dr. Priya Nair specializes in internal medicine, diabetes reversal & metabolic health, thyroid disorders, and adult preventive care. Patients appreciate her structured diagnostic approach and clear medication plans.",
    availableDays: ["Mon", "Tue", "Wed", "Fri", "Sat"],
    workingHoursLabel: "9:30 AM - 1:30 PM & 5:00 PM - 7:30 PM",
    slotDurationMinutes: 15,
    breakTimeLabel: "1:30 PM - 5:00 PM",
    languages: ["English", "Hindi", "Malayalam"],
    imageUrl: "/images/doctors/dr-priya-nair.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "doc-arjun-mehta",
    slug: "dr-arjun-mehta",
    fullName: "Dr. Arjun Mehta",
    qualification: "MBBS, MS (Orthopedics)",
    specialization: "Orthopedic & Joint Care Specialist",
    departmentSlug: "orthopedics",
    departmentName: "Orthopedics",
    experienceYears: 12,
    consultationFee: 750,
    biography:
      "Dr. Arjun Mehta focuses on non-surgical and post-operative management of knee osteoarthritis, spine pain, sports injuries, and fracture recovery, working closely with our on-site digital X-ray unit.",
    availableDays: ["Mon", "Wed", "Thu", "Fri", "Sat"],
    workingHoursLabel: "4:00 PM - 8:00 PM",
    slotDurationMinutes: 20,
    breakTimeLabel: "6:00 PM - 6:15 PM",
    languages: ["English", "Hindi", "Gujarati"],
    imageUrl: "/images/doctors/dr-arjun-mehta.svg",
    isFeatured: true,
    isActive: true,
  },
];

export const PREVIEW_DIAGNOSTIC_SERVICES: PublicDiagnosticService[] = [
  // --- Common Digital High-Frequency X-Ray ---
  {
    id: "diag-chest-xray",
    slug: "chest-xray-pa-view",
    name: "Chest X-Ray (PA & Lateral)",
    category: "X_RAY",
    price: 450,
    discountedPrice: 390,
    shortDescription:
      "Digital high-frequency low-radiation chest radiography (PA & Lateral) with instant reports.",
    description:
      "Low-radiation digital high-frequency chest X-ray (PA & Lateral views) for lung infections, cough, cardiac silhouette, and chest trauma evaluation.",
    preparationInstructions:
      "Remove metal jewelry, chains, and watches around the chest/neck area. Inform staff if pregnant.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-spine-xray",
    slug: "lumbosacral-spine-xray",
    name: "Spine X-Ray (Cervical, Dorsal & L-S Spine)",
    category: "X_RAY",
    price: 700,
    discountedPrice: 620,
    shortDescription:
      "Digital high-frequency imaging of Cervical, Dorsal & Lumbosacral (L-S) spine.",
    description:
      "Detailed anteroposterior and lateral digital views of the Cervical, Dorsal, or L-S spine supporting orthopedic assessment of back/neck pain and injury.",
    preparationInstructions:
      "Wear loose, metal-free clothing if possible. No fasting required.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-upper-limb-xray",
    slug: "hand-wrist-leg-xray",
    name: "Hand, Wrist, Elbow & Shoulder X-Ray",
    category: "X_RAY",
    price: 500,
    discountedPrice: 440,
    shortDescription:
      "Targeted high-frequency upper-limb X-ray for fractures, dislocations, and joint pain.",
    description:
      "Rapid orthopedic digital X-ray for Hand, Wrist, Elbow, and Shoulder injuries with immediate film & report for your consulting doctor.",
    preparationInstructions:
      "Remove rings, bangles, watches, or metallic braces on the affected arm.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-lower-limb-xray",
    slug: "leg-knee-ankle-foot-xray",
    name: "Leg, Knee, Ankle & Foot X-Ray",
    category: "X_RAY",
    price: 500,
    discountedPrice: 440,
    shortDescription:
      "Digital lower-limb radiography for fractures, sprains, knee arthritis, and ankle/foot pain.",
    description:
      "High-clarity digital X-ray for Leg, Knee, Ankle, and Foot evaluations with low radiation exposure.",
    preparationInstructions:
      "Remove anklets or metallic splints/footwear on the affected leg.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-pelvis-hip-xray",
    slug: "pelvis-hip-joint-xray",
    name: "Pelvis & Hip Joint X-Ray",
    category: "X_RAY",
    price: 600,
    discountedPrice: 520,
    shortDescription:
      "High-frequency digital Pelvis and Hip Joint radiography for trauma, arthritis, and hip pain.",
    description:
      "Low-radiation digital imaging of the pelvis and bilateral hip joints for orthopedic and clinical evaluation.",
    preparationInstructions:
      "Wear metal-free lower garments. Inform staff if pregnant.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-abdomen-kub-xray",
    slug: "abdomen-erect-supine-kub-xray",
    name: "Abdomen (Erect/Supine) & KUB X-Ray",
    category: "X_RAY",
    price: 550,
    discountedPrice: 480,
    shortDescription:
      "Digital Abdomen (Erect/Supine) and KUB X-ray for renal stones and acute abdominal evaluation.",
    description:
      "High-frequency abdominal and KUB radiography performed in erect or supine position for acute abdominal pain and urinary tract stone screening.",
    preparationInstructions:
      "Remove belts or metallic waist accessories. Inform staff if pregnant.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-skull-pns-xray",
    slug: "skull-pns-sinus-xray",
    name: "Skull & PNS (Sinus) X-Ray",
    category: "X_RAY",
    price: 500,
    discountedPrice: 450,
    shortDescription:
      "Digital Skull and Paranasal Sinus (PNS) views for sinusitis, headache, and facial trauma.",
    description:
      "High-resolution low-dose digital radiography for Skull and Paranasal Sinuses (PNS) supporting ENT and neurological evaluation.",
    preparationInstructions:
      "Remove earrings, hairpins, spectacles, and metallic dentures prior to imaging.",
    reportTurnaround: "Instant digital film & report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },

  // --- Common Ultrasonography (USG) & Doppler + ECG ---
  {
    id: "diag-usg-whole-abdomen",
    slug: "whole-abdomen-pelvis-usg",
    name: "Whole Abdomen & Pelvis USG",
    category: "X_RAY",
    price: 1000,
    discountedPrice: 850,
    shortDescription:
      "Detailed ultrasound evaluation of liver, gallbladder, pancreas, spleen, kidneys, and pelvis.",
    description:
      "High-resolution Whole Abdomen & Pelvis Ultrasonography (USG) for fatty liver, gallstones, abdominal pain, and pelvic assessment.",
    preparationInstructions:
      "6 hours fasting required before scan. Drink 3-4 glasses of water 1 hour prior for pelvic view.",
    reportTurnaround: "Instant printed USG report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-usg-kub",
    slug: "kub-usg",
    name: "KUB USG (Kidney & Urinary Bladder)",
    category: "X_RAY",
    price: 800,
    discountedPrice: 700,
    shortDescription:
      "Targeted ultrasound scan for kidneys, ureters, and urinary bladder (stones, UTI, prostate).",
    description:
      "Focused KUB Ultrasonography evaluating kidney size, hydronephrosis, renal/ureteric calculi, bladder wall, and post-void residual volume.",
    preparationInstructions:
      "Full bladder required: drink 4 glasses of water 1 hour before scan and avoid urinating.",
    reportTurnaround: "Instant printed USG report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-usg-pregnancy",
    slug: "pregnancy-obstetric-scan-usg",
    name: "Pregnancy / Obstetric Scan (Early, NT/NB, Anomaly & Growth Scan)",
    category: "X_RAY",
    price: 1200,
    discountedPrice: 1050,
    shortDescription:
      "Comprehensive obstetric USG: Early viability, NT/NB, Level-II Anomaly, and Fetal Growth scans.",
    description:
      "Dedicated pregnancy ultrasound monitoring covering early dating/viability, 11-14 week NT/NB, 18-22 week Anomaly scan, and third-trimester Fetal Growth & liquor assessment.",
    preparationInstructions:
      "Carry previous pregnancy reports/prescriptions. Full bladder needed for early (<12 weeks) scans.",
    reportTurnaround: "Instant printed USG report & film",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-usg-tvs",
    slug: "tvs-transvaginal-sonography",
    name: "TVS (Transvaginal Sonography)",
    category: "X_RAY",
    price: 1100,
    discountedPrice: 950,
    shortDescription:
      "High-resolution internal pelvic ultrasound for uterus, endometrium, and ovarian evaluation.",
    description:
      "Precision Transvaginal Sonography (TVS) with strict hygiene and female attendant support for gynecological and early pregnancy assessment.",
    preparationInstructions:
      "Empty your urinary bladder immediately before the scan. No fasting required.",
    reportTurnaround: "Instant printed USG report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-usg-follicular",
    slug: "follicular-monitoring-ovulation-study",
    name: "Follicular Monitoring (Ovulation Study)",
    category: "X_RAY",
    price: 900,
    discountedPrice: 750,
    shortDescription:
      "Serial ultrasound tracking of ovarian follicle growth and endometrial thickness.",
    description:
      "Specialized fertility and ovulation tracking USG performed across cycle days to assess dominant follicle maturation and ovulation timing.",
    preparationInstructions:
      "Carry cycle day dates and gynecologist prescription. Empty bladder if TVS is advised.",
    reportTurnaround: "Instant serial tracking report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-usg-small-parts",
    slug: "thyroid-neck-breast-usg",
    name: "Thyroid, Neck & Breast USG",
    category: "X_RAY",
    price: 1000,
    discountedPrice: 880,
    shortDescription:
      "High-frequency superficial ultrasound for thyroid nodules, neck lymph nodes, and breast lumps.",
    description:
      "High-frequency linear-probe Ultrasonography for Thyroid gland, Neck swellings, salivary glands, and Breast evaluation.",
    preparationInstructions:
      "No fasting required. Avoid applying powder or lotion on the neck/chest area.",
    reportTurnaround: "Instant printed USG report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-color-doppler",
    slug: "color-doppler-carotid-leg-scrotal",
    name: "Color Doppler (Carotid, Leg & Scrotal)",
    category: "X_RAY",
    price: 1600,
    discountedPrice: 1350,
    shortDescription:
      "Vascular Color Doppler studies for Carotid arteries, Lower/Upper Limb (DVT/Varicose), and Scrotal flow.",
    description:
      "Advanced Color & Spectral Doppler ultrasonography evaluating blood flow in Carotid neck vessels, Leg arterial/venous systems (DVT/varicose veins), and Scrotal circulation.",
    preparationInstructions:
      "No fasting required for limb, carotid, or scrotal Doppler. Carry prior prescriptions.",
    reportTurnaround: "Instant printed Doppler report",
    operatingHours: "8:00 AM - 7:30 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },
  {
    id: "diag-ecg-checkup",
    slug: "digital-ecg-heart-checkup",
    name: "12-Lead Digital ECG (Heart Checkup)",
    category: "X_RAY",
    price: 300,
    discountedPrice: 250,
    shortDescription:
      "Accurate 12-lead ECG facility for chest pain, palpitation, and routine cardiac screening.",
    description:
      "Fast and accurate computerized 12-lead Electrocardiogram (ECG) facility available alongside OPD physician and cardiology consultations.",
    preparationInstructions:
      "No fasting required. Avoid applying oily lotions on the chest before the test.",
    reportTurnaround: "Immediate ECG trace & doctor review",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat), 8:00 AM - 2:00 PM (Sun)",
    imageUrl: "/images/diagnostics/xray.svg",
    isActive: true,
  },

  // --- Common Blood Tests & Pathology ---
  {
    id: "diag-cbc",
    slug: "complete-blood-count-cbc",
    name: "CBC (Complete Blood Count)",
    category: "BLOOD_TEST",
    price: 350,
    discountedPrice: 290,
    shortDescription:
      "Measures hemoglobin, RBC, WBC differential, and platelets for infection & anemia screening.",
    description:
      "Automated hematology panel evaluating red blood cells, white blood cells, hemoglobin, hematocrit, and platelet counts.",
    preparationInstructions:
      "No fasting required. Stay well hydrated before sample collection.",
    reportTurnaround: "Same-day report (3-4 hours)",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat), 8:00 AM - 2:00 PM (Sun)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-blood-sugar",
    slug: "fasting-blood-sugar-hba1c",
    name: "Blood Sugar (Fasting, PP & Random) & HbA1c",
    category: "BLOOD_TEST",
    price: 550,
    discountedPrice: 480,
    shortDescription:
      "Fasting, Post-Prandial (PP), Random glucose & 3-month average HbA1c diabetes monitoring.",
    description:
      "Comprehensive glycemic panel combining Fasting, PP, or Random blood sugar with HbA1c for accurate diabetes diagnosis and control.",
    preparationInstructions:
      "8-10 hours overnight fasting required for Fasting Sugar (only plain water allowed). PP sample taken 2 hours after meal.",
    reportTurnaround: "Same-day report (4-6 hours)",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-lft",
    slug: "liver-function-test-lft",
    name: "LFT (Liver Function Test)",
    category: "BLOOD_TEST",
    price: 650,
    discountedPrice: 550,
    shortDescription:
      "SGOT, SGPT, Bilirubin (Total/Direct/Indirect), Alkaline Phosphatase, Albumin & Total Protein.",
    description:
      "Complete hepatic panel evaluating liver enzymes, bilirubin metabolism, and serum protein levels for jaundice, fatty liver, and medication safety.",
    preparationInstructions: "8 hours fasting preferred; plain water permitted.",
    reportTurnaround: "Same-day report (6 hours)",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-kft-rft",
    slug: "kidney-function-test-kft-rft",
    name: "KFT / RFT (Kidney Function Test & Uric Acid)",
    category: "BLOOD_TEST",
    price: 650,
    discountedPrice: 550,
    shortDescription:
      "Urea, Creatinine, Uric Acid, BUN, and serum Electrolytes (Sodium, Potassium, Chloride).",
    description:
      "Renal Function Test (KFT/RFT) with Uric Acid evaluating kidney filtration health, gout risk, and electrolyte balance.",
    preparationInstructions: "No strict fasting required; stay hydrated.",
    reportTurnaround: "Same-day report (6 hours)",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-lipid-profile",
    slug: "lipid-profile-panel",
    name: "Lipid Profile (Cholesterol)",
    category: "BLOOD_TEST",
    price: 650,
    discountedPrice: 550,
    shortDescription:
      "Total Cholesterol, HDL, LDL, VLDL & Triglycerides for heart and stroke risk screening.",
    description:
      "Comprehensive cardiovascular lipid panel recommended for hypertension, diabetes, and preventive cardiac checkups.",
    preparationInstructions:
      "10-12 hours overnight fasting required. Avoid heavy fatty meals the evening before.",
    reportTurnaround: "Same-day report (6 hours)",
    operatingHours: "7:30 AM - 12:00 PM recommended for fasting",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-thyroid-profile",
    slug: "thyroid-profile-t3-t4-tsh",
    name: "Thyroid Profile (T3, T4, TSH)",
    category: "BLOOD_TEST",
    price: 600,
    discountedPrice: 520,
    shortDescription:
      "Complete thyroid hormone panel (T3, T4, TSH) for hypothyroidism and hyperthyroidism care.",
    description:
      "Quantitative assay for Total T3, Total T4, and ultrasensitive TSH for thyroid diagnosis and dose monitoring.",
    preparationInstructions:
      "Morning sample preferred. Take regular thyroid tablets after sample collection if advised by your doctor.",
    reportTurnaround: "Same-day evening report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-fever-panel",
    slug: "fever-panel-widal-malaria-dengue-crp",
    name: "Fever Panel (Widal, Malaria, Dengue, CRP)",
    category: "BLOOD_TEST",
    price: 1100,
    discountedPrice: 920,
    shortDescription:
      "Comprehensive acute fever workup covering Typhoid (Widal), Malaria, Dengue NS1/IgM, and CRP.",
    description:
      "Rapid infectious fever panel combining Widal test, Malaria antigen/smear, Dengue NS1/antibody screening, and C-Reactive Protein (CRP).",
    preparationInstructions:
      "No fasting required. Sample can be collected any time during diagnostic clinic hours.",
    reportTurnaround: "Rapid same-day report (3-5 hours)",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat), 8:00 AM - 2:00 PM (Sun)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-vitamins-iron",
    slug: "vitamins-iron-d3-b12-ferritin",
    name: "Vitamins & Iron (Vitamin D, Vitamin B12, Ferritin)",
    category: "BLOOD_TEST",
    price: 1500,
    discountedPrice: 1250,
    shortDescription:
      "Vitamin D (25-OH), Vitamin B12, and Serum Ferritin panel for fatigue, bone pain & anemia.",
    description:
      "Essential nutritional & iron-store profile measuring Vitamin D, Vitamin B12, and Ferritin levels.",
    preparationInstructions:
      "Morning sample preferred. Inform lab staff of ongoing vitamin or iron supplements.",
    reportTurnaround: "Same-day / next-day report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-viral-markers",
    slug: "viral-markers-hiv-hbsag-hcv",
    name: "Viral Markers (HIV, HBsAg, Anti-HCV)",
    category: "BLOOD_TEST",
    price: 900,
    discountedPrice: 750,
    shortDescription:
      "Confidential pre-operative & clinical screening for HIV I & II, Hepatitis B (HBsAg), and Anti-HCV.",
    description:
      "Standard serological screening for HIV, HBsAg (Hepatitis B), and Anti-HCV (Hepatitis C) with strict patient confidentiality.",
    preparationInstructions: "No fasting required.",
    reportTurnaround: "Same-day confidential report",
    operatingHours: "7:30 AM - 8:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
  {
    id: "diag-biopsy-fnac",
    slug: "biopsy-fnac-pathology",
    name: "Biopsy & FNAC",
    category: "BLOOD_TEST",
    price: 1400,
    discountedPrice: 1200,
    shortDescription:
      "Fine Needle Aspiration Cytology (FNAC) and Histopathology Biopsy evaluation.",
    description:
      "Specialized diagnostic cytopathology (FNAC) and tissue Biopsy processing for thyroid, breast, lymph node, and soft-tissue lesions.",
    preparationInstructions:
      "Carry doctor's clinical notes and prior USG/imaging reports. Inform staff if taking blood thinners.",
    reportTurnaround: "48-72 hours verified histopathology report",
    operatingHours: "9:00 AM - 5:00 PM (Mon - Sat)",
    imageUrl: "/images/diagnostics/blood-test.svg",
    isActive: true,
  },
];

export const PREVIEW_MEDICINE_CATEGORIES: PublicMedicineCategory[] = [
  {
    id: "cat-fever-pain",
    slug: "fever-pain-relief",
    name: "Fever & Pain Relief",
    description: "Analgesics, antipyretics, and topical musculoskeletal relief.",
  },
  {
    id: "cat-vitamins",
    slug: "vitamins-supplements",
    name: "Vitamins & Supplements",
    description: "Daily immunity, Vitamin D3, calcium, and B-complex nutrition.",
  },
  {
    id: "cat-cardiac-diabetes",
    slug: "cardiac-diabetes-care",
    name: "Cardiac & Diabetes Care",
    description: "Prescription chronic care therapies verified by our pharmacist.",
  },
  {
    id: "cat-digestive",
    slug: "digestive-gut-care",
    name: "Digestive & Gut Care",
    description: "Antacids, ORS hydration, probiotics, and acidity relief.",
  },
  {
    id: "cat-first-aid",
    slug: "first-aid-devices",
    name: "First Aid & Home Devices",
    description: "Antiseptics, dressings, digital thermometers, and oximeters.",
  },
];

export const PREVIEW_MEDICINES: PublicMedicine[] = [
  {
    id: "med-dolo-650",
    slug: "dolo-650-paracetamol-tablets",
    name: "Dolo 650mg Tablets",
    brand: "Micro Labs",
    categorySlug: "fever-pain-relief",
    categoryName: "Fever & Pain Relief",
    composition: "Paracetamol IP 650 mg",
    description:
      "Trusted antipyretic and analgesic tablets used for fever management, headache, body ache, and post-vaccination discomfort.",
    packSize: "Strip of 15 Tablets",
    price: 34,
    discountedPrice: 30,
    stockQuantity: 120,
    sku: "CC-MED-001",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/tablet-strip.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-shelcal-500",
    slug: "shelcal-500-calcium-vitamin-d3",
    name: "Shelcal 500 Calcium + Vitamin D3",
    brand: "Torrent Pharma",
    categorySlug: "vitamins-supplements",
    categoryName: "Vitamins & Supplements",
    composition: "Elemental Calcium 500 mg + Vitamin D3 250 IU",
    description:
      "Bone-strengthening calcium and Vitamin D3 supplement supporting bone density, joint wellness, and daily nutritional needs.",
    packSize: "Strip of 15 Tablets",
    price: 145,
    discountedPrice: 128,
    stockQuantity: 64,
    sku: "CC-MED-002",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/tablet-strip.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-pan-d",
    slug: "pan-d-capsules-pr",
    name: "Pan-D Capsules",
    brand: "Alkem Laboratories",
    categorySlug: "digestive-gut-care",
    categoryName: "Digestive & Gut Care",
    composition: "Pantoprazole 40 mg + Domperidone 30 mg SR",
    description:
      "Sustained-release gastroprotective capsule prescribed for acid reflux, gastritis, and nausea.",
    packSize: "Strip of 15 Capsules",
    price: 215,
    discountedPrice: 189,
    stockQuantity: 48,
    sku: "CC-MED-003",
    prescriptionRequired: true,
    imageUrl: "/images/medicines/tablet-strip.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-telma-40",
    slug: "telma-40-telmisartan-tablets",
    name: "Telma 40 Tablets",
    brand: "Glenmark",
    categorySlug: "cardiac-diabetes-care",
    categoryName: "Cardiac & Diabetes Care",
    composition: "Telmisartan IP 40 mg",
    description:
      "Antihypertensive therapy prescribed for blood pressure control and cardiovascular protection. Valid prescription required.",
    packSize: "Strip of 15 Tablets",
    price: 235,
    discountedPrice: 210,
    stockQuantity: 35,
    sku: "CC-MED-004",
    prescriptionRequired: true,
    imageUrl: "/images/medicines/medicine-box.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-glycomet-500",
    slug: "glycomet-500-sr-metformin",
    name: "Glycomet 500 SR Tablets",
    brand: "USV Ltd",
    categorySlug: "cardiac-diabetes-care",
    categoryName: "Cardiac & Diabetes Care",
    composition: "Metformin Hydrochloride 500 mg (Sustained Release)",
    description:
      "First-line glycemic management medication for Type 2 diabetes. Requires valid doctor prescription before dispatch.",
    packSize: "Strip of 20 Tablets",
    price: 48,
    stockQuantity: 85,
    sku: "CC-MED-005",
    prescriptionRequired: true,
    imageUrl: "/images/medicines/tablet-strip.svg",
    isFeatured: false,
    isActive: true,
  },
  {
    id: "med-electral-ors",
    slug: "electral-who-ors-sachet-pack",
    name: "Electral WHO ORS Hydration Pack",
    brand: "FDC Limited",
    categorySlug: "digestive-gut-care",
    categoryName: "Digestive & Gut Care",
    composition: "WHO Oral Rehydration Salts (21.8 g x 5 Sachets)",
    description:
      "Balanced electrolyte powder for rapid restoration of fluids and essential salts during dehydration or heat fatigue.",
    packSize: "Pack of 5 Sachets",
    price: 110,
    discountedPrice: 98,
    stockQuantity: 92,
    sku: "CC-MED-006",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/medicine-box.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-volini-gel",
    slug: "volini-pain-relief-gel-75g",
    name: "Volini Pain Relief Gel",
    brand: "Sun Pharma",
    categorySlug: "fever-pain-relief",
    categoryName: "Fever & Pain Relief",
    composition: "Diclofenac Diethylamine + Linseed Oil + Methyl Salicylate",
    description:
      "Fast-absorbing topical gel for knee pain, back stiffness, muscle sprains, and neck soreness.",
    packSize: "75 g Tube",
    price: 245,
    discountedPrice: 215,
    stockQuantity: 40,
    sku: "CC-MED-007",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/medicine-box.svg",
    isFeatured: true,
    isActive: true,
  },
  {
    id: "med-becosules-z",
    slug: "becosules-z-vitamin-b-complex",
    name: "Becosules-Z Capsules",
    brand: "Pfizer",
    categorySlug: "vitamins-supplements",
    categoryName: "Vitamins & Supplements",
    composition: "Vitamin B-Complex + Vitamin C + Zinc",
    description:
      "Daily B-complex, Vitamin C, and Zinc supplement supporting energy metabolism and tissue recovery.",
    packSize: "Strip of 20 Capsules",
    price: 56,
    discountedPrice: 50,
    stockQuantity: 74,
    sku: "CC-MED-008",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/tablet-strip.svg",
    isFeatured: false,
    isActive: true,
  },
  {
    id: "med-benadryl-syrup",
    slug: "benadryl-cough-formula-150ml",
    name: "Benadryl Cough Formula Syrup",
    brand: "Kenvue",
    categorySlug: "fever-pain-relief",
    categoryName: "Fever & Pain Relief",
    composition: "Diphenhydramine + Ammonium Chloride + Sodium Citrate",
    description:
      "Soothing cough syrup formulated to relieve throat irritation and productive or dry cough.",
    packSize: "150 ml Bottle",
    price: 138,
    stockQuantity: 28,
    sku: "CC-MED-009",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/syrup-bottle.svg",
    isFeatured: false,
    isActive: true,
  },
  {
    id: "med-digital-thermometer",
    slug: "cliniccare-digital-thermometer",
    name: "Digital Clinical Thermometer (Flexible Tip)",
    brand: "Dr. Trust",
    categorySlug: "first-aid-devices",
    categoryName: "First Aid & Home Devices",
    composition: "Water-resistant fever thermometer with memory recall",
    description:
      "Fast 10-second oral/axillary temperature reading with fever alarm and auto shut-off for home monitoring.",
    packSize: "1 Unit",
    price: 299,
    discountedPrice: 249,
    stockQuantity: 18,
    sku: "CC-MED-010",
    prescriptionRequired: false,
    imageUrl: "/images/medicines/medicine-box.svg",
    isFeatured: false,
    isActive: true,
  },
];
