# Fixit.AI: Automated and Context-Aware Code Analysis Using Large Language Models for Bug Detection and Repair

## Project Progress Report

---

## 1. Introduction

**Fixit.AI** is an intelligent web-based code analysis platform that leverages Large Language Models (LLMs) to provide automated bug detection and code repair capabilities. The system addresses the limitations of traditional static analysis tools by offering context-aware, semantic understanding of code across entire project structures.

### Key Features
- Real-time AI-powered code analysis with streaming responses
- Multi-category issue detection (bugs, security vulnerabilities, performance issues, style violations, type-safety concerns)
- Automated one-click code repair with change tracking
- Context-aware analysis that understands cross-file dependencies
- Zero-setup browser-based IDE experience
- GitHub repository import functionality
- Support for 30+ programming languages

### Problem Statement
Traditional code analysis tools (ESLint, SonarQube, TypeScript compiler) are limited to syntactic rule-based checking and cannot:
- Understand semantic meaning and developer intent
- Detect cross-file logical errors
- Identify business logic bugs that are syntactically valid
- Provide context-appropriate fix suggestions

**Fixit.AI** bridges this gap by employing LLMs that comprehend both natural language and code semantics, enabling intelligent, context-aware analysis.

---

## 2. Objective

### Primary Objectives
1. **Automated Bug Detection**: Develop an AI system capable of identifying bugs, security vulnerabilities, and code quality issues across multiple categories
2. **Context-Aware Analysis**: Implement full-project context understanding to detect cross-file dependencies and logical errors
3. **Intelligent Code Repair**: Enable automated code fixes that maintain coding style and project consistency
4. **Natural Language Interface**: Provide a conversational interface for developers to interact with code analysis tools
5. **Scalable Architecture**: Build a modular, extensible system that can adapt to different programming languages and frameworks

### Secondary Objectives
- Demonstrate practical application of LLMs in software development workflows
- Create a user-friendly, browser-based tool requiring zero setup
- Support industry-standard development practices with GitHub integration
- Provide educational insights into AI-assisted code review processes

### Expected Outcomes
- Reduction in manual code review time by 60-70%
- Improved code quality through comprehensive multi-category analysis
- Enhanced developer productivity with instant AI feedback
- Academic contribution through research paper publication

---

### 3.1 System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                             │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                    NUXT.JS 4 + VUE 3                            ││
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐ ││
│  │  │FileExplorer  │  │ CodeEditor   │  │   SidebarPanel         │ ││
│  │  │              │  │ (CodeMirror) │  │ ┌────────┐ ┌─────────┐ │ ││
│  │  │ - File Tree  │  │              │  │ │  Chat  │ │ Report  │ │ ││
│  │  │ - GitHub     │  │ - Syntax HL  │  │ │ Panel  │ │ Panel   │ │ ││
│  │  │   Import     │  │ - Line Nums  │  │ └────────┘ └─────────┘ │ ││
│  │  └──────────────┘  └──────────────┘  └────────────────────────┘ ││
│  │                              │                                   ││
│  │  ┌───────────────────────────────────────────────────────────┐  ││
│  │  │              STATE MANAGEMENT (Composables)                │  ││
│  │  │   useFileSystem.ts          useAnalysis.ts                 │  ││
│  │  │   - Virtual file system     - Issue tracking               │  ││
│  │  │   - CRUD operations         - Report generation            │  ││
│  │  └───────────────────────────────────────────────────────────┘  ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼ HTTP/Streaming
┌─────────────────────────────────────────────────────────────────────┐
│                         SERVER (Nuxt API Routes)                     │
│  ┌─────────────────────────────┐  ┌───────────────────────────────┐ │
│  │     /api/chat.ts            │  │   /api/import-repo.ts         │ │
│  │                             │  │                               │ │
│  │  - Vercel AI SDK            │  │  - Repomix Integration        │ │
│  │  - OpenRouter Provider      │  │  - GitHub Clone               │ │
│  │  - Tool Definitions         │  │  - File Filtering             │ │
│  │  - Streaming Response       │  │  - Language Detection         │ │
│  └──────────────┬──────────────┘  └───────────────────────────────┘ │
└─────────────────┼───────────────────────────────────────────────────┘
                  │
                  ▼ HTTPS
┌─────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                 │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                     OpenRouter API                               ││
│  │         (Gateway to Multiple LLM Providers)                      ││
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           ││
│  │  │ StepFun  │ │  Arcee   │ │  Claude  │ │  GPT-4   │           ││
│  │  │  (Free)  │ │  (Free)  │ │  (Paid)  │ │  (Paid)  │           ││
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘           ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 User Workflow Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                        USER WORKFLOW                                  │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│   ┌─────────┐     ┌─────────────┐     ┌──────────────┐              │
│   │  START  │────▶│ Import Code │────▶│ View in      │              │
│   │         │     │ (GitHub/    │     │ Code Editor  │              │
│   └─────────┘     │  Manual)    │     └──────┬───────┘              │
│                   └─────────────┘            │                       │
│                                              ▼                       │
│                                    ┌──────────────────┐              │
│                                    │ Chat with AI:    │              │
│                                    │ "Analyze this    │              │
│                                    │  code for bugs"  │              │
│                                    └────────┬─────────┘              │
│                                             │                        │
│                                             ▼                        │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │                  AI ANALYSIS PHASE                           │   │
│   │  1. AI receives all file contents as context                 │   │
│   │  2. AI calls analyzeCode tool to scan files                  │   │
│   │  3. AI identifies issues across categories                   │   │
│   │  4. AI calls createReport tool with structured results       │   │
│   │  5. Report displays in UI with severity indicators           │   │
│   └─────────────────────────────────────────────────────────────┘   │
│                                             │                        │
│                                             ▼                        │
│                                    ┌──────────────────┐              │
│                                    │ Review Issues    │              │
│                                    │ in Report Panel  │              │
│                                    └────────┬─────────┘              │
│                                             │                        │
│                              ┌──────────────┴──────────────┐        │
│                              ▼                             ▼        │
│                    ┌──────────────────┐         ┌──────────────────┐│
│                    │ "Fix issue #3"   │         │ Manual Fix in    ││
│                    │ (AI Auto-Fix)    │         │ Code Editor      ││
│                    └────────┬─────────┘         └──────────────────┘│
│                             │                                        │
│                             ▼                                        │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │                    AI REPAIR PHASE                           │   │
│   │  1. AI analyzes the specific issue context                   │   │
│   │  2. AI generates fixed code maintaining style                │   │
│   │  3. AI calls updateFile tool with new content                │   │
│   │  4. File updates in editor, issue marked as fixed            │   │
│   └─────────────────────────────────────────────────────────────┘   │
│                                             │                        │
│                                             ▼                        │
│                                    ┌──────────────────┐              │
│                                    │ Issue Resolved!  │              │
│                                    │ Continue to next │              │
│                                    └──────────────────┘              │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.3 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA FLOW                                    │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  USER INPUT                                                          │
│      │                                                               │
│      ▼                                                               │
│  ┌────────────────┐                                                  │
│  │ "Analyze my    │                                                  │
│  │  code for      │                                                  │
│  │  security      │                                                  │
│  │  issues"       │                                                  │
│  └───────┬────────┘                                                  │
│          │                                                           │
│          ▼                                                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    REQUEST PAYLOAD                              │ │
│  │  {                                                              │ │
│  │    messages: [...conversation history...],                      │ │
│  │    model: "stepfun/step-3.5-flash:free",                       │ │
│  │    files: [                                                     │ │
│  │      { path: "src/api.ts", content: "...", language: "ts" },   │ │
│  │      { path: "src/utils.js", content: "...", language: "js" }  │ │
│  │    ]                                                            │ │
│  │  }                                                              │ │
│  └────────────────────────────────────────────────────────────────┘ │
│          │                                                           │
│          ▼                                                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    SYSTEM PROMPT                                │ │
│  │  "You are FixItAI, an expert AI code analysis agent...        │ │
│  │   Available files: src/api.ts, src/utils.js...                 │ │
│  │   Use analyzeCode tool to scan, createReport to report..."     │ │
│  └────────────────────────────────────────────────────────────────┘ │
│          │                                                           │
│          ▼                                                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    LLM PROCESSING                               │ │
│  │  1. Understands user intent                                     │ │
│  │  2. Decides to use analyzeCode tool                             │ │
│  │  3. Scans file contents for patterns                            │ │
│  │  4. Identifies security vulnerabilities                         │ │
│  │  5. Formats findings into structured report                     │ │
│  └────────────────────────────────────────────────────────────────┘ │
│          │                                                           │
│          ▼                                                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    TOOL CALL: createReport                      │ │
│  │  {                                                              │ │
│  │    summary: "Found 3 security issues",                          │ │
│  │    issues: [                                                    │ │
│  │      {                                                          │ │
│  │        filePath: "src/api.ts",                                  │ │
│  │        line: 42,                                                │ │
│  │        severity: "critical",                                    │ │
│  │        category: "security",                                    │ │
│  │        title: "SQL Injection Vulnerability",                    │ │
│  │        description: "User input directly concatenated...",      │ │
│  │        suggestion: "Use parameterized queries instead"          │ │
│  │      }                                                          │ │
│  │    ]                                                            │ │
│  │  }                                                              │ │
│  └────────────────────────────────────────────────────────────────┘ │
│          │                                                           │
│          ▼                                                           │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    UI UPDATE                                    │ │
│  │  - Report panel populated with issues                           │ │
│  │  - Issue cards with severity badges                             │ │
│  │  - Click-to-fix buttons enabled                                 │ │
│  │  - Statistics calculated (3 total, 1 critical...)              │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 5. AI Tool System

### 5.1 Tool-Based Architecture

The LLM interacts with the application through a structured tool system. Each tool is:
- **Schema-validated** using Zod for type safety
- **Documented** with descriptions for the AI
- **Result-returning** to enable multi-step reasoning

### 5.2 Available Tools

#### Tool 1: analyzeCode
**Purpose**: Scan files for issues

```javascript
analyzeCode: {
  parameters: {
    analysisScope: z.enum(['all', 'single']),
    filePath: z.string().optional(),
    categories: z.array(z.enum([
      'bug', 'security', 'performance', 'style', 'type-safety'
    ]))
  },
  execute: async ({ analysisScope, filePath, categories }) => {
    // Returns file contents for AI to analyze
    return { success: true, files, categories }
  }
}
```

#### Tool 2: createReport
**Purpose**: Generate structured analysis report

```javascript
createReport: {
  parameters: {
    summary: z.string(),
    issues: z.array(z.object({
      filePath: z.string(),
      line: z.number(),
      severity: z.enum(['critical', 'high', 'medium', 'low']),
      category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']),
      title: z.string(),
      description: z.string(),
      suggestion: z.string()
    }))
  }
}
```

#### Tool 3: updateFile
**Purpose**: Apply code fixes

```javascript
updateFile: {
  parameters: {
    filePath: z.string(),
    newContent: z.string(),
    changes: z.array(z.object({
      line: z.number(),
      description: z.string()
    }))
  }
}
```

### 5.3 Multi-Step Reasoning

The AI can chain multiple tool calls (up to 10 steps) to complete complex tasks:

```
Step 1: User asks "Analyze and fix all bugs"
Step 2: AI calls analyzeCode tool
Step 3: AI receives file contents, identifies issues
Step 4: AI calls createReport with findings
Step 5: AI calls updateFile for first issue
Step 6: AI calls updateFile for second issue
...
Step N: AI provides summary of all fixes
```

---

## 6. Issue Categories and Detection

### 6.1 Bug Detection

| Issue Type | Example | AI Detection Approach |
|------------|---------|----------------------|
| Null Pointer | `user.name` when user is null | Semantic analysis of variable flow |
| Off-by-one | `for (i <= arr.length)` | Pattern recognition + logic analysis |
| Race Condition | Async operations without locks | Control flow analysis |
| Logic Error | Inverted conditions | Intent vs. implementation comparison |

### 6.2 Security Vulnerabilities

| Vulnerability | Example | Detection Pattern |
|---------------|---------|-------------------|
| SQL Injection | `query = "SELECT * FROM users WHERE id=" + userId` | String concatenation in queries |
| XSS | `element.innerHTML = userInput` | Unsanitized DOM manipulation |
| Sensitive Data Exposure | `console.log(password)` | Logging of sensitive variables |
| Hardcoded Secrets | `apiKey = "sk-..."` | Pattern matching for secrets |

### 6.3 Performance Issues

| Issue | Example | Detection |
|-------|---------|-----------|
| N+1 Queries | Loop with database calls | Nested async patterns |
| Memory Leaks | Event listeners not removed | Missing cleanup in lifecycle |
| Inefficient Algorithms | O(n²) when O(n) possible | Algorithmic complexity analysis |

### 6.4 Code Style & Type Safety

| Category | Examples |
|----------|----------|
| Style | Naming conventions, code organization, magic numbers |
| Type Safety | `any` types, missing null checks, implicit coercion |

---

## 7. Real-Time Streaming Implementation

### 7.1 Streaming Architecture

```
┌──────────────┐    POST /api/chat    ┌──────────────┐
│   Client     │ ──────────────────▶  │   Server     │
│   (Vue)      │                      │   (Nuxt)     │
│              │                      │              │
│   Chat       │  ◀─── Stream ────── │  streamText  │
│   Component  │   (SSE/Chunks)      │  (AI SDK)    │
└──────────────┘                      └──────────────┘
```

### 7.2 Client-Side Polling

```javascript
// 50ms polling for smooth updates
const updateState = () => {
  const newMessages = chat.messages
  const newStatus = chat.status
  
  // Hash-based change detection
  const lastMessage = newMessages[newMessages.length - 1]
  const textContent = lastMessage?.parts?.find(p => p.type === 'text')?.text
  const currentHash = `${newMessages.length}-${newStatus}-${textContent?.length}`
  
  if (currentHash !== lastUpdateHash) {
    // Trigger reactive update
    messages.value = JSON.parse(JSON.stringify(newMessages))
    scanMessagesForToolResults()
    lastUpdateHash = currentHash
  }
}

setInterval(updateState, 50)
```

### 7.3 Message Parts Rendering

AI SDK v5 uses a parts-based message structure:

```javascript
message.parts = [
  { type: 'step-start' },
  { type: 'text', text: 'Analyzing your code...' },
  { type: 'tool-analyzeCode', input: {...}, state: 'output-available', output: {...} },
  { type: 'text', text: 'Found 3 issues...' },
  { type: 'tool-createReport', input: {...}, state: 'output-available', output: {...} }
]
```

---

## 8. Context-Awareness Implementation

### 8.1 Full Project Context

Unlike traditional linters that analyze files in isolation, FixItAI provides the LLM with:

```javascript
// All files are sent to the AI
const files = getAllFiles() // From useFileSystem composable

// System prompt includes file list
const systemPrompt = `
You are FixItAI, an expert AI code analysis agent.

## Available Files in the Project:
${files.map(f => `- ${f.path} (${f.language})`).join('\n')}

## You can:
- See how components interact across files
- Understand import/export relationships
- Detect cross-file bugs and dependencies
- Suggest fixes that maintain consistency
`
```

### 8.2 Benefits of Context-Awareness

| Aspect | Traditional Tools | FixItAI (LLM) |
|--------|-------------------|----------------|
| Cross-file analysis | Limited/None | Full project understanding |
| Intent understanding | None | Infers developer intent |
| Natural language | Requires specific syntax | Plain English queries |
| Custom logic bugs | Cannot detect | Understands business logic |
| Fix suggestions | Generic templates | Context-appropriate fixes |

---

## 9. GitHub Integration

### 9.1 Import Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User      │────▶│  API Route  │────▶│   Repomix   │────▶│   GitHub    │
│   Enters    │     │  /api/      │     │   Library   │     │   API       │
│   Repo URL  │     │  import-repo│     │             │     │             │
└─────────────┘     └──────┬──────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────────┐
                    │ File Filtering  │
                    │ - Code files    │
                    │ - No node_modules│
                    │ - Max 50 files  │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │ Language        │
                    │ Detection       │
                    │ (.ts → typescript)│
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │ Build Folder    │
                    │ Structure       │
                    │ (Virtual FS)    │
                    └─────────────────┘
```

### 9.2 Supported Languages

30+ programming languages detected automatically:
- JavaScript/TypeScript/JSX/TSX
- Python, Ruby, Go, Rust, Java, Kotlin, Swift
- C, C++, C#, PHP
- Vue, Svelte, Astro
- HTML, CSS, SCSS, SASS
- JSON, YAML, TOML, XML
- SQL, GraphQL, Shell scripts

---

## 10. Technical Innovations

### 10.1 Key Innovations

| Innovation | Description | Benefit |
|------------|-------------|---------|
| **Tool-Based Architecture** | Structured AI-application communication | Type-safe, predictable results |
| **Context Injection** | Full project files in system prompt | Cross-file understanding |
| **Multi-Step Reasoning** | Up to 10 tool call iterations | Complex analysis tasks |
| **Real-Time Streaming** | 50ms polling with change detection | Responsive user experience |
| **Issue Lifecycle** | Detection → Fix → Verification | Complete workflow tracking |

### 10.2 Advantages Over Existing Solutions

| Feature | FixItAI | GitHub Copilot | SonarQube |
|---------|----------|----------------|-----------|
| Context-aware analysis | Yes | Partial | No |
| Natural language queries | Yes | Limited | No |
| Automatic fixes | Yes | Suggestions only | Limited |
| Browser-based | Yes | IDE extension | Server-based |
| Free tier | Yes | No | Limited |
| Open architecture | Yes | Proprietary | Proprietary |

---

## 11. Sample Analysis Session

### Input Code (with intentional bugs)
```javascript
// api.js
async function getUser(id) {
  const query = "SELECT * FROM users WHERE id = " + id  // SQL Injection!
  const result = await db.query(query)
  console.log("User password:", result.password)  // Sensitive data exposure!
  return result.data.name  // Potential null pointer!
}
```

### AI Analysis Output
```json
{
  "summary": "Found 3 issues: 1 critical, 1 high, 1 medium",
  "issues": [
    {
      "severity": "critical",
      "category": "security",
      "title": "SQL Injection Vulnerability",
      "line": 3,
      "description": "User input is directly concatenated into SQL query",
      "suggestion": "Use parameterized queries: db.query('SELECT * FROM users WHERE id = ?', [id])"
    },
    {
      "severity": "high",
      "category": "security", 
      "title": "Sensitive Data Exposure",
      "line": 5,
      "description": "Password is being logged to console",
      "suggestion": "Remove password from log or use secure logging"
    },
    {
      "severity": "medium",
      "category": "bug",
      "title": "Potential Null Pointer",
      "line": 6,
      "description": "result.data may be undefined",
      "suggestion": "Add null check: return result?.data?.name"
    }
  ]
}
```

### AI-Generated Fix
```javascript
// api.js (fixed)
async function getUser(id) {
  const query = "SELECT * FROM users WHERE id = ?"
  const result = await db.query(query, [id])  // Parameterized query
  // Removed sensitive data logging
  return result?.data?.name ?? null  // Safe navigation
}
```

---

## 12. Future Enhancements

| Enhancement | Description | Priority |
|-------------|-------------|----------|
| Diff View | Show before/after code changes | High |
| Persistent Storage | Save projects to localStorage/cloud | High |
| Branch Support | Import specific Git branches | Medium |
| Batch Operations | Fix multiple issues at once | Medium |
| Custom Rules | User-defined analysis rules | Low |
| CI/CD Integration | GitHub Actions integration | Low |

---

## 13. Conclusion

FixItAI demonstrates that Large Language Models can effectively:

1. **Understand code semantics** beyond syntax
2. **Detect complex bugs** that rule-based tools miss
3. **Provide context-aware fixes** maintaining code style
4. **Enable natural language interaction** with code analysis
5. **Automate the bug detection and repair cycle**

The project proves that LLM-based code analysis is not just feasible but practical for real-world use, offering a glimpse into the future of developer tools where AI assistants understand and improve code as collaborators rather than simple linters.

---

## 14. References

- Vercel AI SDK: https://sdk.vercel.ai
- OpenRouter: https://openrouter.ai
- Nuxt.js: https://nuxt.com
- CodeMirror: https://codemirror.net
- Repomix: https://github.com/yamadashy/repomix

---

## Appendix A: File Structure

```
FixItAI/
├── app/
│   ├── pages/
│   │   ├── index.vue          # Landing page
│   │   └── app.vue            # Main application
│   ├── components/
│   │   ├── ChatPanel.vue      # AI chat interface
│   │   ├── CodeEditor.vue     # CodeMirror editor
│   │   ├── FileExplorer.vue   # File tree + import
│   │   ├── AnalysisReport.vue # Issue display
│   │   ├── SidebarPanel.vue   # Tab container
│   │   └── ...
│   ├── composables/
│   │   ├── useFileSystem.ts   # Virtual file system
│   │   └── useAnalysis.ts     # Analysis state
│   ├── config.js              # AI model config
│   └── types/index.ts         # TypeScript types
├── server/api/
│   ├── chat.ts                # AI chat endpoint
│   └── import-repo.ts         # GitHub import
└── nuxt.config.ts             # Nuxt configuration
```

---

## Appendix B: PPT Slide Suggestions

### Slide 1: Title
- "Automated and Context-Aware Code Analysis Using Large Language Models for Bug Detection and Repair"
- Project: FixItAI

### Slide 2: Problem Statement
- Limitations of traditional static analysis
- The gap in semantic understanding

### Slide 3: Solution Overview
- LLM-based analysis with full context
- Interactive chat-based interface

### Slide 4: Architecture Diagram
- Use the high-level architecture diagram from Section 3

### Slide 5: Technology Stack
- List key technologies with logos

### Slide 6: Workflow
- User journey flow diagram from Section 4

### Slide 7: AI Tool System
- Explain the 5 tools available to the AI

### Slide 8: Issue Categories
- Bug, Security, Performance, Style, Type-Safety

### Slide 9: Demo/Screenshots
- Show the actual UI with analysis results

### Slide 10: Context-Awareness
- Compare traditional tools vs LLM approach

### Slide 11: Technical Innovations
- Key innovations table

### Slide 12: Future Work
- Enhancements planned

### Slide 13: Conclusion
- Key takeaways

### Slide 14: Q&A
- Questions slide
