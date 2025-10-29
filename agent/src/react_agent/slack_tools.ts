import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { WebClient } from "@slack/web-api";

/**
 * Creates Slack tools for the ReAct agent.
 * Requires SLACK_BOT_TOKEN environment variable.
 */
export function createSlackTools(): DynamicStructuredTool[] {
  const token = process.env.SLACK_BOT_TOKEN;

  if (!token || token === "..." || token === "xoxb-your-bot-token") {
    console.warn(
      "⚠️  SLACK_BOT_TOKEN not found or not configured. Slack tools will not be available."
    );
    return [];
  }

  const client = new WebClient(token);

  const tools: DynamicStructuredTool[] = [
    // 1. Search messages in channels
    new DynamicStructuredTool({
      name: "slack_search_messages",
      description:
        "Search for messages in Slack. Use this to find discussions, mentions, or specific topics. Returns recent matching messages with context.",
      schema: z.object({
        query: z.string().describe("Search query (supports Slack search syntax)"),
        count: z
          .number()
          .optional()
          .default(20)
          .describe("Number of results to return (max 100)"),
      }),
      func: async ({ query, count }) => {
        try {
          const result = await client.search.messages({
            query,
            count: Math.min(count || 20, 100),
          });

          if (!result.ok) {
            return `Error: ${result.error}`;
          }

          const messages = result.messages?.matches || [];
          if (messages.length === 0) {
            return `No messages found for query: "${query}"`;
          }

          return JSON.stringify(
            {
              total: result.messages?.total || 0,
              matches: messages.map((msg: any) => ({
                text: msg.text,
                user: msg.username,
                channel: msg.channel?.name,
                timestamp: msg.ts,
                permalink: msg.permalink,
              })),
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error searching Slack: ${error.message}`;
        }
      },
    }),

    // 2. Get channel history
    new DynamicStructuredTool({
      name: "slack_get_channel_history",
      description:
        "Get recent message history from a specific Slack channel. Use this to see recent discussions in a channel.",
      schema: z.object({
        channel_id: z
          .string()
          .describe(
            "Channel ID (e.g., C01234567). Use slack_list_channels to find channel IDs."
          ),
        limit: z
          .number()
          .optional()
          .default(50)
          .describe("Number of messages to retrieve (max 100)"),
      }),
      func: async ({ channel_id, limit }) => {
        try {
          const result = await client.conversations.history({
            channel: channel_id,
            limit: Math.min(limit || 50, 100),
          });

          if (!result.ok) {
            return `Error: ${result.error}`;
          }

          const messages = result.messages || [];
          if (messages.length === 0) {
            return `No messages found in channel ${channel_id}`;
          }

          return JSON.stringify(
            {
              channel: channel_id,
              message_count: messages.length,
              messages: messages.map((msg: any) => ({
                user: msg.user,
                text: msg.text,
                timestamp: msg.ts,
                thread_ts: msg.thread_ts,
              })),
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error fetching channel history: ${error.message}`;
        }
      },
    }),

    // 3. List channels
    new DynamicStructuredTool({
      name: "slack_list_channels",
      description:
        "List all public channels in the Slack workspace. Use this to find channel IDs for other operations.",
      schema: z.object({
        limit: z
          .number()
          .optional()
          .default(100)
          .describe("Number of channels to return"),
      }),
      func: async ({ limit }) => {
        try {
          const result = await client.conversations.list({
            limit: limit || 100,
            types: "public_channel",
          });

          if (!result.ok) {
            return `Error: ${result.error}`;
          }

          const channels = result.channels || [];
          return JSON.stringify(
            {
              total: channels.length,
              channels: channels.map((ch: any) => ({
                id: ch.id,
                name: ch.name,
                topic: ch.topic?.value,
                num_members: ch.num_members,
              })),
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error listing channels: ${error.message}`;
        }
      },
    }),

    // 4. Get thread replies
    new DynamicStructuredTool({
      name: "slack_get_thread",
      description:
        "Get all replies in a Slack thread. Use this to see full conversation context.",
      schema: z.object({
        channel_id: z.string().describe("Channel ID where the thread exists"),
        thread_ts: z
          .string()
          .describe("Thread timestamp (ts field from parent message)"),
      }),
      func: async ({ channel_id, thread_ts }) => {
        try {
          const result = await client.conversations.replies({
            channel: channel_id,
            ts: thread_ts,
          });

          if (!result.ok) {
            return `Error: ${result.error}`;
          }

          const messages = result.messages || [];
          return JSON.stringify(
            {
              thread_length: messages.length,
              messages: messages.map((msg: any) => ({
                user: msg.user,
                text: msg.text,
                timestamp: msg.ts,
              })),
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error fetching thread: ${error.message}`;
        }
      },
    }),

    // 5. Get user info
    new DynamicStructuredTool({
      name: "slack_get_user",
      description:
        "Get information about a Slack user by their user ID. Returns profile details.",
      schema: z.object({
        user_id: z.string().describe("Slack user ID (e.g., U01234567)"),
      }),
      func: async ({ user_id }) => {
        try {
          const result = await client.users.info({
            user: user_id,
          });

          if (!result.ok) {
            return `Error: ${result.error}`;
          }

          const user = result.user;
          return JSON.stringify(
            {
              id: user?.id,
              name: user?.name,
              real_name: user?.real_name,
              email: user?.profile?.email,
              title: user?.profile?.title,
              status: user?.profile?.status_text,
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error fetching user: ${error.message}`;
        }
      },
    }),
  ];

  console.log(`✅ Loaded ${tools.length} Slack tools`);
  return tools;
}
