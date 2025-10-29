/**
 * Test script to verify all tools are loaded correctly
 * Only loads tools with valid, non-placeholder credentials
 */
import 'dotenv/config';
import { TOOLS } from './dist/src/react_agent/tools.js';

console.log('🧪 Testing Tool Loading with Credential Validation...\n');

console.log(`✅ Total tools loaded: ${TOOLS.length}\n`);

// Group tools by category
const toolsByCategory = {
  tavily: [],
  github: [],
  slack: [],
  mattermost: [],
  mcp: [],
};

TOOLS.forEach(tool => {
  const name = tool.name.toLowerCase();
  if (name.includes('tavily')) {
    toolsByCategory.tavily.push(tool.name);
  } else if (name.includes('github')) {
    toolsByCategory.github.push(tool.name);
  } else if (name.includes('slack')) {
    toolsByCategory.slack.push(tool.name);
  } else if (name.includes('mattermost')) {
    toolsByCategory.mattermost.push(tool.name);
  } else {
    toolsByCategory.mcp.push(tool.name);
  }
});

console.log('📊 Tools by Category:\n');

console.log(`🔍 Tavily (${toolsByCategory.tavily.length}):`);
if (toolsByCategory.tavily.length === 0) {
  console.log('  ⚠️  Not configured (TAVILY_API_KEY not set or placeholder)');
} else {
  toolsByCategory.tavily.forEach(name => console.log(`  - ${name}`));
}
console.log('');

console.log(`🐙 GitHub (${toolsByCategory.github.length}):`);
if (toolsByCategory.github.length === 0) {
  console.log('  ⚠️  Not configured (GITHUB_PAT_TOKEN not set or placeholder)');
} else {
  toolsByCategory.github.forEach(name => console.log(`  - ${name}`));
}
console.log('');

console.log(`💬 Slack (${toolsByCategory.slack.length}):`);
if (toolsByCategory.slack.length === 0) {
  console.log('  ⚠️  Not configured (SLACK_BOT_TOKEN not set or placeholder)');
} else {
  toolsByCategory.slack.forEach(name => console.log(`  - ${name}`));
}
console.log('');

console.log(`💬 Mattermost (${toolsByCategory.mattermost.length}):`);
if (toolsByCategory.mattermost.length === 0) {
  console.log('  ⚠️  Not configured (MATTERMOST_URL/TOKEN not set or placeholder)');
} else {
  toolsByCategory.mattermost.forEach(name => console.log(`  - ${name}`));
}
console.log('');

console.log(`🔧 MCP/Atlassian (${toolsByCategory.mcp.length}):`);
if (toolsByCategory.mcp.length === 0) {
  console.log('  ⚠️  Not configured (Atlassian credentials not set or placeholder)');
} else {
  toolsByCategory.mcp.forEach(name => console.log(`  - ${name}`));
}
console.log('');

console.log('✅ Tool loading test completed!');
console.log('\n💡 Note: Tools are only loaded if valid credentials are provided in .env');
console.log('   Placeholder values like "..." are automatically rejected.\n');
