// Synthetic UCL London PG & Study Abroad Student Dataset
// Note: 100% synthetic data created for the 1-week MVP demonstration.

const INITIAL_STUDENTS = [
  {
    id: "STU-1024",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    crmId: "CRM-UL-88412",
    identityResolution: {
      status: "Verified Unified Match",
      confidence: 99,
      matchedKeys: ["CRM ID: CRM-UL-88412", "Phone: +91 98765 43210", "Email: aarav.sharma@example.com"],
      duplicateNote: "Merged anonymous Web Session #WEB-9912 after student submitted WhatsApp form with matching phone."
    },
    lifecycleStatus: "Active",
    contactPermission: "Opted-in (WhatsApp + Call)",
    lastActivity: "2026-12-01 16:40 IST",
    webEvents: [
      { ts: "2026-12-01 16:15", detail: "Viewed 'Chapter Kings Cross' & 'iQ Bloomsbury' (Studio, UCL proximity filter)" },
      { ts: "2026-12-01 16:28", detail: "Used weekly budget filter: £280–£330/wk; saved 2 properties to shortlist" },
      { ts: "2026-12-01 16:35", detail: "Clicked 'Booking Deposit & Installment Plan' FAQ" }
    ],
    callTranscripts: [
      { ts: "2026-12-01 15:10", detail: "Counsellor Call (4m 20s): 'I accepted my UCL MSc Data Science offer for September and paid the UCL tuition deposit last week. Looking for a private studio around £320/week near Bloomsbury.'" }
    ],
    whatsappMessages: [
      { sender: "student", ts: "2026-12-01 16:38", text: "Hi, I shortlisted iQ Bloomsbury. How much is the booking deposit and can I pay rent in installments without a UK guarantor?" },
      { sender: "bot", ts: "2026-12-01 16:38", text: "Hi Aarav! Holding deposits vary by PBSA, and University Living offers Rent Guarantor support so you can pay in installments. Connecting you to our London specialist." }
    ],
    crmRecord: {
      university: "UCL",
      course: "MSc Data Science",
      intake: "September",
      offerStatus: "Accepted",
      tuitionDepositPaid: true,
      budgetWeeklyGbp: 320,
      roomType: "Studio",
      bookingStatus: "Not booked",
      assignedPod: "London UK Specialist Pod"
    },
    wabaWindowActive: true,
    wabaHoursRemaining: 23,
    override: null
  },
  {
    id: "STU-1025",
    name: "Meera Nair",
    email: "meera.nair@example.com",
    phone: "+91 98111 22334",
    crmId: "CRM-UL-88490",
    identityResolution: {
      status: "Verified Unified Match",
      confidence: 96,
      matchedKeys: ["Email: meera.nair@example.com", "Phone: +91 98111 22334"],
      duplicateNote: "No duplicates found."
    },
    lifecycleStatus: "Active",
    contactPermission: "Opted-in (WhatsApp + Call)",
    lastActivity: "2026-12-01 14:20 IST",
    webEvents: [
      { ts: "2026-12-01 14:10", detail: "Compared UCL Halls vs. Unite St Pancras Way (En-suite)" },
      { ts: "2026-12-01 14:18", detail: "Saved 1 En-suite property (£290/wk)" }
    ],
    callTranscripts: [
      { ts: "2026-11-29 11:30", detail: "Call (3m 05s): 'I hold a conditional offer from UCL for September. Waiting for my final semester transcript before deciding.'" }
    ],
    whatsappMessages: [
      { sender: "student", ts: "2026-12-01 14:20", text: "Can you share virtual tour links for en-suites within 20 mins of UCL Bloomsbury under £300/wk?" }
    ],
    crmRecord: {
      university: "UCL",
      course: "MSc Finance",
      intake: "September",
      offerStatus: "Conditional Offer",
      tuitionDepositPaid: false,
      budgetWeeklyGbp: 300,
      roomType: "En-suite",
      bookingStatus: "Not booked",
      assignedPod: "London UK Specialist Pod"
    },
    wabaWindowActive: true,
    wabaHoursRemaining: 19,
    override: null
  },
  {
    id: "STU-1026",
    name: "Rohan Verma",
    email: "rohan.verma@example.com",
    phone: "+91 97000 55667",
    crmId: "CRM-UL-88501",
    identityResolution: {
      status: "Uncertain Match Flagged",
      confidence: 74,
      matchedKeys: ["Phone: +91 97000 55667 (WhatsApp)", "CRM Email: r.verma99@example.com (mismatch)"],
      duplicateNote: "Flagged for review: WhatsApp phone matched CRM-UL-88501, but web signup used alternate email rohan.verma@example.com."
    },
    lifecycleStatus: "Active",
    contactPermission: "Opted-in (WhatsApp only)",
    lastActivity: "2026-11-28 18:05 IST",
    webEvents: [
      { ts: "2026-11-28 18:00", detail: "Read blog: 'Cost of Living in London for International PG Students'" }
    ],
    callTranscripts: [],
    whatsappMessages: [
      { sender: "student", ts: "2026-11-28 18:05", text: "Hi, I am planning for next year September intake, still preparing for IELTS. Just checking average rent." }
    ],
    crmRecord: {
      university: "UCL (Target)",
      course: "MSc Computer Science",
      intake: "Next Year (10+ months)",
      offerStatus: "Not Applied / Profile Building",
      tuitionDepositPaid: false,
      budgetWeeklyGbp: 250,
      roomType: "Shared / En-suite",
      bookingStatus: "Not booked",
      assignedPod: "Automated Nurture Queue"
    },
    wabaWindowActive: false,
    wabaHoursRemaining: 0,
    override: null
  },
  {
    id: "STU-1027",
    name: "Priya Kapoor",
    email: "priya.kapoor@example.com",
    phone: "+91 99887 76655",
    crmId: "CRM-UL-88544",
    identityResolution: {
      status: "Verified Unified Match",
      confidence: 98,
      matchedKeys: ["CRM ID: CRM-UL-88544", "Phone: +91 99887 76655"],
      duplicateNote: "No duplicates found."
    },
    lifecycleStatus: "Already booked",
    contactPermission: "Opted-in (WhatsApp + Call)",
    lastActivity: "2026-11-30 12:15 IST",
    webEvents: [
      { ts: "2026-11-30 12:15", detail: "Viewed 'UK Airport Pickup & Student Insurance' VAS page" }
    ],
    callTranscripts: [
      { ts: "2026-11-25 16:00", detail: "Call (5m 10s): 'Booked my room at urbanest King's Cross through University Living! Need help with remittance and airport pickup later.'" }
    ],
    whatsappMessages: [
      { sender: "student", ts: "2026-11-30 12:10", text: "Thanks! My room is confirmed. Can you send details for London airport pickup?" }
    ],
    crmRecord: {
      university: "UCL",
      course: "MA Education",
      intake: "September",
      offerStatus: "Accepted",
      tuitionDepositPaid: true,
      budgetWeeklyGbp: 310,
      roomType: "En-suite",
      bookingStatus: "Booked",
      assignedPod: "VAS Cross-Sell Queue"
    },
    wabaWindowActive: true,
    wabaHoursRemaining: 8,
    override: null
  },
  {
    id: "STU-1028",
    name: "Kabir Malhotra",
    email: "kabir.m@example.com",
    phone: "+91 98222 33445",
    crmId: "CRM-UL-88602",
    identityResolution: {
      status: "Verified Unified Match",
      confidence: 95,
      matchedKeys: ["CRM ID: CRM-UL-88602", "Email: kabir.m@example.com"],
      duplicateNote: "No duplicates found."
    },
    lifecycleStatus: "Not eligible for available inventory",
    contactPermission: "Opted-in (WhatsApp)",
    lastActivity: "2026-11-27 10:30 IST",
    webEvents: [
      { ts: "2026-11-27 10:25", detail: "Searched London Zone 1 Studios with filter < £150/week (0 results)" }
    ],
    callTranscripts: [],
    whatsappMessages: [
      { sender: "student", ts: "2026-11-27 10:30", text: "I strictly need a private studio in Central London under £140/week total. Nothing above that." }
    ],
    crmRecord: {
      university: "UCL",
      course: "MSc Architecture",
      intake: "September",
      offerStatus: "Accepted",
      tuitionDepositPaid: false,
      budgetWeeklyGbp: 140,
      roomType: "Studio",
      bookingStatus: "Not booked",
      assignedPod: "Low-Priority / Alternative Housing"
    },
    wabaWindowActive: false,
    wabaHoursRemaining: 0,
    override: null
  },
  {
    id: "STU-1029",
    name: "Ananya Iyer",
    email: "ananya.iyer@example.com",
    phone: "+91 98450 11223",
    crmId: "CRM-UL-88619",
    identityResolution: {
      status: "Verified Unified Match",
      confidence: 97,
      matchedKeys: ["CRM ID: CRM-UL-88619", "Phone: +91 98450 11223"],
      duplicateNote: "No duplicates found."
    },
    lifecycleStatus: "Opted out",
    contactPermission: "Opted out (DND)",
    lastActivity: "2026-11-20 09:45 IST",
    webEvents: [],
    callTranscripts: [],
    whatsappMessages: [
      { sender: "student", ts: "2026-11-20 09:45", text: "STOP. Please do not message me further, I am staying with relatives in London." }
    ],
    crmRecord: {
      university: "UCL",
      course: "LLM",
      intake: "September",
      offerStatus: "Accepted",
      tuitionDepositPaid: true,
      budgetWeeklyGbp: 0,
      roomType: "N/A",
      bookingStatus: "Not required",
      assignedPod: "Suppressed (Opted Out)"
    },
    wabaWindowActive: false,
    wabaHoursRemaining: 0,
    override: null
  }
];
