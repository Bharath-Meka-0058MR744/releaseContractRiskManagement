# flow-pilot Skill

An AI IDE skill for generating valid webMethods FlowService code from natural language descriptions, with optional deployment directly to Integration Server via MCP tools.

## What This Skill Does

This skill teaches Bob how to generate production-ready code for:
- **FlowService** (`.flow` files) — Integration services with full business logic, error handling, and pub.* service validation

## How to Use

### Activate the Skill

In your AI IDE (Advanced mode), simply describe what you want:

```
"Generate a FlowService to add two numbers"
```

Bob will automatically activate this skill and generate the appropriate FSL code.

### Example Requests

- "Create a service that adds two numbers"
- "Generate a service that fetches data from https://api.example.com/users"
- "Build a service that loops through an array and processes each item"
- "Create a service with error handling that calls an external API"
- "Write a flow that reads a CSV file and inserts records into a database"

## Skill Structure

```
resources/skills/flow-pilot/
├── SKILL.md                          # Main skill instructions (orchestrator)
├── README.md                         # This file
├── LICENSE/                          # License and copyright information
│   ├── HTML/                         # License agreements in HTML format (multiple languages)
│   └── Softcopy/                     # License agreements in plain-text format (multiple languages)
├── built-in-services/                # pub.* service metadata (54 JSON files)
│   ├── STRING.json
│   ├── MATH.json
│   ├── CLIENT.json
│   └── ... (one file per service category)
├── references/
│   ├── flow-grammar.md               # Complete FSL grammar rules
│   ├── best-practices.md             # Coding standards and patterns
│   ├── deployment-actions.md         # Deployment workflow guide
│   ├── flow-service-invoke.md        # INVOKE step reference
│   ├── unit-testing-guide.md         # Unit test generation guide
│   └── examples/
│       ├── flow/                     # Real-world FlowService examples (*.flow)
│       └── tests/                    # Unit test examples
├── extended-skill/                   # Optional project-level customizations
│   ├── README.md                     # How to use the extended-skill folder
│   └── custom-instructions.md        # Project-specific preferences (optional)
└── deployer/
    ├── README.md                     # Deployer usage guide
    ├── interactive-deploy.sh         # Shell-based deployment helper
    └── mcp/                          # MCP server for IS deployment (15 tools)
        ├── README.md                 # MCP tool reference
        └── ...
```

## Customizing the Skill

The `extended-skill/` folder lets you override defaults without editing `SKILL.md`:

- **`extended-skill/custom-instructions.md`** — add standing preferences (naming conventions, default package, which post-generation actions to offer, etc.)
- Any other `.md` file in the folder is loaded as additional context, in alphabetical order

Custom instructions override conventions; they do **not** override correctness rules (grammar validity, metadata-driven service validation, etc.).

## What AI Generates

**All generated files are organized in service-specific folders** under the `output/` directory (created automatically if it doesn't exist).

### Directory Structure

```
output/
  [ServiceName]/
    [ServiceName].flow          # The FlowService (FSL)
    [ServiceName].md            # Documentation (optional)
    tests/                      # Unit tests (optional)
      [ServiceName]_TestSuite.xml
      [testName]-input.xml
      [testName]-result.xml
```

**Example:**
```
output/
  addTwoNumbers/
    addTwoNumbers.flow
    addTwoNumbers.md
    tests/
      addTwoNumbers_TestSuite.xml
      success_test1-input.xml
      success_test1-result.xml
      error_test1-input.xml
      error_test1-result.xml
```

### FlowService Output

```flow
service serviceName (
    input {
        String inputField [required];
    }
    output {
        String outputField;
    }
) {
    TRY {
        INVOKE pub.client:http {
            input {
                set url = "https://api.example.com";
                set method = "GET";
            }
            output {
                copy body/stream -> responseStream;
            }
        };
    }
    CATCH {
        MAP {
            copy $error -> errorMessage;
        };
    };
}
```

## Features

✅ **Grammar-Compliant** — All generated code follows FSL grammar rules exactly  
✅ **Example-Based** — Uses real-world examples from `references/examples/flow/`  
✅ **Service Validated** — Every `pub.*` INVOKE is looked up in `built-in-services/` metadata before use  
✅ **Best Practices** — Follows webMethods coding standards  
✅ **Error Handling** — Includes proper TRY/CATCH blocks where appropriate  
✅ **Type-Safe** — Uses correct data types and constraints  
✅ **Production-Ready** — Code is ready to deploy without modifications  
✅ **Organized Structure** — Service-specific folders with optional docs and tests  
✅ **Unit Testing** — XML-based test suites with input/output files  
✅ **MCP Deployment** — 15 tools for direct Integration Server interaction  

## Post-Generation Options

After generating a FlowService, Bob will offer:

### 📝 Documentation

Generate a `.md` file alongside the service:
- Service overview and purpose
- Input/output parameter descriptions
- Usage examples
- Implementation notes

### 🧪 Unit Tests

Generate webMethods XML-based unit test suites:

```
output/addTwoNumbers/tests/
├── addTwoNumbers_TestSuite.xml
├── success_test1-input.xml
├── success_test1-result.xml
├── error_test1-input.xml
└── error_test1-result.xml
```

**Test types generated:**
- ✅ Success tests (valid inputs)
- ✅ Error tests (invalid inputs, error handling)
- ✅ Edge cases (boundary conditions, null values)

See `references/unit-testing-guide.md` for detailed documentation.

### 🚀 Deployment to Integration Server

Deploy directly via the MCP server (15 tools):

| Step | Tool |
|------|------|
| Create package | `create_package` |
| Create folder namespace | `create_folder` |
| Deploy FlowService | `generate_flow` |
| Validate FSL syntax | `validate_fsl` |
| Execute & test | `execute_assets` |
| Export package ZIP | `export_package` |
| Publish to GitHub | `create_git_repository` + `push_package_to_git` |

See `deployer/mcp/README.md` for the full tool reference.

## Requirements

- AI IDE in **Advanced mode** (required for skills)
- Project with a `.bob/skills/` directory
- *(Optional)* Running Integration Server + configured MCP server for deployment features

## Installation

This skill ships inside the project at `resources/skills/flow-pilot/`. To activate it, copy to your project's `.bob/skills/` folder:

```bash
cp -r resources/skills/flow-pilot .bob/skills/flow-pilot
```

To use it globally across all projects, copy to your home directory:

```bash
cp -r resources/skills/flow-pilot ~/.bob/skills/flow-pilot
```

## Tips for Best Results

1. **Be specific** — "Create a service that fetches users from a REST API and returns a String array" is better than "Create a service"
2. **Mention data types** — "Return Integer count" is clearer than "Return count"
3. **State error handling needs** — "Include error handling" or "Add input validation"
4. **Name the package** — If you know which IS package to deploy to, mention it upfront

## Troubleshooting

**Skill not activating?**
- Ensure you're in Advanced mode
- Check that `SKILL.md` exists in `.bob/skills/flow-pilot/`
- Try explicitly mentioning "FlowService" or "flow" in your request

**Generated code has errors?**
- Check `references/flow-grammar.md` for correct syntax
- Review `references/examples/flow/` directory for similar patterns
- Verify all required fields are present

**Deployment fails?**
- Confirm Integration Server is running and credentials are correct
- Check `deployer/mcp/README.md` for MCP server setup instructions
- Use `testConnection` tool to verify connectivity

## License

This skill is part of the webMethods Developer Edition project.

License and copyright information is available in the [`LICENSE/`](LICENSE/) directory:
- **`LICENSE/HTML/`** — License agreements in HTML format (multiple languages)
- **`LICENSE/Softcopy/`** — License agreements in plain-text softcopy format (multiple languages)
