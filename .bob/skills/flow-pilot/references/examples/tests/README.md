# Unit Testing Examples

This directory contains example unit test suites for webMethods services. These examples demonstrate the structure and format of test files that can be generated for FlowServices and Adapter Services.

## Test Suite Structure

Each test suite consists of:

1. **TestSuite XML** - Defines all test cases
2. **Input XML files** - One per test case with input parameters
3. **Result XML files** - One per test case with expected outputs

## File Naming Convention

- **Test Suite**: `[ServiceName]_TestSuite.xml`
- **Input Files**: `[testName]-input.xml`
- **Result Files**: `[testName]-result.xml`

## Directory Structure

```
tests/
├── README.md (this file)
├── addTwoNumbers_TestSuite.xml
├── success_test1-input.xml
├── success_test1-result.xml
├── error_test1-input.xml
├── error_test1-result.xml
├── getUsersAdapter_TestSuite.xml
├── active_users-input.xml
└── active_users-result.xml
```

## Example Test Suites

### 1. addTwoNumbers_TestSuite.xml
FlowService test suite with success and error test cases.

**Test Cases:**
- `success_test1`: Valid numeric inputs (5 + 3 = 8)
- `error_test1`: Invalid input (alphabetic character)

### 2. getUsersAdapter_TestSuite.xml
Adapter Service test suite for database queries.

**Test Cases:**
- `active_users`: Query users with status='active'

## XML Format

### IDataXMLCoder Format
All input and result files use the webMethods IDataXMLCoder format:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<IDataXMLCoder version="1.0">
  <record javaclass="com.wm.data.ISMemDataImpl">
    <value name="paramName">paramValue</value>
  </record>
</IDataXMLCoder>
```

### Nested Records
For complex data structures:

```xml
<record javaclass="com.wm.data.ISMemDataImpl">
  <record name="customer" javaclass="com.wm.data.ISMemDataImpl">
    <value name="id">123</value>
    <value name="name">John Doe</value>
  </record>
</record>
```

### Arrays/Lists
For array data:

```xml
<record javaclass="com.wm.data.ISMemDataImpl">
  <array name="users" type="record" depth="1">
    <record javaclass="com.wm.data.ISMemDataImpl">
      <value name="userId">1</value>
      <value name="userName">Alice</value>
    </record>
    <record javaclass="com.wm.data.ISMemDataImpl">
      <value name="userId">2</value>
      <value name="userName">Bob</value>
    </record>
  </array>
</record>
```

## Test Execution

These test suites can be executed in webMethods Integration Server using the built-in test framework.

## Usage

Use these examples as templates when generating unit tests for your services. The structure and format should be maintained for compatibility with webMethods test execution framework.