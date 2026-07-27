# webMethods Developer Best Practices

## General Guidelines

1. **Naming Conventions**
   - Use camelCase for service names, variables, and fields
   - Use descriptive names that indicate purpose
   - Avoid abbreviations unless widely understood
   - Example: `getUserData` not `getUsrDat`

2. **Service Structure**
   - Always include proper signature with input/output blocks
   - Define all required fields with `[required]` constraint
   - Use appropriate data types (String, Integer, Boolean, etc.)
   - Keep services focused on a single responsibility

3. **Error Handling**
   - Wrap risky operations in TRY/CATCH blocks
   - Always handle errors gracefully
   - Provide meaningful error messages
   - Use EXIT step with proper failure information

4. **Code Organization**
   - Use consistent indentation (4 spaces)
   - Add comments for complex logic
   - Group related operations together
   - Keep services modular and reusable

## Documentation Best Practices

### 1. When to Generate Documentation

Generate documentation (`.md` files) for:
- ✅ **Production services** - Services deployed to production environments
- ✅ **Reusable services** - Services called by multiple other services
- ✅ **Complex logic** - Services with non-obvious business logic
- ✅ **External APIs** - Services that integrate with external systems
- ✅ **Team collaboration** - Services maintained by multiple developers

Skip documentation for:
- ❌ **Temporary/test services** - Quick prototypes or experiments
- ❌ **Self-explanatory services** - Very simple services with obvious purpose
- ❌ **Internal utilities** - Simple helper services used only once

### 2. Documentation Structure

A good `.md` file should include:

```markdown
# [ServiceName] [ArtifactType]

## Overview
Brief description of what this service does and why it exists.

## Input Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| orderId | String | Yes | Unique order identifier |
| customerId | String | Yes | Customer ID |

## Output Parameters
| Parameter | Type | Description |
|-----------|------|-------------|
| status | String | Processing status (SUCCESS/FAILURE) |
| message | String | Result message or error details |

## Usage Examples

### Example 1: Successful Order Processing
**Input:**
```json
{
  "orderId": "ORD-12345",
  "customerId": "CUST-789"
}
```

**Output:**
```json
{
  "status": "SUCCESS",
  "message": "Order processed successfully"
}
```

## Implementation Details
- Uses pub.client:http to call external order API
- Implements retry logic for failed requests
- Validates order data before processing

## Error Handling
- Returns FAILURE status for invalid inputs
- Logs errors to system log
- Includes error details in message field

## Related Services
- `validateOrder` - Validates order data
- `processPayment` - Processes payment for order
```

### 3. Documentation Maintenance

- ✅ Update documentation when service logic changes
- ✅ Keep examples current and accurate
- ✅ Document breaking changes prominently
- ✅ Include version history for major changes

## Unit Testing Best Practices

### 1. When to Generate Unit Tests

Generate unit tests for:
- ✅ **All production services** - Services deployed to production
- ✅ **Services with complex logic** - Multiple branches, loops, conditions
- ✅ **Services with error handling** - TRY/CATCH blocks
- ✅ **Data transformation services** - Services that manipulate data
- ✅ **Integration services** - Services calling external systems

### 2. Test Coverage Guidelines

**Minimum Coverage** (every service should have):
- ✅ At least 1 success test (happy path)
- ✅ At least 1 error test (error handling)

**Comprehensive Coverage** (production services should have):
- ✅ Multiple success scenarios covering different paths
- ✅ Error tests for each error condition
- ✅ Edge cases (null, empty, boundary values)
- ✅ Validation tests for each input parameter

### 3. Test Naming Conventions

Use descriptive test names that indicate:
- **What** is being tested
- **What** input is provided
- **What** output is expected

**Good Examples:**
- `success_valid_order_returns_confirmation`
- `error_invalid_customer_id_returns_error`
- `edge_empty_order_list_returns_empty_result`

**Bad Examples:**
- `test1`
- `test_success`
- `error_test`

### 4. Test Data Best Practices

**Input Data:**
- Use realistic test data
- Cover typical use cases
- Include edge cases (empty, null, max values)
- Use consistent data formats

**Expected Results:**
- Be specific about expected values
- Include all output fields
- Document expected error messages
- Match actual service behavior

### 5. Test Organization

```
output/
  serviceName/
    serviceName.flow
    serviceName.md
    tests/
      serviceName_TestSuite.xml          # Main test suite
      success_test1-input.xml            # Success scenario 1
      success_test1-result.xml
      success_test2-input.xml            # Success scenario 2
      success_test2-result.xml
      error_invalid_input-input.xml      # Error scenario
      error_invalid_input-result.xml
      edge_empty_list-input.xml          # Edge case
      edge_empty_list-result.xml
```

### 6. Test Maintenance

- ✅ Update tests when service logic changes
- ✅ Add new tests for new features
- ✅ Remove obsolete tests
- ✅ Keep test data current
- ✅ Run tests before deployment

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


## FlowService Best Practices

### 1. Service Signature
```flow
service processOrder (
    input {
        String orderId [required];
        String customerId [required];
        record orderDetails {
            String productId;
            Integer quantity;
        }
    }
    output {
        String status;
        String message;
    }
) { ... }
```

### 2. Error Handling Pattern
```flow
TRY {
    // Main logic
    INVOKE service:operation;
}
CATCH {
    failures: "java.lang.Exception";
    
    MAP {
        copy $error -> errorMessage;
        set status = "FAILURE";
    };
    
    EXIT {
        signal: "FAILURE";
        failureMessage: "Operation failed";
    };
};
```

### 3. HTTP Client Pattern
```flow
INVOKE pub.client:http {
    input {
        set url = "https://api.example.com/endpoint";
        set method = "GET";
        set loadAs = "stream";
    }
    output {
        copy body/stream -> responseStream;
        copy statusCode -> statusCode;
    }
};
```

### 4. JSON Processing Pattern
```flow
// Parse JSON
INVOKE pub.json:jsonStringToDocument {
    input {
        copy jsonData -> jsonString;
    }
    output {
        copy document -> parsedData;
    }
};

// Generate JSON
INVOKE pub.json:documentToJSONString {
    input {
        copy data -> document;
    }
    output {
        copy jsonString -> result;
    }
};
```

### 5. Loop Pattern
```flow
LOOP {
    inputArray: "items";
    outputArray: "results";
    
    // Process each item
    INVOKE service:processItem {
        input {
            copy item -> inputItem;
        }
        output {
            copy result -> processedItem;
        }
    };
};
```

### 6. Conditional Logic Pattern
```flow
IF (status == "SUCCESS") {
    INVOKE service:handleSuccess;
}
ELSEIF (status == "ERROR") {
    INVOKE service:handleError;
}
ELSE {
    INVOKE service:handleUnknown;
};
```

### 7. Public Service Invocation from Metadata
When generating a FlowService that wraps or invokes a public service described by metadata:

1. **Use metadata as the contract authority**
   - Match the exact `serviceId`
   - Respect declared input/output names
   - Honor `mapRequired` and `allowExtraInputs`

2. **Map required inputs explicitly**
   - If metadata marks a field as required, ensure the generated FlowService either exposes it as a required input or sets it intentionally
   - Do not rely on implicit pipeline state

3. **Avoid extra inputs when disallowed**
   - If `allowExtraInputs` is `false`, do not pass helper variables, debug fields, or unrelated pipeline values into the INVOKE input block

4. **Handle generic and unknown types conservatively**
   - `Object` means keep the field generic
   - `null` means unknown structure; prefer a record/document-style placeholder and explain assumptions

5. **Copy outputs deliberately**
   - Only promote INVOKE outputs that are used later in the flow or returned by the wrapper service
   - Keep original metadata names unless the user requests renaming

6. **Protect public invocations with TRY/CATCH**
   - Built-in service calls can fail because of invalid input, missing pipeline state, or runtime conditions
   - Capture `$error` and return actionable failure details

#### Example
```flow
service countItems (
    input {
        Object items [required];
    }
    output {
        String itemCount;
        String errorMessage;
    }
) {
    TRY {
        INVOKE pub.list:sizeOfList {
            input {
                copy items -> fromList;
            }
            output {
                copy size -> itemCount;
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


Follow these best practices to generate high-quality, maintainable DSL code.