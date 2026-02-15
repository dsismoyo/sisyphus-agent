/**
 * Tests for wave-consistent task ID normalization rules in Prometheus prompts.
 *
 * Verifies that:
 * 1. Prompt content explicitly forbids orphan child numbering (1.1 without parent 1.)
 * 2. Prompt content explicitly forbids mixed-ID waves (3.x tasks inside Wave 2)
 * 3. Prompt content requires wave-consistent IDs (Wave N → N.x only)
 * 4. Structural validator correctly identifies valid/invalid hierarchies
 *
 * BDD: //#given //#when //#then pattern
 */

import { describe, expect, it } from "bun:test"
import { PROMETHEUS_PLAN_GENERATION } from "./plan-generation"
import { PROMETHEUS_SYSTEM_PROMPT } from "./system-prompt"
import { getGptPrometheusPrompt } from "./gpt"

// ---------------------------------------------------------------------------
// Structural validator (pure function — no side effects)
// ---------------------------------------------------------------------------

type TodoLine = { numbering: string; depth: number }

/**
 * Parse TODO lines from a markdown snippet.
 * Extracts lines matching `- [ ] N.M.K. Title` or `- [x] N.M.K. Title`.
 */
function parseTodoLines(markdown: string): TodoLine[] {
  const lines: TodoLine[] = []
  for (const raw of markdown.split("\n")) {
    const match = raw.match(/^(\s*)- \[[ x]\] ([\d.]+)\. /)
    if (!match) continue
    const indent = match[1].length
    const depth = indent / 2 // 2 spaces per level
    lines.push({ numbering: match[2], depth })
  }
  return lines
}

/**
 * Validate that every child task (N.x) has a corresponding parent task (N.)
 * present in the same TODO block.
 *
 * Returns a list of violations (empty = valid).
 */
function findOrphanChildren(markdown: string): string[] {
  const lines = parseTodoLines(markdown)
  const topLevelNumbers = new Set(
    lines.filter((l) => !l.numbering.includes(".")).map((l) => l.numbering)
  )
  const violations: string[] = []
  for (const line of lines) {
    if (!line.numbering.includes(".")) continue // skip root tasks
    const parentNum = line.numbering.split(".")[0]
    if (!topLevelNumbers.has(parentNum)) {
      violations.push(
        `Orphan child: "${line.numbering}" has no parent "${parentNum}." in TODOs`
      )
    }
  }
  return violations
}

/**
 * Validate that within a wave section, all task IDs use the wave's index.
 * Parses `Wave N (...):
├─ X.Y. ...` patterns.
 *
 * Returns a list of violations (empty = valid).
 */
function findMixedIdWaves(executionStrategy: string): string[] {
  const violations: string[] = []
  const waveBlocks = executionStrategy.split(/\n(?=Wave \d+)/g)

  for (const block of waveBlocks) {
    const waveMatch = block.match(/^Wave (\d+)/)
    if (!waveMatch) continue
    const waveIndex = parseInt(waveMatch[1], 10)

    const taskMatches = [...block.matchAll(/(\d+)\.(\d+)\./g)]
    for (const m of taskMatches) {
      const taskWave = parseInt(m[1], 10)
      if (taskWave !== waveIndex) {
        violations.push(
          `Mixed ID: Wave ${waveIndex} contains ${m[1]}.${m[2]}. (expected ${waveIndex}.x)`
        )
      }
    }
  }
  return violations
}

// ---------------------------------------------------------------------------
// Structural validator tests
// ---------------------------------------------------------------------------

describe("findOrphanChildren (structural validator)", () => {
  it("returns no violations for valid two-level hierarchy", () => {
    //#given a valid TODO block with parent waves and children
    const markdown = `
- [ ] 1. Wave 1: Foundation [0/2]
  - [ ] 1.1. Initialize Project
  - [ ] 1.2. Database Config
- [ ] 2. Wave 2: Auth [0/2]
  - [ ] 2.1. JWT Strategy
  - [ ] 2.2. Login Endpoint
`
    //#when
    const violations = findOrphanChildren(markdown)

    //#then
    expect(violations).toHaveLength(0)
  })

  it("detects orphan children when parent wave tasks are missing", () => {
    //#given a TODO block with children but no parent wave tasks
    const markdown = `
- [ ] 1.1. Initialize Project
- [ ] 1.2. Database Config
- [ ] 2.1. JWT Strategy
- [ ] 2.2. Login Endpoint
`
    //#when
    const violations = findOrphanChildren(markdown)

    //#then — both 1.x and 2.x are orphans
    expect(violations.length).toBeGreaterThan(0)
    expect(violations.some((v) => v.includes("1.1"))).toBe(true)
    expect(violations.some((v) => v.includes("2.1"))).toBe(true)
  })

  it("detects orphan when only some parents are missing", () => {
    //#given Wave 1 parent exists but Wave 2 parent is missing
    const markdown = `
- [ ] 1. Wave 1: Foundation [0/1]
  - [ ] 1.1. Initialize Project
- [ ] 2.1. JWT Strategy
`
    //#when
    const violations = findOrphanChildren(markdown)

    //#then — 2.1 is orphan, 1.1 is not
    expect(violations.some((v) => v.includes("2.1"))).toBe(true)
    expect(violations.some((v) => v.includes("1.1"))).toBe(false)
  })

  it("returns no violations for flat (no children) TODO list", () => {
    //#given a flat TODO list with no child numbering
    const markdown = `
- [ ] 1. Task A
- [ ] 2. Task B
- [ ] 3. Task C
`
    //#when
    const violations = findOrphanChildren(markdown)

    //#then — flat list has no children, so no orphans
    expect(violations).toHaveLength(0)
  })
})

describe("findMixedIdWaves (structural validator)", () => {
  it("returns no violations for wave-consistent IDs", () => {
    //#given an Execution Strategy with consistent IDs
    const strategy = `
Wave 1 (Start Immediately):
├─ 1.1. Initialize Go Module
├─ 1.2. Create Project Structure
└─ 1.3. Setup Dependencies

Wave 2 (After Wave 1):
├─ 2.1. Define User Entity
├─ 2.2. Define Token Entities
└─ 2.3. MongoDB Client Singleton
`
    //#when
    const violations = findMixedIdWaves(strategy)

    //#then
    expect(violations).toHaveLength(0)
  })

  it("detects mixed IDs in the user-provided Go wave tree example", () => {
    //#given the exact wave tree from the user's bug report
    const strategy = `
Wave 1 (Start Immediately):
├─ 1.1. Initialize Go Module
├─ 1.2. Create Project Structure
└─ 1.3. Setup Dependencies

Wave 2 (After Wave 1):
├─ 2.1. Define User Entity
├─ 2.2. Define Token Entities
├─ 3.1. MongoDB Client Singleton
└─ 4.2. Password Hasher

Wave 3 (After Wave 2):
├─ 3.2. User Repository
├─ 4.1. JWT Manager
├─ 5.1. Email Sender Interface
└─ 5.2. SMTP Implementation

Wave 4 (After Wave 3):
├─ 6.1. User Registration Use Case
├─ 6.2. User Login Use Case
├─ 6.3. Email Verification Use Case
└─ 6.4. Profile Management Use Case
`
    //#when
    const violations = findMixedIdWaves(strategy)

    //#then — Wave 2 contains 3.1 and 4.2; Wave 3 contains 4.1, 5.1, 5.2
    expect(violations.length).toBeGreaterThan(0)
    expect(violations.some((v) => v.includes("Wave 2") && v.includes("3.1"))).toBe(true)
    expect(violations.some((v) => v.includes("Wave 2") && v.includes("4.2"))).toBe(true)
    expect(violations.some((v) => v.includes("Wave 3") && v.includes("4.1"))).toBe(true)
    expect(violations.some((v) => v.includes("Wave 3") && v.includes("5.1"))).toBe(true)
  })

  it("returns no violations when wave 4 has only 4.x tasks", () => {
    //#given Wave 4 with correct IDs
    const strategy = `
Wave 4 (After Wave 3):
├─ 4.1. User Registration Use Case
├─ 4.2. User Login Use Case
├─ 4.3. Email Verification Use Case
└─ 4.4. Profile Management Use Case
`
    //#when
    const violations = findMixedIdWaves(strategy)

    //#then
    expect(violations).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// Prompt content tests — verify rules are present in prompt text
// ---------------------------------------------------------------------------

describe("PROMETHEUS_PLAN_GENERATION prompt content", () => {
  it("contains WRONG #2 example showing orphan child numbering", () => {
    //#given the plan-generation prompt
    //#when checking for orphan-child anti-pattern documentation
    //#then it must explicitly show the invalid pattern
    expect(PROMETHEUS_PLAN_GENERATION).toContain("WRONG #2")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("1.1.")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("2.1.")
  })

  it("contains validation checklist for orphan children", () => {
    //#given the plan-generation prompt
    //#when checking for validation checklist
    //#then it must include a checklist item about parent existence
    expect(PROMETHEUS_PLAN_GENERATION).toContain("VALIDATION CHECKLIST")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("orphan")
  })

  it("contains Mixed-ID Wave Rule section", () => {
    //#given the plan-generation prompt
    //#when checking for mixed-ID wave rule
    //#then it must contain the rule name and WRONG example
    expect(PROMETHEUS_PLAN_GENERATION).toContain("Mixed-ID Wave Rule")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("Scheme B")
  })

  it("contains WRONG example for mixed-ID wave", () => {
    //#given the plan-generation prompt
    //#when checking for mixed-ID WRONG example
    //#then it must show a wave containing tasks from wrong wave index
    expect(PROMETHEUS_PLAN_GENERATION).toContain("WRONG: 3.x in Wave 2")
  })

  it("contains CORRECT example for renumbered wave", () => {
    //#given the plan-generation prompt
    //#when checking for the corrected example
    //#then it must show renumbering from 3.1 to 2.3
    expect(PROMETHEUS_PLAN_GENERATION).toContain("renumbered from 3.1")
  })

  it("specifies appearance-order numbering rule", () => {
    //#given the plan-generation prompt
    //#when checking for ordering rule
    //#then it must specify top-to-bottom appearance order
    expect(PROMETHEUS_PLAN_GENERATION).toContain("appearance order")
  })

  it("requires wave-consistent IDs in Execution Strategy section", () => {
    //#given the plan-generation prompt
    //#when checking for Execution Strategy format requirements
    //#then it must specify that Execution Strategy uses same IDs as TODOs
    expect(PROMETHEUS_PLAN_GENERATION).toContain("Execution Strategy")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("BOTH")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("TODOs")
  })

  it("lists all sections that must use wave-consistent IDs", () => {
    //#given the plan-generation prompt
    //#when checking for consistency requirements
    //#then it must mention Execution Strategy, TODOs, Dependency Matrix, Agent Dispatch
    expect(PROMETHEUS_PLAN_GENERATION).toContain("Dependency Matrix")
    expect(PROMETHEUS_PLAN_GENERATION).toContain("Agent Dispatch Summary")
  })
})

describe("PROMETHEUS_SYSTEM_PROMPT content", () => {
  it("contains WRONG #3 example for mixed-ID waves", () => {
    //#given the system prompt
    //#when checking for mixed-ID wave documentation
    //#then it must include WRONG #3 block
    expect(PROMETHEUS_SYSTEM_PROMPT).toContain("WRONG #3")
    expect(PROMETHEUS_SYSTEM_PROMPT).toContain("3.x in Wave 2")
  })

  it("contains validation check for wave-consistent IDs", () => {
    //#given the system prompt
    //#when checking for validation guidance
    //#then it must include wave-consistent ID check
    expect(PROMETHEUS_SYSTEM_PROMPT).toContain("VALIDATION CHECK")
    expect(PROMETHEUS_SYSTEM_PROMPT).toContain("N.x tasks")
  })

  it("contains WRONG #2 example for orphan children", () => {
    //#given the system prompt
    //#when checking for orphan-child documentation
    //#then it must include WRONG #2 block
    expect(PROMETHEUS_SYSTEM_PROMPT).toContain("WRONG #2")
  })
})

describe("GPT Prometheus prompt content", () => {
  it("contains WRONG #3 example for mixed-ID waves", () => {
    //#given the GPT-optimized Prometheus prompt
    const gptPrompt = getGptPrometheusPrompt()

    //#when checking for mixed-ID wave documentation
    //#then it must include WRONG #3 block
    expect(gptPrompt).toContain("WRONG #3")
    expect(gptPrompt).toContain("3.x in Wave 2")
  })

  it("contains WRONG #2 example for orphan children", () => {
    //#given the GPT-optimized Prometheus prompt
    const gptPrompt = getGptPrometheusPrompt()

    //#when checking for orphan-child documentation
    //#then it must include WRONG #2 block
    expect(gptPrompt).toContain("WRONG #2")
  })

  it("contains VALIDATION block", () => {
    //#given the GPT-optimized Prometheus prompt
    const gptPrompt = getGptPrometheusPrompt()

    //#when checking for validation guidance
    //#then it must include VALIDATION block
    expect(gptPrompt).toContain("VALIDATION")
    expect(gptPrompt).toContain("Wave N contains ONLY N.x tasks")
  })


  it("contains mandatory TODOs metadata requirements", () => {
    //#given the GPT-optimized Prometheus prompt
    const gptPrompt = getGptPrometheusPrompt()

    //#when checking for mandatory metadata enforcement
    //#then it must include MANDATORY FOR EXECUTION warning and all 6 required fields
    expect(gptPrompt).toContain("MANDATORY FOR EXECUTION")
    expect(gptPrompt).toContain("What to do")
    expect(gptPrompt).toContain("Recommended Agent Profile")
    expect(gptPrompt).toContain("Parallelization")
    expect(gptPrompt).toContain("References")
    expect(gptPrompt).toContain("Acceptance Criteria")
    expect(gptPrompt).toContain("Agent-Executed QA Scenarios")
    expect(gptPrompt).toContain("WITHOUT these fields, Atlas/Sisyphus-Junior CANNOT execute")
  })
})
