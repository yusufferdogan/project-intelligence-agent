/**
 * This file defines the tools available to the ReAct agent.
 * Tools are functions that the agent can use to interact with external systems or perform specific tasks.
 */
import { TavilySearchResults } from "@langchain/community/tools/tavily_search";
import { initializeMCPTools } from "./mcp_tools.js";
import { createGitHubTools } from "./github_tools.js";
import { createSlackTools } from "./slack_tools.js";

/**
 * Initialize and load all tools including GitHub, Slack, and MCP tools
 * This function loads:
 * - Static tools (Tavily - if configured)
 * - GitHub tools (Octokit REST API)
 * - Slack tools (Slack Web API)
 * - MCP tools (Atlassian: Jira/Confluence, Mattermost, DynamoDB)
 */
async function loadAllTools() {
  const staticTools = [];

  // Add Tavily search tool if API key is configured
  if (process.env.TAVILY_API_KEY && process.env.TAVILY_API_KEY !== "...") {
    const searchTavily = new TavilySearchResults({
      maxResults: 3,
    });
    staticTools.push(searchTavily);
    console.log("✅ Loaded Tavily search tool");
  } else {
    console.warn(
      "⚠️  TAVILY_API_KEY not found or not configured. Tavily search will not be available."
    );
  }

  // Load GitHub tools (using Octokit REST API)
  const githubTools = createGitHubTools();

  // Load Slack tools (using Slack Web API)
  const slackTools = createSlackTools();

  // Load MCP tools (Atlassian, Mattermost, DynamoDB) if configured
  const mcpTools = await initializeMCPTools();

  return [...staticTools, ...githubTools, ...slackTools, ...mcpTools];
}

/**
 * Export a promise that resolves to an array of all available tools
 * This includes both static tools and dynamically loaded MCP tools
 *
 * Note: You can create custom tools by implementing the Tool interface from @langchain/core/tools
 * and add them to this array.
 * See https://js.langchain.com/docs/how_to/custom_tools/#tool-function for more information.
 */
export const TOOLS = await loadAllTools();
