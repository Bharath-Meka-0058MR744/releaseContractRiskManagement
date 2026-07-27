# FlowService Grammar Reference

**Summary**: Complete grammar rules for generating webMethods FlowService (.flow) artifacts. Covers service declaration, signature syntax, all step types (INVOKE, MAP, BRANCH, LOOP, TRY-CATCH, etc.), expressions, metadata-driven public service invocation, and service invocation rules. Load this when generating any FlowService.

## Output Directory Structure

All FlowService files are organized in service-specific folders:

```
output/
  [ServiceName]/
    [ServiceName].flow          # The flow service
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
```

---

# FLOWSERVICE GRAMMAR RULES

## 1. SERVICE DECLARATION
- Start with an 'interface' declaration followed by 'service' keyword
- Service structure: `service ServiceName (signature) { body }`
- Interface syntax: `interface parent.folder.path;` (represents folder hierarchy, excludes service name)
- Service name must be a valid identifier (letters, numbers, underscores)

**Note**: The interface represents the folder path where the service resides. For example, if your service is located at `com/example/services/MyService.flow`, the interface should be `interface com.example.services;` (excluding the service name itself).

## 2. SERVICE SIGNATURE
- Enclosed in parentheses: `( input {...} output {...} )`
- Contains input and output blocks
- Each block can have multiple parameter declarations
- Semicolon after each block is optional

### Parameter Types:
1. **Field Declaration**: `DataType fieldName;`
   - Supports arrays: `String[] arrayField;`
   - Can have constraints: `String name [required];`

2. **Record Declaration**: `record recordName { fields... };`
   - Can reference document: `record myRecord (package:DocumentName) { };`
   - Supports arrays: `record[] records;`

3. **RecordList Declaration**: `recordList listName { fields... };`
   - Similar to record but specifically for lists

### Data Types:
- **Object Types**: String, Object, Integer, Float, Double, Boolean, DateTime, Document, Byte, Char, Long, Short, BigInteger, BigDecimal, XOPObject
- **Primitive Types**: byte, char, int, long, short, float, double, boolean

### Java Type → FSL mapTarget Declaration
When a metadata field carries a Java object type (not a scalar), you **MUST** declare it as `Object` in any `mapTarget` block. **NEVER default to `String`** for non-primitive types.

| Metadata type            | FSL `mapTarget` declaration |
|--------------------------|-----------------------------|
| `java.io.InputStream`    | `Object fieldName;`         |
| `java.io.OutputStream`   | `Object fieldName;`         |
| `java.io.Reader`         | `Object fieldName;`         |
| `byte[]`                 | `Object fieldName;`         |
| `java.util.Map`          | `Object fieldName;`         |
| Any other `java.*` type  | `Object fieldName;`         |
| `String`                 | `String fieldName;`         |
| `Integer` / `int`        | `Integer fieldName;`        |
| `Boolean` / `boolean`    | `String fieldName;`         |
| `Document` / IData       | `record fieldName { allowUnspecifiedFields: true; };` |

**Rule**: If `metadata.outputs[i].type` starts with `java.` or ends with `[]` → always emit `Object` in the `mapTarget` declaration.

**Example** — `pub.client:http` returns `body/stream` as `java.io.InputStream`:
```flow
output {
    mapTarget {
        Object responseStream;   // java.io.InputStream → Object, NOT String
        String statusCode;
    }
    copy body/stream -> responseStream;
    copy status      -> statusCode;
}
```

### Constraints:
- `required` - Field must have a value
- `optional` - Field is optional
- `default = value` - Default value
- `minLength = number` - Minimum string length
- `maxLength = number` - Maximum string length
- `pattern = "regex"` - Validation pattern

## 3. SERVICE BODY (STEPS)
The body contains executable steps.

### Semicolon Usage Rules:
- **Required after standalone statements**: Semicolons are required after property declarations and single-line statements inside blocks
- **Never after INVOKE block closures**: The closing `}` of an INVOKE step must NOT be followed by a semicolon — the parser rejects `};` after an INVOKE block
- **MAP and other step blocks**: Semicolons after closing braces of non-INVOKE step blocks (MAP, BRANCH, LOOP, TRY-CATCH, etc.) are optional

**Examples:**
```flow
// Correct: no semicolon after INVOKE block closure
INVOKE service {
    timeout: 5000; // Required — property declaration inside block
}

// WRONG — parser rejects this:
// INVOKE service { };

// Semicolon optional after non-INVOKE block
MAP {
    set field = "value";
}
```

### A. INVOKE Step
Calls another service.
```
INVOKE qualifiedServiceName {
    input {
        copy sourceField -> targetField;
        set targetField = "value";
    }
    output {
        copy resultField -> destinationField;
    }
}
```

**INVOKE Syntax Rules**:

All services use simple copy syntax in INVOKE blocks. The key difference is in variable naming:

1. **Adapter Services** (.adsl): 
   - Append "Input" suffix to service name for input variables
   - Append "Output" suffix to service name for output variables
   
```
INVOKE folderName:adapterService {
input {
copy sourceField -> adapterServiceInput/targetField;
}
output {
copy adapterServiceOutput/results[0]/field -> destinationField;
}
}
```

2. **Regular FlowServices** (.flow):
- Use direct field names without suffix

```
INVOKE folderName:flowService {
input {
copy sourceField -> targetField;
}
output {
copy resultField -> destinationField;
}
}
```

**Variable Naming Convention**:
- Adapter input: `{serviceName}Input/{fieldName}`
- Adapter output: `{serviceName}Output/{fieldName}` or `{serviceName}Output/results[0]/{fieldName}`
- FlowService: `{fieldName}` (direct reference)



**Properties**:
- `validateInput: true/false;` - Validate input before invoke
- `validateOutput: true/false;` - Validate output after invoke

#### Metadata-Aware INVOKE Rules for Public Services
When generating an `INVOKE` step for a public or built-in service using service metadata:

1. Use the exact metadata `serviceId` as the qualified service name.
2. If metadata has `flowRules.mapRequired = true`, always include an explicit `input { ... }` block.
3. If metadata has `flowRules.allowExtraInputs = false`, map only declared metadata input names.
4. Every metadata input with `required = true` must be mapped from a pipeline variable or set explicitly.
5. Optional metadata inputs should only be included when requested by the user or required by the surrounding flow logic.
6. If metadata outputs are declared, use an explicit `output { ... }` block when those values are consumed later.
7. If a metadata `type` is `null`, treat it as generic record/document-like content; do not invent a narrow primitive type.
8. If a metadata `type` is `Object`, preserve a generic mapping unless the user gives stronger structure.
9. Prefer `copy source -> target;` for pipeline-to-service field alignment and `set targetField = value;` only for constants.
10. Do not pass convenience or helper fields into the INVOKE input unless they are declared by metadata.
11. When invoking a service, Use correct package-qualified schema reference format without package name - `subpackage:serviceName`


**Example metadata-driven INVOKE**:
```flow
INVOKE pub.list:sizeOfList {
    input {
        copy items -> fromList;
    }
    output {
        copy size -> itemCount;
    }
}
```

### B. MAP Step
Transforms data between fields.
```
MAP {
    copy source -> target;
    set field = "value";
    copy-if (condition) source -> target;
    drop temporaryField;
};
```

**Mapping Operations**:
1. **copy**: `copy sourceField -> targetField;`
2. **copy-if**: `copy-if (expression) source -> target;`
3. **set**: `set field = value;`
   - Set attributes: `set (!overwrite, !variable) field = value;`
4. **drop**: `drop fieldName;` - Remove field from pipeline
5. **TRANSFORM**: Call transformer service

#### Strict MAP Generation Rules
- Only generate MAP operations that are explicitly supported by this grammar.
- Supported MAP operations are `copy`, `copy-if`, `set`, and `drop`.
- When the user asks to remove, delete, clear, or drop pipeline fields, use `drop fieldName;`.
- Do not invent unsupported MAP syntax.
- Do not replace field removal with `set field = null`, empty string assignment, comments, or omitted logic.
- If the requested mapping behavior is not defined by this grammar, state that it is unsupported instead of fabricating syntax.
- Always map parsed values to the corresponding document type.
- Use actual field names from the flat file schema definition (if available), or map them explicitly

**Example field cleanup MAP**:
```flow
MAP {
    copy input/customerId -> customerId;
    drop tempResponse;
    drop debugTrace;
};
```

**Variable References**:
- Simple: `fieldName`
- Nested: `parent/child/grandchild`
- Array element: `arrayField[0]`
- Special variables: `$error`, `$last`, `$filedata`, `$filestream`, `$retries`
- Qualified: `package:DocumentName`

### Backtick Escaping Rules:
Special identifiers and reserved keywords must be escaped with backticks when used as variable names or in expressions:

**When to use backticks:**
1. **Special variables starting with `$`**: When declaring or referencing special variables in mapSource/mapTarget blocks
2. **Reserved keywords**: When a field name conflicts with FSL keywords (e.g., `date`, `time`, `service`)
3. **Service names with reserved keywords**: When invoking services whose names contain reserved keywords

**Examples:**
```flow
// Special variable escaping
MAP {
    mapSource {
        String `$retries`;  // Backticks required in declaration
        String `$error`;
    }
    mapTarget {
        String count;
    }
    copy `$retries` -> count;  // Backticks required in reference
}

// Reserved keyword in service name
INVOKE pub.`date`:dateTimeFormat {
    input {
        copy inDate -> value;
    }
}

// Label with special variable
BRANCH {
    evaluateLabels: true
    SEQUENCE {
        label: "%`$retries`%==5"  // Backticks in expression
        // Steps
    }
}
```

**Common special variables requiring backticks:**
- `\`$error\`` - Error information in CATCH blocks
- `\`$retries\`` - Retry counter in REPEAT blocks
- `\`$rootArray\`` - Root array in JSON documents
- `\`$last\`` - Last value reference

#### Metadata Contract Interpretation
Use the following interpretation rules when converting service metadata to FlowService declarations and mappings:

- `String`, `Integer`, `Boolean`, `Float`, `Double`, `Long`, `Short`, `BigInteger`, `BigDecimal` → corresponding scalar fields
- `Object` → generic object/document-style field in the service contract or pipeline
- `null` → unknown structure; prefer a generic `record`, `Document`, or descriptive placeholder rather than a false scalar type
- `required = true` → include `[required]` on top-level generated FlowService input fields when the wrapper exposes that field directly
- `required = false` → omit `[required]` unless the user explicitly wants stricter validation

### C. BRANCH Step
Conditional branching (switch-case style).
```
BRANCH {
    switch: ${variableName};
    label: "value1" {
        // Steps for value1
    }
    label: "value2" {
        // Steps for value2
    }
    label: "$default" {
        // Default case
    }
};
```

**Properties**:
- `switch: expression;` - Expression to evaluate
- `evaluateLabels: true/false;` - Whether to evaluate label expressions

### D. LOOP Step
Iterate over an array.
```
LOOP {
    inputArray: "arrayFieldName";
    outputArray: "resultArrayName";
    // Steps to execute for each element
};
```
In case of document type, loop over the document type array path, not the raw parsed values

**Properties**:
- `inputArray: "fieldName";` - Array to iterate over
- `outputArray: "fieldName";` - Array to collect results

### E. SEQUENCE Step
Execute steps in sequence with optional exit condition.
```
SEQUENCE {
    exitOn: expression;
    // Steps
};
```
Using EXIT inside a CATCH block is forbidden in webMethods

**Properties**:
- `exitOn: expression;` - Exit condition

### F. TRY-CATCH-FINALLY Step
Error handling.
```
TRY {
    // Main logic
}
CATCH {
    // Error handling
}
FINALLY {
    // Cleanup code
};
```



### G. REPEAT Step
Repeat steps a specified number of times.
```
REPEAT {
    count: 5;
    repeatInterval: 1000;
    repeatOn: expression;
    // Steps to repeat
};
```

**Properties**:
- `count: number;` - Number of repetitions
- `repeatInterval: milliseconds;` - Delay between repetitions
- `repeatOn: expression;` - Condition to continue repeating

### H. DO-UNTIL Step
Execute steps until condition is true.
```
DO {
    maxIteration: 10;
    // Steps
} UNTIL (condition);
```

**Properties**:
- `maxIteration: number;` - Maximum iterations (-1 for unlimited)

### I. IF-THEN-ELSE Step
Conditional execution.
```
IF (condition) {
    // Steps if true
}
ELSEIF (condition2) {
    // Steps if condition2 true
}
ELSE {
    // Steps if all false
};
```

### J. SWITCH-CASE Step
Multi-way branching.
```
SWITCH (expression) {
    CASE "value1": 
        // Steps
    CASE "value2":
        // Steps
};
```

### K. WHILE Step
Loop while condition is true.
```
WHILE (condition) {
    maxIteration: 10;
    // Steps
}
```

**Properties**:
- `maxIteration: number;` - Maximum iterations

### L. EXIT Step
Exit from current scope.
```
EXIT {
    signal: "FAILURE";
    failureName: "ErrorName";
    failureMessage: "Error message";
    exitFrom: "$flow";
};
```

**Properties**:
- `signal: "SUCCESS"/"FAILURE";` - Exit signal
- `failureName: "name";` - Failure identifier
- `failureMessage: "message";` - Error message
- `failureInstance: "instance";` - Failure instance
- `exitFrom: "$flow"/"$loop"/"$iteration";` - Exit scope

### M. CONTINUE Step
Skip to next iteration in loop.
```
CONTINUE {
    comment: "Skip this iteration";
};
```

### N. BREAK Step
Break out of loop.
```
BREAK {
    comment: "Exit loop";
};
```

## 4. EXPRESSIONS
Used in conditions and values.

**Operators**:
- Arithmetic: `+`, `-`, `*`, `/`, `%`
- Comparison: `==`, `!=`, `<`, `>`, `<=`, `>=`
- Logical: `&&`, `||`, `!`
- Unary: `!`, `-`

**Expression Syntax**:
- Variable reference: `${variableName}`
- Variable substitution: `%variableName%`
- Literals: numbers, strings, booleans, null
- Parentheses: `(expression)`

**Valid variable reference forms — use the correct one for each context:**

| Context | Correct form | Example |
|---------|-------------|---------|
| `IF` / `WHILE` / `DO-UNTIL` condition | Bare name | `IF (statusCode == "404")` |
| `BRANCH switch:` property | `${varName}` | `switch: ${statusCode};` |
| String label / `%`-substitution | `%varName%` | `label: "%statusCode%==404"` |

**INVALID syntax — NEVER generate:**
- ❌ `$(variableName)` — this form does **not exist** in FSL. It is not valid and will cause a parse error.
- ❌ Do not mix `${}` and `()` into a hybrid form.

```flow
// ✅ Correct — bare name in IF condition
IF (statusCode == "404") { ... }

// ✅ Correct — ${} in BRANCH switch property
BRANCH { switch: ${statusCode}; ... }

// ❌ WRONG — $(statusCode) is not valid FSL
// IF ($(statusCode) == "404") { ... }
```

## 5. VALUES AND LITERALS
- **Integers**: `123`, `-456`
- **Floats**: `3.14`, `-2.5`
- **Strings**: `"text"`, `"""multiline text"""`
- **Booleans**: `true`, `false`
- **Null**: `null`
- **Arrays**: `["item1", "item2", 123]`
- **JSON Objects**: `{"key": "value", "number": 42}`

## 6. COMMON STEP PROPERTIES
Available for most steps:
- `comment: "description";` - Step description
- `scope: scopeName;` - Execution scope
- `timeout: milliseconds;` - Timeout value
- `label: "labelName";` - Step label

## 7. QUALIFIED NAMES
- Service names: `package.subpackage:serviceName`
- Document names: `package.subpackage:DocumentName`
- Allow keywords in package names: `service.input.output:myService`

## 8. SPECIAL VARIABLES
- `$error` - Last error
- `$last` - Last value
- `$filedata` - File data
- `$filestream` - File stream
- Any variable starting with `$`

## 9. METADATA-DRIVEN PUBLIC FLOWSERVICE GENERATION

When the user asks for a FlowService that invokes a public or built-in service, use `built-in-services/{CATEGORY}.json` as the source of truth for the INVOKE contract.

**For detailed category mapping and lookup workflow, see `service-metadata-guide.md`**

### Metadata Source and Contract Shape
Determine the service category from the service name (e.g., pub.string → STRING, pub.math → MATH), then read `built-in-services/{CATEGORY}.json` before generating metadata-aware public FlowServices.

Public service metadata may include:
- `name` - fully qualified service name such as `pub.io:readerToString`
- `folder` - category name (e.g., "IO", "STRING", "MATH")
- `description` - optional human-readable summary
- `inputs[]` - input fields with `name`, `type`, and `optional` (false means required)
- `outputs[]` - output fields with `name`, `type`, and `optional`
- `source_url` - documentation reference URL

### Required Behavior
1. Determine service category from service name (e.g., pub.io → IO)
2. Read `built-in-services/{CATEGORY}.json` to get service metadata
3. Match the requested operation to the correct service `name`
4. Generate an `INVOKE serviceName { ... }` step using only declared metadata inputs
5. Include every metadata input marked `optional: false` (required)
6. Generate an explicit `input { ... }` block with proper field mappings
7. Generate an explicit `output { ... }` block when outputs are declared and the calling flow uses them
8. Preserve metadata field names unless the user explicitly asks for renamed pipeline variables
9. If a metadata type is `null`, treat it conservatively as a record/document-like structure and describe it as generic rather than inventing a narrow scalar type
10. If a metadata type is `Object`, keep the FlowService contract generic unless the user provides stronger structural details
11. For pub.file:getFile, set `loadAs = "stream"` for proper stream handling and Map output as `body/stream` for downstream processing
12. Use mapTarget[insertInvoiceInput] structure for adapter invocation

### Generation Pattern
```flow
service wrapperService (
    input {
        String readerText [required];
    }
    output {
        String string;
    }
) {
    TRY {
        INVOKE pub.io:readerToString {
            input {
                copy readerText -> reader;
            }
            output {
                copy string -> string;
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

## 10. SERVICE INVOCATION RULES

### Rule 1: Metadata-First Approach
- **NEVER** invoke a public service without verifying it exists in `built-in-services/{CATEGORY}.json`
- **ALWAYS** determine category and check metadata before generating INVOKE statements
- If service is not in metadata, use one of these alternatives:
  1. Ask user which service to use
  2. Implement logic manually with MAP/LOOP/BRANCH
  3. Suggest creating a custom Java service

### Rule 2: No Assumptions
- Do NOT assume services exist based on:
  - Common webMethods knowledge
  - Previous experience
  - Logical naming patterns
  - Documentation from other sources
- ONLY use services explicitly listed in `built-in-services/{CATEGORY}.json`

### Rule 3: Validation Checklist
Before generating any INVOKE statement, verify:
- [ ] Service category determined from service name
- [ ] Service exists in `built-in-services/{CATEGORY}.json`
- [ ] All required inputs (optional: false) are mapped
- [ ] Input names match metadata exactly
- [ ] Output names match metadata exactly
- [ ] copy **TARGET** names inside `input { }` blocks are taken **verbatim** from `metadata.inputs[].name` — do NOT invent aliases (e.g. use `inString1`/`inString2`, never `str1`/`str2`)
- [ ] copy **SOURCE** names inside `output { }` blocks are taken **verbatim** from `metadata.outputs[].name`
- [ ] `mapTarget` type declarations match the Java→FSL type mapping table in Section 2 (e.g. `java.io.InputStream` → `Object`, never `String`)
- [ ] No `};` after INVOKE block closures — INVOKE always closes with `}` only

## 11. COMPLETE EXAMPLE

```flow
service getAPIData (
    input {
        String apiUrl;
    }
    output {
        Object data;
        String statusCode;
    }
) {
    TRY {
        INVOKE pub.client:http {
            input {
                copy apiUrl -> url;
                set method = "GET";
                set loadAs = "stream";
            }
            output {
                mapTarget {
                    Object responseStream;   // java.io.InputStream → Object
                    String statusCode;
                }
                copy body/stream -> responseStream;
                copy status      -> statusCode;
            }
        }
        
        INVOKE pub.io:streamToString {
            input {
                copy responseStream -> inputStream;
                set encoding = "UTF-8";
            }
            output {
                copy string -> jsonString;
            }
        }

        INVOKE pub.json:jsonStringToDocument {
            input {
                copy jsonString -> jsonString;
            }
            output {
                copy document -> data;
            }
        }
    }
    CATCH {
        MAP {
            copy $error -> errorMessage;
            set statusCode = "ERROR";
        };
    };
}
```

## 12. FLOWSERVICE GENERATION RULES

These FlowService-specific generation rules were relocated here from SKILL.md so all flow grammar lives in one place.

### Numeric Counter Initialization
- Initialize numeric counters as integers (`0`), not strings (`"0"`).

### Public Service Math Operation Type Matching
Always match math operation types to data types:
- Use `pub.math:multiplyInts`, `addInts`, `subtractInts`, `divideInts` for INTEGER values only.
- Use `pub.math:multiplyFloats`, `addFloats`, `subtractFloats`, `divideFloats` for DECIMAL/FLOAT values.
- Database DECIMAL columns (e.g., `rate DECIMAL`) return string decimals like `"7.50"` — use Float operations.
- When a service uses INT operations but receives decimal data, it will fail — update to Float operations.

### Public Service String Operations
- All in `STRING.json`
- Common: `tokenize`, `concat`, `substring`, `replace`, `trim`

### Public Service File Operations
- All in `FILE.json`
- Common: `getFile`, `deleteFile`, `listFiles`, `copyFile`

### Public Service Date/Time Operations
- Date operations: `DATE.json`
- DateTime operations: `DATETIME.json`

## Public Service Lookup Workflow

When validating a pub.* service:

1. **Extract category from service name**
   - Example: `pub.string:tokenize` → category is `string`
   - Convert to uppercase: `STRING`

2. **Read the category JSON file**
   ```
   Read: ../../.bob/skills/designer-dsl-skill/built-in-services/STRING.json
   ```

3. **Search for the service in the services array**
   - Look for exact match on `name` field
   - Example: Find `"name": "pub.string:tokenize"`

4. **Extract metadata**
   - Read `inputs` array for required/optional parameters
   - Read `outputs` array for return values
   - Note: `optional: false` means required, `optional: true` means optional

5. **Validate usage**
   - Ensure all required inputs are provided
   - Map outputs correctly in INVOKE blocks

## Example: Validating pub.string:tokenize

```javascript
// 1. Determine category
Service: pub.string:tokenize
Category: STRING

// 2. Read file
File: built-in-services/STRING.json

// 3. Search for service
Found: {
  "name": "pub.string:tokenize",
  "inputs": [
    {"name": "inString", "type": "String", "optional": false},
    {"name": "delimiters", "type": "String", "optional": false}
  ],
  "outputs": [
    {"name": "stringList", "type": "String List", "optional": false}
  ]
}

// 4. Validate INVOKE
INVOKE pub.string:tokenize {
    input {
        copy inString -> inString;      // Required ✓
        copy delimiters -> delimiters;  // Required ✓
    }
    output {
        copy stringList -> words;       // Maps output ✓
    }
}
```

## Public Service Error Handling

If a service is NOT found in the metadata:

1. **Double-check the category mapping**
   - Ensure you're looking in the correct JSON file

2. **Verify the service name**
   - Check for typos
   - Ensure correct casing (pub.string not pub.String)

3. **Propose alternatives**
   - Search for similar services in the same category

4. **Do NOT generate code**
   - Never INVOKE a service that doesn't exist in metadata
   - Always get user confirmation before proceeding with alternatives

## Public Service Best Practices

1. **Always validate before generating**
   - Read the category JSON file
   - Verify service exists
   - Check all required inputs

2. **Use exact metadata contracts**
   - Match input/output names exactly
   - Respect required vs optional parameters

3. **Handle data types correctly**
   - Use INT operations for integers
   - Use FLOAT operations for decimals
   - Match database column types to operation types

4. **Cache category lookups**
   - If generating multiple services from same category
   - Read the JSON file once and reuse