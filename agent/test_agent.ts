/**
 * Simple test script to run the agent directly
 * Usage: npx tsx test_agent.ts "your question here"
 */

import "dotenv/config";
import { graph } from "./src/react_agent/graph.js";

async function runAgent(query: string) {
  console.log(`\n🤖 Running agent with query: "${query}"\n`);

  try {
    const result = await graph.invoke({
      messages: [{ role: "user", content: query }],
    });

    console.log("\n✅ Agent Response:\n");
    const lastMessage = result.messages[result.messages.length - 1];
    console.log(lastMessage.content);

    console.log("\n📊 Total messages exchanged:", result.messages.length);
  } catch (error) {
    console.error("❌ Error running agent:", error);
    throw error;
  }
}

// Get query from command line arguments
const query = process.argv.slice(2).join(" ");

if (!query) {
  console.error("Please provide a query as a command line argument.");
  console.error('Example: npx tsx test_agent.ts "What is the weather?"');
  process.exit(1);
}

runAgent(query);
