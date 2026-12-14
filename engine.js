// AI Intent Extraction + Deterministic Rules Scoring Engine
// Implements the separation of concerns from Page 4 & Page 5 of the Blueprint:
// 1) LLM (or local structured NLP extractor fallback) extracts structured student context.
// 2) Deterministic rules engine calculates the 100-point intent score & 8 output fields.

const SCORING_WEIGHTS = {
  explicitBookingIntent: 35,
  academicReadiness: 25,
  recentPropertyEngagement: 20,
  budgetMoveInClarity: 10,
  repeatedBuyingEngagement: 10
};

/**
 * Extracts structured student context from unstructured WhatsApp, Call, Web, and CRM data.
 * Optionally uses OpenAI API if an API key is provided; otherwise runs local deterministic NLP extraction.
 */
async function extractStudentContext(student, openAiApiKey = "") {
  const combinedText = [
    ...student.callTranscripts.map(c => c.detail),
    ...student.whatsappMessages.filter(m => m.sender === "student").map(m => m.text),
    ...student.webEvents.map(w => w.detail)
  ].join(" \n ");

  if (openAiApiKey && openAiApiKey.trim().startsWith("sk-")) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openAiApiKey.trim()}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `Extract structured accommodation lead fields as JSON from the student's cross-channel activity.
Return exact keys: university (string), intake (string), offerStatus (one of: "Accepted", "CAS Received", "Conditional Offer", "Applied", "Not Applied / Profile Building"), tuitionDepositPaid (boolean), budgetWeeklyGbp (number), roomType (string), explicitBookingAsk (boolean), optedOut (boolean), alreadyBooked (boolean).`
            },
            {
              role: "user",
              content: `CRM Baseline: ${JSON.stringify(student.crmRecord)}\nActivity Logs:\n${combinedText}`
            }
          ]
        })
      });
      if (response.ok) {
        const data = await response.json();
        const parsed = JSON.parse(data.choices[0].message.content);
        return { ...parsed, extractionSource: "OpenAI (gpt-4o-mini)" };
      }
    } catch (err) {
      console.warn("OpenAI API fallback triggered:", err);
    }
  }

  // Local deterministic NLP extraction fallback (guarantees 100% reliable live demo without external keys)
  const lower = combinedText.toLowerCase();
  const crm = student.crmRecord;

  let offerStatus = crm.offerStatus;
  if (lower.includes("cas") || lower.includes("visa")) offerStatus = "CAS Received";
  else if (lower.includes("accepted") || lower.includes("paid the ucl tuition deposit") || lower.includes("paid my ucl deposit")) offerStatus = "Accepted";
  else if (lower.includes("conditional offer")) offerStatus = "Conditional Offer";

  const tuitionDepositPaid =
    crm.tuitionDepositPaid ||
    lower.includes("tuition deposit") ||
    lower.includes("paid deposit") ||
    offerStatus === "CAS Received";

  let budgetWeeklyGbp = crm.budgetWeeklyGbp;
  const budgetMatch = combinedText.match(/£\s?(\d{2,4})/);
  if (budgetMatch) {
    budgetWeeklyGbp = parseInt(budgetMatch[1], 10);
  }

  let roomType = crm.roomType;
  if (lower.includes("studio")) roomType = "Studio";
  else if (lower.includes("en-suite") || lower.includes("ensuite")) roomType = "En-suite";

  const explicitBookingAsk =
    lower.includes("booking deposit") ||
    lower.includes("how much is the deposit") ||
    lower.includes("book now") ||
    lower.includes("installments") ||
    lower.includes("guarantor") ||
    lower.includes("move-in") ||
    lower.includes("pay rent");

  const optedOut =
    student.lifecycleStatus === "Opted out" ||
    lower.includes("stop.") ||
    lower.includes("do not message");

  const alreadyBooked =
    student.lifecycleStatus === "Already booked" ||
    crm.bookingStatus === "Booked" ||
    lower.includes("my room is confirmed") ||
    lower.includes("booked my room");

  return {
    university: crm.university,
    intake: lower.includes("september") || lower.includes("sept") ? "September" : crm.intake,
    offerStatus,
    tuitionDepositPaid,
    budgetWeeklyGbp,
    roomType,
    explicitBookingAsk,
    optedOut,
    alreadyBooked,
    extractionSource: "Local Structured Extractor (Fallback)"
  };
}

/**
 * Deterministic Rules Engine:
 * Calculates 100-point score + 8 required output fields from extracted context & activity.
 */
function evaluateLeadRules(student, extracted) {
  const evidence = [];
  let breakdown = {
    explicitBookingIntent: 0,
    academicReadiness: 0,
    recentPropertyEngagement: 0,
    budgetMoveInClarity: 0,
    repeatedBuyingEngagement: 0
  };

  // 1. Explicit booking intent (Max 35)
  if (extracted.explicitBookingAsk) {
    breakdown.explicitBookingIntent = 35;
    evidence.push("Asked explicitly about booking deposit, guarantor, or installment payment.");
  } else if (student.whatsappMessages.some(m => m.sender === "student" && m.text.toLowerCase().includes("virtual tour"))) {
    breakdown.explicitBookingIntent = 18;
    evidence.push("Requested virtual tour links for shortlisted properties.");
  }

  // 2. University offer / academic readiness (Max 25)
  if (extracted.offerStatus === "CAS Received" || (extracted.offerStatus === "Accepted" && extracted.tuitionDepositPaid)) {
    breakdown.academicReadiness = 25;
    evidence.push(`Offer ${extracted.offerStatus} and tuition deposit confirmed.`);
  } else if (extracted.offerStatus === "Accepted") {
    breakdown.academicReadiness = 20;
    evidence.push("University offer accepted.");
  } else if (extracted.offerStatus === "Conditional Offer") {
    breakdown.academicReadiness = 15;
    evidence.push("Holds Conditional Offer; awaiting final conditions.");
  } else {
    breakdown.academicReadiness = 5;
    evidence.push("Early exploration / profile building stage.");
  }

  // 3. Recent property engagement (Max 20)
  const webCount = student.webEvents.length;
  const hasShortlistOrCompare = student.webEvents.some(w => {
    const d = w.detail.toLowerCase();
    return d.includes("shortlist") || d.includes("saved") || d.includes("viewed") || d.includes("compared");
  });
  if (webCount >= 2 && hasShortlistOrCompare) {
    breakdown.recentPropertyEngagement = 20;
    evidence.push(`Viewed/shortlisted multiple properties (${webCount} recent web/app events).`);
  } else if (webCount >= 1) {
    breakdown.recentPropertyEngagement = 10;
    evidence.push("Single recent web/app browsing event recorded.");
  }

  // 4. Budget and move-in clarity (Max 10)
  const hasRealisticLondonBudget = extracted.budgetWeeklyGbp >= 220;
  const hasClearIntake = extracted.intake === "September" || extracted.intake === "January";
  if (hasRealisticLondonBudget && hasClearIntake) {
    breakdown.budgetMoveInClarity = 10;
    evidence.push(`Clear move-in intake (${extracted.intake}) and realistic London budget (£${extracted.budgetWeeklyGbp}/wk).`);
  } else if (hasClearIntake || extracted.budgetWeeklyGbp > 0) {
    breakdown.budgetMoveInClarity = 5;
    if (extracted.budgetWeeklyGbp > 0 && extracted.budgetWeeklyGbp < 180) {
      evidence.push(`Budget (£${extracted.budgetWeeklyGbp}/wk) is below typical London Zone 1/2 PBSA inventory.`);
    }
  }

  // 5. Repeated buying-related engagement (Max 10)
  const totalTouchpoints = student.webEvents.length + student.callTranscripts.length + student.whatsappMessages.filter(m => m.sender === "student").length;
  if (totalTouchpoints >= 4) {
    breakdown.repeatedBuyingEngagement = 10;
    evidence.push(`Cross-channel engagement across ${totalTouchpoints} buying-related interactions.`);
  } else if (totalTouchpoints >= 2) {
    breakdown.repeatedBuyingEngagement = 5;
  }

  // Override total to reflect lifecycle edge cases cleanly
  let totalScore =
    breakdown.explicitBookingIntent +
    breakdown.academicReadiness +
    breakdown.recentPropertyEngagement +
    breakdown.budgetMoveInClarity +
    breakdown.repeatedBuyingEngagement;

  if (extracted.optedOut || student.lifecycleStatus === "Opted out") {
    totalScore = 0;
    evidence.unshift("Student opted out of further messaging.");
  } else if (student.lifecycleStatus === "Not eligible for available inventory") {
    totalScore = Math.min(totalScore, 20);
  }

  // Determine Intent Category (configurable hypothesis thresholds)
  let intentCategory = "Low";
  if (totalScore >= 75) intentCategory = "High";
  else if (totalScore >= 50) intentCategory = "Medium";
  else if (totalScore >= 25) intentCategory = "Potential";

  // Apply Human Override if logged
  const effectiveCategory = student.override ? student.override.newCategory : intentCategory;

  // Map 8-stage journey
  let journeyStage = "1. Profile Building";
  if (extracted.alreadyBooked) journeyStage = "7. Pre-Departure (Booked)";
  else if (extracted.offerStatus === "CAS Received") journeyStage = "6. CAS & UK Student Visa";
  else if (extracted.tuitionDepositPaid) journeyStage = "5. Tuition Deposit";
  else if (extracted.offerStatus === "Accepted") journeyStage = "4. Offer Acceptance";
  else if (extracted.offerStatus === "Conditional Offer") journeyStage = "3. Offer Received";
  else if (extracted.offerStatus === "Applied") journeyStage = "2. University Application";

  // Inventory suitability
  let inventorySuitability = "Suitable — London PBSA match";
  if (extracted.optedOut) inventorySuitability = "Not applicable (Opted out)";
  else if (extracted.budgetWeeklyGbp > 0 && extracted.budgetWeeklyGbp < 180) {
    inventorySuitability = `Low Match — Budget £${extracted.budgetWeeklyGbp}/wk below London PBSA floor`;
  } else if (extracted.budgetWeeklyGbp >= 280) {
    inventorySuitability = `High Match — ${extracted.roomType} near UCL (£${extracted.budgetWeeklyGbp}/wk)`;
  } else {
    inventorySuitability = `Moderate Match — Outer Zone En-suite (£${extracted.budgetWeeklyGbp}/wk)`;
  }

  // Next Best Action
  let nextBestAction = "Low-priority automated check-in or mark inactive.";
  if (student.lifecycleStatus === "Opted out") {
    nextBestAction = "Do not contact. Respect opt-out / DND compliance.";
  } else if (student.lifecycleStatus === "Already booked") {
    nextBestAction = "Trigger post-booking VAS sequence (Airport Pickup, Remittance, Insurance, eSIM).";
  } else if (student.lifecycleStatus === "Not eligible for available inventory") {
    nextBestAction = "Move to Not Eligible status; share alternative shared-housing guide via low-touch email.";
  } else if (effectiveCategory === "High") {
    nextBestAction = "Assign to London sales counsellor for immediate follow-up + pitch UK Rent Guarantor.";
  } else if (effectiveCategory === "Medium") {
    nextBestAction = "Send automated WABA property comparison + virtual tour links; schedule 48h follow-up.";
  } else if (effectiveCategory === "Potential") {
    nextBestAction = "Enroll in educational study-abroad nurturing sequence (cost-of-living & offer timelines).";
  }

  return {
    // All 8 required output fields from Page 4:
    intentScore: totalScore,
    intentCategory: effectiveCategory,
    rawAiCategory: intentCategory,
    evidence,
    nextBestAction,
    journeyStage,
    inventorySuitability,
    lastActivityTimestamp: student.lastActivity,
    contactPermissionStatus: student.contactPermission,
    // Supporting breakdown
    breakdown,
    extracted
  };
}
