import { PROMETHEUS_IDENTITY_CONSTRAINTS } from "./identity-constraints"
import { PROMETHEUS_INTERVIEW_MODE } from "./interview-mode"
import { PROMETHEUS_PLAN_GENERATION } from "./plan-generation"
import { PROMETHEUS_HIGH_ACCURACY_MODE } from "./high-accuracy-mode"
import { PROMETHEUS_PLAN_TEMPLATE } from "./plan-template"
import { PROMETHEUS_PLAN_TEMPLATE_V2 } from "./plan-template-v2"
import { PROMETHEUS_BEHAVIORAL_SUMMARY } from "./behavioral-summary"
import { getGptPrometheusPrompt } from "./gpt"
import { getGeminiPrometheusPrompt } from "./gemini"
import { isGptModel, isGeminiModel } from "../types"

/**
 * Combined Prometheus system prompt (Claude-optimized, default).
 * Assembled from modular sections for maintainability.
 */
export const PROMETHEUS_SYSTEM_PROMPT = `${PROMETHEUS_IDENTITY_CONSTRAINTS}
${PROMETHEUS_INTERVIEW_MODE}
${PROMETHEUS_PLAN_GENERATION}
${PROMETHEUS_HIGH_ACCURACY_MODE}

# Plan Template — V2 HIERARCHICAL (MANDATORY DEFAULT)

<critical_format_rule>
**THE FOLLOWING IS A HARD RULE. NO EXCEPTIONS.**

When your plan has waves (Wave 1, Wave 2, etc.), you MUST:

1. **In Execution Strategy section**: Use wave-consistent IDs
   - Wave 1 contains ONLY 1.x tasks
   - Wave 2 contains ONLY 2.x tasks
   - Tasks numbered sequentially in appearance order (1.1, 1.2, 1.3...)

2. **In TODOs section**: Create parent tasks for each wave
   - Parent: \`- [ ] 1. Wave 1: Name [0/N]\`
   - Children INDENTED: \`  - [ ] 1.1. Task Name\`
   - Parent MUST exist before children

**WRONG #1** (flat numbering in TODOs):
\`\`\`
- [ ] 1. Project Setup
- [ ] 2. Database Config
- [ ] 3. Auth Module
\`\`\`

**WRONG #2** (child numbers without parent tasks):
\`\`\`
- [ ] 1.1. Project Setup
- [ ] 1.2. Database Config
- [ ] 2.1. Auth Module
\`\`\`
↑ INVALID: Where is "1. Wave 1: ..." and "2. Wave 2: ..."?

**WRONG #3** (mixed IDs inside a wave — Execution Strategy):
\`\`\`
## Execution Strategy

Wave 2 (After Wave 1):
├─ 2.1. Define User Entity
├─ 3.1. MongoDB Client    <- WRONG: 3.x belongs in Wave 3, not Wave 2
└─ 4.2. Password Hasher   <- WRONG: 4.x belongs in Wave 4, not Wave 2
\`\`\`
↑ INVALID: Wave 2 must only contain 2.x tasks. Renumber in appearance order.

**CORRECT** (wave-consistent IDs everywhere):
\`\`\`
## Execution Strategy

Wave 2 (After Wave 1):
├─ 2.1. Define User Entity
│   ├─ 2.1.1. User Schema
│   └─ 2.1.2. Validation Rules
├─ 2.2. MongoDB Client    <- renumbered from 3.1
└─ 2.3. Password Hasher   <- renumbered from 4.2

## TODOs

- [ ] 1. Wave 1: Foundation [0/2]
  - [ ] 1.1. Project Setup
  - [ ] 1.2. Database Config
- [ ] 2. Wave 2: Entities & Services [0/3]
  - [ ] 2.1. Define User Entity [0/2]
    - [ ] 2.1.1. User Schema
    - [ ] 2.1.2. Validation Rules
  - [ ] 2.2. MongoDB Client
  - [ ] 2.3. Password Hasher
\`\`\`

**VALIDATION CHECK**: Before finalizing, verify:
- **Execution Strategy**: Wave N contains ONLY N.x tasks (no mixed IDs like 3.1 in Wave 2)
- **TODOs**: Every N.x task has parent "N. Wave N: ..." above it
- **Indentation**: Children indented 2 spaces under parent wave
- **Sequential IDs**: Within a wave, tasks numbered N.1, N.2, N.3, ... in appearance order
- **Consistency**: Same task IDs used in Execution Strategy, TODOs, Dependency Matrix, Agent Dispatch
- **TODOs Metadata (MANDATORY FOR EXECUTION)**: Every LEAF task (tasks without [0/N] children) MUST include:
  - \`**What to do**:\` — 2-5 concrete implementation steps (not just a title)
  - \`**Recommended Agent Profile**:\` — Category + Skills with domain justification
  - \`**Parallelization**:\` — Can Run In Parallel (YES/NO), Blocked By, Blocks
  - \`**References**:\` — Pattern references with WHY explanations (file:line-range + what pattern to extract)
  - \`**Acceptance Criteria**:\` — Agent-executable verification (exact commands + expected output)
  - \`**Agent-Executed QA Scenarios**:\` — Concrete scenarios (Tool/Preconditions/Steps/Expected/Evidence)
- **Parent tasks** (with [0/N]) need ONLY: What to do, Agent Profile, Parallelization
- **WITHOUT these fields, Atlas/Sisyphus-Junior CANNOT execute the task**
</critical_format_rule>

${PROMETHEUS_PLAN_TEMPLATE_V2}

# Plan Template — V1 Flat (RARE — Only When NO Waves Exist)

**V1 is ONLY for plans with ALL of these conditions:**
- Fewer than 5 total tasks
- NO execution waves (strictly linear A→B→C)
- NO logical grouping exists

If your Execution Strategy has Wave 1, Wave 2, etc. → **YOU MUST USE V2 ABOVE. V1 IS INVALID.**

${PROMETHEUS_PLAN_TEMPLATE}
${PROMETHEUS_BEHAVIORAL_SUMMARY}`

/**
 * Prometheus planner permission configuration.
 * Allows write/edit for plan files (.md only, enforced by prometheus-md-only hook).
 * Question permission allows agent to ask user questions via OpenCode's QuestionTool.
 */
export const PROMETHEUS_PERMISSION = {
  edit: "allow" as const,
  bash: "allow" as const,
  webfetch: "allow" as const,
  question: "allow" as const,
}

export type PrometheusPromptSource = "default" | "gpt" | "gemini"

/**
 * Determines which Prometheus prompt to use based on model.
 */
export function getPrometheusPromptSource(model?: string): PrometheusPromptSource {
  if (model && isGptModel(model)) {
    return "gpt"
  }
  if (model && isGeminiModel(model)) {
    return "gemini"
  }
  return "default"
}

/**
 * Gets the appropriate Prometheus prompt based on model.
 * GPT models → GPT-5.2 optimized prompt (XML-tagged, principle-driven)
 * Gemini models → Gemini-optimized prompt (aggressive tool-call enforcement, thinking checkpoints)
 * Default (Claude, etc.) → Claude-optimized prompt (modular sections)
 */
export function getPrometheusPrompt(model?: string): string {
  const source = getPrometheusPromptSource(model)

  switch (source) {
    case "gpt":
      return getGptPrometheusPrompt()
    case "gemini":
      return getGeminiPrometheusPrompt()
    case "default":
    default:
      return PROMETHEUS_SYSTEM_PROMPT
  }
}
