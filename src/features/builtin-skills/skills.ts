import type { BuiltinSkill } from "./types"
import type { BrowserAutomationProvider } from "../../config/schema"

import {
  playwrightSkill,
  agentBrowserSkill,
  frontendUiUxSkill,
  gitMasterSkill,
  devBrowserSkill,
} from "./skills/index"

const runtimeDebuggingSkill: BuiltinSkill = {
  name: "runtime-debugging",
  description:
    "Debug runtime issues with hypothesis-driven instrumentation. Use for async issues, state problems, race conditions.",
  template: `# Runtime Debugging Skill

Debug runtime issues systematically using hypothesis-driven instrumentation and a lightweight debug server.

## Overview

This skill helps you debug runtime issues (async problems, state corruption, race conditions) by:
1. Forming hypotheses about what's wrong
2. Adding targeted instrumentation to verify/refute hypotheses
3. Analyzing logs to find root cause
4. Fixing and verifying the fix

## Debug Server Contract

Create \`.opencode/debug/server.js\` with this content:

\`\`\`javascript
// Debug Server - Port 7777 (or pass custom port as CLI arg)
// Usage: node .opencode/debug/server.js [port]
// Requires: Node.js (or Bun)

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = parseInt(process.argv[2]) || 7777;
const LOG_DIR = path.join(process.cwd(), ".opencode", "debug");
const LOG_FILE = path.join(LOG_DIR, "debug.log");

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", port: PORT }));
    return;
  }

  if (req.method === "POST" && req.url === "/ingest") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const entry = JSON.parse(body);
        // Add server timestamp if not present
        if (!entry.timestamp) {
          entry.timestamp = Date.now();
        }
        // Append as NDJSON
        fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + "\\n");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: true }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("Not Found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(\\\`Debug server listening on http://localhost:\\\${PORT}\\\`);
  console.log(\\\`Log file: \\\${LOG_FILE}\\\`);
  console.log("Endpoints:");
  console.log("  POST /ingest - Send debug log entries");
  console.log("  GET /health  - Health check");
});
\`\`\`

**Start the server:**
\`\`\`bash
mkdir -p .opencode/debug && node .opencode/debug/server.js &
\`\`\`

## NDJSON Log Entry Schema

Each log entry is a JSON object on its own line:

\`\`\`json
{
  "hypothesisId": "A",
  "label": "fn-entry",
  "location": "src/api.ts:42",
  "message": "Function called",
  "data": { "arg1": 123, "arg2": "test" },
  "level": "info",
  "timestamp": 1704067925123
}
\`\`\`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| hypothesisId | string | Yes | Links log to hypothesis (A, B, C...) |
| label | string | Yes | Semantic label (fn-entry, fn-exit, state-change, error, checkpoint) |
| location | string | Yes | Source location (file:line) |
| message | string | Yes | Human-readable description |
| data | object | No | Arbitrary payload (args, state, etc.) |
| level | string | No | Log level: debug, info, warn, error (default: info) |
| timestamp | number | No | Unix ms timestamp (server adds if missing) |

## Region Markers for Instrumentation

**CRITICAL**: ALL debug instrumentation MUST be wrapped with region markers for systematic removal.

### Region Marker Format

| Language | Start Marker | End Marker |
|----------|--------------|------------|
| JavaScript/TypeScript | \`// @DEBUG:START\` | \`// @DEBUG:END\` |
| Python | \`# @DEBUG:START\` | \`# @DEBUG:END\` |
| Go | \`// @DEBUG:START\` | \`// @DEBUG:END\` |
| Rust | \`// @DEBUG:START\` | \`// @DEBUG:END\` |
| Ruby | \`# @DEBUG:START\` | \`# @DEBUG:END\` |
| Java/Kotlin | \`// @DEBUG:START\` | \`// @DEBUG:END\` |
| C/C++ | \`// @DEBUG:START\` | \`// @DEBUG:END\` |
| Shell/Bash | \`# @DEBUG:START\` | \`# @DEBUG:END\` |
| HTML | \`<!-- @DEBUG:START -->\` | \`<!-- @DEBUG:END -->\` |
| CSS | \`/* @DEBUG:START */\` | \`/* @DEBUG:END */\` |

### Find All Debug Regions

\`\`\`bash
# Find all files with debug instrumentation
grep -rn "@DEBUG:START" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go"

# Count debug regions
grep -c "@DEBUG:START" . -r --include="*.ts" --include="*.js" --include="*.py" --include="*.go" 2>/dev/null | grep -v ":0$"
\`\`\`

## Instrumentation Functions

### JavaScript/TypeScript

\`\`\`typescript
// @DEBUG:START - Debug logging utility
async function __debugLog(
  hypothesisId: string,
  label: string,
  location: string,
  message: string,
  data?: Record<string, unknown>,
  level: string = "info"
): Promise<void> {
  try {
    await fetch("http://localhost:7777/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hypothesisId,
        label,
        location,
        message,
        data,
        level,
        timestamp: Date.now(),
      }),
    });
  } catch {
    // Silent fail - don't break app if debug server is down
  }
}
// @DEBUG:END

// Usage examples (wrap each instrumentation block):
// @DEBUG:START - Hypothesis A: async timing
await __debugLog("A", "fn-entry", "src/api.ts:42", "processOrder called", { orderId: 123 });
// @DEBUG:END

// @DEBUG:START - Hypothesis A: state tracking
await __debugLog("A", "state-change", "src/api.ts:55", "Order status updated", { from: "pending", to: "processing" });
await __debugLog("A", "fn-exit", "src/api.ts:78", "processOrder completed", { result: "success" });
// @DEBUG:END
\`\`\`

### Python

\`\`\`python
# @DEBUG:START - Debug logging utility
import requests
import time
from typing import Any, Optional

def debug_log(
    hypothesis_id: str,
    label: str,
    location: str,
    message: str,
    data: Optional[dict[str, Any]] = None,
    level: str = "info"
) -> None:
    """Send debug log entry to debug server."""
    try:
        requests.post(
            "http://localhost:7777/ingest",
            json={
                "hypothesisId": hypothesis_id,
                "label": label,
                "location": location,
                "message": message,
                "data": data,
                "level": level,
                "timestamp": int(time.time() * 1000),
            },
            timeout=1,
        )
    except Exception:
        pass  # Silent fail
# @DEBUG:END

# Usage (wrap each instrumentation block):
# @DEBUG:START - Hypothesis A
debug_log("A", "fn-entry", "api.py:42", "process_order called", {"order_id": 123})
# @DEBUG:END
\`\`\`

### Go

\`\`\`go
// @DEBUG:START - Debug logging utility
package debug

import (
    "bytes"
    "encoding/json"
    "net/http"
    "time"
)

type LogEntry struct {
    HypothesisID string                 \\\`json:"hypothesisId"\\\`
    Label        string                 \\\`json:"label"\\\`
    Location     string                 \\\`json:"location"\\\`
    Message      string                 \\\`json:"message"\\\`
    Data         map[string]interface{} \\\`json:"data,omitempty"\\\`
    Level        string                 \\\`json:"level"\\\`
    Timestamp    int64                  \\\`json:"timestamp"\\\`
}

func DebugLog(hypothesisID, label, location, message string, data map[string]interface{}) {
    entry := LogEntry{
        HypothesisID: hypothesisID,
        Label:        label,
        Location:     location,
        Message:      message,
        Data:         data,
        Level:        "info",
        Timestamp:    time.Now().UnixMilli(),
    }
    body, _ := json.Marshal(entry)
    client := &http.Client{Timeout: time.Second}
    client.Post("http://localhost:7777/ingest", "application/json", bytes.NewReader(body))
}
// @DEBUG:END

// Usage (wrap each instrumentation block):
// @DEBUG:START - Hypothesis A
// debug.DebugLog("A", "fn-entry", "api.go:42", "ProcessOrder called", map[string]interface{}{"orderID": 123})
// @DEBUG:END
\`\`\`

## 7-Step Debugging Workflow

### Step 1: Describe the Problem
Clearly articulate:
- What behavior is expected?
- What behavior is observed?
- When does it happen? (Always? Sometimes? Under specific conditions?)
- Any error messages or symptoms?

### Step 2: Form Hypotheses
List 2-4 possible causes, labeled A, B, C, etc.:
- **Hypothesis A**: "The async callback fires before state is initialized"
- **Hypothesis B**: "Race condition between two concurrent requests"
- **Hypothesis C**: "Stale closure captures old state value"

### Step 3: Design Instrumentation
For each hypothesis, identify:
- What code paths to instrument
- What data to capture
- What sequence of events would confirm/refute the hypothesis

### Step 4: Add Instrumentation

**CRITICAL: Always wrap instrumentation with region markers!**

\`\`\`typescript
// @DEBUG:START - Hypothesis A: [description]
await __debugLog("A", "fn-entry", "src/api.ts:42", "processOrder called", { orderId });
// @DEBUG:END
\`\`\`

Insert \`__debugLog\` / \`debug_log\` / \`DebugLog\` calls at strategic points:
- Function entry/exit
- State changes
- Async boundaries (before/after await, callback entry)
- Error handlers
- Branch points

**Keep instrumentation minimal and targeted.** Don't log everything.
**Every debug block MUST have \`@DEBUG:START\` and \`@DEBUG:END\` markers.**

### Step 5: Reproduce the Issue
1. Ensure debug server is running
2. **Clear previous logs** (MANDATORY before each debug session):
   \`\`\`bash
   > .opencode/debug/debug.log
   \`\`\`
   This ensures you only see logs from the current reproduction attempt.
3. Trigger the problematic behavior
4. Collect logs

### Step 6: Analyze Logs
\`\`\`bash
# View all logs
cat .opencode/debug/debug.log | jq .

# Filter by hypothesis
cat .opencode/debug/debug.log | jq 'select(.hypothesisId == "A")'

# View timeline
cat .opencode/debug/debug.log | jq -r '[.timestamp, .hypothesisId, .label, .message] | @tsv' | sort -n

# Find errors
cat .opencode/debug/debug.log | jq 'select(.level == "error")'
\`\`\`

Look for:
- Unexpected ordering of events
- Missing expected log entries
- Unexpected data values
- Timing gaps

### Step 7: Fix and Verify
1. Implement the fix based on findings
2. Keep instrumentation in place
3. Reproduce the scenario
4. Verify logs show correct behavior
5. Remove instrumentation
6. Run full test suite

## Cleanup Instructions

After debugging is complete:

1. **Remove instrumentation code systematically using region markers**:
   \`\`\`bash
   # Step 1: Find all files with debug instrumentation
   grep -rn "@DEBUG:START" . --include="*.ts" --include="*.js" --include="*.tsx" --include="*.jsx" --include="*.py" --include="*.go" --include="*.rs" --include="*.rb" --include="*.java" --include="*.kt"
   
   # Step 2: For each file, remove all content between @DEBUG:START and @DEBUG:END (inclusive)
   # The agent should open each file and delete the marked regions
   \`\`\`
   
   **Systematic removal process:**
   - Search for \`@DEBUG:START\` in all source files
   - For each match, delete from \`@DEBUG:START\` line through \`@DEBUG:END\` line (inclusive)
   - Verify no \`@DEBUG\` markers remain: \`grep -r "@DEBUG:" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go"\`

2. **Revert any CSP changes** (if you modified CSP for frontend debugging):
   \`\`\`bash
   # Check for CSP modifications
   git diff | grep -E "Content-Security-Policy|contentSecurityPolicy|helmet|connect-src"
   # Revert if found (unless using environment-based CSP)
   \`\`\`
3. **Stop the debug server**: \`pkill -f "node .opencode/debug/server.js"\`
4. **Delete debug artifacts**:
   \`\`\`bash
   rm -rf .opencode/debug/
   \`\`\`
5. **Final verification**:
   \`\`\`bash
   # Ensure no debug markers remain
   grep -r "@DEBUG:" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go" && echo "WARNING: Debug markers still present!" || echo "✓ All debug instrumentation removed"
   \`\`\`

## Git Safety

**IMPORTANT**: Never commit debug artifacts!

Add to \`.gitignore\`:
\`\`\`
.opencode/debug/
\`\`\`

Before committing, verify:
\`\`\`bash
# Check for any remaining debug code
grep -r "@DEBUG:" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go"
git status | grep -E "debug|__debugLog|debug_log"
\`\`\`

If you see any debug-related changes, remove them before committing.

## CSP Handling for Frontend Debugging

### The Problem

When debugging frontend code, Content Security Policy (CSP) may block connections to the debug server at \`localhost:7777\`. CSP violations appear in the browser console as:

\`\`\`
Refused to connect to 'http://localhost:7777/ingest' because it violates 
the following Content Security Policy directive: "connect-src 'self'"
\`\`\`

### Step 1: Detect CSP Configuration

Search the project for CSP settings:

\`\`\`bash
# HTML meta tags
grep -r "Content-Security-Policy" . --include="*.html" --include="*.htm"

# Next.js config
grep -r "contentSecurityPolicy\\|headers()" . --include="next.config.*"

# Express/Node (helmet middleware)
grep -r "helmet\\|contentSecurityPolicy" . --include="*.ts" --include="*.js"

# Nginx
grep -r "add_header.*Content-Security-Policy" . --include="nginx.conf" --include="*.conf"

# Apache
grep -r "Header set Content-Security-Policy" . --include=".htaccess"

# Vite/Webpack plugins
grep -r "csp\\|ContentSecurityPolicy" . --include="vite.config.*" --include="webpack.config.*"
\`\`\`

### Step 2: Modify CSP for Debugging

**Option A: HTML Meta Tag**
\`\`\`html
<!-- Find and modify connect-src to include localhost -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; connect-src 'self' localhost:* http://localhost:* ws://localhost:*">
\`\`\`

**Option B: Next.js (next.config.js)**
\`\`\`javascript
// Add to headers() function
async headers() {
  const isDev = process.env.NODE_ENV === 'development';
  return [{
    source: '/:path*',
    headers: [{
      key: isDev ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy',
      value: isDev 
        ? "default-src 'self'; connect-src 'self' localhost:* http://localhost:* ws://localhost:*; script-src 'self' 'unsafe-eval'"
        : "default-src 'self'; connect-src 'self' api.example.com"
    }]
  }];
}
\`\`\`

**Option C: Express/Helmet**
\`\`\`javascript
const helmet = require('helmet');
const isDev = process.env.NODE_ENV === 'development';

app.use(helmet.contentSecurityPolicy({
  reportOnly: isDev, // Report violations but don't block in dev
  directives: {
    defaultSrc: ["'self'"],
    connectSrc: isDev 
      ? ["'self'", "localhost:*", "http://localhost:*", "ws://localhost:*"]
      : ["'self'", "api.example.com"],
    scriptSrc: isDev 
      ? ["'self'", "'unsafe-eval'"] // unsafe-eval needed for DevTools console
      : ["'self'"]
  }
}));
\`\`\`

**Option D: Nginx**
\`\`\`nginx
# In development server block
add_header Content-Security-Policy-Report-Only 
    "default-src 'self'; connect-src 'self' localhost:* http://localhost:* ws://localhost:*";
\`\`\`

### Step 3: Verify CSP Changes

After modifying CSP:

1. **Check browser console** for CSP violation messages (should disappear)
2. **Test debug server connection**:
   \`\`\`javascript
   // Run in browser console
   fetch('http://localhost:7777/health')
     .then(r => r.json())
     .then(console.log)
     .catch(e => console.error('CSP still blocking:', e));
   \`\`\`
3. **Monitor violations programmatically** (optional):
   \`\`\`javascript
   document.addEventListener('securitypolicyviolation', (e) => {
     console.warn('CSP Violation:', {
       blockedURI: e.blockedURI,
       violatedDirective: e.violatedDirective
     });
   });
   \`\`\`

### Step 4: Restore CSP After Debugging

**CRITICAL**: Revert CSP changes before committing!

\`\`\`bash
# Check for CSP modifications in staged files
git diff --cached | grep -E "Content-Security-Policy|contentSecurityPolicy|helmet|connect-src"
\`\`\`

If you used environment-based CSP (Options B, C above), changes are safe to commit as they only affect development mode.

### Browser Extension Alternative (Last Resort)

If modifying source code is not feasible, use a browser extension like [Requestly](https://requestly.io/) to override CSP headers locally:

1. Install Requestly browser extension
2. Create "Modify Headers" rule:
   - **URL Pattern**: Your app's URL
   - **Header**: Content-Security-Policy
   - **Action**: Remove or modify to allow localhost

**WARNING**: Only use for local debugging. Never rely on extensions in production testing.

### CSP Directives Reference

| Directive | Controls | Debug Value |
|-----------|----------|-------------|
| \`connect-src\` | fetch, XHR, WebSocket | \`'self' localhost:* http://localhost:* ws://localhost:*\` |
| \`script-src\` | Script execution | \`'self' 'unsafe-eval'\` (for DevTools console) |
| \`default-src\` | Fallback for all | \`'self' localhost:*\` |

## Quick Reference

| Action | Command |
|--------|---------|
| Start server | \`node .opencode/debug/server.js &\` |
| Check server | \`curl http://localhost:7777/health\` |
| **Clear logs (before each run)** | \`> .opencode/debug/debug.log\` |
| View logs | \`cat .opencode/debug/debug.log \\| jq .\` |
| **Find debug regions** | \`grep -rn "@DEBUG:START" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go"\` |
| **Verify cleanup** | \`grep -r "@DEBUG:" . --include="*.ts" --include="*.js" --include="*.py" --include="*.go"\` |
| Stop server | \`pkill -f "node .opencode/debug/server.js"\` |
| Check CSP changes | \`git diff \\| grep -E "Content-Security-Policy\\|connect-src"\` |
| **Full cleanup** | \`pkill -f "node .opencode/debug/server.js"; rm -rf .opencode/debug/\` |
`,
}

export interface CreateBuiltinSkillsOptions {
  browserProvider?: BrowserAutomationProvider
  disabledSkills?: Set<string>
}

export function createBuiltinSkills(options: CreateBuiltinSkillsOptions = {}): BuiltinSkill[] {
  const { browserProvider = "playwright", disabledSkills } = options

  const browserSkill = browserProvider === "agent-browser" ? agentBrowserSkill : playwrightSkill

  const skills = [browserSkill, frontendUiUxSkill, gitMasterSkill, devBrowserSkill, runtimeDebuggingSkill]

  if (!disabledSkills) {
    return skills
  }

  return skills.filter((skill) => !disabledSkills.has(skill.name))
}
