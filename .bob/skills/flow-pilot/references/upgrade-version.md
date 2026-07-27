# flow-pilot Skill — Inventory & Reference

**Purpose**: Complete inventory of all skill assets, built-in services, MCP tools, VS Code commands, and FSL constructs shipped with the flow-pilot skill  
**Use Case**: Quick lookup, integration planning, and understanding what is in scope

---

## Skill Overview

| Property | Value |
|----------|-------|
| Skill name | `flow-pilot` |
| Artifact scope | FlowService (`.flow`) only |
| MCP Server version | 2.4.0 |
| Node.js MCP SDK | 1.0.0 |
| Extension version | 0.0.1-preview |

---

## Skill File Structure

```
.bob/skills/flow-pilot/               ← installed location (copied from resources/skills/flow-pilot/)
├── SKILL.md                          # Orchestrator — loaded by AI IDE on activation
├── README.md                         # Human-readable overview
├── built-in-services/                # pub.* service metadata (54 JSON files)
│   └── {CATEGORY}.json
├── references/
│   ├── flow-grammar.md               # Complete FSL grammar
│   ├── best-practices.md             # Coding standards and naming conventions
│   ├── deployment-actions.md         # MCP deployment workflow guide
│   ├── flow-service-invoke.md        # INVOKE call-by-reference semantics
│   ├── unit-testing-guide.md         # XML test suite generation guide
│   └── examples/
│       ├── flow/                     # 23 real-world .flow examples
│       └── tests/                    # 8 unit test XML examples
├── extended-skill/
│   ├── README.md                     # Instructions for customizing the skill
│   └── custom-instructions.md        # Project-level overrides (optional, edit freely)
└── deployer/
    ├── README.md
    ├── interactive-deploy.sh
    └── mcp/
        ├── README.md                 # Full MCP tool reference
        ├── mcp.json.template         # Copy to .bob/mcp.json and fill credentials
        ├── package.json
        └── lib/
            ├── mcp-fsl-server.js     # MCP server entry point
            └── deployer-tools.js     # Tool implementations
```

---

## AI-Generated Artifacts

| Artifact | Extension | When generated |
|----------|-----------|----------------|
| FlowService | `.flow` | Always — core output |
| Service documentation | `.md` | Optional — prompted after generation |
| Unit Test Suite | `_TestSuite.xml` | Optional — prompted after generation |
| Test input files | `-input.xml` | Optional — part of unit test generation |
| Test result files | `-result.xml` | Optional — part of unit test generation |

**Output directory**: `output/[ServiceName]/` (created automatically)

---

## Flow Service Language (FSL) Constructs

### Step Types

| Construct | Purpose |
|-----------|---------|
| `INVOKE` | Call a `pub.*` built-in service or a custom service |
| `MAP` | Assign, copy, drop, or transform pipeline variables |
| `LOOP` | Iterate over a Document List |
| `BRANCH` | Conditional (IF-style) or multi-way (switch-style) branching |
| `TRY` / `CATCH` | Error handling block |
| `EXIT` | Exit a flow, loop, or branch; optionally signal `$failure` |
| `SEQUENCE` | Named group of steps; can be individually disabled |
| `REPEAT` | Repeat by count, `WHILE` condition, or `UNTIL` condition |

### MAP Operations

| Operation | Syntax | Purpose |
|-----------|--------|---------|
| `copy` | `copy source -> target` | Copy a pipeline variable to a new name |
| `copy-if` | `copy-if source -> target` | Copy only if source is non-null |
| `set` | `set target = "value"` | Assign a literal string value |
| `drop` | `drop varName` | Remove a variable from the pipeline |

> Only these four MAP operations are valid. No other syntax is supported.

### Supported Data Types

`String` · `Integer` · `Float` · `Boolean` · `Object` · `Document` · `String List` · `Integer List` · `Float List` · `Boolean List` · `Document List` · `Object List` · `String Table`

---

## Built-in Service Categories (54)

All `pub.*` services used in INVOKE steps are validated against JSON metadata in `built-in-services/` before any code is generated. If a service is not found, the skill will not generate the INVOKE — it proposes an alternative instead.

| Category File | Service Prefix | Category File | Service Prefix |
|--------------|----------------|--------------|----------------|
| `ALERT.json` | `pub.alert.*` | `MQTT.json` | `pub.mqtt.*` |
| `ART.json` | `pub.art.*` | `OAUTH.json` | `pub.oauth.*` |
| `ASSETS.json` | `pub.assets.*` | `PACKAGES.json` | `pub.packages.*` |
| `AVRO.json` | `pub.avro.*` | `PARQUET.json` | `pub.parquet.*` |
| `CACHE.json` | `pub.cache.*` | `PDF.json` | `pub.pdf.*` |
| `CLIENT.json` | `pub.client.*` | `PUBLISH.json` | `pub.publish.*` |
| `COMPRESS.json` | `pub.compress.*` | `REMOTE.json` | `pub.remote.*` |
| `DATE.json` | `pub.date.*` | `REPLICATOR.json` | `pub.replicator.*` |
| `DATETIME.json` | `pub.dateTime.*` | `REPORT.json` | `pub.report.*` |
| `DOCUMENT.json` | `pub.document.*` | `SCHEDULER.json` | `pub.scheduler.*` |
| `EDA.json` | `pub.eda.*` | `SCHEMA.json` | `pub.schema.*` |
| `EVENT.json` | `pub.event.*` | `SECURITY.json` | `pub.security.*` |
| `FILE.json` | `pub.file.*` | `SMIME.json` | `pub.smime.*` |
| `FLOW.json` | `pub.flow.*` | `SOAP.json` | `pub.soap.*` |
| `GLOBALVARIABLES.json` | `pub.globalVariables.*` | `STORAGE.json` | `pub.storage.*` |
| `GRAPHQL.json` | `pub.graphql.*` | `STREAMING.json` | `pub.streaming.*` |
| `GRPC.json` | `pub.grpc.*` | `STREAMPROCESSING.json` | `pub.streamProcessing.*` |
| `HASHTABLE.json` | `pub.hashtable.*` | `STRING.json` | `pub.string.*` |
| `IO.json` | `pub.io.*` | `SYNC.json` | `pub.sync.*` |
| `JDBC.json` | `pub.jdbc.*` | `SYNCHRONIZATION.json` | `pub.synchronization.*` |
| `JMS.json` | `pub.jms.*` | `TRIGGER.json` | `pub.trigger.*` |
| `JSON.json` | `pub.json.*` | `TX.json` | `pub.tx.*` |
| `JWT.json` | `pub.jwt.*` | `UNIVERSALNAME.json` | `pub.universalName.*` |
| `LIST.json` | `pub.list.*` | `UTILS.json` | `pub.utils.*` |
| `MATH.json` | `pub.math.*` | `VAULT.json` | `pub.vault.*` |
| `MIME.json` | `pub.mime.*` | `WEBSOCKET.json` | `pub.websocket.*` |
| `XML.json` | `pub.xml.*` | `XMLDATA.json` | `pub.xmldata.*` |
| `XSLT.json` | `pub.xslt.*` | | |

---

## Reference Files

| File | Loaded when... | Contents |
|------|---------------|----------|
| `references/flow-grammar.md` | Generating any FlowService | Service declaration syntax, data types, constraints, all step types, expression syntax |
| `references/best-practices.md` | All generation requests | Naming conventions, error handling patterns, security, performance tips |
| `references/deployment-actions.md` | Deployment / validate / configure requests | MCP tool orchestration, deployment workflow |
| `references/flow-service-invoke.md` | Any INVOKE step usage | Call-by-reference semantics, loop + accumulator pattern, mutation gotchas |
| `references/unit-testing-guide.md` | Unit test generation | TestSuite XML structure, input/result file format, IDataXMLCoder encoding |
| `references/documentation.md` | Documentation generation | Mermaid.js diagram guidelines, doc structure template |
| `references/code-review.md` | Code review / quality check requests | ISCCR rules: FQ, NS, MS checks with severities and recommendations |
| `references/upgrade-version.md` | Upgrade / version compatibility requests | Skill inventory, version-specific deprecated/removed/changed services |

---

## FlowService Examples (`references/examples/flow/`)

| File | Demonstrates |
|------|-------------|
| `SendEmailToRecipients.flow` | SMTP email dispatch (`pub.client:smtp`) |
| `branchAsIf.flow` | `BRANCH` as a two-way conditional |
| `branchAsSwitch.flow` | `BRANCH` with multiple labeled cases |
| `breakService.flow` | `EXIT` to break out of a `LOOP` |
| `calculateWithMath.flow` | Integer and float arithmetic (`pub.math.*`) |
| `continueService.flow` | Skip current loop iteration with `EXIT` |
| `doUntilService.flow` | `REPEAT` with `UNTIL` condition |
| `existService.flow` | Check for variable existence with `EXIT` |
| `fetchAndInsertCharacters.flow` | REST fetch + JDBC insert (end-to-end integration) |
| `getCharacter.flow` | Single HTTP GET with JSON parse |
| `httpGetAndParseJson.flow` | HTTP GET + `pub.json:jsonStringToDocument` |
| `http_rest_get_call.flow` | Minimal HTTP GET template |
| `ifThenService.flow` | `BRANCH` for simple IF-THEN logic |
| `in.flow` | Input-only service skeleton |
| `loopService.flow` | `LOOP` over a Document List |
| `out.flow` | Output-only service skeleton |
| `readCSV.flow` | Read CSV with `pub.file:getTextFileAsList` |
| `repeatService.flow` | `REPEAT` loop with a counter |
| `splitStringToWords.flow` | `pub.string:tokenize` to split a string |
| `switchCaseService.flow` | `BRANCH` as a multi-case switch |
| `tryCatchService.flow` | `TRY` / `CATCH` error handling pattern |
| `whileService.flow` | `REPEAT` with `WHILE` condition |

---

## Unit Test Examples (`references/examples/tests/`)

| File | Description |
|------|-------------|
| `addTwoNumbers_TestSuite.xml` | Test suite for the addTwoNumbers FlowService |
| `getUsersAdapter_TestSuite.xml` | Test suite for a JDBC-backed user query |
| `success_test1-input.xml` | IDataXMLCoder input for a success test |
| `success_test1-result.xml` | IDataXMLCoder expected result for a success test |
| `error_test1-input.xml` | IDataXMLCoder input for an error/failure test |
| `error_test1-result.xml` | IDataXMLCoder expected result for an error test |
| `active_users-input.xml` | Input for an active users query test |
| `active_users-result.xml` | Expected result for an active users query test |

---

## MCP Server Tools (15)

The MCP server (`deployer/mcp/lib/mcp-fsl-server.js`) connects the AI IDE directly to Integration Server via REST. Configured via `.bob/mcp.json` at the workspace root.

### Server Management

| Tool | Description |
|------|-------------|
| `testConnection` | Test IS connectivity and verify credentials |

### Package & Folder Management

| Tool | Description |
|------|-------------|
| `create_package` | Create a new package on Integration Server |
| `activate_package` | Activate a package on Integration Server |
| `create_folder` | Create a folder (namespace) inside a package |
| `listPackages` | List all custom packages on Integration Server |
| `getPackageServices` | List all services in a specific package |

### FlowService Tools

| Tool | Description |
|------|-------------|
| `validate_fsl` | Validate FSL syntax without deploying |
| `generate_flow` | Deploy a FlowService from FSL code to Integration Server |
| `generate_fsl_from_service` | Extract FSL from an existing deployed FlowService |
| `bulk_generate_flows` | Deploy all `.flow` files in a directory |
| `execute_assets` | Execute a deployed service and return results |

### Git Integration

| Tool | Description |
|------|-------------|
| `export_package` | Export an IS package as a ZIP archive |
| `create_git_repository` | Create a repository on GitHub, GitLab, or Bitbucket |
| `push_package_to_git` | Export, extract, commit, and push a package to Git |
| `extract_package_zip` | Extract a package ZIP to a local directory |

### MCP Server Configuration (`mcp.json`)

> **Security note**: `Configure MCP Server` writes credentials in plain-text into `.bob/mcp.json` because the Node.js MCP server reads them as environment variables. This file is excluded from the VSIX package. Add `.bob/mcp.json` to your project's `.gitignore` to avoid committing credentials. For VS Code commands (Deploy, Execute, etc.) the password is stored via VS Code Secret Storage API and never written to disk.

**Integration Server**

| Variable | Default | Required |
|----------|---------|----------|
| `IS_BASE_URL` | `http://localhost:5555` | Yes |
| `IS_USERNAME` | `Administrator` | Yes |
| `IS_PASSWORD` | `manage` | Yes |
| `IS_API_PATH` | `/rad/wm.dsl.api:fslRAD` | No |

**Git**

| Variable | Default | Required |
|----------|---------|----------|
| `GIT_USERNAME` | — | For Git tools |
| `GIT_TOKEN` | — | For Git tools |
| `GIT_PROVIDER` | `github` | For Git tools (`github` / `gitlab` / `bitbucket`) |
| `GIT_EMAIL` | auto-generated | No |

---

## VS Code Commands

All commands appear in the Command Palette under the **Flow Pilot** category.

| Command Title | Description |
|---------------|-------------|
| `Show Skill Information` | Display skill version, status, and installed AI IDEs |
| `Open Skill Documentation` | Open the skill README in the editor |
| `List Example Files` | Browse all bundled FlowService examples |
| `Open Example File` | Open a specific example from the bundle |
| `Register or Refresh Skills for AI IDEs` | Install or refresh the skill for all detected AI IDEs |
| `Install Skills for All AI IDEs` | Force-install across all supported AI tools |
| `Configure Integration Server` | Set IS URL, username, and password (stored via OS keychain) |
| `Configure MCP Server` | Write `.bob/mcp.json` with IS and Git credentials |
| `Configure Git Credentials` | Store Git provider, username, and access token |
| `Create Package and Folder` | Create an IS package and folder namespace interactively |
| `Deploy FlowService` | Deploy a `.flow` file to Integration Server |
| `Validate FlowService` | Validate FSL syntax of a `.flow` file |
| `Execute Assets` | Execute a deployed service and return results |
| `Push Package to Git` | Export a package and push to GitHub / GitLab / Bitbucket |
| `Check Integration Server Connectivity` | Verify IS reachability with stored credentials |

### Context Menu (`.flow` files)

Right-click any `.flow` file in the Explorer or Editor to access:
- **Validate FlowService**
- **Deploy FlowService**
- **Execute Assets**

---

## Multi-IDE Skill Installation

The extension automatically detects installed AI tools and installs the skill.

| AI Tool | Install Path (global) | Install Path (project) |
|---------|-----------------------|------------------------|
| IBM Bob | `~/.bob/skills/flow-pilot/` | `.bob/skills/flow-pilot/` |
| Claude Code | `~/.claude/skills/flow-pilot/` | `.claude/skills/flow-pilot/` |
| GitHub Copilot | VS Code workspace integration | `.github/` |
| Cursor | Global Cursor rules | Workspace Cursor rules |
| OpenAI Codex CLI | Codex global skill path | Codex project skill path |
| OpenCode | OpenCode global skill path | OpenCode project skill path |

Installation scope: **global**, **project**, **both**, or **ask** (configurable per tool).

---

## Customization

### `extended-skill/custom-instructions.md`

The primary customization file. Anything under the **"Your instructions"** heading is applied as an override to skill defaults. Examples of what you can customize:

- Service naming prefix / suffix
- Default IS package and folder path
- Whether to always prompt for docs and tests
- Preferred error handling style
- Additional grammar conventions

### Rules for customization files

- Files are loaded in alphabetical order
- `extended-skill/README.md` is skipped (human documentation only)
- Custom files override conventions — they do **not** override:
  - FSL grammar validity
  - `pub.*` service metadata validation (never invent service names)
  - Valid MAP operations (`copy`, `copy-if`, `set`, `drop`)
  - 0-based FlatFile positions (if ever relevant)

---

**Last updated**: 2026-07-14  
**MCP Server**: 2.4.0 · **Extension**: 0.0.1-preview
