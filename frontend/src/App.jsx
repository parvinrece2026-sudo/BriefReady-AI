
import { useState } from "react";
import "./App.css";

const API_URL = `${import.meta.env.VITE_API_URL || ""}/analyze`;

function createProjectBrief(data) {
  const confirmed = data.confirmed || [];
  const unclear = data.unclear || [];
  const missing = data.missing || [];
  const contradictions = data.contradictions || [];
  const scopeChanges = data.scope_changes || [];
  const dependencies = data.dependency_map || [];
  const allQuestions = data.client_questions || [];
  const impact = data.scope_impact || {};
  const timeline = data.timeline;

  const approvedChanges = scopeChanges.filter(
    (item) => item.status === "Approved"
  );

  const pendingChanges = scopeChanges.filter(
    (item) => !["Approved", "Rejected"].includes(item.status)
  );

  const visibleQuestions = allQuestions.filter((question) => {
    const relatedChange = scopeChanges.find(
      (item) => item.question && item.question === question
    );

    return !relatedChange ||
      !["Approved", "Rejected"].includes(relatedChange.status);
  });

  const formatImpact = (label, item = {}) => [
    `${label}:`,
    `  Original quantity: ${item.original_count ?? "Not detected"}`,
    `  Additional quantity: ${item.additional_count ?? 0}`,
    `  Projected total: ${item.projected_total ?? "Not calculated"}`,
    `  Status: ${item.status || "Not available"}`
  ];

  const approvalStatus =
    pendingChanges.length > 0 ||
    missing.length > 0 ||
    unclear.length > 0 ||
    contradictions.length > 0 ||
    visibleQuestions.length > 0
      ? "Pending client clarification and approval."
      : "Ready for client review. Final client approval is still required.";

  return [
    "BRIEFREADY AI — PROJECT BRIEF",
    "========================================",
    "",
    "1. ORIGINAL CLIENT REQUEST",
    data.original_request || "",
    "",
    "2. CONFIRMED REQUIREMENTS",
    ...(confirmed.length
      ? confirmed.map(
          (item) =>
            `- ${item.requirement} | Evidence: "${item.evidence || "Not provided"}"`
        )
      : ["- No confirmed requirements identified."]),
    "",
    "3. UNCLEAR REQUIREMENTS AND SUGGESTED QUESTIONS",
    ...(unclear.length
      ? unclear.flatMap((item, index) => [
          `${index + 1}. ${item.term}`,
          `   Reason: ${item.reason || "Needs clarification."}`,
          `   Suggested client question: ${
            item.clarification_question ||
            "Please clarify what this requirement means."
          }`,
          ""
        ])
      : ["- No unclear wording identified."]),
    "",
    "4. MISSING CLIENT DECISIONS",
    ...(missing.length
      ? missing.map((item) => `- ${item}`)
      : ["- No missing decisions identified."]),
    "",
    "5. CONTRADICTION DETECTION",
    ...(contradictions.length
      ? contradictions.flatMap((item, index) => [
          `Conflict ${index + 1}: ${item.type}`,
          `Requirement 1: ${item.requirement_1}`,
          `Requirement 2: ${item.requirement_2}`,
          `Reason: ${item.reason}`,
          `Clarification: ${item.question}`,
          ""
        ])
      : ["- No contradictions detected."]),
    "",
    "6. SCOPE GUARDIAN",
    ...(scopeChanges.length
      ? scopeChanges.flatMap((item, index) => [
          `Potential Scope Change ${index + 1}: ${item.type}`,
          `Evidence: ${item.evidence || "Not provided"}`,
          `Impact: ${item.impact || "Not specified"}`,
          `Status: ${item.status || "Pending approval"}`,
          `Note: ${item.note || "Not specified"}`,
          ""
        ])
      : ["- No potential scope additions detected."]),
    "",
    "7. TIMELINE",
    ...(timeline
      ? [
          `Detected timeline: ${timeline.evidence || timeline.value || "See original request"}`,
          `Status: ${timeline.status || "Detected"}`,
          `Note: ${timeline.note || "Requires client confirmation."}`
        ]
      : ["- No timeline detected in the request."]),
    "",
    "8. SCOPE IMPACT ANALYSIS",
    ...formatImpact("Pages", impact.pages || {}),
    ...formatImpact("Screens", impact.screens || {}),
    "",
    "9. DECISION DEPENDENCY MAP",
    ...(dependencies.length
      ? dependencies.flatMap((item, index) => [
          `${index + 1}. ${item.decision}`,
          `Depends on: ${item.depends_on}`,
          `Unblocks: ${item.unblocks}`,
          `Status: ${item.status}`,
          ""
        ])
      : ["- No dependencies identified."]),
    "",
    "10. DELIVERABLES CHECKLIST",
    ...[
      ...confirmed.map((item) => ({
        label: item.requirement,
        status: "Confirmed",
        evidence: item.evidence
      })),
      ...approvedChanges.map((item) => ({
        label: item.type,
        status: "Approved scope addition",
        evidence: item.evidence
      }))
    ].map(
      (item) =>
        `- [ ] ${item.label} — ${item.status}${
          item.evidence ? ` | Evidence: "${item.evidence}"` : ""
        }`
    ),
    ...(confirmed.length + approvedChanges.length
      ? []
      : ["- No approved deliverables identified yet."]),
    "",
    "11. PENDING SCOPE DECISIONS",
    ...(pendingChanges.length
      ? pendingChanges.map(
          (item) => `- ${item.type} — Pending approval`
        )
      : ["- No pending scope additions."]),
    "",
    "12. CLIENT CLARIFICATION QUESTIONS",
    ...(visibleQuestions.length
      ? visibleQuestions.map((item, index) => `${index + 1}. ${item}`)
      : ["- No outstanding clarification questions."]),
    "",
    "13. APPROVAL STATUS",
    approvalStatus,
    "",
    "Generated by BriefReady AI | NOVA INNOVATORS"
  ].join("\n");
}

function App() {
  const [request, setRequest] = useState("");
  const [result, setResult] = useState(null);
  const [draftText, setDraftText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [activePage, setActivePage] = useState("New Brief");
  const [history, setHistory] = useState([]);

  const analyzeRequest = async () => {
    if (!request.trim() || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    setDraftText("");
    setCopied(false);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: request.trim() })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      data.confirmed = data.confirmed || [];
      data.unclear = data.unclear || [];
      data.missing = data.missing || [];
      data.contradictions = data.contradictions || [];
      data.scope_changes = data.scope_changes || [];
      data.dependency_map = data.dependency_map || [];
      data.client_questions = data.client_questions || [];

      setResult(data);
      setDraftText(createProjectBrief(data));

      setHistory((previous) => [
        {
          id: Date.now(),
          request: data.original_request || request.trim(),
          result: data
        },
        ...previous
      ].slice(0, 10));

      setActivePage("New Brief");
    } catch (err) {
      console.error("Analysis error:", err);

      // Show the actual error instead of hiding it.
      setError(`Analysis failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const updateScopeDecision = (index, decision) => {
    if (!result) return;

    const updated = {
      ...result,
      scope_changes: (result.scope_changes || []).map(
        (item, itemIndex) =>
          itemIndex === index
            ? { ...item, status: decision }
            : item
      )
    };

    setResult(updated);
    setDraftText(createProjectBrief(updated));
    setCopied(false);

    setHistory((previous) =>
      previous.map((entry) =>
        entry.request === (result.original_request || request)
          ? { ...entry, result: updated }
          : entry
      )
    );
  };

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy failed. Please select and copy the brief manually.");
    }
  };

  const openHistoryItem = (item) => {
    setRequest(item.request);
    setResult(item.result);
    setDraftText(createProjectBrief(item.result));
    setActivePage("New Brief");
    setError("");
  };

  const resetWorkspace = () => {
    setRequest("");
    setResult(null);
    setDraftText("");
    setError("");
    setCopied(false);
    setActivePage("New Brief");
  };

  const confirmed = result?.confirmed || [];
  const unclear = result?.unclear || [];
  const missing = result?.missing || [];
  const contradictions = result?.contradictions || [];
  const scopeChanges = result?.scope_changes || [];
  const dependencies = result?.dependency_map || [];
  const questions = result?.client_questions || [];
  const impact = result?.scope_impact || {};
  const timeline = result?.timeline;

  const approvedScopeChanges = scopeChanges.filter(
    (item) => item.status === "Approved"
  );

  const visibleQuestions = questions.filter((question) => {
    const relatedChange = scopeChanges.find(
      (item) => item.question && item.question === question
    );

    return !relatedChange ||
      !["Approved", "Rejected"].includes(relatedChange.status);
  });

  const pages = impact.pages || {};
  const screens = impact.screens || {};

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">B</div>
          <div>
            <h2>BriefReady<span> AI</span></h2>
            <small>INTELLIGENCE WORKSPACE</small>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <button
          className={`nav-item ${activePage === "New Brief" ? "active" : ""}`}
          onClick={resetWorkspace}
        >
          <span className="nav-icon">✦</span>
          New Brief
          <span className="nav-arrow">→</span>
        </button>

        <button
          className={`nav-item ${activePage === "Recent Briefs" ? "active" : ""}`}
          onClick={() => setActivePage("Recent Briefs")}
        >
          <span className="nav-icon">◷</span>
          Recent Briefs
          <span className="nav-count">{history.length}</span>
        </button>

        <button
          className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
          onClick={() => setActivePage("Settings")}
        >
          <span className="nav-icon">⚙</span>
          Settings
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-promo-icon">✧</div>
          <h3>Clarity before code.</h3>
          <p>Turn uncertainty into structured project decisions.</p>
          <div className="sidebar-divider" />
          <div className="team-info">
            <div className="team-avatar">N</div>
            <div>
              <strong>NOVA INNOVATORS</strong>
              <small>Competition workspace · 2026</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <div className="connection-status">
              <span className="online-dot" />
              Local workspace
            </div>
            <div className="profile-avatar">N</div>
          </div>
        </header>

        <div className="page-content">
          {activePage === "New Brief" && (
            <>
              <section className="hero-section">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-sparkle">✦</span>
                    AI REQUIREMENT INTELLIGENCE
                  </div>
                  <h1>
                    Turn vague ideas into
                    <span className="gradient-text"> clear briefs.</span>
                  </h1>
                  <p className="hero-description">
                    Understand the request. Identify uncertainty.
                    Make better project decisions before development begins.
                  </p>
                </div>
                <div className="hero-decoration">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="orbit-center">✦</div>
                  <span className="orbit-dot dot-one" />
                  <span className="orbit-dot dot-two" />
                </div>
              </section>

              <section className="workflow-strip">
                {[
                  ["01", "Input", "Client request"],
                  ["02", "Analyze", "Find uncertainty"],
                  ["03", "Clarify", "Resolve decisions"],
                  ["04", "Generate", "Structured brief"]
                ].map(([number, title, subtitle], index) => (
                  <div className="workflow-step" key={number}>
                    <span className="workflow-number">{number}</span>
                    <div><strong>{title}</strong><small>{subtitle}</small></div>
                    {index < 3 && <span className="workflow-line" />}
                  </div>
                ))}
              </section>

              <section className="input-panel panel">
                <div className="section-heading">
                  <div>
                    <div className="section-index">01 / ORIGINAL REQUEST</div>
                    <h2>What does your client need?</h2>
                    <p>Paste the original message without changing its wording.</p>
                  </div>
                  <span className="panel-label">CLIENT MESSAGE</span>
                </div>

                <div className="textarea-wrap">
                  <textarea
                    className="request-textarea"
                    value={request}
                    onChange={(event) => setRequest(event.target.value)}
                    placeholder="Example: Build a modern e-commerce website with online payment as soon as possible..."
                  />
                  <div className="textarea-meta">
                    <span>{request.length} characters</span>
                    <button
                      className="text-button"
                      onClick={() =>
                        setRequest(
                          "Build an e-commerce website with 5 pages, login, payment gateway, mobile application, AI chatbot and multilingual support. Complete it within 4 weeks."
                        )
                      }
                    >
                      <span>✧</span> Load sample request
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="error-message">
                    <span>⚠</span> {error}
                  </div>
                )}

                <div className="input-actions">
                  <span className="privacy-note">
                    <span>◈</span> Your request is processed by your local backend.
                  </span>
                  <button
                    className="primary-button"
                    onClick={analyzeRequest}
                    disabled={!request.trim() || loading}
                  >
                    {loading ? (
                      <>
                        <span className="loading-spinner" />
                        Analyzing request...
                      </>
                    ) : (
                      <>✦ Analyze Request <span>→</span></>
                    )}
                  </button>
                </div>
              </section>

              {result && (
                <section className="results-section">
                  <div className="results-heading">
                    <div>
                      <div className="section-index">02 / INTELLIGENCE REPORT</div>
                      <h2>Requirement analysis</h2>
                      <p>Here is what BriefReady AI identified in the request.</p>
                    </div>
                    <span className="analysis-complete">
                      <span /> ANALYSIS COMPLETE
                    </span>
                  </div>

                  <div className="stats-grid">
                    <div className="stat-card stat-confirmed">
                      <div className="stat-top"><span>Confirmed</span><span className="stat-icon">✓</span></div>
                      <strong>{confirmed.length}</strong>
                      <small>Evidence-backed requirements</small>
                    </div>
                    <div className="stat-card stat-unclear">
                      <div className="stat-top"><span>Unclear wording</span><span className="stat-icon">?</span></div>
                      <strong>{unclear.length}</strong>
                      <small>Needs clear definition</small>
                    </div>
                    <div className="stat-card stat-missing">
                      <div className="stat-top"><span>Missing decisions</span><span className="stat-icon">!</span></div>
                      <strong>{missing.length}</strong>
                      <small>Pending project information</small>
                    </div>
                    <div className="stat-card stat-conflicts">
                      <div className="stat-top"><span>Conflicts</span><span className="stat-icon">⚠</span></div>
                      <strong>{contradictions.length}</strong>
                      <small>Potential requirement conflicts</small>
                    </div>
                  </div>

                  <div className="analysis-grid">
                    <div className="panel analysis-card">
                      <div className="card-title-row">
                        <div><span className="card-kicker">01 / VERIFIED</span><h3>Confirmed requirements</h3></div>
                        <span className="count-pill green">{confirmed.length}</span>
                      </div>
                      {confirmed.length ? (
                        <div className="item-list">
                          {confirmed.map((item, index) => (
                            <div className="requirement-item" key={index}>
                              <span className="check-icon">✓</span>
                              <div>
                                <strong>{item.requirement}</strong>
                                <small>Evidence: "{item.evidence}"</small>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="empty-state">No confirmed requirements identified.</p>}
                    </div>

                    <div className="panel analysis-card">
                      <div className="card-title-row">
                        <div><span className="card-kicker">02 / AMBIGUITY</span><h3>Unclear requirements</h3></div>
                        <span className="count-pill purple">{unclear.length}</span>
                      </div>
                      {unclear.length ? (
                        <div className="item-list">
                          {unclear.map((item, index) => (
                            <div className="requirement-item" key={index}>
                              <span className="question-icon">?</span>
                              <div>
                                <strong>{item.term}</strong>
                                <small>{item.reason}</small>
                                {item.clarification_question && (
                                  <div className="clarification-box" style={{ marginTop: "10px" }}>
                                    <b>Suggested client question:</b>
                                    <p>{item.clarification_question}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="empty-state">No unclear wording identified.</p>}
                    </div>

                    <div className="panel analysis-card">
                      <div className="card-title-row">
                        <div><span className="card-kicker">03 / PENDING</span><h3>Missing decisions</h3></div>
                        <span className="count-pill amber">{missing.length}</span>
                      </div>
                      {missing.length ? (
                        <div className="item-list">
                          {missing.map((item, index) => (
                            <div className="requirement-item" key={index}>
                              <span className="missing-icon">!</span>
                              <div><strong>{item}</strong></div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="empty-state">No missing decisions identified.</p>}
                    </div>

                    <div className="panel analysis-card">
                      <div className="card-title-row">
                        <div><span className="card-kicker">04 / CLARIFICATION</span><h3>Client questions</h3></div>
                        <span className="count-pill blue">{visibleQuestions.length}</span>
                      </div>
                      {visibleQuestions.length ? (
                        <div className="item-list">
                          {visibleQuestions.map((item, index) => (
                            <div className="question-item" key={index}>
                              <span>{String(index + 1).padStart(2, "0")}</span>
                              <p>{item}</p>
                            </div>
                          ))}
                        </div>
                      ) : <p className="empty-state">No outstanding clarification questions.</p>}
                    </div>
                  </div>

                  <div className="panel intelligence-panel deliverables-panel">
                    <div className="feature-heading">
                      <div className="feature-icon impact-icon">☑</div>
                      <div>
                        <span className="card-kicker">CORE OUTPUT / DELIVERY PLAN</span>
                        <h3>Deliverables checklist</h3>
                        <p>Confirmed requirements and approved scope additions are deliverables. Missing decisions remain separate.</p>
                      </div>
                      <span className="count-pill blue">{confirmed.length + approvedScopeChanges.length} items</span>
                    </div>

                    {confirmed.length + approvedScopeChanges.length ? (
                      <div className="item-list deliverables-list">
                        {confirmed.map((item, index) => (
                          <div className="requirement-item deliverable-row" key={`confirmed-${index}`}>
                            <span className="check-icon deliverable-check">✓</span>
                            <div className="deliverable-copy">
                              <strong>{item.requirement}</strong>
                              <small>Confirmed{item.evidence ? ` · Evidence: "${item.evidence}"` : ""}</small>
                            </div>
                            <span className="deliverable-status confirmed-status">Confirmed</span>
                          </div>
                        ))}
                        {approvedScopeChanges.map((item, index) => (
                          <div className="requirement-item deliverable-row" key={`approved-${index}`}>
                            <span className="check-icon deliverable-check">✓</span>
                            <div className="deliverable-copy">
                              <strong>{item.type}</strong>
                              <small>Approved scope addition{item.evidence ? ` · Evidence: "${item.evidence}"` : ""}</small>
                            </div>
                            <span className="deliverable-status confirmed-status">Approved</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="success-empty">No approved deliverables identified yet.</div>
                    )}

                    {missing.length > 0 && (
                      <div className="pending-decisions-note">
                        <strong>Pending client decisions</strong>
                        {missing.map((item, index) => (
                          <p key={index}>• {item}</p>
                        ))}
                      </div>
                    )}

                    <p className="disclaimer-note">
                      Only confirmed requirements and explicitly approved scope additions
                      are treated as deliverables.
                    </p>
                  </div>

                  <div className="panel intelligence-panel">
                    <div className="feature-heading">
                      <div className="feature-icon conflict-icon">⚠</div>
                      <div>
                        <span className="card-kicker">INTELLIGENCE MODULE 01</span>
                        <h3>Contradiction Detector</h3>
                        <p>Identifies conflicting requirements that need client clarification.</p>
                      </div>
                      <span className="count-pill red">{contradictions.length} conflicts</span>
                    </div>

                    {contradictions.length ? (
                      contradictions.map((item, index) => (
                        <div className="conflict-box" key={index}>
                          <strong>⚠ {item.type}</strong>
                          <p><b>Requirement 1:</b> {item.requirement_1}</p>
                          <p><b>Requirement 2:</b> {item.requirement_2}</p>
                          <p><b>Reason:</b> {item.reason}</p>
                          <div className="clarification-box">
                            <b>Clarification needed:</b> {item.question}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="success-empty"><span>✓</span> No contradictions detected in this request.</div>
                    )}
                  </div>

                  <div className="panel intelligence-panel">
                    <div className="feature-heading">
                      <div className="feature-icon scope-icon">⛨</div>
                      <div>
                        <span className="card-kicker">INTELLIGENCE MODULE 02</span>
                        <h3>Scope Guardian</h3>
                        <p>Highlights potential additions that may affect project scope.</p>
                      </div>
                      <span className="count-pill amber">{scopeChanges.length} additions</span>
                    </div>

                    {scopeChanges.length ? (
                      scopeChanges.map((item, index) => (
                        <div className="scope-box" key={index}>
                          <div className="scope-box-header">
                            <strong>{item.type}</strong>
                            <span>{item.status || "Pending approval"}</span>
                          </div>
                          <p><b>Evidence:</b> {item.evidence}</p>
                          <p><b>Potential impact:</b> {item.impact}</p>
                          <p><b>Note:</b> {item.note}</p>
                          <div className="clarification-box">
                            <b>Approval question:</b> {item.question}
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "14px" }}>
                            <button
                              type="button"
                              onClick={() => updateScopeDecision(index, "Approved")}
                              aria-pressed={item.status === "Approved"}
                              style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #16a34a", background: item.status === "Approved" ? "#dcfce7" : "transparent", color: "#15803d", cursor: "pointer", fontWeight: 600 }}
                            >
                              ✓ Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateScopeDecision(index, "Rejected")}
                              aria-pressed={item.status === "Rejected"}
                              style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #dc2626", background: item.status === "Rejected" ? "#fee2e2" : "transparent", color: "#b91c1c", cursor: "pointer", fontWeight: 600 }}
                            >
                              ✕ Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => updateScopeDecision(index, "Pending approval")}
                              aria-pressed={!item.status || item.status === "Pending approval"}
                              style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #94a3b8", background: !item.status || item.status === "Pending approval" ? "#e2e8f0" : "transparent", color: "#475569", cursor: "pointer", fontWeight: 600 }}
                            >
                              ↺ Pending
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="success-empty"><span>✓</span> No potential scope additions detected.</div>
                    )}
                  </div>

                  <div className="panel intelligence-panel">
                    <div className="feature-heading">
                      <div className="feature-icon dependency-icon">⌘</div>
                      <div>
                        <span className="card-kicker">INTELLIGENCE MODULE 03</span>
                        <h3>Decision Dependency Map</h3>
                        <p>Shows which decisions depend on other project decisions.</p>
                      </div>
                      <span className="count-pill blue">{dependencies.length} dependencies</span>
                    </div>

                    {dependencies.length ? (
                      <div className="dependency-list">
                        {dependencies.map((item, index) => (
                          <div className="dependency-item" key={index}>
                            <div className="dependency-number">{String(index + 1).padStart(2, "0")}</div>
                            <div className="dependency-content">
                              <strong>{item.decision}</strong>
                              <p><b>Depends on:</b> {item.depends_on}</p>
                              <p><b>Unblocks:</b> {item.unblocks}</p>
                            </div>
                            <span className="dependency-status">{item.status}</span>
                          </div>
                        ))}
                      </div>
                    ) : <div className="success-empty">No decision dependencies identified.</div>}
                  </div>

                  <div className="panel intelligence-panel">
                    <div className="feature-heading">
                      <div className="feature-icon impact-icon">◫</div>
                      <div>
                        <span className="card-kicker">INTELLIGENCE MODULE 04</span>
                        <h3>Scope Impact Analysis</h3>
                        <p>Displays the detected original and additional project quantities.</p>
                      </div>
                    </div>

                    <div className="impact-grid">
                      {[["Pages", pages], ["Screens", screens]].map(([label, item]) => (
                        <div className="impact-card" key={label}>
                          <span>{label}</span>
                          <strong>{item.projected_total ?? "—"}</strong>
                          <small>{item.status || "No calculation available"}</small>
                          <div className="impact-breakdown">
                            <span>Original: {item.original_count ?? "—"}</span>
                            <span>Additional: {item.additional_count ?? 0}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="disclaimer-note">
                      Calculated values are based on detected quantities in the request.
                      They should be reviewed and approved by the client.
                    </p>
                  </div>

                  <div className="panel intelligence-panel">
                    <div className="feature-heading">
                      <div className="feature-icon impact-icon">◷</div>
                      <div>
                        <span className="card-kicker">INTELLIGENCE MODULE 05</span>
                        <h3>Timeline Analysis</h3>
                        <p>Identifies the timeline stated in the original client request.</p>
                      </div>
                    </div>

                    {timeline ? (
                      <div className="dependency-item">
                        <div className="dependency-number">01</div>
                        <div className="dependency-content">
                          <strong>{timeline.evidence || timeline.value || "Timeline detected"}</strong>
                          <p>{timeline.note || "Review this timeline with the client."}</p>
                        </div>
                        <span className="dependency-status">{timeline.status || "Detected"}</span>
                      </div>
                    ) : (
                      <div className="success-empty">No timeline detected in the request.</div>
                    )}
                  </div>

                  <div className="panel brief-panel">
                    <div className="section-heading">
                      <div>
                        <div className="section-index">03 / GENERATED DOCUMENT</div>
                        <h2>Professional project brief</h2>
                        <p>Review and edit the structured brief before sharing it.</p>
                      </div>
                      <span className="document-status">EDITABLE DOCUMENT</span>
                    </div>

                    <div className="document-toolbar">
                      <div className="document-file-icon">▤</div>
                      <div>
                        <strong>Project_Brief.txt</strong>
                        <small>Generated from original client request</small>
                      </div>
                      <span className="document-badge">DRAFT</span>
                    </div>

                    <textarea
                      className="brief-editor"
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      spellCheck="false"
                    />

                    <div className="brief-footer">
                      <span>Human review and client approval required.</span>
                      <button
                        className="primary-button copy-button"
                        onClick={copyBrief}
                        disabled={!draftText.trim()}
                      >
                        {copied ? "✓ Copied successfully" : "▣ Copy project brief"}
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}

          {activePage === "Recent Briefs" && (
            <section className="simple-page">
              <div className="section-index">WORKSPACE / HISTORY</div>
              <h1>Recent briefs</h1>
              <p className="hero-description">Previously analyzed client requests in this session.</p>

              {history.length ? (
                <div className="history-list">
                  {history.map((item) => (
                    <button
                      className="history-item"
                      key={item.id}
                      onClick={() => openHistoryItem(item)}
                    >
                      <span className="history-icon">▤</span>
                      <span className="history-text">
                        <strong>{item.request}</strong>
                        <small>{item.result.confirmed?.length || 0} confirmed requirements</small>
                      </span>
                      <span className="history-open">Open →</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="panel empty-history">
                  <span>◷</span>
                  <h3>No recent briefs yet</h3>
                  <p>Your analyzed requests will appear here during this session.</p>
                  <button className="primary-button" onClick={resetWorkspace}>
                    Create your first brief →
                  </button>
                </div>
              )}
            </section>
          )}

          {activePage === "Settings" && (
            <section className="simple-page">
              <div className="section-index">WORKSPACE / PREFERENCES</div>
              <h1>Workspace settings</h1>
              <p className="hero-description">Basic information about this BriefReady AI workspace.</p>
              <div className="panel settings-panel">
                <h3>Application information</h3>
                <div className="settings-row"><span>Project name</span><strong>BriefReady AI</strong></div>
                <div className="settings-row"><span>Team</span><strong>NOVA INNOVATORS</strong></div>
                <div className="settings-row"><span>Backend API</span><strong>127.0.0.1:8000</strong></div>
                <div className="settings-row"><span>Workspace mode</span><strong className="settings-online">Local development</strong></div>
                <p className="disclaimer-note">
                  This settings page displays workspace information. It does not
                  change backend configuration.
                </p>
              </div>
            </section>
          )}

          <footer className="app-footer">
            <span>✦ BriefReady AI</span>
            <span>Clarify First. Build Once.</span>
            <span>NOVA INNOVATORS · 2026</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;

