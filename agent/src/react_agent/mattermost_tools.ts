import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import MattermostClient from "@mattermost/client";
const { Client4 } = MattermostClient;

/**
 * Creates Mattermost tools for the ReAct agent.
 * Requires MATTERMOST_URL, MATTERMOST_TOKEN environment variables.
 */
export function createMattermostTools(): DynamicStructuredTool[] {
  const url = process.env.MATTERMOST_URL;
  const token = process.env.MATTERMOST_TOKEN;

  if (
    !url ||
    url === "..." ||
    url === "https://your-mattermost.com" ||
    !url.startsWith("http") ||
    !token ||
    token === "..." ||
    token === "your-personal-access-token"
  ) {
    console.warn(
      "⚠️  MATTERMOST_URL or MATTERMOST_TOKEN not found or not configured. Mattermost tools will not be available."
    );
    return [];
  }

  const client = new Client4();
  client.setUrl(url);
  client.setToken(token);

  const tools: DynamicStructuredTool[] = [
    // 1. Search posts
    new DynamicStructuredTool({
      name: "mattermost_search_posts",
      description:
        "Search for posts in Mattermost across all channels. Use this to find discussions, mentions, or specific topics.",
      schema: z.object({
        query: z.string().describe("Search query"),
        team_id: z
          .string()
          .optional()
          .describe("Team ID to search in (optional)"),
      }),
      func: async ({ query, team_id }) => {
        try {
          const terms = query;
          const isOrSearch = false;

          const result = await client.searchPostsWithParams(team_id || "", {
            terms,
            is_or_search: isOrSearch,
          });

          const posts = result.posts;
          const order = result.order || [];

          if (order.length === 0) {
            return `No posts found for query: "${query}"`;
          }

          const matches = order.slice(0, 20).map((postId: string) => {
            const post = posts[postId];
            return {
              id: post.id,
              message: post.message,
              user_id: post.user_id,
              channel_id: post.channel_id,
              created_at: new Date(post.create_at).toISOString(),
            };
          });

          return JSON.stringify(
            {
              total: order.length,
              matches,
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error searching Mattermost: ${error.message}`;
        }
      },
    }),

    // 2. Get channel posts
    new DynamicStructuredTool({
      name: "mattermost_get_channel_posts",
      description:
        "Get recent posts from a specific Mattermost channel. Use this to see recent discussions.",
      schema: z.object({
        channel_id: z
          .string()
          .describe(
            "Channel ID. Use mattermost_list_channels to find channel IDs."
          ),
        per_page: z
          .number()
          .optional()
          .default(60)
          .describe("Number of posts to retrieve (default 60)"),
      }),
      func: async ({ channel_id, per_page }) => {
        try {
          const result = await client.getPosts(
            channel_id,
            0,
            per_page || 60
          );

          const posts = result.posts;
          const order = result.order || [];

          if (order.length === 0) {
            return `No posts found in channel ${channel_id}`;
          }

          const messages = order.map((postId: string) => {
            const post = posts[postId];
            return {
              id: post.id,
              message: post.message,
              user_id: post.user_id,
              created_at: new Date(post.create_at).toISOString(),
              is_pinned: post.is_pinned,
            };
          });

          return JSON.stringify(
            {
              channel_id,
              post_count: messages.length,
              posts: messages,
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error fetching channel posts: ${error.message}`;
        }
      },
    }),

    // 3. List channels in team
    new DynamicStructuredTool({
      name: "mattermost_list_channels",
      description:
        "List all channels in a Mattermost team. Use this to find channel IDs.",
      schema: z.object({
        team_id: z.string().describe("Team ID to list channels from"),
      }),
      func: async ({ team_id }) => {
        try {
          const channels = await client.getMyChannels(team_id);

          return JSON.stringify(
            {
              total: channels.length,
              channels: channels.map((ch: any) => ({
                id: ch.id,
                name: ch.name,
                display_name: ch.display_name,
                type: ch.type,
                purpose: ch.purpose,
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

    // 4. List teams
    new DynamicStructuredTool({
      name: "mattermost_list_teams",
      description:
        "List all teams the bot has access to. Use this to find team IDs.",
      schema: z.object({}),
      func: async () => {
        try {
          const teams = await client.getMyTeams();

          return JSON.stringify(
            {
              total: teams.length,
              teams: teams.map((team: any) => ({
                id: team.id,
                name: team.name,
                display_name: team.display_name,
                description: team.description,
              })),
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error listing teams: ${error.message}`;
        }
      },
    }),

    // 5. Get post thread
    new DynamicStructuredTool({
      name: "mattermost_get_thread",
      description:
        "Get all replies in a Mattermost thread. Use this to see full conversation context.",
      schema: z.object({
        post_id: z.string().describe("Post ID of the thread root"),
      }),
      func: async ({ post_id }) => {
        try {
          const result = await client.getPostThread(post_id);

          const posts = result.posts;
          const order = result.order || [];

          return JSON.stringify(
            {
              thread_length: order.length,
              posts: order.map((id: string) => ({
                id: posts[id].id,
                message: posts[id].message,
                user_id: posts[id].user_id,
                created_at: new Date(posts[id].create_at).toISOString(),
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

    // 6. Get user info
    new DynamicStructuredTool({
      name: "mattermost_get_user",
      description:
        "Get information about a Mattermost user by their user ID. Returns profile details.",
      schema: z.object({
        user_id: z.string().describe("Mattermost user ID"),
      }),
      func: async ({ user_id }) => {
        try {
          const user = await client.getUser(user_id);

          return JSON.stringify(
            {
              id: user.id,
              username: user.username,
              email: user.email,
              first_name: user.first_name,
              last_name: user.last_name,
              nickname: user.nickname,
              position: user.position,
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

  console.log(`✅ Loaded ${tools.length} Mattermost tools`);
  return tools;
}
