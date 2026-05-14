function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function slugify(value) {
  return String(value || "pitch")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "pitch";
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function money(value) {
  return Math.round(value).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function number(value) {
  return Math.round(value).toLocaleString("en-US");
}

function buildImpactModel(prospect) {
  const reviews = Number(prospect.review_count || 0);
  const monthlyInquiries = reviews >= 500 ? 80 : reviews >= 200 ? 55 : reviews >= 50 ? 35 : 20;
  const firstYearPatientValue = 750;
  const missedResponseRate = 0.15;
  const recoveredLeadRate = 0.35;
  const bookingRate = 0.65;
  const adminInteractionsPerDay = reviews >= 500 ? 22 : reviews >= 200 ? 16 : 10;
  const minutesSavedPerInteraction = 4;
  const workingDays = 22;
  const loadedHourlyCost = 28;
  const reviewConversionLift = 0.02;
  const reviewInfluencedInquiries = Math.max(15, monthlyInquiries * 0.4);

  const recoveredBookings = monthlyInquiries * missedResponseRate * recoveredLeadRate * bookingRate;
  const recoveredRevenue = recoveredBookings * firstYearPatientValue;
  const adminHoursSaved = adminInteractionsPerDay * minutesSavedPerInteraction * workingDays / 60;
  const adminSavings = adminHoursSaved * loadedHourlyCost;
  const reviewLiftRevenue = reviewInfluencedInquiries * reviewConversionLift * bookingRate * firstYearPatientValue;
  const monthlyImpact = recoveredRevenue + adminSavings + reviewLiftRevenue;

  return {
    monthlyInquiries,
    firstYearPatientValue,
    missedResponseRate,
    recoveredLeadRate,
    bookingRate,
    recoveredBookings,
    recoveredRevenue,
    adminInteractionsPerDay,
    minutesSavedPerInteraction,
    workingDays,
    loadedHourlyCost,
    adminHoursSaved,
    adminSavings,
    reviewInfluencedInquiries,
    reviewConversionLift,
    reviewLiftRevenue,
    monthlyImpact,
    annualImpact: monthlyImpact * 12,
  };
}

function ideaTitle(value) {
  if (typeof value === "string") return value;
  return value?.idea || value?.point || "Operational improvement";
}

function ideaImpact(value) {
  if (typeof value === "string") return "";
  return value?.impact || value?.evidence || "";
}

function buildCaseStudyPage({ prospect, audit, draft }) {
  const slug = `${slugify(prospect.business_name)}-${String(prospect.id).slice(0, 8)}`;
  const pageUrl = `http://127.0.0.1:8080/p/${slug}`;
  const model = buildImpactModel(prospect);
  const ideas = asArray(audit.automation_ideas).slice(0, 5);
  const painPoints = asArray(audit.pain_points).slice(0, 5);
  const evidence = asArray(audit.evidence).slice(0, 5);
  const title = `${prospect.business_name} business case study`;
  const summary = `A case-study style operating plan for ${prospect.business_name}: reduce lead leakage, tighten patient follow-up, and create an estimated ${money(model.monthlyImpact)} monthly impact under conservative assumptions.`;

  const recommendationCards = [
    {
      title: "1. Missed-call and form-response rescue",
      body: "Every new patient inquiry should receive an instant SMS/email acknowledgement, a booking link, and a fallback handoff to the front desk.",
      math: `${number(model.monthlyInquiries)} inquiries/mo x ${(model.missedResponseRate * 100).toFixed(0)}% leakage x ${(model.recoveredLeadRate * 100).toFixed(0)}% recovered x ${(model.bookingRate * 100).toFixed(0)}% booking x ${money(model.firstYearPatientValue)} = ${money(model.recoveredRevenue)}/mo`,
    },
    {
      title: "2. Patient intake and insurance pre-check workflow",
      body: "Move repetitive intake, insurance, consent, and reminder steps before the visit so staff spend less time chasing incomplete details.",
      math: `${model.adminInteractionsPerDay} interactions/day x ${model.minutesSavedPerInteraction} min saved x ${model.workingDays} days / 60 x ${money(model.loadedHourlyCost)}/hr = ${money(model.adminSavings)}/mo`,
    },
    {
      title: "3. Review and referral flywheel",
      body: "Trigger review requests after successful visits, route unhappy patients privately, and turn strong reviews into localized landing-page proof.",
      math: `${number(model.reviewInfluencedInquiries)} review-influenced inquiries/mo x ${(model.reviewConversionLift * 100).toFixed(0)}% lift x ${(model.bookingRate * 100).toFixed(0)}% booking x ${money(model.firstYearPatientValue)} = ${money(model.reviewLiftRevenue)}/mo`,
    },
  ];

  const ideaList = ideas.map((item) => `
    <li>
      <strong>${escapeHtml(ideaTitle(item))}</strong>
      ${ideaImpact(item) ? `<p>${escapeHtml(ideaImpact(item))}</p>` : ""}
    </li>`).join("");

  const painList = painPoints.map((item) => `<li>${escapeHtml(ideaTitle(item))}</li>`).join("");
  const evidenceList = evidence.map((item) => `<li>${escapeHtml(ideaImpact(item) || ideaTitle(item))}</li>`).join("");

  const recCards = recommendationCards.map((item) => `
    <article class="rec">
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.body)}</p>
      <div class="formula">${escapeHtml(item.math)}</div>
    </article>`).join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { --ink:#111714; --muted:#5c665f; --line:#dfe6df; --paper:#fbfcfa; --soft:#f3f7f2; --green:#0f6d52; --gold:#a96b11; --charcoal:#13231c; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Arial, sans-serif; color:var(--ink); background:var(--paper); }
    .wrap { width:min(1120px, calc(100% - 32px)); margin:0 auto; }
    header { border-bottom:1px solid var(--line); background:rgba(251,252,250,.94); position:sticky; top:0; backdrop-filter:blur(12px); z-index:2; }
    nav { min-height:64px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
    .brand { font-weight:780; letter-spacing:0; }
    .pill { border:1px solid var(--line); border-radius:999px; padding:8px 12px; color:var(--muted); font-size:14px; }
    main { padding:46px 0 72px; }
    .eyebrow { color:var(--gold); font-weight:760; text-transform:uppercase; font-size:13px; letter-spacing:.08em; margin-bottom:14px; }
    h1 { font-size:clamp(38px, 6vw, 76px); line-height:.96; margin:0 0 22px; letter-spacing:0; max-width:980px; }
    h2 { font-size:30px; line-height:1.08; margin:0 0 18px; letter-spacing:0; }
    h3 { font-size:18px; margin:0 0 10px; letter-spacing:0; }
    p { color:var(--muted); line-height:1.65; }
    .lead { font-size:20px; color:#334038; max-width:790px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.05fr .95fr; gap:28px; align-items:start; }
    .band { padding:30px 0; border-top:1px solid var(--line); }
    .panel, .rec { background:white; border:1px solid var(--line); border-radius:8px; padding:24px; }
    .snapshot { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-top:22px; }
    .stat { background:var(--soft); border:1px solid var(--line); border-radius:8px; padding:16px; }
    .stat span { display:block; color:var(--muted); font-size:13px; }
    .stat strong { display:block; font-size:26px; margin-top:4px; color:var(--green); }
    .narrative { background:var(--charcoal); color:white; border-radius:8px; padding:30px; }
    .narrative p { color:#d8e4dc; }
    .list { list-style:none; margin:0; padding:0; }
    .list li { padding:14px 0; border-bottom:1px solid var(--line); }
    .list li:last-child { border-bottom:0; }
    .formula { margin-top:14px; padding:14px; border-radius:8px; background:#f7faf7; color:#26322a; font-family:ui-monospace, SFMono-Regular, Consolas, monospace; font-size:13px; line-height:1.5; }
    .rec-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; }
    .big-number { font-size:44px; line-height:1; color:var(--green); font-weight:820; margin:10px 0; }
    .email { white-space:pre-wrap; background:#f7faf7; border:1px solid var(--line); border-radius:8px; padding:18px; color:#243126; }
    footer { padding:28px 0 44px; color:var(--muted); border-top:1px solid var(--line); }
    @media (max-width: 920px) { .grid,.rec-grid,.snapshot { grid-template-columns:1fr; } main { padding-top:32px; } }
  </style>
</head>
<body>
  <header><nav class="wrap"><div class="brand">Autovalue Case Study</div><div class="pill">Prepared for ${escapeHtml(prospect.business_name)}</div></nav></header>
  <main>
    <section class="wrap">
      <div class="eyebrow">Business case study</div>
      <h1>How ${escapeHtml(prospect.business_name)} can convert local trust into a smoother patient-growth engine.</h1>
      <p class="lead">This is not an AI feature pitch. It is an operating case: where demand enters the business, where friction likely appears, and which systems can turn the same demand into more booked visits with less front-desk drag.</p>
      <div class="snapshot">
        <div class="stat"><span>Local proof</span><strong>${escapeHtml(prospect.rating)} stars</strong></div>
        <div class="stat"><span>Review base</span><strong>${number(prospect.review_count || 0)}</strong></div>
        <div class="stat"><span>Modeled impact</span><strong>${money(model.monthlyImpact)}/mo</strong></div>
      </div>
    </section>
    <section class="band"><div class="wrap grid">
      <div class="panel">
        <h2>The business in one page</h2>
        <p><strong>${escapeHtml(prospect.business_name)}</strong> is a ${escapeHtml(prospect.category)} in ${escapeHtml(prospect.city)}, ${escapeHtml(prospect.region)}. Its public profile suggests the business already has trust: ${number(prospect.review_count || 0)} reviews and a ${escapeHtml(prospect.rating)} rating.</p>
        <p>The next growth constraint is probably not awareness alone. For a service business, the constraint is usually operational conversion: how fast an inquiry becomes a scheduled visit, how cleanly intake is completed, and how reliably happy patients become reviews and referrals.</p>
      </div>
      <div class="narrative">
        <h2>The core thesis</h2>
        <p>When a dental practice has strong local proof, every missed call, slow form reply, incomplete intake form, and forgotten follow-up is not an admin inconvenience. It is revenue leakage from demand the business already earned.</p>
      </div>
    </div></section>
    <section class="band"><div class="wrap">
      <h2>Recommended operating moves</h2>
      <div class="rec-grid">${recCards}</div>
    </div></section>
    <section class="band"><div class="wrap grid">
      <div class="panel">
        <h2>What to build first</h2>
        <ul class="list">${ideaList}</ul>
      </div>
      <div class="panel">
        <h2>Signals behind the recommendation</h2>
        <ul class="list">${evidenceList || painList}</ul>
      </div>
    </div></section>
    <section class="band"><div class="wrap grid">
      <div class="panel">
        <h2>Conservative impact model</h2>
        <p>The model below uses transparent assumptions. Replace them with the practice's real numbers during discovery.</p>
        <div class="big-number">${money(model.monthlyImpact)}/mo</div>
        <p>Estimated monthly impact, or about <strong>${money(model.annualImpact)}/yr</strong>, from recovered leads, reduced admin time, and a small conversion lift from review/referral operations.</p>
      </div>
      <div class="panel">
        <h2>Assumptions</h2>
        <ul class="list">
          <li>${number(model.monthlyInquiries)} monthly patient inquiries</li>
          <li>${money(model.firstYearPatientValue)} first-year value per new patient</li>
          <li>${(model.missedResponseRate * 100).toFixed(0)}% of inquiries are vulnerable to slow response leakage</li>
          <li>${money(model.loadedHourlyCost)}/hour loaded front-desk cost</li>
        </ul>
      </div>
    </div></section>
    <section class="band"><div class="wrap"><div class="panel"><h2>Draft outreach angle</h2><div class="email">Subject: ${escapeHtml(draft.subject)}\n\n${escapeHtml(draft.body)}</div></div></div></section>
  </main>
  <footer><div class="wrap">Generated by Autovalue. Treat the math as a discovery model, not a final guarantee. Page URL: ${escapeHtml(pageUrl)}</div></footer>
</body>
</html>`;

  return { slug, pageUrl, title, summary, html };
}

export { buildCaseStudyPage, buildImpactModel, escapeHtml, slugify };
