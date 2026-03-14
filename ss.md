```mermaid
graph LR
    subgraph "Client (Nuxt 3 / Vue 3)"
        direction TB
        UI["UI Components<br/>(Nuxt UI, Tailwind)"]
        Editor["CodeEditor<br/>(Vue CodeMirror)"]
        Chat["ChatPanel<br/>(AI Chat Interface)"]
        Explorer["FileExplorer<br/>(Project Files)"]
        Report["AnalysisReport<br/>(Issue Details)"]

        UI --> Editor
        UI --> Chat
        UI --> Explorer
        UI --> Report

        Config["Config<br/>(app/config.js)"] -.-> UI
    end

    subgraph "Server (Nitro / Express-like API)"
        direction TB
        ChatAPI["Chat API Endpoint<br/>(/api/chat)"]
        ImportAPI["Import API Endpoint<br/>(/api/import-repo)"]

        Tools["AI Tools"]
        Analyze["analyzeCode"]
        CreateReport["createReport"]
        GetFile["getFileContent"]
        UpdateFile["updateFile"]
        VerifyFix["verifyFix"]

        Tools --- Analyze
        Tools --- CreateReport
        Tools --- GetFile
        Tools --- UpdateFile
        Tools --- VerifyFix

        ChatAPI --> Tools
    end

    subgraph "External Services"
        direction TB
        OpenRouter["OpenRouter API<br/>(arcee-ai/arcee-blitz default)"]
        GitHub["GitHub API"]
        Repomix["Repomix"]
    end

    %% Client communicating with Server
    Chat -- "User Prompts & Files" --> ChatAPI
    Explorer -- "Repo URL" --> ImportAPI

    %% Server communicating with External Services
    ChatAPI -- "StreamText & Tool Calling" --> OpenRouter
    ImportAPI -- "Fetch & Flatten Repo" --> Repomix
    Repomix -.-> GitHub

    %% Server returning data
    ImportAPI -- "List of Code Files" --> Explorer
    ChatAPI -- "LLM Response & Actions" --> Chat
    Tools -. "Triggers UI Updates" .-> UI
```

## High-Level Proposed System Model (Flow Diagram)

```mermaid
flowchart LR
    %% Entities
    User((User))

    subgraph "Frontend (Nuxt / Vue)"
        direction TB
        UI_Input["Input Interface<br/>(Repo URL / Code Paste)"]
        UI_Chat["AI Chat Interface"]
        UI_Editor["Code Editor & Explorer"]
        UI_Report["Analysis Report Dashboard"]
    end

    subgraph "Backend API (Nitro)"
        direction TB
        API_Import["Import API<br/>(/api/import-repo)"]
        API_Chat["Chat API<br/>(/api/chat)"]
        Tool_Handler["AI Engine & Tools<br/>(AI SDK)"]
    end

    subgraph "External Resources"
        direction TB
        Ext_GitHub["GitHub Repo<br/>(via Repomix)"]
        Ext_LLM["LLM Provider<br/>(OpenRouter)"]
    end

    %% Step 1: Initialization
    User -- "1. Provides Code/Repo URL" --> UI_Input
    UI_Input -- "2a. Request Repo Import" --> API_Import
    API_Import -- "3a. Fetch & Flatten Files" --> Ext_GitHub
    Ext_GitHub -. "4a. Return Code Base" .-> API_Import
    API_Import -. "5a. Load into FileTree" .-> UI_Editor

    %% Step 2: User Action
    User -- "1b. Submits Prompt/Analysis Req." --> UI_Chat

    %% Step 3: Analysis workflow
    UI_Chat -- "2b. Send Context & Prompt" --> API_Chat
    API_Chat -- "3b. Process & Initialize Tools" --> Tool_Handler
    Tool_Handler -- "4b. Request LLM Execution" --> Ext_LLM

    %% Step 4: Iterative Tool Execution Loop
    Ext_LLM -- "5. Trigger Analysis / Fix Tool" --> Tool_Handler
    Tool_Handler -. "6. Feed Tool Results" .-> Ext_LLM

    %% Step 5: Final Output
    Ext_LLM -. "7. Final Response Stream" .-> API_Chat
    API_Chat -. "8. Stream AI Message" .-> UI_Chat
    API_Chat -. "9. Display Issues Data" .-> UI_Report
    Tool_Handler -. "10. Update Code in State" .-> UI_Editor
```

## Fig. 3 System Architecture

```mermaid
flowchart LR
    %% Define Blocks based on specifications
    Input["Code Editor / Input Module<br/>(Reads User Code / Multi-Language Support)"]
    Context["Parser + Context Builder<br/>(AST + Semantic Graph Extraction)"]
    Analysis["LLM Analysis Engine<br/>(GPT-based Context Understanding & Embedding)"]
    Detection["Bug Detection Module<br/>(Severity Ranking + Type Classification)"]
    Repair["Repair Generation Module<br/>(Patch Candidates & Suggestions)"]
    Validation["Validation Layer<br/>(Compile + Test Execution)"]
    Dashboard["Result Dashboard<br/>(Bugs + Suggested Fixes & Explanations)"]

    %% Vertical Pipeline connections
    Input --> Context
    Context --> Analysis
    Analysis --> Detection
    Detection --> Repair
    Repair --> Validation
    Validation --> Dashboard

    %% Styling to resemble rectangular blocks
    style Input fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Context fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Analysis fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Detection fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Repair fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Validation fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
    style Dashboard fill:#ffffff,stroke:#333,stroke-width:2px,color:#000
```
*FIGURE 3. Architecture of the Proposed LLM-Based Bug Detection and Repair System*

## MATHEMATICAL MODELING

We represent a source code project as a directed graph **G = (V, E)**, where each node **v ∈ V** corresponds to a code entity (variable declarations, function definitions, class members, import statements) and each edge **e ∈ E** represents a semantic relation between entities (function calls, data-flow dependencies, inheritance hierarchies, control-flow transitions). This graph is constructed by the **Parser + Context Builder** module through AST extraction and semantic analysis of the input codebase.

For each node **v**, the LLM Analysis Engine produces a contextual embedding vector **e_v ∈ ℝ^d** by encoding the surrounding code context through the transformer-based language model. The embedding captures lexical, syntactic, and semantic properties of the code entity.

### Bug Detection Probability

The probability that a code entity **v** contains a bug **b** is modeled as:

**P(b | v) = σ ( Σ_{u ∈ N(v)} w_uv · e_u + β_v )**  — *(Eq. 1)*

where:
- **σ(·)** is the sigmoid activation function
- **N(v)** denotes the set of neighboring nodes of **v** in the code graph **G**
- **e_u ∈ ℝ^d** is the LLM-generated contextual embedding of the neighbor node **u**
- **w_uv** are the learned attention weights from the graph attention mechanism, reflecting the influence of related code entities on the bug likelihood of **v**
- **β_v** is a bias term encoding the intrinsic vulnerability prior for node **v** (e.g., higher for nodes involving user input, pointer arithmetic, or dynamic typing)

In FixItAI, the five analysis categories (bug, security, performance, style, type-safety) are each modeled as separate classification heads sharing the same base embedding, yielding a multi-label detection vector:

**B(v) = [P(b_bug | v),  P(b_sec | v),  P(b_perf | v),  P(b_style | v),  P(b_type | v)]**

Each detected issue is further assigned a severity score **s ∈ {critical, high, medium, low}** using the severity classification function:

**S(v) = arg max_s  softmax(W_s · e_v + β_s)**

### Repair Optimization

Once a bug **b** is detected at entity **v** within code context **C**, the Repair Generation Module seeks an optimal patch **p\*** that maximizes the conditional log-likelihood of a correct fix while minimizing unnecessary code modifications. This is formulated as the following constrained optimization:

**p\* = arg max_p  [ log P(p | C, b, K) − λ · d(p, C) ]**  — *(Eq. 2)*

where:
- **P(p | C, b, K)** is the probability of generating patch **p** given the original code context **C**, the identified bug **b**, and the model's learned knowledge **K** (pre-trained parameters of the LLM)
- **d(p, C)** is the edit distance metric measuring the minimal number of token-level insertions, deletions, and substitutions required to transform **C** into the patched code **p**
- **λ ≥ 0** is a regularization coefficient that penalizes excessive modifications, encouraging minimal and targeted patches over large-scale rewrites

The Validation Layer then evaluates the generated patch **p\*** by computing a verification score:

**V(p\*) = α · Syntax(p\*) + (1 − α) · Semantic(p\*, C)**

where **Syntax(p\*)** checks structural correctness (balanced delimiters, valid grammar) and **Semantic(p\*, C)** verifies that the patch preserves the original program intent while resolving the identified defect. In FixItAI, this is implemented through the `verifyFix` tool which validates balanced braces, parentheses, and brackets as a proxy for syntactic correctness.

