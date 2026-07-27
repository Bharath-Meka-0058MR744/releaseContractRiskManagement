# Designer DSL - Interactive Deployment Script

An enhanced interactive deployment script for webMethods Designer DSL that provides step-by-step wizards for deploying Flow Service DSL (`.flow`) files to webMethods Integration Server.

## 📋 Overview

An interactive deployment tool for webMethods Designer DSL that provides step-by-step wizards to guide you through the deployment process with clear prompts, validation, and feedback.

## ✨ Features

- **Step-by-Step Wizards**: Interactive guidance for all deployment operations
- **Automatic Package/Folder Creation**: Create packages and folders via API without manual setup
- **Flexible Setup Options**: Choose to create new or use existing packages and folders
- **Secure Credential Management**: Configuration file with encrypted storage
- **Enhanced Feedback**: Color-coded output with success/error indicators
- **Confirmation Prompts**: Ask for confirmation before deploying
- **Progress Tracking**: Visual progress indicators for bulk deployments
- **Error Handling**: Clear error messages with detailed information
- **MCP Server Integration**: AI-powered deployment via your AI IDE with 15 deployment tools
- **Command Line Support**: Works both interactively and via command line

## 🚀 Quick Start

### Interactive Mode

Simply run the script without arguments:

```bash
./interactive-deploy.sh
```

You'll see a menu with 4 options:

```
======================================
FSL Interactive Deployment
======================================

**Important Note**: your AI IDE expects the MCP configuration file at `<workspace>/.bob/mcp.json` (project root, not in the skills directory).
1. Validate FSL
2. Generate Flow from FSL
3. Configure Credentials
4. Exit
======================================
✓ Configuration loaded: http://localhost:5555
======================================
```

### First Time Setup

On first run, you'll be prompted to configure your server credentials:

```bash
./interactive-deploy.sh
```

The wizard will guide you through:
1. Server URL (e.g., http://localhost:5555)
2. Username (e.g., Administrator)
3. Password (hidden input)

Your credentials are saved to `.deployment-credentials.conf` with secure permissions (600).

### Command Line Mode

First, configure your credentials:

```bash
# First time setup
./interactive-deploy.sh config
```


#### Available MCP Tools (15 Total)

**Server Management:**
- `testConnection` - Test the connection to Integration Server and verify credentials

**Package & Folder Management:**
- `create_package` - Create a new package on Integration Server
- `activate_package` - Activate a package on Integration Server
- `create_folder` - Create a folder (namespace) inside a package
- `listPackages` - List all custom packages present in the Integration Server
- `getPackageServices` - Show all services available in a particular package

**Flow Service Tools:**
- `validate_fsl` - Validate Flow Service syntax
- `generate_flow` - Deploy Flow services from FSL to Integration Server
- `generate_fsl_from_service` - Extract FSL from existing services
- `bulk_generate_flows` - Deploy multiple services at once
- `execute_assets` - Execute a deployed asset and return results

**Git Integration Tools:**
- `export_package` - Export webMethods package as ZIP from Integration Server
- `create_git_repository` - Create repository on GitHub/GitLab/Bitbucket
- `push_package_to_git` - Complete workflow: export, extract, and push to Git
- `extract_package_zip` - Extract package ZIP to directory

Then use the script with command line arguments:

```bash
# Validate a file
./interactive-deploy.sh validate branchAsIf.flow

# Deploy a single file
./interactive-deploy.sh generate-flow branchAsIf.flow Default test:branchAsIF
```

## 📖 Menu Options

### 1. Validate FSL (Requires Configuration)

**Interactive Wizard Steps:**
1. Select the `.flow` file to validate
2. Confirm validation
3. View validation results

**What it does:**
- Validates FSL syntax
- Shows detailed error messages if validation fails
- Confirms file is ready for deployment

**Example:**
```
▶ Step 1: Select File
Enter flow file path [branchAsIf.flow]: myService.flow
✓ File found: myService.flow

▶ Step 2: Confirm
ℹ Ready to validate: myService.flow
Proceed? [Y/n]: Y

▶ Step 3: Validating...
✓ Validation successful
```

### 2. Generate Flow from FSL (Requires Configuration)

**Interactive Wizard Steps:**
1. Select the `.flow` file
2. **Package and Folder Setup** (NEW!)
   - Choose to create new or use existing package/folder
   - Automatically creates package and activates it
   - Creates folder inside the specified package
3. Configure service name
4. Review configuration
5. Deploy to server

**What it does:**
- Deploys a single `.flow` file to webMethods
- **Automatically creates packages and folders if needed**
- Creates the service in the specified package
- Provides detailed deployment feedback

**Example with Package/Folder Creation:**
```
▶ Step 1: Select File
Enter flow file path [branchAsIf.flow]: myService.flow
✓ File found: myService.flow

▶ Step 2: Package and Folder Setup
ℹ Choose how to configure package and folder:
  1. Create new package and folder
  2. Use existing package and folder

Select option [1-2]: 1

ℹ Creating new package and folder

Enter package name [Default]: MyPackage
Enter folder name [test]: services
ℹ Configuration:
  Package: MyPackage
  Folder:  services

Proceed with creation? [Y/n]: Y

ℹ Creating package: MyPackage
✓ Package created: MyPackage
ℹ Activating package: MyPackage
✓ Package activated: MyPackage
ℹ Creating folder: services in package: MyPackage
✓ Folder created: services
✓ Package and folder setup complete

▶ Step 3: Configure Service Name
Enter service name [services:myService]: services:myService
✓ Service: services:myService

▶ Step 4: Review Configuration
  File:    myService.flow
  Package: MyPackage
  Service: services:myService
  Server:  http://localhost:5555

Proceed with deployment? [Y/n]: Y

▶ Step 5: Deploying...
✓ Flow generated successfully
```

**Example with Existing Package/Folder:**
```
▶ Step 2: Package and Folder Setup
ℹ Choose how to configure package and folder:
  1. Create new package and folder
  2. Use existing package and folder

Select option [1-2]: 2

ℹ Using existing package and folder

Enter existing package name [Default]: MyPackage
Enter existing folder name [test]: services
✓ Will use: MyPackage:services
```

### 3. Configure Credentials

**Interactive Configuration Wizard:**

Sets up your webMethods server connection details.

**Steps:**
1. Enter server URL (e.g., http://localhost:5555)
2. Enter username (e.g., Administrator)
3. Enter password (hidden input)
4. Review and confirm
5. Credentials saved to `.deployment-credentials.conf`

**Security:**
- Configuration file has 600 permissions (owner read/write only)
- Password is stored in plain text in the config file
- Keep the config file secure and don't commit it to version control
- **For enhanced security with MCP integration**, see the [Security Best Practices](#-security-best-practices) section below

**Example:**
```
▶ Step 1: Server Configuration
Enter webMethods server URL [http://localhost:5555]: http://myserver:5555
✓ Server URL: http://myserver:5555

▶ Step 2: Authentication
Enter username [Administrator]: admin
✓ Username: admin
Enter password: ********
✓ Password: ********

▶ Step 3: Review Configuration

## 📦 Package and Folder Management

### Automatic Package/Folder Creation

The deployment script now supports automatic creation of packages and folders through webMethods API calls, eliminating the need for manual setup in the webMethods UI.

### API Endpoints Used

#### Create Package
```bash
GET http://localhost:5555/invoke/wm.server.packages:packageCreate?package=PackageName
```

#### Activate Package
```bash
GET http://localhost:5555/invoke/wm.server.packages:packageActivate?package=PackageName
```

#### Create Folder
```bash
POST http://localhost:5555/invoke/wm.server.ns:makeNode
Content-Type: application/json

{
  "node_nsName": "FolderName",
  "node_pkg": "PackageName",
  "node_type": "interface"
}
```

### How It Works

1. **User Choice**: When deploying, you're prompted to create new or use existing package/folder
2. **Package Creation**: If creating new, the script:
   - Checks if the package already exists
   - Creates the package if it doesn't exist
   - Activates the newly created package
3. **Folder Creation**: The script:
   - Creates the folder inside the specified package
   - Handles errors gracefully if folder already exists
4. **Deployment**: Proceeds with deploying flow services to the configured package:folder

### Benefits

- ✅ **No Manual Setup**: No need to create packages/folders in webMethods UI
- ✅ **Automated Workflow**: Complete deployment automation from start to finish
- ✅ **Flexible Options**: Choose between creating new or using existing resources
- ✅ **Error Handling**: Gracefully handles existing packages/folders
- ✅ **Custom Names**: Use any package and folder names you prefer

### Example Workflow

```bash
# Start deployment
./interactive-deploy.sh

# Select option 2 (Generate Flow from FSL)
# Choose option 1 (Create new package and folder)
# Enter: MyPackage
# Enter: myServices
# Script automatically:
#   - Creates MyPackage
#   - Activates MyPackage
#   - Creates myServices folder inside MyPackage
#   - Deploys your flow service to MyPackage:myServices
```

  Server:   http://myserver:5555
  Username: admin
  Password: ********

Save this configuration? [Y/n]: Y

✓ Configuration saved to: .deployment-credentials.conf
⚠ Keep this file secure! (permissions set to 600)
```

### 4. Exit

Exits the interactive menu with a friendly message.

## ⚙️ Configuration

### Configuration File

Credentials are stored in `.deployment-credentials.conf` in the same directory as the script.

**File format:**
```bash
# webMethods Server Configuration
BASE_URL="http://localhost:5555"
USERNAME="Administrator"
PASSWORD="manage"
```

### Security Considerations

- The configuration file is created with 600 permissions (owner read/write only)
- Passwords are stored in plain text - keep this file secure
- Add `.deployment-credentials.conf` to your `.gitignore` to avoid committing credentials

### Reconfiguring

To change your credentials:
1. Run the script and select option 3 (Configure Credentials)
2. Or delete `.deployment-credentials.conf` and run the script again
3. Or manually edit `.deployment-credentials.conf`

## 🎨 Output Features

### Color-Coded Messages

- 🟢 **Green (✓)**: Success messages
- 🔵 **Blue (ℹ)**: Information messages
- 🟡 **Yellow (⚠)**: Warning messages
- 🔴 **Red (✗)**: Error messages
- 🔵 **Cyan (▶)**: Step indicators

### Progress Tracking

For bulk deployments, you'll see:
- Current file being processed
- Progress counter (e.g., [3/15])
- Service name being created
- Success/failure indicator for each file
- Final summary with counts

## 📝 Examples

### Example 1: Deploy a Single Service

```bash
# Interactive mode
./interactive-deploy.sh
# Select option 2
# Follow the wizard prompts

# Command line mode
./interactive-deploy.sh generate-flow myService.flow MyPackage services:myService
```

### Example 2: Validate Before Deploying

```bash
# First validate
./interactive-deploy.sh validate myService.flow

# If validation passes, deploy
./interactive-deploy.sh generate-flow myService.flow MyPackage services:myService
```

### Example 3: Deploy Modified Service

```bash
# First validate the file
./interactive-deploy.sh validate myService.flow

# If validation passes, deploy
./interactive-deploy.sh generate-flow myService.flow MyPackage services:myService
```

## 🔧 Troubleshooting

### Connection Issues

If you see connection errors:

1. Check that webMethods IS is running
2. Verify the `BASE_URL` in the script
3. Confirm username/password are correct
4. Test connection: `curl -u Administrator:manage http://localhost:5555/invoke/wm.server/ping`

### Validation Failures

If validation fails:

1. Check FSL syntax in your `.flow` file
2. Ensure all required fields are present
3. Verify service signature is correct
4. Look for typos in step names (INVOKE, MAP, BRANCH, etc.)

### Deployment Failures

If deployment fails:

1. Ensure the target package exists
2. Check if service name is valid (format: `folder:serviceName`)
3. Verify you have permissions to create services
4. Check server logs for detailed errors

### File Not Found

If you get "File not found" errors:

1. Use absolute paths or paths relative to current directory
2. Ensure `.flow` extension is included
3. Check file permissions
4. Verify the file exists: `ls -la yourfile.flow`

### Package/Folder Creation Issues

If package or folder creation fails:

1. **Permission Errors**: Verify your user has permissions to create packages
   - Check user roles in webMethods Administrator
   - Ensure user has "Developer" or "Administrator" role

2. **Package Already Exists**: 
   - The script checks for existing packages and skips creation
   - If you see warnings, the package may already exist (this is normal)
   - Choose option 2 (Use existing) if you want to use an existing package

3. **Folder Creation Fails**:
   - Folder may already exist (script will ask if you want to continue)
   - Check if folder name contains invalid characters
   - Verify package was created and activated successfully

4. **Package Activation Fails**:
   - Package may have dependencies that aren't met
   - Check server logs for detailed error messages
   - Try activating manually in webMethods Administrator

5. **API Endpoint Not Found**:
   - Verify webMethods IS version supports these APIs
   - Check if the API endpoints are accessible
   - Test manually: `curl -u user:pass http://localhost:5555/invoke/wm.server.packages:packageList`


## ✨ Key Features

| Feature | Description |
|---------|-------------|
| Menu Options | 4 focused options with clear guidance |
| Command Line | Full command-line support for automation |
| Interactive Wizards | Step-by-step guidance for all operations |
| Validation Feedback | Enhanced with color-coded messages |
| Deployment Confirmation | Review configuration before deploying |
| Error Messages | Clear, formatted error messages with colors |
| Credential Management | Secure configuration file with 600 permissions |
| User Experience | Guided wizards with helpful prompts |

## 📚 Related Files

- **../examples/**: Example `.flow` files for testing
- **../grammar/**: FSL grammar documentation
- **FlowService.g4**: Flow Service grammar definition

## 🤝 Contributing

This script is part of the Designer DSL skills for webMethods. To contribute:

1. Test your changes with various `.flow` files
2. Ensure backward compatibility with command line mode
3. Keep the same menu structure and options
4. Add clear error messages and user feedback

## 📄 License

Part of the webMethods Designer DSL project.

## 🔗 Resources

- [FSL Grammar Guide](../grammar/flow-syntax-guide.txt)
- [Example Flow Files](../examples/)
- [webMethods Documentation](https://documentation.softwareag.com/)

---

**Version**: 1.0  
**Last Updated**: 2026-03-27  
**Maintained by**: Designer DSL Team

## 🤖 MCP Server Integration (NEW!)

### AI-Powered Deployment with your AI IDE

The deployer now includes an **MCP (Model Context Protocol) server** that enables AI-powered deployment through your AI IDE and other MCP-compatible tools. This provides a natural language interface to all deployment operations.

#### Features

- **15 Deployment Tools**: Validate, generate, and deploy services using natural language
- **Direct Integration Server API**: Makes REST API calls directly to your Integration Server
- **Zero Configuration**: Automatically installed with the VSIX extension
- **Secure Credentials**: Configure once, use everywhere

#### Quick Setup

1. **Install the Extension** (MCP server is bundled automatically)

2. **Configure Integration Server Details**:
   
   **Option A - Interactive (Recommended):**
   ```
   Command Palette → "wM-Flow-Pilot: Configure MCP Server for your AI IDE"
   ```
   
   **Option B - Manual:**
   ```bash
   cd ~/.bob/skills/wm-flow-pilot/deployer/mcp/
   cp mcp.json.template mcp.json
   # Edit mcp.json with your Integration Server details
   ```

3. **Use with your AI IDE**:
   ```
   "Validate the FSL syntax in myService.flow"
   "Deploy myService.flow to package MyPackage as services:myService"
   "Extract FSL code from the service test:calculateTotal"
   ```

#### Available MCP Tools

| Tool | Description |
|------|-------------|
| `testConnection` | Test the connection to Integration Server and verify credentials |
| `create_package` | Create a new package on Integration Server |
| `activate_package` | Activate a package on Integration Server |
| `create_folder` | Create a folder (namespace) inside a package |
| `listPackages` | List all custom packages present in the Integration Server |
| `getPackageServices` | Show all services available in a particular package |
| `validate_fsl` | Validate Flow Service syntax |
| `generate_flow` | Deploy Flow services from FSL |
| `generate_fsl_from_service` | Extract FSL from existing services |
| `bulk_generate_flows` | Deploy multiple services at once |
| `execute_assets` | Execute a deployed asset and return results |
| `export_package` | Export webMethods package as ZIP from Integration Server |
| `create_git_repository` | Create repository on GitHub/GitLab/Bitbucket |
| `push_package_to_git` | Complete workflow: export, extract, and push to Git |
| `extract_package_zip` | Extract package ZIP to directory |

#### Documentation

For detailed MCP server documentation, including security best practices, see [mcp/README.md](mcp/README.md)

---

## 🔒 Security Best Practices

### Credential Management

- Add `.bob/mcp.json` to `.gitignore` to avoid committing credentials
- Set restrictive file permissions: `chmod 600 .bob/mcp.json`
- Rotate credentials regularly

### Additional Security Measures

- **File Permissions**: Keep configuration files secure with appropriate permissions (chmod 600)
- **Network Security**: Use HTTPS for production Integration Servers
- **Version Control**: Add `.deployment-credentials.conf` and `.bob/mcp.json` to `.gitignore`
- **Git Tokens**: Use tokens with minimal required scopes and rotate them regularly

---
