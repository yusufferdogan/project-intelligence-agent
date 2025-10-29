/**
 * MCP (Model Context Protocol) Tools Configuration
 * This file configures and loads tools from MCP servers (GitHub and Jira/Confluence)
 */

import { MultiServerMCPClient } from "@langchain/mcp-adapters";

/**
 * Initialize MCP clients for Atlassian, Mattermost, and DynamoDB
 *
 * Environment Variables Required:
 *
 * For Atlassian (Docker-based):
 * - CONFLUENCE_URL: Confluence instance URL
 * - CONFLUENCE_USERNAME: Confluence username/email
 * - CONFLUENCE_API_TOKEN: Confluence API token
 * - JIRA_URL: Jira instance URL
 * - JIRA_USERNAME: Jira username/email
 * - JIRA_API_TOKEN: Jira API token
 *
 * For Mattermost (Docker-based):
 * - MATTERMOST_URL: Mattermost instance URL
 * - MATTERMOST_TOKEN: Mattermost personal access token
 * - MATTERMOST_TEAM_ID: Team ID
 * - MATTERMOST_TEAM_NAME: Team name
 *
 * For DynamoDB (Docker-based):
 * - AWS_ACCESS_KEY_ID: AWS access key
 * - AWS_SECRET_ACCESS_KEY: AWS secret key
 * - AWS_REGION: AWS region
 * - NEO4J_URI: Neo4j connection URI
 * - NEO4J_USERNAME: Neo4j username
 * - NEO4J_PASSWORD: Neo4j password
 * - AURA_INSTANCEID: Aura instance ID
 * - AURA_INSTANCENAME: Aura instance name
 */
export async function initializeMCPTools() {
  const mcpConfig: Record<string, any> = {};

  // GitHub MCP Server is currently disabled due to endpoint compatibility issues
  // The GitHub Copilot MCP endpoint doesn't support standard SSE transport
  // To enable GitHub integration, consider using a local MCP server or alternative approach

  // Uncomment when you have a working GitHub MCP server endpoint:
  // if (process.env.GITHUB_PAT_TOKEN) {
  //   mcpConfig.github = {
  //     transport: "sse",
  //     url: process.env.GITHUB_MCP_URL || "http://localhost:3000/mcp",
  //     headers: {
  //       Authorization: `Bearer ${process.env.GITHUB_PAT_TOKEN}`,
  //     },
  //   };
  // }

  // Configure Atlassian MCP Server (Docker-based) if credentials are available
  const hasValidAtlassianCreds =
    process.env.CONFLUENCE_URL &&
    process.env.CONFLUENCE_URL !== "..." &&
    process.env.CONFLUENCE_URL.startsWith("http") &&
    process.env.CONFLUENCE_USERNAME &&
    process.env.CONFLUENCE_USERNAME !== "..." &&
    process.env.CONFLUENCE_API_TOKEN &&
    process.env.CONFLUENCE_API_TOKEN !== "..." &&
    process.env.CONFLUENCE_API_TOKEN.length > 20 &&
    process.env.JIRA_URL &&
    process.env.JIRA_URL !== "..." &&
    process.env.JIRA_URL.startsWith("http") &&
    process.env.JIRA_USERNAME &&
    process.env.JIRA_USERNAME !== "..." &&
    process.env.JIRA_API_TOKEN &&
    process.env.JIRA_API_TOKEN !== "..." &&
    process.env.JIRA_API_TOKEN.length > 20;

  if (hasValidAtlassianCreds) {
    mcpConfig.atlassian = {
      transport: "stdio",
      command: "docker",
      args: [
        "run",
        "-i",
        "--rm",
        "-e",
        "CONFLUENCE_URL",
        "-e",
        "CONFLUENCE_USERNAME",
        "-e",
        "CONFLUENCE_API_TOKEN",
        "-e",
        "JIRA_URL",
        "-e",
        "JIRA_USERNAME",
        "-e",
        "JIRA_API_TOKEN",
        "ghcr.io/sooperset/mcp-atlassian:latest",
      ],
      env: {
        CONFLUENCE_URL: process.env.CONFLUENCE_URL,
        CONFLUENCE_USERNAME: process.env.CONFLUENCE_USERNAME,
        CONFLUENCE_API_TOKEN: process.env.CONFLUENCE_API_TOKEN,
        JIRA_URL: process.env.JIRA_URL,
        JIRA_USERNAME: process.env.JIRA_USERNAME,
        JIRA_API_TOKEN: process.env.JIRA_API_TOKEN,
      },
      timeout: 180000, // 3 minutes per request
    };
  }

  // Configure Mattermost MCP Server (Docker-based) if credentials are available
  const hasValidMattermostCreds =
    process.env.MATTERMOST_URL &&
    process.env.MATTERMOST_URL !== "..." &&
    process.env.MATTERMOST_URL.startsWith("http") &&
    process.env.MATTERMOST_TOKEN &&
    process.env.MATTERMOST_TOKEN !== "..." &&
    process.env.MATTERMOST_TOKEN.length > 10 &&
    process.env.MATTERMOST_TEAM_ID &&
    process.env.MATTERMOST_TEAM_ID !== "...";

  if (hasValidMattermostCreds) {
    mcpConfig.mattermost = {
      transport: "stdio",
      command: "docker",
      args: [
        "run",
        "-i",
        "--rm",
        "-e",
        `MATTERMOST_URL=${process.env.MATTERMOST_URL}`,
        "-e",
        `MATTERMOST_TOKEN=${process.env.MATTERMOST_TOKEN}`,
        "-e",
        `MATTERMOST_TEAM_ID=${process.env.MATTERMOST_TEAM_ID}`,
        "-e",
        `MATTERMOST_TEAM_NAME=${process.env.MATTERMOST_TEAM_NAME || "Team"}`,
        "yusuf2403/mcp-mattermost",
      ],
      timeout: 180000, // 3 minutes per request
    };
  }

  // Configure DynamoDB MCP Server (Docker-based) if credentials are available
  const hasValidDynamoDBCreds =
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_ACCESS_KEY_ID !== "..." &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_SECRET_ACCESS_KEY !== "..." &&
    process.env.AWS_REGION &&
    process.env.AWS_REGION !== "...";

  if (hasValidDynamoDBCreds) {
    const dynamodbArgs = [
      "run",
      "-i",
      "--rm",
      "-e",
      `AWS_ACCESS_KEY_ID=${process.env.AWS_ACCESS_KEY_ID}`,
      "-e",
      `AWS_SECRET_ACCESS_KEY=${process.env.AWS_SECRET_ACCESS_KEY}`,
      "-e",
      `AWS_REGION=${process.env.AWS_REGION}`,
    ];

    // Add optional AWS_SESSION_TOKEN if present
    if (process.env.AWS_SESSION_TOKEN) {
      dynamodbArgs.push("-e", `AWS_SESSION_TOKEN=${process.env.AWS_SESSION_TOKEN}`);
    }

    // Add Neo4j env vars if present
    if (process.env.NEO4J_URI) {
      dynamodbArgs.push("-e", `NEO4J_URI=${process.env.NEO4J_URI}`);
    }
    if (process.env.NEO4J_USERNAME) {
      dynamodbArgs.push("-e", `NEO4J_USERNAME=${process.env.NEO4J_USERNAME}`);
    }
    if (process.env.NEO4J_PASSWORD) {
      dynamodbArgs.push("-e", `NEO4J_PASSWORD=${process.env.NEO4J_PASSWORD}`);
    }
    if (process.env.AURA_INSTANCEID) {
      dynamodbArgs.push("-e", `AURA_INSTANCEID=${process.env.AURA_INSTANCEID}`);
    }
    if (process.env.AURA_INSTANCENAME) {
      dynamodbArgs.push("-e", `AURA_INSTANCENAME=${process.env.AURA_INSTANCENAME}`);
    }

    dynamodbArgs.push("yusuf2403/dynamodb-mcp-server");

    mcpConfig.dynamodb = {
      transport: "stdio",
      command: "docker",
      args: dynamodbArgs,
      timeout: 180000, // 3 minutes per request
    };
  }

  // Only create client if at least one server is configured
  if (Object.keys(mcpConfig).length === 0) {
    console.warn("⚠️  No MCP servers configured.");
    console.warn(
      "   Available MCP servers: Atlassian (Jira/Confluence), Mattermost, DynamoDB"
    );
    return [];
  }

  try {
    const client = new MultiServerMCPClient(mcpConfig);
    const tools = await client.getTools();

    console.log(
      `Successfully loaded ${tools.length} tools from MCP servers: ${Object.keys(mcpConfig).join(", ")}`
    );

    return tools;
  } catch (error) {
    console.error("Error initializing MCP tools:", error);
    return [];
  }
}

/**
 * Get available MCP tool names for debugging
 */
export async function listMCPTools() {
  const tools = await initializeMCPTools();
  return tools.map((tool) => tool.name);
}