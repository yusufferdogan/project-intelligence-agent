# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a LangGraph.js ReAct agent template project located in the `agent/` subdirectory. The agent follows the ReAct (Reasoning + Acting) pattern to iteratively reason about user queries, execute actions using tools, and provide answers.

## Environment Setup

1. Copy the example environment file:
   ```bash
   cp agent/.env.example agent/.env
   ```

2. Required API keys in `.env`:
   - `TAVILY_API_KEY` - For web search functionality
   - `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` - For the LLM (defaults to Anthropic Claude 3.5 Sonnet)
   - Optional: `LANGCHAIN_API_KEY` and `LANGCHAIN_PROJECT` for tracing

3. Optional MCP (Model Context Protocol) Server Configuration:
   - **GitHub MCP Server** (Streamable HTTP):
     - `GITHUB_PAT_TOKEN` - Create at https://github.com/settings/tokens
     - `GITHUB_MCP_URL` - Defaults to https://api.githubcopilot.com/mcp/
   - **Atlassian MCP Server** (Docker-based for Jira and Confluence):
     - `CONFLUENCE_URL` - Your Confluence instance URL
     - `CONFLUENCE_USERNAME` - Your Confluence username/email
     - `CONFLUENCE_API_TOKEN` - Create at https://id.atlassian.com/manage-profile/security/api-tokens
     - `JIRA_URL` - Your Jira instance URL
     - `JIRA_USERNAME` - Your Jira username/email
     - `JIRA_API_TOKEN` - Create at https://id.atlassian.com/manage-profile/security/api-tokens
     - Note: Requires Docker to be installed and running

4. Optional Communication Tool Configuration:
   - **Slack Integration**:
     - `SLACK_BOT_TOKEN` - Create a Slack app and bot token at https://api.slack.com/apps
     - Required scopes: `channels:read`, `channels:history`, `chat:write`, `users:read`, `search:read`
   - **Mattermost Integration**:
     - `MATTERMOST_URL` - Your Mattermost instance URL
     - `MATTERMOST_TOKEN` - Create personal access token at your-mattermost.com/account/security

## Development Commands

All commands should be run from the `agent/` directory:

```bash
cd agent

# Install dependencies
yarn install

# Build the project
yarn build

# Run unit tests
yarn test

# Run integration tests
yarn test:int

# Lint code
yarn lint

# Format code
yarn format

# Clean build artifacts
yarn clean
```

## Architecture

### Core Components

- **Graph Definition** (`src/react_agent/graph.ts`): Main agent workflow
  - `callModel` node: Invokes the LLM with tools bound
  - `tools` node: Executes selected tools (ToolNode from LangGraph)
  - Conditional routing: Continues to tools if tool calls present, otherwise ends
  - Uses `MessagesAnnotation` for state management

- **Configuration** (`src/react_agent/configuration.ts`):
  - `ConfigurationSchema`: Defines `systemPromptTemplate` and `model` parameters
  - `ensureConfiguration`: Applies defaults from configurable values
  - Default model: `claude-3-5-sonnet-20240620`

- **Tools** (`src/react_agent/tools.ts`):
  - Currently implements Tavily web search tool
  - Export `TOOLS` array to register new tools
  - Add custom tools by implementing the Tool interface from `@langchain/core/tools`

- **Prompts** (`src/react_agent/prompts.ts`):
  - `SYSTEM_PROMPT_TEMPLATE`: Default system prompt with `{system_time}` placeholder

- **Utils** (`src/react_agent/utils.ts`):
  - `loadChatModel`: Parses provider/model string format and initializes chat models

### LangGraph Configuration

The `langgraph.json` file defines:
- Node version: 20
- Graph export path: `./src/react_agent/graph.ts:graph`
- Environment file: `.env`

### ReAct Loop Flow

1. User query → `callModel` (LLM with bound tools)
2. LLM responds with reasoning and optional tool calls
3. If tool calls present → `tools` node executes → back to `callModel`
4. If no tool calls → end with final answer

## Extending the Agent

### Adding New Tools

1. Import or define tool in `src/react_agent/tools.ts`
2. Add to the `TOOLS` array in the `loadAllTools()` function
3. Tools automatically become available to the agent

### Custom REST API Tools

The agent includes custom tool integrations using REST APIs:

- **GitHub Tools** (`src/react_agent/github_tools.ts`):
  - Uses Octokit REST API for direct GitHub integration
  - Provides: commit history, repository info, file operations, issue management, user info
  - Automatically enabled when `GITHUB_PAT_TOKEN` is set
  - 6 tools available

- **Slack Tools** (`src/react_agent/slack_tools.ts`):
  - Uses Slack Web API (@slack/web-api)
  - Provides: message search, channel history, thread replies, user info, channel listing
  - Automatically enabled when `SLACK_BOT_TOKEN` is set
  - 5 tools available

- **Mattermost Tools** (`src/react_agent/mattermost_tools.ts`):
  - Uses Mattermost Client (@mattermost/client)
  - Provides: post search, channel posts, thread replies, user info, team/channel listing
  - Automatically enabled when `MATTERMOST_URL` and `MATTERMOST_TOKEN` are set
  - 6 tools available

### MCP (Model Context Protocol) Tools

- **Atlassian Tools** (`src/react_agent/mcp_tools.ts`):
  - Transport: Docker (stdio)
  - Enables both Jira and Confluence integration:
    - Jira: Issue management, project tracking, JQL queries
    - Confluence: Page management, search, content operations
  - Automatically enabled when all Atlassian credentials are set
  - Uses Docker image: `ghcr.io/sooperset/mcp-atlassian:latest`
  - Timeout: 3 minutes per request, 90 seconds to initialize
  - 31 tools available

All tools are loaded dynamically at startup via `loadAllTools()` in `src/react_agent/tools.ts`. If credentials are not configured, those specific tools will not be available.

### Changing the Model

Update the `model` configurable in the LangGraph configuration or `.env`:
- Format: `provider/model-name` (e.g., `openai/gpt-4o`)
- Install corresponding package: `yarn add @langchain/openai`

**Note:** Gemini models' temperature values can be adjusted from ai.dev (ai.dev'den Gemini modellerinin temperature değerleri değiştirilebiliyor)

### Customizing Prompts

Modify `SYSTEM_PROMPT_TEMPLATE` in `src/react_agent/prompts.ts` or override via configuration in LangGraph Studio.

### Modifying the Graph

Edit `src/react_agent/graph.ts` to:
- Add new nodes with `.addNode()`
- Change routing logic in `routeModelOutput()`
- Add interrupts with `interruptBefore` or `interruptAfter` in compile options
- Modify state structure (extend `MessagesAnnotation`)

## LangGraph Studio

This project is designed for LangGraph Studio:
- Open the `agent/` folder in LangGraph Studio
- Hot reload applies local changes automatically
- Use `+` button to create new conversation threads
- Can edit past state and rerun from checkpoints
- Integrates with LangSmith for tracing