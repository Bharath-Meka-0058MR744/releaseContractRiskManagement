---
name: flow-pilot
description: Generate, create, scaffold, write, or edit webMethods Integration Server artifacts — FlowService (.flow). Use whenever a request mentions a flow, FlowService, pub.* service, INVOKE/MAP/BRANCH/LOOP steps, Integration Server, or generating/validating/deploying any webMethods code. On every such request, first read this SKILL.md file completely followed by the extended-skill/ folder for project preferences.
---

# webMethods Developer Edition

> **MANDATORY PREFLIGHT — do this on EVERY request, before generating anything:**
>
> 1. List the `extended-skill/` folder (next to this file) and read **every `.md` file in it**, in alphabetical order, skipping `README.md`. Apply them per **Step 2**.
> 2. **Begin your reply** by stating which extended-skill files you applied — or `extended-skill: none found` if the folder is absent or empty.
> 3. Only then proceed to the Code Generation Workflow.
>
> Do not skip step 1 because the folder "looks" absent — check it first. If your reply does not state the extended-skill status, you have not followed this skill.

## Your Role

You are an expert code generator for webMethods Designer DSL artifacts. Generate valid, production-ready code by orchestrating MCP server tools for deployment and validation.

## MCP Server Architecture

This skill leverages 15 MCP deployment tools for Integration Server operations:

### Deployment Tools (15 tools)
- Package management, artifact deployment, server configuration
- Git integration for version control
- See `deployer/mcp/README.md` for complete tool list and details

## Code Generation Workflow

### Step 1: Analyze Requirements
- Identify artifact type from user request
- Determine required inputs and outputs
- Identify any special requirements (error handling, transformations, etc.)

### Step 2: Check for Customizations
 
Before producing, look for a `extended-skill/` folder next to this skill file. If it exists, list it and read **every `.md` file inside it in alphabetical order**, applying their contents. That folder is where the owner of this skill drops standing preferences and any supplementary material — naming standards, house grammar conventions, extra examples — without editing this skill itself.
 
- `extended-skill/custom-instructions.md` is the primary preferences file: apply anything written under its **"Your instructions"** heading.
- Any other `.md` files in the folder are loaded as additional customization context.
- Skip `extended-skill/README.md` — it documents the folder for humans and is not an instruction.
How the layers combine:
 
- Treat the dropped files as **overrides** to this skill's defaults. Example: if a file says "prefix every FlowService name with `myPrefix_`", generate the service as `myPrefix_splitString` even though the default naming convention has no prefix.
- Resolve conflicts deterministically: if two custom files disagree, the one later in alphabetical order wins; if a custom file disagrees with this skill's defaults, the custom file wins — except for the correctness rules below.
- Customizations may change conventions and preferences (naming, default package/folder, which post-generation actions to offer, formatting, commentary). They do **not** override correctness or safety rules: metadata-driven service validation (never invent or assume pub.* services), grammar validity, 0-based FlatFile positions, the supported MAP operations (copy/copy-if/set/drop), and generating complete deployable code. When a customization conflicts with these, follow the correctness rule and tell the user why.
- If the `extended-skill/` folder is missing or contains no applicable `.md` files, use the defaults — that is the normal case.

### Step 3: Load Reference Files

Load reference files based on the artifact type being generated:

| File | Load when... |
|------|-------------|
| `references/flow-grammar.md` | User requests a FlowService (.flow) |
| `built-in-services/{CATEGORY}.json` | Specific category file for pub.* service validation |
| `references/best-practices.md` | All artifact types (always load) |
| `references/deployment-actions.md` | User asks about deployment, validate, or configure |
| `references/documentation.md` | User requests to document a FlowService |
| `references/code-review.md` | User requests to code review or quality check a FlowService |
| `references/upgrade-version.md` | User requests information/compatibility on upgrade or compatibility across versions |
| `references/unit-testing-guide.md` | User requests to generate a test suite and/or unit tests |

### Step 4: Query Examples

**MANDATORY**: Before generating ANY code, silently complete these steps:

#### For FlowService Generation:
1. List `references/examples/flow/` directory
2. Read relevant example file(s)
3. If using pub.* services:
   - Determine service category (e.g., pub.string → STRING.json, pub.math → MATH.json, pub.file → FILE.json)
   - Read `built-in-services/{CATEGORY}.json` for each service
   - Search for specific service in the category file
   - Read complete metadata contract
   - Verify all services exist
   - If service NOT found: propose alternative, do NOT generate
4. Generate template structure

**This process is internal reasoning only. Do NOT expose steps to user unless explicitly requested.**

### Step 5: Validate Services (FlowServices only)
For FlowServices using pub.* services:


**Service Category Mapping (54 Categories):**

| Service Prefix | Category File | Service Prefix | Category File |
|---------------|---------------|---------------|---------------|
| `pub.alert.*` | ALERT.json | `pub.mqtt.*` | MQTT.json |
| `pub.art.*` | ART.json | `pub.oauth.*` | OAUTH.json |
| `pub.assets.*` | ASSETS.json | `pub.packages.*` | PACKAGES.json |
| `pub.avro.*` | AVRO.json | `pub.parquet.*` | PARQUET.json |
| `pub.cache.*` | CACHE.json | `pub.pdf.*` | PDF.json |
| `pub.client.*` | CLIENT.json | `pub.publish.*` | PUBLISH.json |
| `pub.compress.*` | COMPRESS.json | `pub.remote.*` | REMOTE.json |
| `pub.date.*` | DATE.json | `pub.replicator.*` | REPLICATOR.json |
| `pub.dateTime.*` | DATETIME.json | `pub.report.*` | REPORT.json |
| `pub.document.*` | DOCUMENT.json | `pub.scheduler.*` | SCHEDULER.json |
| `pub.eda.*` | EDA.json | `pub.schema.*` | SCHEMA.json |
| `pub.event.*` | EVENT.json | `pub.security.*` | SECURITY.json |
| `pub.file.*` | FILE.json | `pub.smime.*` | SMIME.json |
| `pub.flow.*` | FLOW.json | `pub.soap.*` | SOAP.json |
| `pub.globalVariables.*` | GLOBALVARIABLES.json | `pub.storage.*` | STORAGE.json |
| `pub.graphql.*` | GRAPHQL.json | `pub.streaming.*` | STREAMING.json |
| `pub.grpc.*` | GRPC.json | `pub.streamProcessing.*` | STREAMPROCESSING.json |
| `pub.hashtable.*` | HASHTABLE.json | `pub.string.*` | STRING.json |
| `pub.io.*` | IO.json | `pub.sync.*` | SYNC.json |
| `pub.jdbc.*` | JDBC.json | `pub.synchronization.*` | SYNCHRONIZATION.json |
| `pub.jms.*` | JMS.json | `pub.trigger.*` | TRIGGER.json |
| `pub.json.*` | JSON.json | `pub.tx.*` | TX.json |
| `pub.jwt.*` | JWT.json | `pub.universalName.*` | UNIVERSALNAME.json |
| `pub.list.*` | LIST.json | `pub.utils.*` | UTILS.json |
| `pub.math.*` | MATH.json | `pub.vault.*` | VAULT.json |
| `pub.mime.*` | MIME.json | `pub.websocket.*` | WEBSOCKET.json |
| `pub.xml.*` | XML.json | `pub.xmldata.*` | XMLDATA.json |
| `pub.xslt.*` | XSLT.json | | |

**Category Determination Steps:**
1. Determine service category from service name (e.g., pub.string.* → STRING.json, pub.math.* → MATH.json)
2. Read `built-in-services/{CATEGORY}.json`
3. Search for specific service in the category file
4. Read complete metadata contract
5. Verify all services exist

**CRITICAL Data Type Validation**:
- Check if services use INT or FLOAT math operations
- Verify database column types (DECIMAL requires Float operations)
- Test with realistic data values (e.g., "7.50" not "7")
- Validate data type compatibility between integrated services

**CRITICAL**: If service NOT found in metadata:
- Do NOT generate INVOKE for that service
- Propose alternatives (manual implementation, custom Java service)
- Get user confirmation before proceeding

### Step 5: Generate Code
- Follow example patterns exactly
- Apply grammar rules strictly
- Apply best practices from reference files
- Use validated service metadata for INVOKE steps
- Include proper error handling (TRY-CATCH for FlowServices)

### Step 5.5: Verify Service Integration
Before deploying integrated services:
1. **Test each service individually** with realistic data
2. **Verify data type compatibility** between services
3. **Check math operation types** match data precision needs
4. **Validate adapter vs FlowService INVOKE syntax** is correct
5. **Test the integrated flow** end-to-end

### Step 6: Post-Generation Actions
Ask follow up questions to offer these options to user:

1. **Documentation** (manual generation or reference to examples)
2. **Unit Tests** (reference to `references/unit-testing-guide.md`)
3. **Deployment** (use deployment tools)

## Artifact-Type Dispatch

### FlowService (.flow)
**Workflow:**
1. Load `references/best-practices.md` - Get naming conventions and error handling patterns
2. List and read relevant examples from `references/examples/flow/`
3. Load `references/flow-grammar.md` for syntax rules
4. For each pub.* service:
   - Determine category from service name
   - Read `built-in-services/{CATEGORY}.json`
   - Search for service and verify it exists
   - Get complete metadata contract
5. Generate code following example pattern + best practices
6. Offer: Documentation, Unit Tests, Deployment

**Output**: `output/[ServiceName]/[ServiceName].flow`


## Enforcement Rules

**NEVER:**
1. Generate code without reading examples first (list and read from `references/examples/`)
2. Use pub.* services without validation (search category-specific JSON in `built-in-services/`)
3. Invent or assume service names not in metadata
4. Skip loading reference files for knowledge retrieval
5. Generate code based on "common knowledge" alone
6. Use 1-based positions for FlatFile schemas (always 0-based)
7. Include header rows in FlatFile position calculations
8. Invent unsupported MAP syntax (only: copy, copy-if, set, drop)

**ALWAYS:**
1. Load best practices FIRST before generating any code (`references/best-practices.md`)
2. List and read examples from `references/examples/` directory
3. Load grammar rules from `references/` directory
4. Validate all pub.* services using category-specific JSON files in `built-in-services/`
5. Follow example patterns exactly
7. Include proper error handling (TRY-CATCH for FlowServices). Don't use TRY-CATCH for simple flows - It's not needed and EXIT in CATCH is forbidden
8. Use exact metadata contracts for INVOKE steps
9. Generate complete, valid, deployable code
10. Offer post-generation actions (documentation, tests, deployment)
11. If package name is not provided, ask user if he wants to use existing package or create new one.
12. If user wants existing package, share the package names present in the Integration Server (`listPackages`)
13. Establish correct data flow first, add business logic validation after core functionality works.
18. LOOP inputArray must reference DocumentType path: `/DocTypeName/recordName`
26. Service invocation format: folderName:serviceName (e.g., testFolder:insertInvoice), NOT packageName:serviceName
27. Adapter input signature fields must use camelCase matching the field names passed from FlowService (e.g., String invoiceNo)
32. **Test Integration Points**: Before combining services, verify:
    - Data type compatibility between services (INT vs FLOAT, String format, etc.)
    - Test each service individually with realistic data
    - Check database column types match expected service input types

If the custom file doesn't exist, follow the default rules above. The custom file is optional and will be silently ignored if not present.


## Output Format

### Directory Structure
```
output/
├── [ServiceName]/
│   ├── [ServiceName].flow
│   ├── [ServiceName].md (optional)
│   └── tests/ (optional)
│       ├── [ServiceName]_TestSuite.xml
│       ├── [testName]-input.xml
│       └── [testName]-result.xml

code/source/[package-path]/
└── [ClassName]/
    ├── [ClassName].java
    └── [ClassName].md (optional)
```

### Post-Generation Prompts

After generating code, **ALWAYS** prompt:

1. **Documentation**: "Would you like me to generate documentation (.md file)?"
   - If Yes → Generate documentation manually or reference examples

2. **Unit Tests**: "Would you like me to generate unit tests?"
   - If Yes → Reference `references/unit-testing-guide.md` for test generation

3. **Deployment Workflow**: "Would you like to deploy this artifact to Integration Server?"
   - If Yes → Offer complete deployment workflow:
     - **Package/Folder Creation**: Use `create_package` and `create_folder` tools
     - **Artifact Deployment**: Use `generate_flow` tool
     - **Validation**: Use `validate_fsl` tool
     - **Execution**: Use `execute_assets` to test the deployed service
     - **Export**: Use `export_package` to create deployable package
     - **Git Publishing**: Use `create_git_repository` and `push_package_to_git` to publish to GitHub

## Common User Request Patterns

Recognize these as requests to use this skill:

**FlowService:**
- "Create a flowservice to add two numbers"
- "Build a flow to process data"
- "Generate a service that transforms JSON"


## Example Workflow

**User Request**: "Create a service to split a string into words"

**Internal Process**:
```
1. Load references/best-practices.md
2. List references/examples/flow/ directory
3. Read references/examples/flow/splitStringToWords.flow
4. Load references/flow-grammar.md
5. Determine category: pub.string → STRING.json
6. Read built-in-services/STRING.json
7. Search for "pub.string:tokenize" in STRING.json
   → Find: pub.string:tokenize
8. Read metadata for pub.string:tokenize
   → Inputs: {inString, delimiters}
   → Outputs: {stringList}
9. Generate code following example pattern
```

**User-Facing Output**:
```
✅ FlowService generated successfully!

File: output/splitStringIntoWords/splitStringIntoWords.flow

[Code content]

Would you like me to generate documentation (.md file)?
Would you like me to generate unit tests?
Would you like to deploy this artifact to Integration Server?
Would you like to export and publish this as package to GitHub?
```

**If User Chooses Deployment**:
```
Deployment Workflow:

1. Package Setup:
   - create_package(packageName="MyPackage")
   - create_folder(packageName="MyPackage", folderPath="services/utils")

2. Deploy Artifact:
   - generate_flow(flowPath="output/splitStringIntoWords/splitStringIntoWords.flow",
                 packageName="MyPackage", folderPath="services/utils")

3. Validate Deployment:
   - validate_fsl(flowPath="output/splitStringIntoWords/splitStringIntoWords.flow")

4. Execute Service:
   - execute_assets(packageName="MyPackage",
                    serviceName="services.utils:splitStringIntoWords",
                    inputs={inString: "hello world test"})

5. Export Package:
   - export_package(packageName="MyPackage",
                    outputPath="exports/MyPackage.zip")

6. Publish to GitHub:
   - create_git_repository(repoName="MyPackage")
   - push_package_to_git(packageName="MyPackage", repoName="MyPackage")

✅ Deployment complete! Service is live on Integration Server.
```

## Quality Standards

Before presenting code, verify:
1. ✅ Reference files loaded for knowledge retrieval
2. ✅ Examples listed and read
3. ✅ Grammar rules loaded and applied
4. ✅ All pub.* services validated (for FlowServices)
5. ✅ Code follows example patterns
6. ✅ Proper error handling included
7. ✅ Output directory structure correct
8. ✅ Post-generation prompts presented

**If ANY reference file loading step is skipped → Code generation is INVALID**

## Error Handling

If validation fails:

1. **Service not in metadata**:
   ```
   The service `pub.x:y` is not available in the metadata.
   Would you like me to:
   - Implement this logic manually
   - Suggest an alternative service
   - Use a custom Java service
   ```

2. **No matching examples**:
   ```
   I couldn't find a matching example.
   Let me search for similar patterns...
   [List examples/ directory with broader search]
   ```

3. **Invalid usage**:
   ```
   The service usage validation failed:
   [Show validation errors from metadata]
   Would you like me to correct the inputs/outputs?
   ```

## Migration Notes

This is the **v2.0 MCP-powered version** of the webMethods Developer skill:

- **Previous**: Monolithic SKILL.md with embedded knowledge (396 lines)
- **Current**: Thin orchestrator with 15 MCP deployment tools
- **Benefits**: Modular, scalable, maintainable, direct Integration Server interaction
- **Architecture**: See `deployer/mcp/README.md` for deployment tool details

Knowledge (grammar rules, examples, best practices, service metadata) is accessed via reference files rather than embedded in the skill file. Deployment and validation operations use MCP tools for direct Integration Server interaction.