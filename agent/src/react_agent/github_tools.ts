/**
 * GitHub Tools using Octokit REST API
 * Provides direct GitHub integration without MCP
 */

import { Octokit } from "@octokit/rest";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Initialize GitHub tools if PAT token is available
 */
export function createGitHubTools(): DynamicStructuredTool[] {
  const token = process.env.GITHUB_PAT_TOKEN;

  if (!token || token === "..." || token.length < 10) {
    console.warn(
      "⚠️  GITHUB_PAT_TOKEN not found or not configured. GitHub tools will not be available."
    );
    return [];
  }

  const octokit = new Octokit({ auth: token });

  const tools: DynamicStructuredTool[] = [
    // Get commits from a repository
    new DynamicStructuredTool({
      name: "github_get_commits",
      description:
        "Get recent commits from a GitHub repository. Returns commit SHA, message, author, and date.",
      schema: z.object({
        owner: z.string().describe("Repository owner/organization"),
        repo: z.string().describe("Repository name"),
        per_page: z
          .number()
          .optional()
          .default(10)
          .describe("Number of commits to fetch (default: 10, max: 100)"),
        sha: z
          .string()
          .optional()
          .describe("Branch name or commit SHA (default: default branch)"),
      }),
      func: async ({ owner, repo, per_page = 10, sha }) => {
        try {
          const response = await octokit.repos.listCommits({
            owner,
            repo,
            per_page: Math.min(per_page, 100),
            ...(sha && { sha }),
          });

          const commits = response.data.map((commit) => ({
            sha: commit.sha,
            message: commit.commit.message,
            author: commit.commit.author?.name,
            email: commit.commit.author?.email,
            date: commit.commit.author?.date,
            url: commit.html_url,
          }));

          return JSON.stringify(commits, null, 2);
        } catch (error: any) {
          return `Error fetching commits: ${error.message}`;
        }
      },
    }),

    // Get repository information
    new DynamicStructuredTool({
      name: "github_get_repo",
      description:
        "Get detailed information about a GitHub repository including description, stars, forks, and topics.",
      schema: z.object({
        owner: z.string().describe("Repository owner/organization"),
        repo: z.string().describe("Repository name"),
      }),
      func: async ({ owner, repo }) => {
        try {
          const response = await octokit.repos.get({ owner, repo });
          const data = response.data;

          return JSON.stringify(
            {
              name: data.name,
              full_name: data.full_name,
              description: data.description,
              url: data.html_url,
              stars: data.stargazers_count,
              forks: data.forks_count,
              language: data.language,
              topics: data.topics,
              created_at: data.created_at,
              updated_at: data.updated_at,
              default_branch: data.default_branch,
            },
            null,
            2
          );
        } catch (error: any) {
          return `Error fetching repository: ${error.message}`;
        }
      },
    }),

    // Search repositories
    new DynamicStructuredTool({
      name: "github_search_repos",
      description:
        "Search for GitHub repositories. Returns repository names, descriptions, and URLs.",
      schema: z.object({
        query: z
          .string()
          .describe("Search query (e.g., 'langchain', 'org:langchain')"),
        per_page: z
          .number()
          .optional()
          .default(5)
          .describe("Number of results (default: 5, max: 30)"),
      }),
      func: async ({ query, per_page = 5 }) => {
        try {
          const response = await octokit.search.repos({
            q: query,
            per_page: Math.min(per_page, 30),
            sort: "stars",
            order: "desc",
          });

          const repos = response.data.items.map((repo) => ({
            name: repo.full_name,
            description: repo.description,
            url: repo.html_url,
            stars: repo.stargazers_count,
            language: repo.language,
          }));

          return JSON.stringify(repos, null, 2);
        } catch (error: any) {
          return `Error searching repositories: ${error.message}`;
        }
      },
    }),

    // Get file content from repository
    new DynamicStructuredTool({
      name: "github_get_file",
      description:
        "Get the content of a file from a GitHub repository. Returns the file content as text.",
      schema: z.object({
        owner: z.string().describe("Repository owner/organization"),
        repo: z.string().describe("Repository name"),
        path: z.string().describe("Path to the file in the repository"),
        ref: z
          .string()
          .optional()
          .describe("Branch, tag, or commit (default: default branch)"),
      }),
      func: async ({ owner, repo, path, ref }) => {
        try {
          const response = await octokit.repos.getContent({
            owner,
            repo,
            path,
            ...(ref && { ref }),
          });

          if (Array.isArray(response.data)) {
            return "Error: Path is a directory, not a file";
          }

          if (response.data.type !== "file") {
            return "Error: Path is not a file";
          }

          const content = Buffer.from(
            response.data.content,
            "base64"
          ).toString("utf-8");
          return content;
        } catch (error: any) {
          return `Error fetching file: ${error.message}`;
        }
      },
    }),

    // List issues in a repository
    new DynamicStructuredTool({
      name: "github_list_issues",
      description:
        "List issues from a GitHub repository. Returns issue titles, numbers, and states.",
      schema: z.object({
        owner: z.string().describe("Repository owner/organization"),
        repo: z.string().describe("Repository name"),
        state: z
          .enum(["open", "closed", "all"])
          .optional()
          .default("open")
          .describe("Issue state filter"),
        per_page: z
          .number()
          .optional()
          .default(10)
          .describe("Number of issues (default: 10, max: 100)"),
      }),
      func: async ({ owner, repo, state = "open", per_page = 10 }) => {
        try {
          const response = await octokit.issues.listForRepo({
            owner,
            repo,
            state,
            per_page: Math.min(per_page, 100),
          });

          const issues = response.data.map((issue) => ({
            number: issue.number,
            title: issue.title,
            state: issue.state,
            author: issue.user?.login,
            created_at: issue.created_at,
            updated_at: issue.updated_at,
            url: issue.html_url,
            labels: issue.labels.map((label) =>
              typeof label === "string" ? label : label.name
            ),
          }));

          return JSON.stringify(issues, null, 2);
        } catch (error: any) {
          return `Error listing issues: ${error.message}`;
        }
      },
    }),

    // Get authenticated user info
    new DynamicStructuredTool({
      name: "github_get_user",
      description:
        "Get information about the authenticated GitHub user or any user by username.",
      schema: z.object({
        username: z
          .string()
          .optional()
          .describe("Username to fetch (omit for authenticated user)"),
      }),
      func: async ({ username }) => {
        try {
          const response = username
            ? await octokit.users.getByUsername({ username })
            : await octokit.users.getAuthenticated();

          const user = response.data;

          return JSON.stringify(
            {
              login: user.login,
              name: user.name,
              bio: user.bio,
              public_repos: user.public_repos,
              followers: user.followers,
              following: user.following,
              url: user.html_url,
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

  console.log(`Successfully loaded ${tools.length} GitHub tools`);
  return tools;
}
