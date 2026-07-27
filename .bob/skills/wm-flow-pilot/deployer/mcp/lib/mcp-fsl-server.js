#!/usr/bin/env node

/**
 * MCP Server for webMethods Developer Edition
 * Exposes webMethods deployment, validation, and conversion tools via MCP
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');

const deployerTools = require('./deployer-tools');

class FSLMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'wm-flow-pilot-mcp-server',
        version: '2.4.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();

    this.server.onerror = (error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        ...deployerTools.getDeployerTools(),
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) =>
      this.handleToolCall(request)
    );
  }

  async handleToolCall(request) {
    const { name, arguments: args } = request.params;

    try {
      const deployerResult = await deployerTools.handleDeployerToolCall(name, args);
      if (deployerResult) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(deployerResult.data, null, 2)
            }
          ]
        };
      }

      throw new Error(`Unknown tool: ${name}`);
    } catch (error) {
      throw new Error(`Tool execution failed: ${error.message}`);
    }
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('webMethods MCP server running on stdio');
  }
}

const server = new FSLMCPServer();
server.run().catch(console.error);

// Made with Bob
