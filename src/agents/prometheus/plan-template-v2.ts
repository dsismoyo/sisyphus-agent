/**
 * Prometheus Plan Template V2
 *
 * Enhanced markdown template structure for hierarchical work plans.
 * Supports nested task structures with parent/child relationships.
 * Format identifier: <!-- Plan-Format: 2 -->
 */

export const PROMETHEUS_PLAN_TEMPLATE_V2 = `<!-- Plan-Format: 2 -->

# {Plan Title}

## TL;DR

> **Quick Summary**: [1-2 sentences capturing the core objective and approach]
> 
> **Deliverables**: [Bullet list of concrete outputs]
> - [Output 1]
> - [Output 2]
> 
> **Estimated Effort**: [Quick | Short | Medium | Large | XL]
> **Parallel Execution**: [YES - N waves | NO - sequential]
> **Critical Path**: [Task X → Task Y → Task Z]

---

## Context

### Original Request
[User's initial description]

### Interview Summary
**Key Discussions**:
- [Point 1]: [User's decision/preference]
- [Point 2]: [Agreed approach]

**Research Findings**:
- [Finding 1]: [Implication]
- [Finding 2]: [Recommendation]

### Metis Review
**Identified Gaps** (addressed):
- [Gap 1]: [How resolved]
- [Gap 2]: [How resolved]

---

## Work Objectives

### Core Objective
[1-2 sentences: what we're achieving]

### Concrete Deliverables
- [Exact file/endpoint/feature]

### Definition of Done
- [ ] [Verifiable condition with command]

### Must Have
- [Non-negotiable requirement]

### Must NOT Have (Guardrails)
- [Explicit exclusion from Metis review]
- [AI slop pattern to avoid]
- [Scope boundary]

---

## Task Hierarchy

\`\`\`
Work Plan Structure:
├── 1. Parent Task [0/2]
│   ├── 1.1. Child Task A
│   │   └── Subtask details
│   └── 1.2. Child Task B
│       └── Subtask details
└── 2. Independent Task [0/1]
    └── 2.1. Subtask
\`\`\`

### Hierarchy Rules
- **Parent tasks**: Represent major work packages with sub-tasks
- **Child tasks**: Atomic, executable units (implementation + tests)
- **Progress tracking**: Parent shows [N/Total] where N = completed children
- **Dependencies**: Parent tasks block child execution; children don't cross-block

---

## Verification Strategy (MANDATORY)

> **UNIVERSAL RULE: ZERO HUMAN INTERVENTION**
>
> ALL tasks in this plan MUST be verifiable WITHOUT any human action.
> This is NOT conditional — it applies to EVERY task, regardless of test strategy.
>
> **FORBIDDEN** — acceptance criteria that require:
> - "User manually tests..." / "사용자가 직접 테스트..."
> - "User visually confirms..." / "사용자가 눈으로 확인..."
> - "User interacts with..." / "사용자가 직접 조작..."
> - "Ask user to verify..." / "사용자에게 확인 요청..."
> - ANY step where a human must perform an action
>
> **ALL verification is executed by the agent** using tools (Playwright, interactive_bash, curl, etc.). No exceptions.

### Test Decision
- **Infrastructure exists**: [YES/NO]
- **Automated tests**: [TDD / Tests-after / None]
- **Framework**: [bun test / vitest / jest / pytest / none]

### If TDD Enabled

Each TODO follows RED-GREEN-REFACTOR:

**Task Structure:**
1. **RED**: Write failing test first
   - Test file: \`[path].test.ts\`
   - Test command: \`bun test [file]\`
   - Expected: FAIL (test exists, implementation doesn't)
2. **GREEN**: Implement minimum code to pass
   - Command: \`bun test [file]\`
   - Expected: PASS
3. **REFACTOR**: Clean up while keeping green
   - Command: \`bun test [file]\`
   - Expected: PASS (still)

**Test Setup Task (if infrastructure doesn't exist):**
- [ ] 0. Setup Test Infrastructure
  - Install: \`bun add -d [test-framework]\`
  - Config: Create \`[config-file]\`
  - Verify: \`bun test --help\` → shows help
  - Example: Create \`src/__tests__/example.test.ts\`
  - Verify: \`bun test\` → 1 test passes

### Agent-Executed QA Scenarios (MANDATORY — ALL tasks)

> Whether TDD is enabled or not, EVERY task MUST include Agent-Executed QA Scenarios.
> - **With TDD**: QA scenarios complement unit tests at integration/E2E level
> - **Without TDD**: QA scenarios are the PRIMARY verification method
>
> These describe how the executing agent DIRECTLY verifies the deliverable
> by running it — opening browsers, executing commands, sending API requests.
> The agent performs what a human tester would do, but automated via tools.

**Verification Tool by Deliverable Type:**

| Type | Tool | How Agent Verifies |
|------|------|-------------------|
| **Frontend/UI** | Playwright (playwright skill) | Navigate, interact, assert DOM, screenshot |
| **TUI/CLI** | interactive_bash (tmux) | Run command, send keystrokes, validate output |
| **API/Backend** | Bash (curl/httpie) | Send requests, parse responses, assert fields |
| **Library/Module** | Bash (bun/node REPL) | Import, call functions, compare output |
| **Config/Infra** | Bash (shell commands) | Apply config, run state checks, validate |

**Each Scenario MUST Follow This Format:**

\`\`\`
Scenario: [Descriptive name — what user action/flow is being verified]
  Tool: [Playwright / interactive_bash / Bash]
  Preconditions: [What must be true before this scenario runs]
  Steps:
    1. [Exact action with specific selector/command/endpoint]
    2. [Next action with expected intermediate state]
    3. [Assertion with exact expected value]
  Expected Result: [Concrete, observable outcome]
  Failure Indicators: [What would indicate failure]
  Evidence: [Screenshot path / output capture / response body path]
\`\`\`

**Scenario Detail Requirements:**
- **Selectors**: Specific CSS selectors (\`.login-button\`, not "the login button")
- **Data**: Concrete test data (\`"test@example.com"\`, not \`"[email]"\`)
- **Assertions**: Exact values (\`text contains "Welcome back"\`, not "verify it works")
- **Timing**: Include wait conditions where relevant (\`Wait for .dashboard (timeout: 10s)\`)
- **Negative Scenarios**: At least ONE failure/error scenario per feature
- **Evidence Paths**: Specific file paths (\`.sisyphus/evidence/task-N-scenario-name.png\`)

---

## Execution Strategy

### Parallel Execution Waves

> Maximize throughput by grouping independent tasks into parallel waves.
> Each wave completes before the next begins.
> 
> **CRITICAL: Use wave-consistent task IDs (N.x format) matching the TODOs section.**
> Wave 1 contains only 1.x tasks, Wave 2 contains only 2.x tasks, etc.
> Supports up to 6 levels of nesting: 1. → 1.1. → 1.1.1. → 1.1.1.1. → 1.1.1.1.1. → 1.1.1.1.1.1.

\`\`\`
Wave 1 (Start Immediately):
├─ 1.1. [description] — [no dependencies]
│   ├─ 1.1.1. [subtask] — [depends: 1.1.]
│   └─ 1.1.2. [subtask] — [depends: 1.1.]
├─ 1.2. [description] — [no dependencies]
└─ 1.3. [description] — [no dependencies]
    ├─ 1.3.1. [subtask] — [depends: 1.3.]
    │   ├─ 1.3.1.1. [detail] — [depends: 1.3.1.]
    │   └─ 1.3.1.2. [detail] — [depends: 1.3.1.]
    └─ 1.3.2. [subtask] — [depends: 1.3.]

Wave 2 (After Wave 1):
├─ 2.1. [description] — [depends: 1.1., 1.2.]
│   ├─ 2.1.1. [subtask] — [depends: 2.1.]
│   └─ 2.1.2. [subtask] — [depends: 2.1.]
├─ 2.2. [description] — [depends: 1.1.]
└─ 2.3. [description] — [depends: 1.3.]

Wave 3 (After Wave 2):
├─ 3.1. [description] — [depends: 2.1., 2.2.]
└─ 3.2. [description] — [depends: 2.3.]

Critical Path: 1.1. → 2.1. → 3.1.
Parallel Speedup: ~40% faster than sequential
\`\`\`

### Dependency Matrix

> **ID Rule**: Use wave-consistent IDs (N.x) throughout. Wave N contains only N.x tasks.
> All references in this table use the same canonical IDs as the TODOs section.
> For nested tasks (1.1.1), list parent as dependency.

| Task | Depends On | Blocks | Can Parallelize With |
|------|------------|--------|---------------------|
| 1.1 | None | 1.1.1, 1.1.2, 2.1 | 1.2, 1.3 |
| 1.1.1 | 1.1 (parent) | None | 1.1.2 |
| 1.1.2 | 1.1 (parent) | None | 1.1.1 |
| 1.2 | None | 2.1, 2.2 | 1.1, 1.3 |
| 1.3 | None | 1.3.1, 1.3.2, 2.3 | 1.1, 1.2 |
| 1.3.1 | 1.3 (parent) | 1.3.1.1, 1.3.1.2 | 1.3.2 |
| 1.3.1.1 | 1.3.1 (parent) | None | 1.3.1.2 |
| 1.3.1.2 | 1.3.1 (parent) | None | 1.3.1.1 |
| 1.3.2 | 1.3 (parent) | None | 1.3.1 |
| 2.1 | 1.1, 1.2 | 2.1.1, 2.1.2, 3.1 | 2.2, 2.3 |
| 2.1.1 | 2.1 (parent) | None | 2.1.2 |
| 2.1.2 | 2.1 (parent) | None | 2.1.1 |
| 2.2 | 1.1 | 3.1 | 2.1, 2.3 |
| 2.3 | 1.3 | 3.2 | 2.1, 2.2 |
| 3.1 | 2.1, 2.2 | None | 3.2 |
| 3.2 | 2.3 | None | 3.1 |

### Agent Dispatch Summary

> Lists ALL tasks including nested subtasks.
> Parent tasks with [0/N] progress tracking do NOT need agents (auto-tracked by children).

| Wave | Tasks | Recommended Agents |
|------|-------|-------------------|
| 1 | 1.1.1, 1.1.2, 1.2, 1.3.1.1, 1.3.1.2, 1.3.2 | task(category="...", load_skills=[...], run_in_background=false) |
| 2 | 2.1.1, 2.1.2, 2.2, 2.3 | dispatch parallel after Wave 1 completes |
| 3 | 3.1, 3.2 | final integration tasks |

**Note**: Parent tasks (1.1, 1.3, 1.3.1, 2.1) are progress trackers only — agents execute leaf tasks.

---

## TODOs

> Implementation + Test = ONE Task. Never separate.
> **MANDATORY FOR EXECUTION**: EVERY LEAF task (no [0/N] children) MUST have: What to do + Agent Profile + Parallelization + References + Acceptance Criteria + QA Scenarios.
> Parent tasks (with [0/N]) need ONLY: What to do + Agent Profile + Parallelization.
> WITHOUT these fields, the plan CANNOT be executed by Atlas/Sisyphus-Junior.
> Support hierarchical structures: parent tasks aggregate child completion.

**CRITICAL: Waves → Parent Tasks Mapping**

Execution Waves from the "Execution Strategy" section MUST become parent tasks here:
- Wave 1 → \`1. Wave 1: [Description] [0/N]\`
- Wave 2 → \`2. Wave 2: [Description] [0/N]\`
- Tasks within Wave 1 → \`1.1.\`, \`1.2.\`, \`1.3.\`, etc.
- Tasks within Wave 2 → \`2.1.\`, \`2.2.\`, \`2.3.\`, etc.

**Task Splitting Decision Tree**

Use this decision tree to determine task depth and when to create subtasks:

**Level 1 (Waves)**: Work packages with 5-8 tasks
- Example: \`1. Wave 1: Foundation [0/5]\`
- Purpose: Group related work for parallel execution
- Target: 5-8 tasks per wave (< 3 = under-splitting)

**Level 2 (Tasks)**: Features or components
- **If 1-2 simple steps** → Make it a leaf task (add "What to do")
  - Example: \`1.1. Configure environment variables\` (just create .env file)
- **If 3+ steps OR 4+ files OR multiple concerns** → Create subtasks (1.1.1, 1.1.2, 1.1.3)
  - Example: \`1.1. Setup Prisma [0/3]\` → needs schema + generate + singleton

**Level 3 (Subtasks)**: Atomic operations
- Single file, single concern, 1-2 commands
- Example: \`1.1.1. Create Prisma schema file\`
- Example: \`1.1.2. Generate Prisma client\`

**Level 4-6**: Deeper nesting for complex features
- Use when subtasks themselves have 3+ steps
- Example: \`1.1.1.1. Define User model\`, \`1.1.1.2. Define Post model\`
- **Max Depth**: 6 levels (system enforced)

**Splitting Criteria Summary:**

| Indicator | Action |
|-----------|--------|
| Task has 1-2 simple steps | Keep as leaf (add "What to do") |
| Task has 3+ steps | Split into subtasks (1.1.1, 1.1.2, ...) |
| Task touches 4+ files | Split by file/concern |
| Task has multiple concerns | Split by concern (setup vs implementation vs test) |
| Natural parallelizable sub-work | Split into parallel subtasks |

**Hierarchical Numbering Rules**

1. **If a task shows \`[0/N]\` with N > 0, it MUST have exactly N child tasks below it**
2. **Child tasks MUST use hierarchical numbering**: \`1.1\`, \`1.2\`, \`2.1\`, \`2.2.1\`, etc.
3. **Parent tasks with children ONLY contain metadata** — all implementation details go into child tasks
4. **WRONG**: \`- [ ] 2. Task [0/1]\` followed by \`**What to do**: ...\` with no \`2.1\` child
5. **CORRECT**: \`- [ ] 2. Task [0/1]\` followed by \`---\` and \`- [ ] 2.1. Subtask\` with implementation details

**Examples follow these rules strictly:**

**Example 1: Two-Level Hierarchy (Wave → Leaf Task)**

- [ ] 1. Wave 1: Foundation [0/2]

  **What to do**: [High-level work package for foundation setup]
  
  **Recommended Agent Profile**:
  > Select category + skills based on task domain. Justify each choice.
  - **Category**: \`[visual-engineering | ultrabrain | artistry | quick | unspecified-low | unspecified-high | writing]\`
    - Reason: [Why this category fits the task domain]
  - **Skills**: [\`skill-1\`, \`skill-2\`]
    - \`skill-1\`: [Why needed - domain overlap explanation]
    - \`skill-2\`: [Why needed - domain overlap explanation]

  **Parallelization**:
  - **Can Run In Parallel**: YES | NO
  - **Parallel Group**: Wave 1 (with Tasks 1.1, 1.2)
  - **Blocks**: [Child tasks 1.1, 1.2]
  - **Blocked By**: None (can start immediately)

  ---

  - [ ] 1.1. Initialize Project

    **What to do**:
    - [Clear implementation steps]
    - [Test cases to cover]

    **Must NOT do**:
    - [Specific exclusions from guardrails]

    **Recommended Agent Profile**:
    - **Category**: \`quick\`
      - Reason: Atomic, well-scoped implementation
    - **Skills**: [\`git-master\`]
      - \`git-master\`: [Why needed]

    **Parallelization**:
    - **Can Run In Parallel**: NO
    - **Blocked By**: Parent task 1 started
    - **Blocks**: None

    **References** (CRITICAL - Be Exhaustive):

    > The executor has NO context from your interview. References are their ONLY guide.
    > Each reference must answer: "What should I look at and WHY?"

    **Pattern References** (existing code to follow):
    - \`src/services/auth.ts:45-78\` - Authentication flow pattern (JWT creation, refresh token handling)
    - \`src/hooks/useForm.ts:12-34\` - Form validation pattern (Zod schema + react-hook-form integration)

    **Acceptance Criteria**:

    > **AGENT-EXECUTABLE VERIFICATION ONLY** — No human action permitted.
    > Every criterion MUST be verifiable by running a command or using a tool.

    **If TDD (tests enabled):**
    - [ ] Test file created: src/auth/login.test.ts
    - [ ] Test covers: successful login returns JWT token
    - [ ] bun test src/auth/login.test.ts → PASS (3 tests, 0 failures)

    **Agent-Executed QA Scenarios (MANDATORY):**

    \\\`\\\`\\\`
    Scenario: Successful operation
      Tool: Bash
      Preconditions: [Setup state]
      Steps:
        1. [Run command or interact]
        2. [Verify intermediate state]
        3. [Assert final outcome]
      Expected Result: [Observable outcome]
      Evidence: [Evidence path]
    \\\`\\\`\\\`

    **Evidence to Capture:**
    - [ ] Screenshots in .sisyphus/evidence/ for UI scenarios
    - [ ] Terminal output for CLI/TUI scenarios
    - [ ] Response bodies for API scenarios

    **Commit**: YES | NO (groups with N)
    - Message: \`type(scope): desc\`
    - Files: \`path/to/file\`
    - Pre-commit: \`test command\`

  ---

  - [ ] 1.2. Database Configuration

    **What to do**:
    - [Clear implementation steps]
    - [Test cases to cover]

    **Recommended Agent Profile**:
    - **Category**: \`quick\`
    - **Skills**: [\`skill-name\`]

    **Parallelization**:
    - **Can Run In Parallel**: YES (with 1.1)
    - **Blocked By**: None (Wave 1 tasks can run in parallel)
    - **Blocks**: None

    **References**:
    - [Similar to 1.1]

    **Acceptance Criteria**:
    - [ ] [Criterion with verification command]

     **Commit**: YES | NO

---

**Example 2: Three-Level Hierarchy (Wave → Task → Subtask)**

- [ ] 1. Wave 1: Foundation [0/1]

  **What to do**: [High-level work package for foundation setup]

  **Recommended Agent Profile**:
  - **Category**: \`quick\`
  - **Skills**: [\`git-master\`]

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Blocks**: Wave 2

  ---

  - [ ] 1.1. Setup Prisma [0/3]

    **What to do**: Initialize Prisma ORM with database integration, client generation, and singleton pattern setup

    **Recommended Agent Profile**:
    - **Category**: \`quick\`
      - Reason: Three focused database setup steps with clear dependencies
    - **Skills**: [\`git-master\`]
      - \`git-master\`: Atomic commits for schema, generation, and singleton creation

    **Parallelization**:
    - **Can Run In Parallel**: NO
    - **Blocks**: Application initialization (Wave 2 tasks)

    **References**:
    - \`prisma/schema.prisma:*\` - Existing schema patterns to match
    - \`lib/prisma.ts:*\` - Singleton pattern used elsewhere in codebase
    - [Prisma Documentation](https://www.prisma.io/docs/) - Official schema syntax and client generation

    ---

    - [ ] 1.1.1. Create schema file

      **What to do**:
      - Create \`prisma/schema.prisma\` with datasource and generator blocks
      - Define initial User model with id, email, name, createdAt fields
      - Configure PostgreSQL or your target database

      **Must NOT do**:
      - Do not include complex relations until all basic models work
      - Do not run prisma migrate yet

      **Recommended Agent Profile**:
      - **Category**: \`quick\`
      - **Skills**: [\`git-master\`]

      **Parallelization**:
      - **Can Run In Parallel**: NO (first step in Prisma setup)
      - **Blocks**: 1.1.2

      **Acceptance Criteria**:
      - [ ] File created: \`prisma/schema.prisma\`
      - [ ] File contains datasource block pointing to database URL
      - [ ] File contains generator block for prisma-client-js
      - [ ] User model defined with required fields
      - [ ] File is valid Prisma schema (no syntax errors)

      **Agent-Executed QA Scenarios**:

      \\\`\\\`\\\`
      Scenario: Schema file validation
        Tool: Bash
        Preconditions: prisma/schema.prisma created with schema content
        Steps:
          1. Run \`npx prisma validate\` in project root
          2. Check output for any syntax errors
          3. Confirm validation passes
        Expected Result: prisma validate returns success
        Failure Indicators: Error message about schema syntax or datasource
        Evidence: Terminal output from validate command
      \\\`\\\`\\\`

      **Commit**: YES
      - Message: \`feat(prisma): create schema with User model\`
      - Files: \`prisma/schema.prisma\`
      - Pre-commit: \`npx prisma validate\`

    ---

    - [ ] 1.1.2. Generate Prisma client

      **What to do**:
      - Run \`npx prisma generate\` to create Prisma client
      - Verify \`node_modules/.prisma/client\` directory created
      - Confirm TypeScript types generated correctly

      **Must NOT do**:
      - Do not run migrations yet
      - Do not attempt database connections

      **Recommended Agent Profile**:
      - **Category**: \`quick\`
      - **Skills**: [\`git-master\`]

      **Parallelization**:
      - **Can Run In Parallel**: NO (depends on 1.1.1)
      - **Blocks**: 1.1.3

      **Acceptance Criteria**:
      - [ ] Command executed: \`npx prisma generate\`
      - [ ] Directory created: \`node_modules/.prisma/client\`
      - [ ] TypeScript definitions generated: \`node_modules/.prisma/client/index.d.ts\`
      - [ ] No errors in generation output

      **Agent-Executed QA Scenarios**:

      \\\`\\\`\\\`
      Scenario: Client generation success
        Tool: Bash
        Preconditions: prisma/schema.prisma exists and is valid
        Steps:
          1. Run \`npx prisma generate\`
          2. Check for success message in output
          3. Verify \`node_modules/.prisma/client\` directory exists
          4. List files in directory to confirm types.d.ts exists
        Expected Result: Generation completes with success message
        Failure Indicators: Error during generate or missing client directory
        Evidence: Terminal output showing successful generation
      \\\`\\\`\\\`

      **Commit**: YES
      - Message: \`feat(prisma): generate Prisma client\`
      - Files: \`node_modules/.prisma/client/\` (implicitly generated)
      - Pre-commit: \`npx prisma generate && test -d node_modules/.prisma/client\`

    ---

    - [ ] 1.1.3. Create PrismaClient singleton

      **What to do**:
      - Create \`lib/prisma.ts\` with PrismaClient instantiation
      - Implement singleton pattern to reuse single client instance
      - Export client for use in application code
      - Handle environment-specific initialization

      **Must NOT do**:
      - Do not instantiate multiple clients
      - Do not call \`$disconnect()\` in singleton (handle in app shutdown)

      **Recommended Agent Profile**:
      - **Category**: \`quick\`
      - **Skills**: [\`git-master\`]

      **Parallelization**:
      - **Can Run In Parallel**: NO (depends on 1.1.2)
      - **Blocks**: Data layer implementation (Wave 2)

      **References**:
      - [Prisma Best Practices - Client Reuse](https://www.prisma.io/docs/orm/reference/error-reference#p2009)
      - \`src/db/connection.ts:*\` - Similar singleton pattern used elsewhere

      **Acceptance Criteria**:
      - [ ] File created: \`lib/prisma.ts\`
      - [ ] Exports \`const prisma: PrismaClient\`
      - [ ] Singleton pattern implemented (global cached instance)
      - [ ] TypeScript types correctly imported from @prisma/client
      - [ ] Can be imported without errors: \`import { prisma } from "./lib/prisma"\`

      **Agent-Executed QA Scenarios**:

      \\\`\\\`\\\`
      Scenario: Singleton client instantiation
        Tool: Bash
        Preconditions: lib/prisma.ts created with PrismaClient export
        Steps:
          1. Create test file: \`test-prisma-import.ts\`
          2. Write: \`import { prisma } from "./lib/prisma"; console.log(prisma.constructor.name);\`
          3. Run \`npx ts-node test-prisma-import.ts\`
          4. Verify output shows "PrismaClient"
          5. Delete test file
        Expected Result: Output shows "PrismaClient"
        Failure Indicators: Import error or constructor name mismatch
        Evidence: Terminal output from ts-node execution
      \\\`\\\`\\\`

      **Commit**: YES
      - Message: \`feat(prisma): create PrismaClient singleton in lib/prisma.ts\`
      - Files: \`lib/prisma.ts\`
      - Pre-commit: \`test -f lib/prisma.ts && grep -q "export const prisma" lib/prisma.ts\`

---

- [ ] 2. Wave 2: Core Features [0/1]

  **What to do**: [Core feature implementation after foundation]

  **Recommended Agent Profile**:
  - **Category**: \`quick\`
  - **Skills**: [\`git-master\`]

  **Parallelization**:
  - **Can Run In Parallel**: NO (depends on Wave 1)
  - **Parallel Group**: Wave 2
  - **Blocked By**: Wave 1 completion

  ---

  - [ ] 2.1. Authentication Module

    **What to do**: [Implementation details]

    **Acceptance Criteria**:
    - [ ] [Verifiable criterion]

---

## Commit Strategy

| After Task | Message | Files | Verification |
|------------|---------|-------|--------------|
| 1 | \`type(scope): desc\` | file.ts | npm test |

---

## Success Criteria

### Verification Commands
\`\`\`bash
command  # Expected: output
\`\`\`

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass
- [ ] Hierarchical structure valid (parents = sum of children)

---
`
