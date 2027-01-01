
import re


# ============================================================
# COMMON HELPERS
# ============================================================

def find_evidence(text, keyword):
    match = re.search(re.escape(keyword), text, re.IGNORECASE)
    return match.group(0) if match else None


def unique_questions(questions):
    """Remove duplicate questions while preserving their order."""
    seen = set()
    result = []

    for question in questions:
        normalized = re.sub(r"\s+", " ", question).strip().lower()

        if normalized not in seen:
            seen.add(normalized)
            result.append(question)

    return result


# ============================================================
# 1. TIMELINE DETECTION
# ============================================================

def detect_timeline(text):
    patterns = [
        r"\bwithin\s+\d+\s+(?:days?|weeks?|months?|years?)\b",
        r"\bin\s+\d+\s+(?:days?|weeks?|months?|years?)\b",
        r"\b(?:next\s+week|next\s+month|next\s+year)\b",
        r"\b(?:by|before|on or before)\s+"
        r"(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|"
        r"\d{4}-\d{1,2}-\d{1,2}|"
        r"\d{1,2}\s+[A-Za-z]+\s+\d{4}|"
        r"[A-Za-z]+\s+\d{1,2}(?:,\s*\d{4})?)\b",
        r"\b(?:complete|finish|deliver)\s+"
        r"(?:the\s+project\s+)?by\s+"
        r"(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|"
        r"\d{1,2}\s+[A-Za-z]+\s+\d{4}|"
        r"[A-Za-z]+\s+\d{1,2}(?:,\s*\d{4})?)\b"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            return {
                "evidence": match.group(0),
                "status": "Timeline provided",
                "note": (
                    "The client has provided a relative or specific "
                    "timeline. Confirm the exact start date and final "
                    "delivery date before scheduling."
                )
            }

    return None


# ============================================================
# 2. COUNT EXTRACTION
# ============================================================

def get_count_matches(text, unit):
    additional_patterns = [
        rf"\badd\s+\d+\s+additional\s+{unit}\b",
        rf"\badditional\s+\d+\s+{unit}\b",
        rf"\badd\s+\d+\s+{unit}\b"
    ]

    cleaned_text = text

    for pattern in additional_patterns:
        cleaned_text = re.sub(
            pattern,
            "",
            cleaned_text,
            flags=re.IGNORECASE
        )

    return list(re.finditer(
        rf"\b(\d+)\s+{unit}\b",
        cleaned_text,
        re.IGNORECASE
    ))


# ============================================================
# 3. CONTRADICTION DETECTION
# ============================================================

def detect_page_conflicts(text):
    conflicts = []

    units = [
        ("pages?", "Page count conflict"),
        ("screens?", "Screen count conflict")
    ]

    for unit, label in units:
        matches = get_count_matches(text, unit)
        values = {}

        for match in matches:
            number = int(match.group(1))

            if number not in values:
                values[number] = match.group(0)

        if len(values) > 1:
            items = list(values.items())

            first_number, first_statement = items[0]
            second_number, second_statement = items[1]

            conflicts.append({
                "type": label,
                "requirement_1": first_statement,
                "requirement_2": second_statement,
                "reason": (
                    f"The requested {unit} counts are inconsistent. "
                    "Clarification is required before finalizing scope."
                ),
                "question": (
                    f"Which total count should be followed: "
                    f"{first_number} or {second_number}?"
                )
            })

    return conflicts


# ============================================================
# 4. SMART CLARIFICATION QUESTIONS
# ============================================================

def generate_smart_question(term):
    question_map = {
        "user-friendly": (
            "Who are the primary users, and which tasks should "
            "they be able to complete easily?"
        ),
        "modern": (
            "What visual style, layout or reference website "
            "should guide the design?"
        ),
        "secure": (
            "What security requirements are expected, such as "
            "login verification, access permissions or data protection?"
        ),
        "fast": (
            "What page loading or response time should the "
            "application meet?"
        ),
        "professional": (
            "What design or business standards should the final "
            "product follow?"
        ),
        "attractive": (
            "What visual style, colours or design references "
            "do you prefer?"
        ),
        "beautiful": (
            "Do you have a preferred visual style or reference design?"
        ),
        "advanced": (
            "Which specific advanced features or capabilities "
            "are required?"
        ),
        "easy": (
            "Which user tasks or workflows should be made easier?"
        ),
        "best": (
            "Which measurable criteria should define the expected result?"
        ),
        "as soon as possible": (
            "What is the exact expected completion date?"
        ),
        "asap": (
            "What is the exact expected completion date?"
        ),
        "soon": (
            "What is the required project completion date?"
        )
    }

    return question_map.get(
        term,
        f"What measurable requirement do you mean by '{term}'?"
    )


# ============================================================
# 5. DECISION DEPENDENCY MAP
# ============================================================

def generate_dependency_map(confirmed, missing):
    dependencies = []

    confirmed_names = {
        item["requirement"] for item in confirmed
    }

    if "Target audience" in missing:
        dependencies.append({
            "decision": "Confirm target audience",
            "depends_on": "Client clarification",
            "unblocks": "UI/UX design finalization",
            "status": "Pending"
        })

    if "Budget" in missing:
        dependencies.append({
            "decision": "Confirm project budget",
            "depends_on": "Client clarification",
            "unblocks": "Technology and resource planning",
            "status": "Pending"
        })

    if "Deadline" in missing:
        dependencies.append({
            "decision": "Confirm project deadline",
            "depends_on": "Client clarification",
            "unblocks": "Development timeline planning",
            "status": "Pending"
        })

    if "Number of pages or screens" in missing:
        dependencies.append({
            "decision": "Confirm page or screen count",
            "depends_on": "Client clarification",
            "unblocks": "Development scope finalization",
            "status": "Pending"
        })

    if (
        "Online payment" in confirmed_names
        or "Payment integration" in confirmed_names
    ):
        dependencies.append({
            "decision": "Select payment gateway",
            "depends_on": "Client confirmation",
            "unblocks": "Payment integration",
            "status": "Requirement confirmed; gateway selection pending"
        })

    if "User authentication" in confirmed_names:
        dependencies.append({
            "decision": "Confirm authentication method",
            "depends_on": "Client confirmation",
            "unblocks": "Login and security implementation",
            "status": "Requirement confirmed; method selection pending"
        })

    return dependencies


# ============================================================
# 6. SCOPE IMPACT CALCULATION
# ============================================================

def calculate_scope_impact(text):
    impact = {
        "pages": {
            "original_count": None,
            "additional_count": 0,
            "projected_total": None,
            "status": "No page count detected"
        },
        "screens": {
            "original_count": None,
            "additional_count": 0,
            "projected_total": None,
            "status": "No screen count detected"
        }
    }

    patterns = {
        "pages": {
            "unit": "pages?",
            "additional": [
                r"\badd\s+(\d+)\s+additional\s+pages?\b",
                r"\badditional\s+(\d+)\s+pages?\b",
                r"\badd\s+(\d+)\s+pages?\b"
            ]
        },
        "screens": {
            "unit": "screens?",
            "additional": [
                r"\badd\s+(\d+)\s+additional\s+screens?\b",
                r"\badditional\s+(\d+)\s+screens?\b",
                r"\badd\s+(\d+)\s+screens?\b"
            ]
        }
    }

    for category, rules in patterns.items():
        original_matches = get_count_matches(
            text, rules["unit"]
        )

        additional_matches = []

        for pattern in rules["additional"]:
            additional_matches.extend(
                re.finditer(pattern, text, re.IGNORECASE)
            )

        original_values = {
            int(match.group(1))
            for match in original_matches
        }

        unique_additional = {}

        for match in additional_matches:
            unique_additional[
                (match.start(), match.end())
            ] = match

        additional_count = sum(
            int(match.group(1))
            for match in unique_additional.values()
        )

        if len(original_values) == 1:
            original_count = next(iter(original_values))

            impact[category]["original_count"] = original_count
            impact[category]["additional_count"] = additional_count
            impact[category]["projected_total"] = (
                original_count + additional_count
            )

            impact[category]["status"] = (
                "Calculated" if additional_count > 0 else "Specified"
            )

        elif len(original_values) > 1:
            impact[category]["status"] = (
                "Conflicting counts. Client clarification required."
            )

            impact[category]["additional_count"] = additional_count

        elif additional_count > 0:
            impact[category]["additional_count"] = additional_count

            impact[category]["status"] = (
                "Original count unavailable. "
                "Cannot calculate final total."
            )

    return impact


# ============================================================
# 7. SCOPE GUARDIAN
# ============================================================

def detect_scope_changes(text):
    scope_changes = []

    scope_patterns = {
        "Additional pages": [
            r"\badd\s+\d+\s+additional\s+pages?\b",
            r"\badditional\s+\d+\s+pages?\b",
            r"\badd\s+\d+\s+pages?\b"
        ],
        "Additional screens": [
            r"\badd\s+\d+\s+additional\s+screens?\b",
            r"\badditional\s+\d+\s+screens?\b",
            r"\badd\s+\d+\s+screens?\b"
        ]
    }

    feature_patterns = {
        "Mobile application": r"\bmobile\s+app(?:lication)?\b",
        "AI chatbot": r"\bAI\s+chatbot\b|\bchatbot\b",
        "Live video calling": (
            r"\blive\s+video\s+calling\b|"
            r"\bvideo\s+calling\b|\bvideo\s+call\b"
        ),
        "Multilingual support": (
            r"\bmultilingual\s+support\b|"
            r"\bmultiple\s+languages?\b|"
            r"\bmultiple\s+language\s+support\b"
        ),
        "Notifications": (
            r"\bpush\s+notifications?\b|\bnotifications?\b"
        ),
        "Messaging": r"\bchat\s+messaging\b|\bmessaging\b",
        "Search functionality": (
            r"\bsearch\s+functionality\b|\bsearch\s+feature\b"
        ),
        "Booking system": (
            r"\bbooking\s+system\b|\bonline\s+booking\b"
        ),
        "Tracking system": (
            r"\blive\s+tracking\b|\btracking\s+system\b"
        )
    }

    def add_scope_change(category, evidence):
        if any(
            item["type"] == category
            for item in scope_changes
        ):
            return

        scope_changes.append({
            "type": category,
            "evidence": evidence,
            "impact": (
                "May increase development effort, testing, "
                "resources and project delivery time."
            ),
            "status": "Pending approval",
            "note": (
                "Potential scope addition. Compare with the "
                "approved project baseline before confirming."
            ),
            "question": (
                f"Is '{category}' approved as part of the "
                "project scope?"
            )
        })

    for category, patterns in scope_patterns.items():
        for pattern in patterns:
            for match in re.finditer(
                pattern, text, re.IGNORECASE
            ):
                add_scope_change(category, match.group(0))

    addition_requested = bool(re.search(
        r"\b(?:also\s+add|add|include|introduce|implement|"
        r"integrate|provide|develop|build)\b",
        text,
        re.IGNORECASE
    ))

    if addition_requested:
        for category, pattern in feature_patterns.items():
            match = re.search(
                pattern, text, re.IGNORECASE
            )

            if match:
                add_scope_change(category, match.group(0))

    return scope_changes


# ============================================================
# 8. MAIN REQUEST ANALYSIS
# ============================================================

def analyze_request(request: str):
    text = request.strip()
    lower_text = text.lower()

    confirmed = []
    unclear = []
    missing = []
    questions = []

    # --------------------------------------------------------
    # CONFIRMED REQUIREMENTS
    # --------------------------------------------------------

    requirements = {
        "E-commerce website": [
            "e-commerce",
            "ecommerce",
            "online store"
        ],
        "Online payment": [
            "online payment",
            "payment gateway"
        ],
        "Payment integration": [
            "payment integration",
            "payments",
            "payment"
        ],
        "Mobile application": [
            "mobile app",
            "mobile application"
        ],
        "User authentication": [
            "login",
            "sign up",
            "authentication"
        ],
        "Admin dashboard": [
            "admin dashboard",
            "admin panel"
        ],
        "Database": [
            "database",
            "data storage"
        ]
    }

    for name, keywords in requirements.items():
        for keyword in keywords:
            evidence = find_evidence(text, keyword)

            if evidence:
                if (
                    name == "Payment integration"
                    and any(
                        item["requirement"] == "Online payment"
                        for item in confirmed
                    )
                ):
                    break

                confirmed.append({
                    "requirement": name,
                    "evidence": evidence
                })

                break

    if not any(
        item["requirement"] in {
            "E-commerce website",
            "Website"
        }
        for item in confirmed
    ):
        evidence = find_evidence(text, "website")

        if evidence:
            confirmed.append({
                "requirement": "Website",
                "evidence": evidence
            })

    # --------------------------------------------------------
    # UNCLEAR WORDING
    # --------------------------------------------------------

    vague_terms = [
        "as soon as possible",
        "user-friendly",
        "professional",
        "attractive",
        "beautiful",
        "modern",
        "advanced",
        "secure",
        "fast",
        "easy",
        "best",
        "asap",
        "soon"
    ]

    detected_terms = []

    for term in vague_terms:
        if re.search(
            r"\b" + re.escape(term) + r"\b",
            lower_text
        ):
            detected_terms.append(term)

    detected_terms = [
        term for term in detected_terms
        if not any(
            term != other
            and term in other
            and re.search(
                r"\b" + re.escape(other) + r"\b",
                lower_text
            )
            for other in detected_terms
        )
    ]

    for term in detected_terms:
        smart_question = generate_smart_question(term)

        unclear.append({
            "term": term,
            "evidence": find_evidence(text, term),
            "reason": (
                "This wording needs a measurable definition."
            ),
            "clarification_question": smart_question
        })

        questions.append(smart_question)

    # --------------------------------------------------------
    # TIMELINE
    # --------------------------------------------------------

    timeline = detect_timeline(text)

    # --------------------------------------------------------
    # MISSING DECISIONS
    # --------------------------------------------------------

    budget_present = bool(
        re.search(
            r"\b(?:budget|inr)\b|₹|\brs\.?\s*\d+",
            lower_text,
            re.IGNORECASE
        )
    )

    audience_patterns = [
        r"\btarget\s+audience\b",
        r"\bfor\s+students\b",
        r"\bfor\s+customers\b",
        r"\bfor\s+children\b",
        r"\bfor\s+employees\b",
        r"\bfor\s+businesses\b",
        r"\bfor\s+developers\b",
        r"\bfor\s+teachers\b",
        r"\bfor\s+patients\b",
        r"\bfor\s+farmers\b",
        r"\bfor\s+college\s+students\b"
    ]

    audience_present = any(
        re.search(pattern, lower_text)
        for pattern in audience_patterns
    )

    page_matches = get_count_matches(text, "pages?")
    screen_matches = get_count_matches(text, "screens?")

    conflicts_found = detect_page_conflicts(text)

    page_count_conflict = any(
        item["type"] == "Page count conflict"
        for item in conflicts_found
    )

    screen_count_conflict = any(
        item["type"] == "Screen count conflict"
        for item in conflicts_found
    )

    page_count_present = bool(page_matches) or page_count_conflict
    screen_count_present = bool(screen_matches) or screen_count_conflict

    if not budget_present:
        missing.append("Budget")
        questions.append(
            "What is the expected project budget?"
        )

    if not timeline:
        missing.append("Deadline")
        questions.append(
            "What is the required project completion date?"
        )

    if not audience_present:
        missing.append("Target audience")

        # A user-friendly question already asks about primary users.
        # Avoid asking the same audience question again.
        if not any(
            item["term"] == "user-friendly"
            for item in unclear
        ):
            questions.append(
                "Who are the primary users of this product?"
            )

    if not page_count_present and not screen_count_present:
        missing.append("Number of pages or screens")
        questions.append(
            "How many pages or screens are required?"
        )

    # --------------------------------------------------------
    # CONTRADICTIONS
    # --------------------------------------------------------

    contradictions = conflicts_found

    for conflict in contradictions:
        questions.append(conflict["question"])

    # --------------------------------------------------------
    # SCOPE GUARDIAN
    # --------------------------------------------------------

    scope_changes = detect_scope_changes(text)

    scope_types = {
        change["type"] for change in scope_changes
    }

    confirmed = [
        item for item in confirmed
        if not (
            item["requirement"] in scope_types
            and item["requirement"] == "Mobile application"
        )
    ]

    for change in scope_changes:
        questions.append(change["question"])

    # --------------------------------------------------------
    # DECISION DEPENDENCY MAP
    # --------------------------------------------------------

    dependency_map = generate_dependency_map(
        confirmed,
        missing
    )

    # --------------------------------------------------------
    # SCOPE IMPACT
    # --------------------------------------------------------

    scope_impact = calculate_scope_impact(text)

    # --------------------------------------------------------
    # REMOVE DUPLICATE QUESTIONS
    # --------------------------------------------------------

    questions = unique_questions(questions)

    # --------------------------------------------------------
    # PROFESSIONAL PROJECT BRIEF
    # --------------------------------------------------------

    draft_brief = {
        "Project Overview": text,

        "Confirmed Requirements": [
            item["requirement"]
            for item in confirmed
        ],

        "Unclear Requirements": [
            item["term"]
            for item in unclear
        ],

        "Pending Decisions": missing,

        "Timeline Information": timeline,

        "Contradictions": [
            {
                "Type": item["type"],
                "Requirement 1": item["requirement_1"],
                "Requirement 2": item["requirement_2"],
                "Reason": item["reason"],
                "Clarification Question": item["question"]
            }
            for item in contradictions
        ],

        "Decision Dependency Map": dependency_map,

        "Scope Guardian": scope_changes,

        "Scope Impact Analysis": scope_impact,

        "Client Clarification Questions": questions
    }

    # --------------------------------------------------------
    # FINAL RESPONSE
    # --------------------------------------------------------

    return {
        "original_request": text,
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "timeline": timeline,
        "contradictions": contradictions,
        "dependency_map": dependency_map,
        "scope_changes": scope_changes,
        "scope_impact": scope_impact,
        "client_questions": questions,
        "draft_brief": draft_brief
    }
