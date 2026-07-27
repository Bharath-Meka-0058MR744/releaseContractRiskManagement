# webMethods Flow Service documentation generation

## Documentation of Integrtions

### 1. When to Generate Documentation

Generate documentation (`.md` files) always


### 2. Documentation Structure

A good `.md` file should include:


[ServiceName] [ArtifactType]

## Overview
- Brief description of what this service does, and its purpose.

## Input Parameters
- Input parameters for the service, including parameter name, type, description, and whether it is mandatory

## Output Parameters
- Output parameters for the service, including parameter name, type, and description.

## Flow Diagram
 A visual representation of the integration flow using Mermaid.js flowchart syntax

## Usage Examples
- Usage examples (with input/output samples)

## Implementation Details
- Details on how it has been implemnted

## Error Handling
- Returns FAILURE status for invalid inputs
- Logs errors to system log
- Includes error details in message field


## Related Services
- Table of related service names and their purposes

## Notes
- Any additional notes or considerations

**Mermaid.js Diagram Guidelines:**
- Use Mermaid.js flowchart syntax with `graph TD` (top-down) or `graph LR` (left-right) as appropriate
- Use clear, descriptive node labels
- Include error paths and conditional branches
- Keep diagrams readable - don't overcomplicate
- Use appropriate node shapes:
  - `{{Start}}` - Hexagon for start node (use bright green fill: `style Start fill:#00FF00`)
  - `[End]` - Square for end node (use red fill: `style End fill:#FF0000`)
  - `[/Inputs:<br/>param1, param2/]` - Parallelogram (trapezoid right) for input parameters - use "Inputs:" label
  - `[\Outputs:<br/>result1, result2\]` - Parallelogram (trapezoid left) for output parameters - use "Outputs:" label
  - `[Process]` - Rectangle for processing steps (e.g., INVOKE, single operations)
  - `["MAP<br/>━━━━━━<br/>set var = 'value'<br/>set var2 = 'value2'"]` - Rectangle with line breaks for MAP blocks showing multiple set statements (use lavender fill: `style MapNode fill:#E6E6FA`)
  - `(Rounded)` - Rounded rectangle for service calls or transformations
  - `{Decision}` - Diamond for conditional logic (TRY, BRANCH, IF, etc.)
  - `[[Service Call]]` - Subroutine shape for INVOKE steps
  - `[(Database)]` - Cylinder for data operations
- **MAP Block Representation**: When showing MAP steps with multiple set statements, use a single rectangle node with:
  - "MAP" as the header
  - A separator line (━━━━━━)
  - Each set statement on its own line using `<br/>` for line breaks
  - Lavender fill color (#E6E6FA) to distinguish from other process nodes
- Label edges clearly for branching logic: `success`, `error`, `true`, `false`, `default`
- **CRITICAL - Escape Special Characters in Node Labels**: When Mermaid node text contains reserved characters, escape them using HTML entities to avoid parse/render errors.
  - Curly braces: `{` -> `&#123;`, `}` -> `&#125;`
  - Square brackets in literal text: `[` -> `&#91;`, `]` -> `&#93;`
  - Use this especially for REST paths like `/customers/{customerNumber}` inside node labels.
  - Example (correct): `HttpInvoke[[INVOKE pub.client:http<br/>GET /customers/&#123;customerNumber&#125;]]`
  - Example (correct): `PaymentsInvoke[[INVOKE pub.client:http<br/>GET /customers/&#123;customerNumber&#125;/payments]]`
- Group related steps using subgraphs when appropriate
- Use consistent styling and colors for different types of operations:
  - Start node: Bright green (#00FF00) with black text
  - End node: Red (#FF0000) with white text
  - INVOKE nodes: Light blue (#87CEEB) with black text
  - MAP nodes: Lavender (#E6E6FA) with black text
  - TRY blocks: Gold (#FFD700) with black text
  - CATCH blocks: Orange (#FFA500) with black text
  - Error paths: Red or orange
  - Success paths: Green
- **Text Color Rule**: Use `color:#000` (black) for light-colored nodes, `color:#FFF` (white) for dark-colored nodes

**Mermaid.js Example:**
```mermaid
graph TD
    Start{{Start}} --> Input[/Inputs:<br/>num1, num2/]
    Input --> InitMap["MAP<br/>━━━━━━━━━━━━<br/>set success = 'true'"]
    InitMap --> Try{TRY Block}
    Try --> Invoke[INVOKE pub.math:addInts]
    Invoke --> Output[\Outputs:<br/>sum\]
    Try -->|Error| Catch[CATCH Block]
    Catch --> ErrorMap["MAP<br/>━━━━━━━━━━━━<br/>set success = 'false'<br/>set errorMessage = '...'<br/>set sum = '0'"]
    ErrorMap --> ErrorOutput[\Outputs:<br/>error details\]
    Output --> End[End]
    ErrorOutput --> End
    
    style Start fill:#00FF00,color:#000
    style End fill:#FF0000,color:#FFF
    style Invoke fill:#87CEEB,color:#000
    style InitMap fill:#E6E6FA,color:#000
    style ErrorMap fill:#E6E6FA,color:#000
    style Try fill:#FFD700,color:#000
    style Catch fill:#FFA500,color:#000
```

### 3. Documentation Maintenance

- ✅ Update documentation when service logic changes
- ✅ Keep examples current and accurate
- ✅ Document breaking changes prominently
- ✅ Include version history and updated after each change


## File Organization Best Practices

### 1. Directory Structure

Always use service-specific folders:

```
output/
  [ServiceName]/
    [ServiceName].[ext]      # The artifact
    [ServiceName].md         # Documentation (optional)
    tests/                   # Unit tests (optional)
```

**Benefits:**
- ✅ Easy to find related files
- ✅ Clear organization
- ✅ Supports documentation and tests
- ✅ Scales well with many services

### 2. Folder Naming

- Use exact artifact name (without extension)
- Match case with artifact name
- Use camelCase for consistency
- Example: `addTwoNumbers/addTwoNumbers.flow`

### 3. File Naming

- **Artifact**: `[ServiceName].[ext]`
- **Documentation**: `[ServiceName].md`
- **Test Suite**: `[ServiceName]_TestSuite.xml`
- **Test Inputs**: `[testName]-input.xml`
- **Test Results**: `[testName]-result.xml`
