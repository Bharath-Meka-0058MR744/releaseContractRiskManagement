const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Configuration from environment variables
// Normalise IS_BASE_URL: if the user supplies a bare host:port (no scheme), prepend http://
const _rawUrl = process.env.IS_BASE_URL || 'http://localhost:5555';
const IS_BASE_URL = /^https?:\/\//i.test(_rawUrl) ? _rawUrl : `http://${_rawUrl}`;
const IS_USERNAME = process.env.IS_USERNAME || 'Administrator';
const IS_PASSWORD = process.env.IS_PASSWORD || 'password';
const IS_API_PATH = process.env.IS_API_PATH || '/rad/wm.dsl.api:fslRAD';

// Parse base URL
const urlObj = new URL(IS_BASE_URL);
const isHttps = urlObj.protocol === 'https:';
const httpModule = isHttps ? https : http;

// Git Configuration from environment variables
const GIT_USERNAME = process.env.GIT_USERNAME || '';
const GIT_TOKEN = process.env.GIT_TOKEN || '';
const GIT_PROVIDER = process.env.GIT_PROVIDER || 'github';
const GIT_EMAIL = process.env.GIT_EMAIL || '';

// Helper function to make REST API calls
function makeApiCall(endpoint, payload, customPath = null, method = 'POST', acceptType = null) {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${IS_USERNAME}:${IS_PASSWORD}`).toString('base64');
    const fullPath = customPath || `${IS_API_PATH}/${endpoint}`;

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: fullPath,
      method: method,
      headers: {
        'Authorization': `Basic ${auth}`
      }
    };

    if (method === 'POST' && payload) {
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(payload));
    }

    if (acceptType) {
      options.headers['Accept'] = acceptType;
    }

    if (isHttps) {
      options.rejectUnauthorized = false;
    }

    const req = httpModule.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        // Check for HTTP error status codes
        if (res.statusCode >= 400) {
          resolve({
            statusCode: res.statusCode,
            data: {
              error: `HTTP ${res.statusCode} error`,
              message: `Server returned ${res.statusCode} status`,
              rawResponse: data,
              statusMessage: res.statusMessage
            }
          });
          return;
        }

        // Try to parse JSON response
        try {
          const jsonData = JSON.parse(data);
          resolve({ statusCode: res.statusCode, data: jsonData });
        } catch (e) {
          // If JSON parsing fails, return error object with raw data
          resolve({
            statusCode: res.statusCode,
            data: {
              error: 'Failed to parse response',
              rawResponse: data,
              parseError: e.message,
              hint: data.length === 0 ? 'Server returned empty response' : 'Response is not valid JSON'
            }
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (method === 'POST' && payload) {
      req.write(JSON.stringify(payload));
    }
    req.end();
  });
}

// Helper function to interpret validation response
function interpretValidationResponse(apiResponse) {
  const { statusCode, data } = apiResponse;
  
  // Handle HTTP errors
  if (data.error && data.error.startsWith('HTTP')) {
    return {
      statusCode: statusCode,
      data: {
        success: false,
        message: `${data.error}: ${data.message}`,
        details: data,
        hint: 'Check if the Integration Server is running and the API endpoint is accessible'
      }
    };
  }
  
  // Handle parse errors
  if (data.error === 'Failed to parse response') {
    let message = 'Server returned invalid response';
    if (data.hint) {
      message += ` - ${data.hint}`;
    }
    return {
      statusCode: statusCode,
      data: {
        success: false,
        message: message,
        details: data,
        hint: 'This may indicate a server configuration issue or incorrect API endpoint'
      }
    };
  }
  
  // Check for SUCCESS status or isValid flag or errorCount === 0
  const isSuccess = data.status === 'SUCCESS' ||
                   data.isValid === true ||
                   (data.errorCount !== undefined && parseInt(data.errorCount) === 0);
  
  if (isSuccess) {
    return {
      statusCode: statusCode,
      data: {
        success: true,
        message: 'Validation successful',
        details: data
      }
    };
  } else {
    // Build detailed error message
    let errorMessage = data.message || 'Validation failed';
    
    // Add error count if available
    if (data.errorCount !== undefined && parseInt(data.errorCount) > 0) {
      errorMessage += ` (${data.errorCount} error${parseInt(data.errorCount) > 1 ? 's' : ''})`;
    }
    
    // Add specific errors if available
    if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
      errorMessage += '\n\nErrors:\n' + data.errors.map((err, idx) =>
        `${idx + 1}. ${err.message || err}`
      ).join('\n');
    }
    
    // If no detailed errors but we have raw response data, include it
    if (!data.errors && !data.message && data.rawResponse) {
      errorMessage += '\n\nRaw response: ' + data.rawResponse;
    }
    
    return {
      statusCode: statusCode,
      data: {
        success: false,
        message: errorMessage,
        details: data
      }
    };
  }
}

// Helper function to get Git configuration
function getGitConfig() {
  if (!GIT_USERNAME || !GIT_TOKEN) {
    throw new Error('Git credentials not configured. Set GIT_USERNAME and GIT_TOKEN environment variables.');
  }

  return {
    username: GIT_USERNAME,
    token: GIT_TOKEN,
    provider: GIT_PROVIDER,
    email: GIT_EMAIL || `${GIT_USERNAME}@users.noreply.${GIT_PROVIDER}.com`
  };
}

// Helper function to sanitize shell input
function sanitizeForShell(value) {
  return value.replace(/"/g, '\\"');
}

// Helper function to mask token in output
function maskToken(value, token) {
  if (!token) return value;
  return value.split(token).join('***');
}

// Helper function to build Git remote URL
function buildRemoteUrl(gitConfig, repoName) {
  const { username, token, provider } = gitConfig;
  const hosts = {
    github: 'github.com',
    gitlab: 'gitlab.com',
    bitbucket: 'bitbucket.org'
  };

  const host = hosts[provider];
  if (!host) {
    throw new Error(`Unsupported Git provider: ${provider}`);
  }

  return `https://${username}:${token}@${host}/${username}/${repoName}.git`;
}

// Helper function to make Git provider API calls
function makeGitApiCall(provider, endpoint, method, payload, token) {
  return new Promise((resolve, reject) => {
    const hosts = {
      github: 'api.github.com',
      gitlab: 'gitlab.com',
      bitbucket: 'api.bitbucket.org'
    };

    const hostname = hosts[provider];
    if (!hostname) {
      return reject(new Error(`Unsupported provider: ${provider}`));
    }

    const options = {
      hostname: hostname,
      port: 443,
      path: endpoint,
      method: method,
      headers: {
        'User-Agent': 'webMethods-MCP-Server',
        'Accept': 'application/json'
      }
    };

    if (provider === 'github') {
      options.headers['Authorization'] = `token ${token}`;
    } else if (provider === 'gitlab') {
      options.headers['Authorization'] = `Bearer ${token}`;
    } else if (provider === 'bitbucket') {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (method === 'POST' && payload) {
      const payloadStr = JSON.stringify(payload);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(payloadStr);
    }

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ statusCode: res.statusCode, data: jsonData });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (method === 'POST' && payload) {
      req.write(JSON.stringify(payload));
    }
    req.end();
  });
}

// Helper function to export package as ZIP
async function exportPackageAsZip(packageName, outputPath) {
  const payload = { pkgname: packageName };

  const result = await makeApiCall(
    'exportPackage',
    payload,
    '/invoke/wm.server.ns/exportPackage',
    'POST'
  );

  if (result.statusCode !== 200) {
    throw new Error(`Export failed: HTTP ${result.statusCode}`);
  }

  const zipData = result.data?.zipdata;
  if (!zipData || typeof zipData !== 'string') {
    throw new Error('Export failed: zipdata missing from response');
  }

  const zipBuffer = Buffer.from(zipData, 'base64');
  if (zipBuffer.length === 0) {
    throw new Error('Export failed: zipdata decoded to empty archive');
  }

  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, zipBuffer);

  const fileHandle = fs.openSync(outputPath, 'r');
  try {
    const signature = Buffer.alloc(2);
    fs.readSync(fileHandle, signature, 0, 2, 0);
    if (signature.toString() !== 'PK') {
      throw new Error('Exported file is not a valid ZIP archive');
    }
  } finally {
    fs.closeSync(fileHandle);
  }

  return {
    success: true,
    zipPath: outputPath,
    size: zipBuffer.length
  };
}

// Helper function to extract ZIP file
async function extractZip(zipPath, targetDir) {
  if (!fs.existsSync(zipPath)) {
    throw new Error(`ZIP file not found: ${zipPath}`);
  }

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  await execAsync(`unzip -o "${zipPath}" -d "${targetDir}"`);

  return {
    success: true,
    targetDir: targetDir
  };
}

// Helper function to create Git repository
async function createGitRepository(gitConfig, repoName, isPrivate, description) {
  const { provider, token } = gitConfig;

  let endpoint, payload;

  if (provider === 'github') {
    endpoint = '/user/repos';
    payload = {
      name: repoName,
      description: description || `webMethods package: ${repoName}`,
      private: isPrivate,
      auto_init: false
    };
  } else if (provider === 'gitlab') {
    endpoint = '/api/v4/projects';
    payload = {
      name: repoName,
      description: description || `webMethods package: ${repoName}`,
      visibility: isPrivate ? 'private' : 'public'
    };
  } else if (provider === 'bitbucket') {
    endpoint = `/2.0/repositories/${gitConfig.username}/${repoName}`;
    payload = {
      scm: 'git',
      is_private: isPrivate,
      description: description || `webMethods package: ${repoName}`
    };
  }

  const result = await makeGitApiCall(provider, endpoint, 'POST', payload, token);

  if (result.statusCode === 201 || result.statusCode === 200) {
    return {
      success: true,
      message: `Repository '${repoName}' created successfully`,
      repoUrl: result.data.html_url || result.data.web_url || result.data.links?.html?.href
    };
  } else if (result.statusCode === 422 || result.statusCode === 400) {
    return {
      success: true,
      message: `Repository '${repoName}' already exists`,
      repoUrl: `https://${provider}.com/${gitConfig.username}/${repoName}`
    };
  } else {
    throw new Error(`Failed to create repository: ${result.data.message || result.statusCode}`);
  }
}

// Helper function to initialize and push Git repository
async function initAndPushGit(repoPath, gitConfig, repoName, commitMessage, branch) {
  const remoteUrl = buildRemoteUrl(gitConfig, repoName);
  const maskedRemoteUrl = maskToken(remoteUrl, gitConfig.token);

  try {
    const gitDir = path.join(repoPath, '.git');
    const isGitRepo = fs.existsSync(gitDir);

    if (!isGitRepo) {
      await execAsync(`git init -b ${branch}`, { cwd: repoPath });
      await execAsync(`git remote add origin "${sanitizeForShell(remoteUrl)}"`, { cwd: repoPath });
    } else {
      try {
        await execAsync(`git remote set-url origin "${sanitizeForShell(remoteUrl)}"`, { cwd: repoPath });
      } catch {
        await execAsync(`git remote add origin "${sanitizeForShell(remoteUrl)}"`, { cwd: repoPath });
      }
    }

    await execAsync(`git config user.name "${sanitizeForShell(gitConfig.username)}"`, { cwd: repoPath });
    await execAsync(`git config user.email "${sanitizeForShell(gitConfig.email)}"`, { cwd: repoPath });

    await execAsync('git add .', { cwd: repoPath });

    try {
      const { stdout } = await execAsync('git status --porcelain', { cwd: repoPath });
      if (!stdout.trim()) {
        return {
          success: true,
          message: 'No changes to commit',
          remoteUrl: maskedRemoteUrl
        };
      }
    } catch (error) {
      // Continue with commit if status check fails
    }

    await execAsync(`git commit -m "${sanitizeForShell(commitMessage)}"`, { cwd: repoPath });

    try {
      await execAsync(`git branch -M ${branch}`, { cwd: repoPath });
      await execAsync(`git push -u origin ${branch} --force`, { cwd: repoPath });
    } catch (error) {
      await execAsync('git branch -M master', { cwd: repoPath });
      await execAsync('git push -u origin master --force', { cwd: repoPath });
      branch = 'master';
    }

    return {
      success: true,
      message: `Package pushed to ${gitConfig.provider} successfully`,
      remoteUrl: maskedRemoteUrl,
      branch: branch
    };
  } catch (error) {
    throw new Error(`Git operation failed: ${error.message}`);
  }
}

// Helper function for complete push workflow
async function pushPackageToGitWorkflow(packageName, repoName, provider, commitMessage, createRepo, isPrivate, branch) {
  const gitConfig = getGitConfig();
  if (provider) {
    gitConfig.provider = provider;
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webmethods-git-'));
  const zipPath = path.join(tempDir, `${packageName}.zip`);
  const extractDir = path.join(tempDir, packageName);

  try {
    if (createRepo) {
      await createGitRepository(gitConfig, repoName, isPrivate, `webMethods package: ${packageName}`);
    }

    await exportPackageAsZip(packageName, zipPath);
    await extractZip(zipPath, extractDir);
    const pushResult = await initAndPushGit(extractDir, gitConfig, repoName, commitMessage, branch);

    return {
      success: true,
      message: pushResult.message,
      repoUrl: pushResult.remoteUrl,
      branch: pushResult.branch,
      packageName: packageName
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (error) {
      console.error(`Warning: Failed to cleanup temp directory: ${error.message}`);
    }
  }
}

// Helper function to read file content
function readFileContent(filePath) {
  try {
    const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
    return fs.readFileSync(absolutePath, 'utf8');
  } catch (error) {
    throw new Error(`Failed to read file ${filePath}: ${error.message}`);
  }
}

function getDeployerTools() {
  return [
    {
      name: 'generate_flow',
      description: 'Deploy Flow service from FSL code to Integration Server',
      inputSchema: {
        type: 'object',
        properties: {
          flow_file: {
            type: 'string',
            description: 'Path to the .flow file containing FSL code',
          },
          package_name: {
            type: 'string',
            description: 'Target package name (e.g., Default)',
            default: 'Default',
          },
          service_name: {
            type: 'string',
            description: 'Service name in format folder:serviceName (e.g., test:myService)',
          },
          ifcName: {
            type: 'string',
            description: 'Interface name (folder name) where the service will be created',
          },
          flowName: {
            type: 'string',
            description: 'Flow service name (without folder prefix)',
          },
        },
        required: ['flow_file', 'ifcName', 'flowName'],

      },
    },
    {
      name: 'validate_flow',
      description: 'Validate FSL (Flow Service Language) syntax against Integration Server without deploying. Returns validation status, error count, and detailed error messages.',
      inputSchema: {
        type: 'object',
        properties: {
          flow_file: {
            type: 'string',
            description: 'Path to the .flow file containing FSL code to validate',
          },
        },
        required: ['flow_file'],
      },
    },
    {
      name: 'setup_package_folder',
      description: 'Orchestrated setup: create (or reuse) a package on Integration Server, activate it, and create a folder inside it — all in one step.',
      inputSchema: {
        type: 'object',
        properties: {
          package_name: {
            type: 'string',
            description: 'Target package name (will be created if it does not exist)',
          },
          folder_name: {
            type: 'string',
            description: 'Folder (namespace) to create inside the package',
          },
          create_new: {
            type: 'boolean',
            description: 'When true, creates the package and folder; when false, activates the existing package and ensures the folder exists',
            default: true,
          },
        },
        required: ['package_name', 'folder_name'],
      },
    },
    {
      name: 'create_package',
      description: 'Create a new package on Integration Server. After creating the package, you must use the activate_package tool to activate it before it can be used.',
      inputSchema: {
        type: 'object',
        properties: {
          package_name: {
            type: 'string',
            description: 'Name of the package to create',
          },
        },
        required: ['package_name'],
      },
    },
    {
      name: 'activate_package',
      description: 'Activate a package on Integration Server',
      inputSchema: {
        type: 'object',
        properties: {
          package_name: {
            type: 'string',
            description: 'Name of the package to activate',
          },
        },
        required: ['package_name'],
      },
    },
    {
      name: 'create_folder',
      description: 'Create a folder (namespace) inside a package on Integration Server',
      inputSchema: {
        type: 'object',
        properties: {
          folder_name: {
            type: 'string',
            description: 'Name of the folder to create',
          },
          package_name: {
            type: 'string',
            description: 'Package where folder will be created',
          },
        },
        required: ['folder_name', 'package_name'],
      },
    },
    {
      name: 'execute_assets',
      description: 'Execute any deployed webMethods asset (FlowService, JavaService, etc.) on Integration Server using POST with JSON payload and return the results',
      inputSchema: {
        type: 'object',
        properties: {
          folder_name: {
            type: 'string',
            description: 'Folder/namespace containing the service',
          },
          service_name: {
            type: 'string',
            description: 'Name of the service to execute (any service type)',
          },
          input_params: {
            type: 'object',
            description: 'Input parameters as JSON object (sent in POST body)',
            additionalProperties: true,
          },
        },
        required: ['folder_name', 'service_name'],
      },
    },
    {
      name: 'export_package',
      description: 'Export a webMethods package as ZIP file from Integration Server',
      inputSchema: {
        type: 'object',
        properties: {
          package_name: {
            type: 'string',
            description: 'Name of the package to export',
          },
          output_path: {
            type: 'string',
            description: 'Optional: Path to save ZIP file (default: temp directory)',
          },
        },
        required: ['package_name'],
      },
    },
    {
      name: 'create_git_repository',
      description: 'Create a new repository on GitHub/GitLab/Bitbucket',
      inputSchema: {
        type: 'object',
        properties: {
          repo_name: {
            type: 'string',
            description: 'Repository name',
          },
          provider: {
            type: 'string',
            description: 'Git provider: github, gitlab, or bitbucket',
            enum: ['github', 'gitlab', 'bitbucket'],
          },
          is_private: {
            type: 'boolean',
            description: 'Create as private repository',
            default: false,
          },
          description: {
            type: 'string',
            description: 'Repository description',
          },
        },
        required: ['repo_name'],
      },
    },
    {
      name: 'push_package_to_git',
      description: 'Complete workflow: Export package from Integration Server, extract, and push to Git repository',
      inputSchema: {
        type: 'object',
        properties: {
          package_name: {
            type: 'string',
            description: 'Package name to export and push',
          },
          repo_name: {
            type: 'string',
            description: 'Target Git repository name',
          },
          provider: {
            type: 'string',
            description: 'Git provider: github, gitlab, or bitbucket',
            enum: ['github', 'gitlab', 'bitbucket'],
          },
          commit_message: {
            type: 'string',
            description: 'Commit message',
            default: 'Update package',
          },
          create_repo: {
            type: 'boolean',
            description: 'Create repository if it does not exist',
            default: false,
          },
          is_private: {
            type: 'boolean',
            description: 'Create as private repository (if creating)',
            default: false,
          },
          branch: {
            type: 'string',
            description: 'Branch name',
            default: 'main',
          },
        },
        required: ['package_name', 'repo_name'],
      },
    },
    {
      name: 'extract_package_zip',
      description: 'Extract a package ZIP file to a directory',
      inputSchema: {
        type: 'object',
        properties: {
          zip_path: {
            type: 'string',
            description: 'Path to ZIP file',
          },
          target_dir: {
            type: 'string',
            description: 'Directory to extract to',
          },
        },
        required: ['zip_path', 'target_dir'],
      },
    },
    {
      name: 'listPackages',
      description: 'List all custom packages present in the Integration Server',
      inputSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
    {
      name: 'getPackageServices',
      description: 'Show all services available in a particular package',
      inputSchema: {
        type: 'object',
        properties: {
          package: {
            type: 'string',
            description: 'Name of the package to get services from',
          },
        },
        required: ['package'],
      },
    },
    {
      name: 'testConnection',
      description: 'Test the connection to Integration Server and verify credentials',
      inputSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
    }
  ];
}

async function handleDeployerToolCall(name, args) {
  let result;
  let payload;

  switch (name) {
    case 'generate_flow':
      const flowText = readFileContent(args.flow_file);
      payload = {
        packageName: args.package_name || 'Default',
        fslString: flowText
      };

      // Add optional ifcName and flowName if provided
      if (args.ifcName) {
        payload.ifcName = args.ifcName;
      }
      if (args.flowName) {
        payload.flowName = args.flowName;
      }

      // Use the new API endpoint: /invoke/wm.server.flowGen/generateFromFSLString
      result = await makeApiCall('generateFromFSLString', payload, '/invoke/wm.server.flowGen/generateFromFSLString');

      // Interpret deployment response: check isSuccessful / status fields
      if (result.data) {
        const d = result.data;
        const succeeded = d.isSuccessful === true || d.status === 'success' || d.status === 'SUCCESS';
        const failed = d.isSuccessful === false || (d.status && d.status !== 'success' && d.status !== 'SUCCESS');
        if (succeeded) {
          result.data.deploymentSuccess = true;
          result.data.deploymentMessage = `FlowService deployed successfully${d.node ? `: ${d.node}` : ''}`;
        } else if (failed) {
          result.data.deploymentSuccess = false;
          result.data.deploymentMessage = d.message || `Deployment failed (status=${d.status})`;
        }
      }
      return result;

    case 'validate_flow':
      const dslText = readFileContent(args.flow_file);
      result = await makeApiCall('validate', { dslText }, '/invoke/wm.dsl/validate');

      if (result.data) {
        const v = result.data;
        const isValid =
          v.status === 'SUCCESS' ||
          v.isValid === true ||
          (v.errorCount !== undefined && parseInt(v.errorCount) === 0);

        let message = isValid ? 'Validation passed' : (v.message || 'Validation failed');
        if (!isValid && v.errorCount !== undefined && parseInt(v.errorCount) > 0) {
          message += ` (${v.errorCount} error${parseInt(v.errorCount) > 1 ? 's' : ''})`;
        }
        if (!isValid && Array.isArray(v.errors) && v.errors.length > 0) {
          message += '\n\nErrors:\n' + v.errors.map((e, i) => `${i + 1}. ${e.message || e}`).join('\n');
        }
        result.data.validationSuccess = isValid;
        result.data.validationMessage = message;
      }
      return result;

    case 'setup_package_folder':
      const createNew = args.create_new !== false;
      const setupSteps = [];

      if (createNew) {
        // Create package
        const createPkgResult = await makeApiCall(
          'packageCreate', null,
          `/invoke/wm.server.packages:packageCreate?package=${encodeURIComponent(args.package_name)}`,
          'GET'
        );
        setupSteps.push({ step: 'create_package', statusCode: createPkgResult.statusCode, data: createPkgResult.data });
      }

      // Activate package (always — ensures it is loaded)
      const activatePkgResult = await makeApiCall(
        'packageActivate', null,
        `/invoke/wm.server.packages:packageActivate?package=${encodeURIComponent(args.package_name)}`,
        'GET'
      );
      setupSteps.push({ step: 'activate_package', statusCode: activatePkgResult.statusCode, data: activatePkgResult.data });

      // Create folder
      const folderResult = await makeApiCall(
        'makeNode',
        { node_nsName: args.folder_name, node_pkg: args.package_name, node_type: 'interface' },
        '/invoke/wm.server.ns:makeNode',
        'POST'
      );
      setupSteps.push({ step: 'create_folder', statusCode: folderResult.statusCode, data: folderResult.data });

      // Determine overall success from folder creation (last meaningful step)
      const folderOk = folderResult.statusCode === 200 &&
        folderResult.data && String(folderResult.data.status) === 'true';

      return {
        statusCode: folderOk ? 200 : folderResult.statusCode,
        data: {
          success: folderOk,
          packageName: args.package_name,
          folderName: args.folder_name,
          message: folderOk
            ? `Package '${args.package_name}' and folder '${args.folder_name}' are ready`
            : `Setup incomplete — check steps for details`,
          steps: setupSteps,
        }
      };

    case 'create_package':
      return await makeApiCall(
        'packageCreate',
        null,
        `/invoke/wm.server.packages:packageCreate?package=${encodeURIComponent(args.package_name)}`,
        'GET'
      );

    case 'activate_package':
      return await makeApiCall(
        'packageActivate',
        null,
        `/invoke/wm.server.packages:packageActivate?package=${encodeURIComponent(args.package_name)}`,
        'GET'
      );

    case 'create_folder':
      payload = {
        node_nsName: args.folder_name,
        node_pkg: args.package_name,
        node_type: 'interface'
      };
      return await makeApiCall('makeNode', payload, '/invoke/wm.server.ns:makeNode', 'POST');

    case 'execute_assets':
      const invokeUrl = `/invoke/${args.folder_name}/${args.service_name}`;
      const inputPayload = args.input_params || {};
      return await makeApiCall('invokeService', inputPayload, invokeUrl, 'POST', 'application/json');

    case 'export_package':
      const outputPath = args.output_path || path.join(os.tmpdir(), `${args.package_name}.zip`);
      const exportResult = await exportPackageAsZip(args.package_name, outputPath);
      return {
        statusCode: 200,
        data: {
          success: exportResult.success,
          zipPath: exportResult.zipPath,
          size: exportResult.size,
          message: `Package '${args.package_name}' exported successfully to ${exportResult.zipPath}`
        }
      };

    case 'create_git_repository':
      const gitConfig = getGitConfig();
      const repoProvider = args.provider || gitConfig.provider;
      gitConfig.provider = repoProvider;
      const createResult = await createGitRepository(
        gitConfig,
        args.repo_name,
        args.is_private || false,
        args.description
      );
      return {
        statusCode: 200,
        data: {
          success: createResult.success,
          message: createResult.message,
          repoUrl: createResult.repoUrl,
          provider: repoProvider
        }
      };

    case 'push_package_to_git':
      const pushResult = await pushPackageToGitWorkflow(
        args.package_name,
        args.repo_name,
        args.provider,
        args.commit_message || `Update package ${args.package_name}`,
        args.create_repo || false,
        args.is_private || false,
        args.branch || 'main'
      );
      return {
        statusCode: 200,
        data: {
          success: pushResult.success,
          message: pushResult.message,
          repoUrl: pushResult.repoUrl,
          branch: pushResult.branch,
          packageName: pushResult.packageName
        }
      };

    case 'extract_package_zip':
      const extractResult = await extractZip(args.zip_path, args.target_dir);
      return {
        statusCode: 200,
        data: {
          success: extractResult.success,
          targetDir: extractResult.targetDir,
          message: `Package extracted successfully to ${extractResult.targetDir}`
        }
      };

    case 'listPackages':
      return await makeApiCall(
        'packageList',
        null,
        '/invoke/wm.server.packages/packageList',
        'GET',
        'application/json'
      );

    case 'getPackageServices':
      return await makeApiCall(
        'getPackageNodes',
        null,
        `/invoke/wm.server.packages/getPackageNodes?package=${encodeURIComponent(args.package)}`,
        'GET',
        'application/json'
      );

    case 'testConnection':
      const pingResult = await makeApiCall(
        'ping',
        null,
        '/invoke/wm.server/ping',
        'GET',
        'application/json'
      );
      
      if (pingResult.statusCode === 200) {
        return {
          statusCode: 200,
          data: {
            success: true,
            message: 'Connection successful! Integration Server is reachable and credentials are valid.',
            serverInfo: pingResult.data
          }
        };
      } else {
        return {
          statusCode: pingResult.statusCode,
          data: {
            success: false,
            message: 'Connection failed. Please check your server URL and credentials.',
            error: pingResult.error
          }
        };
      }

    default:
      return null;
  }
}

module.exports = {
  getDeployerTools,
  handleDeployerToolCall
};

// Made with Bob
