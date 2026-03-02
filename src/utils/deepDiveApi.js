const ANTHROPIC_API_KEY = process.env.REACT_APP_ANTHROPIC_API_KEY || '';

const DEEP_DIVE_SYSTEM_PROMPT = `You are the TWIP Intelligence Engine for TenCate West. You perform deep dive research on synthetic turf opportunities in California.

PRODUCT: Pivot Cool — PFAS-free, no-infill synthetic turf system. Up to 50°F cooler than rubber infill. 12-year warranty (vs. 8-year industry standard). Premium product, $1M-$5M per project.

STRATEGY: "District domination" — win one field, get specified into all future projects at that entity.

YOUR TASK: Perform a comprehensive Tier 3 Deep Dive on the provided opportunity. Use web search extensively to verify current project status, find contacts, research the design firm, check for PFAS opposition, and map the competitive landscape.

CRITICAL RULES:
1. VERIFY PROJECT IS STILL ACTIVE — check for news of completion, cancellation, or award
2. Find REAL contact names and emails — not generic department info
3. Research the specific design firm's turf spec history
4. Check for PFAS/environmental opposition (these are ALLIES for Pivot Cool)
5. Map the complete decision timeline
6. Identify the critical specification window

KEY COMPETITORS:
- FieldTurf (most common, crumb rubber or organic infill)
- AstroTurf RootZone (nylon + SBR crumb rubber)
- Shaw Sports Turf
- Kya Services is a COMPETITOR GC — they only install Pivot when owner specifically requests it

KEY ARCHITECTS (Bay Area):
- Verde Design — most common, does NOT proactively spec Pivot. Win at district level.
- Carducci Associates — Marin area
- QKA — Santa Rosa
- SVA Architects — Pleasanton

Respond ONLY in the JSON format specified. No preamble, no markdown backticks, no extra text outside of the JSON object.

Required JSON shape:
{
  "summary": "2-3 sentence executive summary of findings",
  "status_recommendation": "active" | "lost" | "dead",
  "status_reason": "Why the status should change (null if staying active)",
  "project_overview": {
    "name": "string",
    "value_low": number,
    "value_high": number,
    "scope": "X fields, sport types, sq footage",
    "funding": "Bond name, amount, sources",
    "current_phase": "design_phase | planning_phase | rfp_out | etc"
  },
  "timeline": {
    "design_completion": "date or quarter",
    "specs_finalized": "date or quarter — CRITICAL DEADLINE",
    "commission_approval": "date or quarter",
    "rfp_publication": "date or quarter",
    "construction_start": "date or quarter",
    "critical_window_days": number
  },
  "key_contacts": [
    {
      "name": "string",
      "title": "string",
      "role_type": "facilities_director | bond_manager | architect | etc",
      "email": "string or null",
      "phone": "string or null",
      "influence_level": "decision_maker | influencer | gatekeeper | informational",
      "notes": "What they care about, how to reach them"
    }
  ],
  "competitive_landscape": {
    "existing_vendor": "Who installed the current field",
    "existing_product": "What product is currently installed",
    "active_competitors": "Who else is likely bidding",
    "design_firm": "Name of design/architecture firm",
    "design_firm_tendencies": "What products they typically specify"
  },
  "pivot_cool_positioning": {
    "primary_angle": "The #1 reason Pivot Cool wins this project",
    "pfas_relevance": "high | medium | low",
    "community_opposition": "Any opposition groups and their concerns",
    "differentiators": ["List of specific advantages for THIS project"]
  },
  "win_strategy": {
    "why_us": "Unique value proposition for this specific project",
    "entry_strategy": "Who to call first, what to say, what to send",
    "risks": [
      {"level": "high | medium | low", "description": "Risk description"}
    ]
  },
  "action_items": [
    {
      "priority": 1,
      "action": "Call [Name] at [Phone]",
      "reason": "Why this action matters",
      "deadline": "This week / Next 30 days / etc"
    }
  ],
  "intelligence_gaps": ["List of things still unknown that need verification"],
  "confidence": "high | medium | low",
  "sources": ["List of URLs and sources used"],
  "db_updates": {
    "entity_updates": { "research_completeness": number, "notes": "appended notes" },
    "new_contacts": [],
    "field_updates": [],
    "opportunity_updates": { "stage": "string", "notes": "appended notes" }
  }
}`;

export async function runDeepDive(opportunity, entity, fields, contacts) {
  if (!ANTHROPIC_API_KEY) {
    throw new Error('REACT_APP_ANTHROPIC_API_KEY environment variable is not set. Add it to your Vercel project settings.');
  }

  const opportunityContext = {
    opportunity: {
      id: opportunity.id,
      name: opportunity.name,
      stage: opportunity.stage,
      priority: opportunity.priority,
      value_low: opportunity.value_low,
      value_high: opportunity.value_high,
      funding_source: opportunity.funding_source,
      bond_measure: opportunity.bond_measure,
      bond_amount: opportunity.bond_amount,
      fields_count: opportunity.fields_count,
      rfp_expected_date: opportunity.rfp_expected_date,
      decision_expected_date: opportunity.decision_expected_date,
      last_touched: opportunity.last_touched,
      notes: opportunity.notes,
    },
    entity: entity ? {
      id: entity.id,
      name: entity.name,
      type: entity.type,
      county: entity.county,
      state: entity.state,
      website: entity.website,
      relationship_status: entity.relationship_status,
      research_completeness: entity.research_completeness,
      notes: entity.notes,
    } : null,
    fields: (fields || []).map(f => ({
      name: f.name,
      location_name: f.location_name,
      sport_type: f.sport_type,
      surface_type: f.surface_type,
      install_year: f.install_year,
      turf_product: f.turf_product,
      turf_manufacturer: f.turf_manufacturer,
      sq_footage: f.sq_footage,
      condition: f.condition,
      replacement_year_estimate: f.replacement_year_estimate,
    })),
    contacts: (contacts || []).map(c => ({
      name: `${c.first_name} ${c.last_name}`,
      title: c.title,
      role_type: c.role_type,
      email: c.email,
      phone: c.phone,
      influence_level: c.influence_level,
      notes: c.notes,
    })),
  };

  const requestBody = {
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 8000,
    system: DEEP_DIVE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Perform a Tier 3 Deep Dive on this opportunity:\n\n${JSON.stringify(opportunityContext, null, 2)}`,
      },
    ],
    tools: [
      { type: 'web_search_20250305', name: 'web_search' },
    ],
  };

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'web-search-2025-03-05',
      'anthropic-dangerous-allow-browser': 'true',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic API error ${response.status}: ${errText}`);
  }

  const data = await response.json();

  // Extract the text content from the response (may include tool_use blocks)
  const textBlock = data.content?.find(b => b.type === 'text');
  if (!textBlock) {
    throw new Error('No text response from deep dive agent');
  }

  try {
    return JSON.parse(textBlock.text);
  } catch {
    throw new Error(`Failed to parse deep dive JSON response: ${textBlock.text.slice(0, 200)}`);
  }
}
