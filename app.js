// Interactive Dashboard & Simulator Controller

let students = JSON.parse(JSON.stringify(INITIAL_STUDENTS));
let evaluatedMap = {}; // id -> evaluation result
let selectedStudentId = "STU-1024";
let totalOverrides = 0;

function badgeClass(category) {
  switch (category) {
    case "High": return "badge-high";
    case "Medium": return "badge-medium";
    case "Potential": return "badge-potential";
    default: return "badge-low";
  }
}

async function evaluateAllStudents() {
  const apiKey = document.getElementById("openAiKeyInput")?.value || "";
  for (const s of students) {
    const extracted = await extractStudentContext(s, apiKey);
    evaluatedMap[s.id] = evaluateLeadRules(s, extracted);
  }
}

function renderTopKpis() {
  const vals = Object.values(evaluatedMap);
  const highCount = vals.filter(v => v.intentCategory === "High").length;
  const activeCount = students.filter(s => s.lifecycleStatus === "Active").length;
  const overrideRate = students.length ? Math.round((totalOverrides / students.length) * 100) : 0;

  document.getElementById("topKpiStrip").innerHTML = `
    <div class="card kpi-card">
      <div class="kpi-label">Unified Student Profiles</div>
      <div class="kpi-value">${students.length}</div>
      <div class="kpi-sub">${activeCount} Active · ${students.length - activeCount} Separate Lifecycle</div>
    </div>
    <div class="card kpi-card">
      <div class="kpi-label">High Intent (Ready Now)</div>
      <div class="kpi-value" style="color: var(--high);">${highCount}</div>
      <div class="kpi-sub">Immediate London counsellor follow-up</div>
    </div>
    <div class="card kpi-card">
      <div class="kpi-label">Identity Resolution</div>
      <div class="kpi-value" style="color: var(--success);">100%</div>
      <div class="kpi-sub">1 uncertain match flagged for review</div>
    </div>
    <div class="card kpi-card">
      <div class="kpi-label">AI Override Rate</div>
      <div class="kpi-value">${overrideRate}%</div>
      <div class="kpi-sub">${totalOverrides} counsellor override(s) logged</div>
    </div>
  `;

  const kpiOverrideDetail = document.getElementById("kpiOverrideDetail");
  if (kpiOverrideDetail) {
    kpiOverrideDetail.textContent = `${overrideRate}% (${totalOverrides} override(s) logged in this session)`;
  }
}

function renderLeadList() {
  const catFilter = document.getElementById("filterCategory").value;
  const lifeFilter = document.getElementById("filterLifecycle").value;

  const sorted = [...students]
    .filter(s => {
      const ev = evaluatedMap[s.id];
      if (catFilter !== "ALL" && ev.intentCategory !== catFilter) return false;
      if (lifeFilter !== "ALL" && s.lifecycleStatus !== lifeFilter) return false;
      return true;
    })
    .sort((a, b) => evaluatedMap[b.id].intentScore - evaluatedMap[a.id].intentScore);

  const container = document.getElementById("leadList");
  if (!sorted.length) {
    container.innerHTML = `<p class="card-subtitle">No leads match the selected filters.</p>`;
    return;
  }

  container.innerHTML = sorted.map(s => {
    const ev = evaluatedMap[s.id];
    const isSel = s.id === selectedStudentId ? "selected" : "";
    const lifeBadge = s.lifecycleStatus !== "Active"
      ? `<span class="badge badge-neutral">${s.lifecycleStatus}</span>`
      : "";
    return `
      <div class="lead-item ${isSel}" data-id="${s.id}">
        <div class="lead-item-top">
          <span class="lead-name">${s.name} <span style="font-weight:400; color:var(--text-muted); font-size:12px;">(${s.id})</span></span>
          <span class="badge ${badgeClass(ev.intentCategory)}">${ev.intentCategory} · ${ev.intentScore}/100</span>
        </div>
        <div class="lead-meta">
          ${ev.extracted.university} · ${ev.extracted.intake} · £${ev.extracted.budgetWeeklyGbp || "N/A"}/wk · ${ev.extracted.roomType}
        </div>
        <div style="margin-top:6px; display:flex; gap:6px; flex-wrap:wrap;">
          ${lifeBadge}
          ${s.override ? `<span class="badge badge-success">Human Override Applied</span>` : ""}
          ${s.identityResolution.confidence < 85 ? `<span class="badge badge-medium">Identity Flag</span>` : ""}
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll(".lead-item").forEach(el => {
    el.addEventListener("click", () => {
      selectedStudentId = el.dataset.id;
      renderLeadList();
      renderLeadDetail();
    });
  });
}

function renderLeadDetail() {
  const s = students.find(x => x.id === selectedStudentId);
  if (!s) return;
  const ev = evaluatedMap[s.id];
  const bd = ev.breakdown;

  const panel = document.getElementById("leadDetailPanel");
  panel.innerHTML = `
    <div class="card-header">
      <div>
        <div class="card-title">${s.name} — ${s.id}</div>
        <div class="card-subtitle">${s.email} · ${s.phone} · ${s.crmId}</div>
      </div>
      <div style="text-align:right;">
        <span class="badge ${badgeClass(ev.intentCategory)}" style="font-size:13px; padding:5px 12px;">
          ${ev.intentCategory} Intent · ${ev.intentScore}/100
        </span>
        <div class="card-subtitle" style="margin-top:4px;">Lifecycle: <strong>${s.lifecycleStatus}</strong></div>
      </div>
    </div>

    <!-- Identity Resolution -->
    <div class="section-box">
      <div class="section-title">1. Student Identity Resolution Layer</div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
        <span class="badge ${s.identityResolution.confidence >= 85 ? "badge-success" : "badge-medium"}">
          ${s.identityResolution.status} (${s.identityResolution.confidence}% confidence)
        </span>
        <span style="font-size:12px; color:var(--text-muted);">${s.identityResolution.matchedKeys.join(" · ")}</span>
      </div>
      <div style="font-size:12px; color:var(--text-muted);">${s.identityResolution.duplicateNote}</div>
    </div>

    <!-- 8 Output Fields + Extracted Info -->
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="section-box" style="margin-bottom:0;">
        <div class="section-title">2. AI Extracted Context (${ev.extracted.extractionSource})</div>
        <div class="kv-grid">
          <div class="kv-item"><span class="kv-label">University</span><span class="kv-val">${ev.extracted.university}</span></div>
          <div class="kv-item"><span class="kv-label">Intake</span><span class="kv-val">${ev.extracted.intake}</span></div>
          <div class="kv-item"><span class="kv-label">Offer Status</span><span class="kv-val">${ev.extracted.offerStatus}</span></div>
          <div class="kv-item"><span class="kv-label">Budget / Room</span><span class="kv-val">£${ev.extracted.budgetWeeklyGbp}/wk · ${ev.extracted.roomType}</span></div>
          <div class="kv-item"><span class="kv-label">Journey Stage</span><span class="kv-val">${ev.journeyStage}</span></div>
          <div class="kv-item"><span class="kv-label">Inventory Suitability</span><span class="kv-val">${ev.inventorySuitability}</span></div>
          <div class="kv-item"><span class="kv-label">Last Activity</span><span class="kv-val">${ev.lastActivityTimestamp}</span></div>
          <div class="kv-item"><span class="kv-label">Contact Permission</span><span class="kv-val">${ev.contactPermissionStatus}</span></div>
        </div>
      </div>

      <div class="section-box" style="margin-bottom:0;">
        <div class="section-title">3. Deterministic Score Breakdown (100-Pt Rules)</div>
        ${renderScoreBar("Explicit booking intent", bd.explicitBookingIntent, 35)}
        ${renderScoreBar("University offer / readiness", bd.academicReadiness, 25)}
        ${renderScoreBar("Recent property engagement", bd.recentPropertyEngagement, 20)}
        ${renderScoreBar("Budget & move-in clarity", bd.budgetMoveInClarity, 10)}
        ${renderScoreBar("Repeated buying engagement", bd.repeatedBuyingEngagement, 10)}
      </div>
    </div>

    <!-- Evidence & Next Best Action -->
    <div class="section-box">
      <div class="section-title">4. Explainable Evidence &amp; Next Best Action</div>
      <ul style="padding-left:18px; margin-bottom:10px; font-size:13px;">
        ${ev.evidence.map(e => `<li>${e}</li>`).join("")}
      </ul>
      <div class="alert alert-info" style="margin-bottom:0;">
        <strong>Next Best Action:</strong> ${ev.nextBestAction}
      </div>
    </div>

    <!-- Cross-Channel Timeline -->
    <div class="section-box">
      <div class="section-title">5. Unified 4-Channel Activity Timeline</div>
      ${s.webEvents.map(w => `<div class="timeline-item"><div class="timeline-head">WEB / APP · ${w.ts}</div><div>${w.detail}</div></div>`).join("")}
      ${s.callTranscripts.map(c => `<div class="timeline-item"><div class="timeline-head">PHONE CALL · ${c.ts}</div><div>${c.detail}</div></div>`).join("")}
      ${s.whatsappMessages.map(m => `<div class="timeline-item"><div class="timeline-head">WHATSAPP (${m.sender.toUpperCase()}) · ${m.ts}</div><div>${m.text}</div></div>`).join("")}
      ${(!s.webEvents.length && !s.callTranscripts.length && !s.whatsappMessages.length) ? `<p class="card-subtitle">No recent events.</p>` : ""}
    </div>

    <!-- Human Override -->
    <div class="section-box" style="margin-bottom:0;">
      <div class="section-title">6. Counsellor Human Override &amp; Feedback Loop</div>
      ${s.override ? `<div class="alert alert-success">Override logged: <strong>${s.override.previousCategory} → ${s.override.newCategory}</strong> (Reason: ${s.override.reason})</div>` : ""}
      <div style="display:grid; grid-template-columns: 160px 1fr auto; gap:8px; align-items:center;">
        <select id="overrideSelect">
          <option value="High" ${ev.intentCategory === "High" ? "selected" : ""}>High</option>
          <option value="Medium" ${ev.intentCategory === "Medium" ? "selected" : ""}>Medium</option>
          <option value="Potential" ${ev.intentCategory === "Potential" ? "selected" : ""}>Potential</option>
          <option value="Low" ${ev.intentCategory === "Low" ? "selected" : ""}>Low</option>
        </select>
        <input type="text" id="overrideReason" placeholder="Record reason (e.g., Parent confirmed budget on call)" />
        <button class="btn btn-primary btn-sm" id="saveOverrideBtn">Save Override</button>
      </div>
    </div>
  `;

  document.getElementById("saveOverrideBtn").addEventListener("click", async () => {
    const newCat = document.getElementById("overrideSelect").value;
    const reason = document.getElementById("overrideReason").value.trim() || "Counsellor manual adjustment";
    if (!s.override) totalOverrides += 1;
    s.override = {
      previousCategory: ev.rawAiCategory,
      newCategory: newCat,
      reason
    };
    await evaluateAllStudents();
    renderAll();
  });
}

function renderScoreBar(label, val, max) {
  const pct = Math.round((val / max) * 100);
  return `
    <div class="score-row">
      <div class="score-row-top"><span>${label}</span><strong>${val}/${max}</strong></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>
  `;
}

function populateSelects() {
  const opts = students.map(s => `<option value="${s.id}">${s.name} (${s.id}) — ${evaluatedMap[s.id].intentCategory}</option>`).join("");
  const simSel = document.getElementById("simStudentSelect");
  const wabaSel = document.getElementById("wabaStudentSelect");

  const prevSim = simSel.value || "STU-1025";
  const prevWaba = wabaSel.value || "STU-1024";

  simSel.innerHTML = opts;
  wabaSel.innerHTML = opts;

  simSel.value = students.some(s => s.id === prevSim) ? prevSim : students[0].id;
  wabaSel.value = students.some(s => s.id === prevWaba) ? prevWaba : students[0].id;
}

function renderWabaInbox() {
  const id = document.getElementById("wabaStudentSelect").value;
  const s = students.find(x => x.id === id);
  if (!s) return;

  const banner = document.getElementById("wabaWindowBanner");
  if (s.lifecycleStatus === "Opted out") {
    banner.className = "alert alert-warn";
    banner.innerHTML = `<strong>Opted Out (DND):</strong> Messaging disabled. Compliance requires respecting student opt-out.`;
  } else if (s.wabaWindowActive) {
    banner.className = "alert alert-success";
    banner.innerHTML = `<strong>24-Hour Customer Service Window OPEN (${s.wabaHoursRemaining}h remaining):</strong> Free-form service messages &amp; WhatsApp Flows permitted.`;
  } else {
    banner.className = "alert alert-warn";
    banner.innerHTML = `<strong>24-Hour Window CLOSED:</strong> Only pre-approved Meta Message Templates permitted (subject to opt-in).`;
  }

  const thread = document.getElementById("wabaChatThread");
  thread.innerHTML = s.whatsappMessages.map(m => `
    <div class="wa-msg ${m.sender === "student" ? "wa-in" : "wa-out"}">
      <div><strong>${m.sender === "student" ? s.name : (m.sender === "bot" ? "WABA Bot" : "London Counsellor")}:</strong> ${m.text}</div>
      <div class="wa-time">${m.ts}</div>
    </div>
  `).join("");
  thread.scrollTop = thread.scrollHeight;
}

function renderAll() {
  renderTopKpis();
  renderLeadList();
  renderLeadDetail();
  populateSelects();
  renderWabaInbox();
}

// Event Listeners
document.querySelectorAll(".nav-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

document.getElementById("filterCategory").addEventListener("change", renderLeadList);
document.getElementById("filterLifecycle").addEventListener("change", renderLeadList);
document.getElementById("wabaStudentSelect").addEventListener("change", renderWabaInbox);

document.querySelectorAll(".preset-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.getElementById("simChannelSelect").value = btn.dataset.channel;
    document.getElementById("simEventText").value = btn.dataset.text;
  });
});

document.getElementById("runSimBtn").addEventListener("click", async () => {
  const id = document.getElementById("simStudentSelect").value;
  const channel = document.getElementById("simChannelSelect").value;
  const text = document.getElementById("simEventText").value.trim();
  const apiKey = document.getElementById("openAiKeyInput").value.trim();

  if (!text) {
    alert("Please enter or select an event text first.");
    return;
  }

  const badge = document.getElementById("engineModeBadge");
  badge.textContent = apiKey.startsWith("sk-") ? "● OpenAI gpt-4o-mini + Rules Active" : "● Local Structured Extractor Active";

  const s = students.find(x => x.id === id);
  const before = evaluatedMap[id];
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");

  if (channel === "whatsapp") {
    s.whatsappMessages.push({ sender: "student", ts: now, text });
    s.wabaWindowActive = true;
    s.wabaHoursRemaining = 24;
  } else if (channel === "call") {
    s.callTranscripts.push({ ts: now, detail: text });
  } else {
    s.webEvents.push({ ts: now, detail: text });
  }
  s.lastActivity = `${now} IST`;

  const extracted = await extractStudentContext(s, apiKey);
  const after = evaluateLeadRules(s, extracted);
  evaluatedMap[id] = after;
  selectedStudentId = id;

  document.getElementById("simOutputContent").innerHTML = `
    <div class="grid-2" style="margin-bottom:12px;">
      <div class="section-box" style="margin-bottom:0;">
        <div class="section-title">Before Event</div>
        <span class="badge ${badgeClass(before.intentCategory)}">${before.intentCategory} · ${before.intentScore}/100</span>
      </div>
      <div class="section-box" style="margin-bottom:0;">
        <div class="section-title">After Event (Updated)</div>
        <span class="badge ${badgeClass(after.intentCategory)}">${after.intentCategory} · ${after.intentScore}/100</span>
      </div>
    </div>
    <div class="section-box">
      <div class="section-title">Extracted Context &amp; Evidence</div>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">Source: ${after.extracted.extractionSource}</p>
      <ul style="padding-left:18px; font-size:13px;">
        ${after.evidence.map(e => `<li>${e}</li>`).join("")}
      </ul>
    </div>
    <div class="alert alert-success" style="margin-bottom:0;">
      <strong>Updated Next Best Action:</strong> ${after.nextBestAction}
    </div>
  `;

  renderAll();
});

document.getElementById("wabaSendBtn").addEventListener("click", () => {
  const id = document.getElementById("wabaStudentSelect").value;
  const s = students.find(x => x.id === id);
  const text = document.getElementById("wabaReplyInput").value.trim();
  if (!text || s.lifecycleStatus === "Opted out") return;
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  s.whatsappMessages.push({ sender: "agent", ts: now, text });
  document.getElementById("wabaReplyInput").value = "";
  renderWabaInbox();
  renderLeadDetail();
});

document.getElementById("wabaFlowBtn").addEventListener("click", () => {
  const id = document.getElementById("wabaStudentSelect").value;
  const s = students.find(x => x.id === id);
  if (s.lifecycleStatus === "Opted out") return;
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const msg = s.wabaWindowActive
    ? "[WhatsApp Flow Dispatched]: 30-sec Qualification Form (University, Intake, Weekly Budget, Room Type)"
    : "[Approved Template Sent]: UCL Accommodation Check-In + Flow CTA Button";
  s.whatsappMessages.push({ sender: "bot", ts: now, text: msg });
  renderWabaInbox();
});

document.getElementById("wabaHandoffBtn").addEventListener("click", () => {
  const id = document.getElementById("wabaStudentSelect").value;
  const s = students.find(x => x.id === id);
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  s.whatsappMessages.push({
    sender: "bot",
    ts: now,
    text: `[Human Handoff Triggered]: Transferred to ${s.crmRecord.assignedPod} with complete conversation & CRM history.`
  });
  renderWabaInbox();
});

document.getElementById("resetDemoBtn").addEventListener("click", async () => {
  students = JSON.parse(JSON.stringify(INITIAL_STUDENTS));
  totalOverrides = 0;
  selectedStudentId = "STU-1024";
  document.getElementById("simOutputContent").innerHTML = "";
  await evaluateAllStudents();
  renderAll();
});

// Initialize
(async function init() {
  await evaluateAllStudents();
  renderAll();
})();
