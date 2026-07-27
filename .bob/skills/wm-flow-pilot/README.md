# webMethods Developer Code Generator Skill

An AI IDE skill for generating valid webMethods FlowService code from natural language descriptions.

## What This Skill Does

This skill teaches Bob how to generate production-ready code for:
- **FlowService** (.flow files) - Integration services with business logic

## How to Use

### Activate the Skill

In your AI IDE (Advanced mode), simply describe what you want:

```
"Generate a FlowService that calls a REST API and processes the JSON response"
```

Bob will automatically activate this skill and generate the appropriate DSL code.

### Example Requests

**FlowService Examples:**
- "Create a service that adds two numbers"
- "Generate a service that fetches data from https://api.example.com/users"
- "Build a service that loops through an array and processes each item"
- "Create a service with error handling that calls an external API"

## Skill Structure

```
.bob/skills/wm-flow-pilot/
├── SKILL.md                    # Main skill instructions
├── references/
│   ├── flow-grammar.md         # Complete FSL grammar rules
│   ├── best-practices.md       # Coding standards and patterns
│   ├── deployment-actions.md   # Deployment workflow guide
│   └── unit-testing-guide.md   # Unit test generation guide
├── examples/
│   └── flow/                   # Real-world FlowService examples
│       └── *.flow
└── README.md                   # This file
```

## Supporting Files

### references/flow-grammar.md
Complete FSL grammar rules including:
- Service declaration syntax
- Data types and constraints
- All step types (INVOKE, MAP, LOOP, TRY/CATCH, etc.)
- Expression syntax

### references/best-practices.md
Coding standards and patterns:
- Naming conventions
- Error handling patterns
- Common code patterns
- Security considerations
- Performance tips

### examples/flow/
Real-world FlowService examples:
- HTTP REST API calls
- JSON processing
- Loop operations
- Conditional logic
- Error handling

## What Bob Will Generate

**All generated files are organized in service-specific folders** within the `output/` directory (created automatically if it doesn't exist).

### Directory Structure

Each artifact is organized in its own folder with optional documentation and unit tests:

```
output/
  [ServiceName]/
    [ServiceName].flow          # The FlowService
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
        // Service implementation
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

✅ **Grammar-Compliant**: All generated code follows FSL grammar rules exactly
✅ **Example-Based**: Uses real-world examples as templates
✅ **Best Practices**: Follows webMethods coding standards
✅ **Error Handling**: Includes proper TRY/CATCH blocks
✅ **Type-Safe**: Uses correct data types and constraints
✅ **Production-Ready**: Code is ready to use without modifications
✅ **Organized Structure**: Service-specific folders with optional documentation and tests
✅ **Optional Documentation**: Generate `.md` files with service documentation
✅ **Unit Testing**: Generate XML-based test suites with input/output files

## Post-Generation Features

### 📁 Organized Directory Structure

All generated artifacts are organized in service-specific folders:

- **Before**: `output/addTwoNumbers.flow`
- **After**: `output/addTwoNumbers/addTwoNumbers.flow`

This structure supports optional documentation and unit tests in the same folder.

### 📝 Optional Documentation Generation

After generating any artifact, Bob will prompt:
```
Would you like me to generate documentation (.md file) for this FlowService?
```

If you say yes, Bob generates a comprehensive `.md` file with:
- Service overview and purpose
- Input/output parameters
- Usage examples
- Implementation details
- Related artifacts

**Example**: `output/addTwoNumbers/addTwoNumbers.md`

### 🧪 Unit Testing Support

Bob can generate webMethods XML-based unit test suites:

```
Would you like me to generate unit tests for this FlowService?
```

If you say yes, Bob creates:
- **Test Suite XML**: Defines all test cases
- **Input XML files**: Test inputs in IDataXMLCoder format
- **Result XML files**: Expected outputs

**Example Structure**:
```
output/addTwoNumbers/tests/
├── addTwoNumbers_TestSuite.xml
├── success_test1-input.xml
├── success_test1-result.xml
├── error_test1-input.xml
└── error_test1-result.xml
```

**Test Types Generated**:
- ✅ Success tests (valid inputs)
- ✅ Error tests (invalid inputs, error handling)
- ✅ Edge cases (boundary conditions, null values)

See `examples/tests/` for complete examples and `references/unit-testing-guide.md` for detailed documentation.


## Requirements

- your AI IDE in **Advanced mode** (required for skills)
- Project with `.bob/skills/` directory

## Installation

This skill is already installed in your project at `.bob/skills/wm-flow-pilot/`.

To use it globally, copy to `~/.bob/skills/wm-flow-pilot/`.

## Tips for Best Results

1. **Be specific**: "Create a service that fetches users from REST API" is better than "Create a service"
2. **Mention data types**: "Return Integer count" is clearer than "Return count"
3. **Include requirements**: "Include error handling" or "Add input validation"

## Git Integration & Cloud Deployment

After generating your services, you can push them to GitHub and deploy to IBM webMethods Hybrid Integration Cloud:

### Push to GitHub

1. **Configure Git** (First Time)
   ```
   Command Palette → "wM-Flow-Pilot: Configure Git"
   ```

2. **Push Package**
   ```
   Command Palette → "wM-Flow-Pilot: Push Package to Git"
   ```
   - Exports package from Integration Server
   - Commits and pushes to GitHub repository

> **Note:** Each push creates a fresh snapshot. Use Git tags to mark versions.

### Deploy to IBM webMethods Hybrid Integration Cloud

1. **Link GitHub Account** in IBM webMethods Hybrid Integration Cloud settings
2. **Add Package**: Project → Packages → Add Packages → Git
3. **Enter Repository URL** and select branch
4. **View Assets**: Package → Assets tab shows all FlowServices

## Troubleshooting

**Skill not activating?**
- Ensure you're in Advanced mode
- Check that SKILL.md exists in `.bob/skills/wm-flow-pilot/`
- Try explicitly mentioning "FlowService" in your request

**Generated code has errors?**
- Check `references/flow-grammar.md` for correct syntax
- Review `examples/flow/` directory for similar patterns
- Verify all required fields are present

## Examples of Generated Code

See the `examples/flow/` directory for real-world examples including:
- HTTP REST API calls
- JSON processing
- Loop and conditional logic
- Error handling patterns

## Contributing

To improve this skill:
1. Add new examples to `examples/flow/` directory
2. Update `references/best-practices.md` with new patterns
3. Enhance `SKILL.md` with better instructions

## License

This skill is part of the webMethods Developer Edition project.
