import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const USER_QUERY = `
  query ProfileData($login: String!) {
    user(login: $login) {
      followers {
        totalCount
      }
      repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const REPOS_PAGE_QUERY = `
  query MoreRepos($login: String!, $cursor: String!) {
    user(login: $login) {
      repositories(ownerAffiliations: OWNER, isFork: false, first: 100, after: $cursor, orderBy: { field: UPDATED_AT, direction: DESC }) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function graphql(token, query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-cards-fetcher",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${text}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays || []);
  days.sort((a, b) => a.date.localeCompare(b.date));

  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;
  let prevDate = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runCount === 0) {
        runStart = day.date;
      }
      runCount += 1;
      prevDate = day.date;
      if (runCount > longest.count) {
        longest = { count: runCount, start: runStart, end: prevDate };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  let current = { count: 0, start: null, end: null };
  if (days.length > 0) {
    // Allow today to still be 0 if yesterday had contributions
    let idx = days.length - 1;
    if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
      idx -= 1;
    }
    if (days[idx].contributionCount > 0) {
      const end = days[idx].date;
      let start = end;
      let count = 0;
      while (idx >= 0 && days[idx].contributionCount > 0) {
        start = days[idx].date;
        count += 1;
        idx -= 1;
      }
      current = { count, start, end };
    }
  }

  return { longest, current };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log("No GITHUB_TOKEN set; skipping GitHub API fetch (renderer will use sample data).");
    return;
  }

  const configPath = path.join(rootDir, "profile", "config.json");
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  const login = config.username;

  console.log(`Fetching GitHub GraphQL data for ${login}...`);
  const data = await graphql(token, USER_QUERY, { login });
  const user = data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const repoNodes = [...(user.repositories?.nodes || [])];
  let pageInfo = user.repositories?.pageInfo;
  while (pageInfo?.hasNextPage && pageInfo.endCursor) {
    const nextData = await graphql(token, REPOS_PAGE_QUERY, {
      login,
      cursor: pageInfo.endCursor,
    });
    const more = nextData?.user?.repositories;
    if (!more) break;
    repoNodes.push(...(more.nodes || []));
    pageInfo = more.pageInfo;
  }

  let stars = 0;
  const langBytes = new Map();
  for (const repo of repoNodes) {
    stars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langBytes.get(name) || { name, color: edge.node.color || "#888888", bytes: 0 };
      prev.bytes += edge.size || 0;
      langBytes.set(name, prev);
    }
  }

  const totalBytes = [...langBytes.values()].reduce((sum, l) => sum + l.bytes, 0);
  const sortedLangs = [...langBytes.values()].sort((a, b) => b.bytes - a.bytes);
  const topLangs = sortedLangs.slice(0, 5);
  const otherBytes = sortedLangs.slice(5).reduce((sum, l) => sum + l.bytes, 0);
  if (otherBytes > 0) {
    topLangs.push({ name: "Other", color: "#8B7A77", bytes: otherBytes });
  }

  const languages = totalBytes > 0
    ? topLangs.map((l) => ({
        name: l.name,
        color: l.color,
        bytes: l.bytes,
        percent: Number(((l.bytes / totalBytes) * 100).toFixed(1)),
      }))
    : [];

  const cc = user.contributionsCollection;
  const weeks = cc.contributionCalendar?.weeks || [];
  const streaks = computeStreaks(weeks);

  const output = {
    fetchedAt: new Date().toISOString(),
    username: login,
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: cc.totalPullRequestContributions || 0,
      issues: cc.totalIssueContributions || 0,
      stars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: cc.contributionCalendar?.totalContributions ?? 0,
      weeks: weeks.map((w) =>
        (w.contributionDays || []).map((d) => ({
          date: d.date,
          count: d.contributionCount,
          level: d.contributionLevel,
        }))
      ),
      streaks,
    },
  };

  const outDir = path.join(rootDir, "profile", "data");
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "github.json");
  await fs.writeFile(outPath, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(`Saved ${path.relative(rootDir, outPath)} (${output.calendar.totalContributions} contributions, ${output.stats.repos} repos).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
