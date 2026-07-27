# MCP Server for webMethods Developer Edition

## Overview

This MCP (Model Context Protocol) server provides AI-powered deployment tools for webMethods Integration Server. It enables your AI IDE and other MCP-compatible AI tools to interact directly with your Integration Server for validating, generating, deploying, and executing webMethods services.

## Features

### 15 Deployment Tools Available

#### Server Management
1. **testConnection** - Test the connection to Integration Server and verify credentials

#### Package & Folder Management
2. **create_package** - Create a new package on Integration Server
3. **activate_package** - Activate a package on Integration Server
4. **create_folder** - Create a folder (namespace) inside a package
5. **listPackages** - List all custom packages present in the Integration Server
6. **getPackageServices** - Show all services available in a particular package

#### Flow Service Tools
7. **validate_fsl** - Validate Flow Service Language (FSL) syntax
8. **generate_flow** - Deploy Flow services from FSL code to Integration Server
9. **generate_fsl_from_service** - Extract FSL from existing Flow services
10. **bulk_generate_flows** - Deploy multiple Flow services from a directory
11. **execute_assets** - Execute a deployed asset and return results

#### Git Integration Tools
12. **export_package** - Export webMethods package as ZIP from Integration Server
13. **create_git_repository** - Create repository on GitHub/GitLab/Bitbucket
14. **push_package_to_git** - Complete workflow: export, extract, and push to Git
15. **extract_package_zip** - Extract package ZIP to directory

## Installation

The MCP server is automatically installed when you install the webMethods Developer Edition VSIX extension. Files are placed in:

```
<workspace>/.bob/skills/wm-flow-pilot/deployer/mcp/
```

**Important**: your AI IDE expects the configuration file `mcp.json` to be in `<workspace>/.bob/mcp.json` (project root, not in the skills directory).

## Configuration

### Option 1: Interactive Configuration (Recommended)

1. **Open your project folder in VS Code** (required)
2. Open VS Code Command Palette (`Cmd+Shift+P` or `Ctrl+Shift+P`)
3. Run: **"wM-Flow-Pilot: Configure MCP Server for your AI IDE"**
4. Enter your Integration Server details:
   - Server URL (e.g., `http://localhost:5555`)
   - Username (e.g., `Administrator`)
   - Password
5. Configuration is saved automatically to `<workspace>/.bob/mcp.json`

### Option 2: Manual Configuration

1. Navigate to your project root and copy the template:
   ```bash
   cd /path/to/your/project
   cp .bob/skills/wm-flow-pilot/deployer/mcp/mcp.json.template .bob/mcp.json
   ```

2. Edit `.bob/mcp.json` and update the Integration Server details:
   ```json
   {
     "mcpServers": {
       "wm-flow-pilot-mcp-server": {
         "command": "node",
         "args": ["${workspaceFolder}/.bob/skills/wm-flow-pilot/deployer/mcp/lib/mcp-fsl-server.js"],
         "env": {
           "IS_BASE_URL": "http://localhost:5555",
           "IS_USERNAME": "Administrator",
           "IS_PASSWORD": "your-actual-password",
           "GIT_USERNAME": "your-github-username",
           "GIT_TOKEN": "your-git-token",
           "GIT_PROVIDER": "github",
           "GIT_EMAIL": "optional-email@example.com"
         }
       }
     }
   }
   ```

**Note**: your AI IDE will resolve `${workspaceFolder}` to your project's root directory automatically.

## Usage with your AI IDE

Once configured, your AI IDE automatically detects the MCP server. You can use natural language to interact with your Integration Server:

### Example Prompts

**Test Connection:**
```
Test the connection to Integration Server
Check if the server is reachable
Verify my Integration Server credentials
```

**List Packages and Services:**
```
List all packages on the Integration Server
Show me all services in the MyProject package
What packages are available?
Get all services from the Default package
```

**Create Package and Folder:**
```
Create a package called MyProject
Activate the MyProject package
Create a folder called services in MyProject package
```

**Validate a Flow Service:**
```
Validate the FSL syntax in myService.flow
```

**Deploy a Flow Service:**
```
Deploy myService.flow to package MyProject as services:myService
```

**Execute a Flow Service:**
```
Execute the service services:myService
Execute services:calculateTotal with input amount=100 and tax=10
```

**Generate FSL from existing service:**
```
Extract FSL code from the service test:calculateTotal
```

**Bulk Deploy:**
```
Deploy all .flow files in the current directory to package MyPackage under folder services
```

**Complete Workflow:**
```
Create package MyProject, activate it, create folder services, then deploy myService.flow to MyProject as services:myService
```

**Export Package:**
```
Export the MyPackage package as a ZIP file
```

**Create Git Repository:**
```
Create a new GitHub repository called MyPackage
Create a private GitLab repository called MyProject
```

**Push Package to Git (Complete Workflow):**
```
Export MyPackage and push it to GitHub repository MyPackage
Push MyPackage to GitLab repository MyProject with commit message "v1.0 release"
Export and backup MyPackage to Bitbucket repository MyPackage-backup
```

**Push with Repository Creation:**
```
Export MyPackage, create a private GitHub repository, and push the code
```

**Extract Package ZIP:**
```
Extract the package ZIP at /tmp/MyPackage.zip to /tmp/extracted
```

## Architecture

```
┌─────────────────┐
│   your AI IDE       │
│  (AI Assistant) │
└────────┬────────┘
         │
         │ MCP Protocol
         │
┌────────▼────────────────────┐
│  mcp-fsl-server.js          │
│  (MCP Server)               │
│  - 15 deployment tools      │
│  - Server management        │
│  - Package management       │
│  - Service execution        │
│  - Direct REST API calls    │
└────────┬────────────────────┘
         │
         │ REST API
         │
┌────────▼────────────────────┐
│  webMethods Integration     │
│  Server                     │
│  - FSL RAD API              │
│  - Package Management API   │
│  - Service Invocation       │
└─────────────────────────────┘
```

## Environment Variables

The MCP server uses these environment variables (configured in `mcp.json`):

### Integration Server Configuration
- **IS_BASE_URL** - Integration Server URL (default: `http://localhost:5555`)
- **IS_USERNAME** - Integration Server username (default: `Administrator`)
- **IS_PASSWORD** - Integration Server password (default: `manage`)
- **IS_API_PATH** - API path (default: `/rad/wm.dsl.api:fslRAD`)

### Git Configuration
- **GIT_USERNAME** - Your Git provider username (required for Git operations)
- **GIT_TOKEN** - Personal access token for authentication (required for Git operations)
  - GitHub: Create at https://github.com/settings/tokens (needs `repo` scope)
  - GitLab: Create at https://gitlab.com/-/profile/personal_access_tokens (needs `api` scope)
  - Bitbucket: Create at https://bitbucket.org/account/settings/app-passwords/
- **GIT_PROVIDER** - Git provider: `github`, `gitlab`, or `bitbucket` (default: `github`)
- **GIT_EMAIL** - Git commit email (optional, auto-generated if not provided)

## Troubleshooting

### MCP Server Not Detected

1. **Check Configuration Location**: Verify `mcp.json` exists in `<workspace>/.bob/mcp.json` (NOT in the skills directory)
2. **Open Project Folder**: Ensure you have opened the project folder in VS Code/your AI IDE
3. **Verify File Path**: Check that the `args` path in `mcp.json` points to the correct location of `mcp-fsl-server.js`
4. **Restart your AI IDE**: Always restart your AI IDE after configuration changes
5. **Check Bob Logs**: Look for MCP server loading errors in your AI IDE logs

### Connection Errors

1. Verify Integration Server is running:
   ```bash
   curl http://localhost:5555/invoke/wm.server/ping
   ```

2. Check credentials are correct in `mcp.json`

3. Verify the server URL format (include `http://` or `https://`)

### Validation/Deployment Failures

1. Check FSL syntax in your `.flow` files
2. Verify the target package exists on Integration Server
3. Ensure you have permissions to create services
4. Check Integration Server logs for detailed errors

### Permission Issues

1. Verify your user has "Developer" or "Administrator" role
2. Check ACLs on the target package
3. Ensure the package is not locked

### Git Integration Issues

1. **Git Credentials Not Configured**:
   - Ensure `GIT_USERNAME` and `GIT_TOKEN` are set in `mcp.json`
   - Verify token has correct permissions (repo scope for GitHub)

2. **Repository Creation Fails**:
   - Check if repository already exists
   - Verify token has permission to create repositories
   - For GitLab/Bitbucket, ensure correct API endpoint

3. **Push Fails**:
   - Verify Git is installed and available in PATH
   - Check repository exists or set `create_repo: true`
   - Ensure no conflicts with existing branches

4. **Package Export Fails**:
   - Verify package exists on Integration Server
   - Check Integration Server connectivity
   - Ensure sufficient disk space for temporary files

5. **ZIP Extraction Fails**:
   - Verify `unzip` command is available in PATH
   - Check file permissions on target directory
   - Ensure ZIP file is valid

## File Structure

```
<workspace>/
└── .bob/
    ├── mcp.json                          # ← your AI IDE reads from HERE
    └── skills/
        └── wm-flow-pilot/
            └── deployer/
                └── mcp/
                    ├── mcp-fsl-server.js       # MCP server implementation
                    ├── mcp.json.template       # Configuration template
                    ├── package.json            # Node.js dependencies
                    ├── node_modules/           # Bundled MCP SDK
                    └── README.md              # This file
```

**Important**: your AI IDE reads `mcp.json` from `<workspace>/.bob/mcp.json` (project root), not from the skills directory.

## Security Considerations

### Best Practices for Credential Management

- Add `.bob/mcp.json` to `.gitignore` to avoid committing credentials
- Set restrictive file permissions: `chmod 600 .bob/mcp.json`
- Rotate credentials regularly

### Additional Security Measures

- **File Permissions**: Keep `.bob/mcp.json` secure with appropriate file permissions (chmod 600)
- **Network Security**: Use HTTPS for production Integration Servers
- **Access Control**: Ensure proper ACLs are configured on Integration Server
- **Version Control**: Add `.bob/mcp.json` to `.gitignore` to avoid committing credentials
- **Git Token Security**:
  - Use tokens with minimal required scopes (e.g., `repo` for GitHub)
  - Rotate tokens regularly
  - Never commit tokens to version control
- **Temporary Files**: Package exports create temporary files that are automatically cleaned up after operations

## Advanced Usage

### Custom API Path

If your Integration Server uses a custom API path, update `IS_API_PATH` in `mcp.json`:

```json
"env": {
  "IS_BASE_URL": "http://localhost:5555",
  "IS_USERNAME": "Administrator",
  "IS_PASSWORD": "your-password",
  "IS_API_PATH": "/custom/path/to/fslRAD"
}
```

### HTTPS with Self-Signed Certificates

The MCP server automatically accepts self-signed certificates. For production, ensure proper SSL/TLS configuration.

### Multiple Integration Servers

To work with multiple Integration Servers, you can:
1. Create multiple MCP server configurations
2. Switch between configurations by updating `mcp.json`
3. Use the interactive configuration command to quickly switch servers

## Support

For issues, questions, or contributions:
- Check the main [deployer README](../README.md)
- Review [FSL grammar documentation](../../references/flow-grammar.md)
- See [example files](../../examples/)

## Version

- **MCP Server Version**: 2.4.0
- **MCP SDK Version**: 1.0.0
- **Last Updated**: 2026-07-14
- **New in 2.4.0**: Removed JDBC Adapter, FlatFile Schema, and Document Type tools; now FlowService-focused
- **New in 2.3.0**: Server management tool (testConnection)
- **New in 2.2.0**: Package discovery tools (listPackages, getPackageServices)
- **New in 2.1.0**: Git integration tools (export_package, create_git_repository, push_package_to_git, extract_package_zip)

---

**Made with Bob** 🤖
