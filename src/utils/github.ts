export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  folderPath: string;
}

export interface GitHubFile {
  name: string;
  path: string;
  sha: string;
}

// Secure Base64 Helpers handling UTF-8 text correctly
export function decodeBase64Utf8(base64: string): string {
  const cleaned = base64.replace(/\s/g, "");
  const binaryString = atob(cleaned);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// GitHub REST API fetch helper with robust status-specific error handling
async function githubFetch(config: GitHubConfig, endpoint: string, options: RequestInit = {}) {
  const url = `https://api.github.com${endpoint}`;
  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `token ${config.token}`);
  headers.set("Accept", "application/vnd.github.v3+json");
  
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errMsg = `GitHub API Error: ${response.status} ${response.statusText}`;
    
    // Check for rate limit info
    const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    const rateLimitReset = response.headers.get("x-ratelimit-reset");
    
    try {
      const data = await response.json();
      if (data && data.message) {
        errMsg = data.message;
      }
    } catch {
      // ignore JSON parse failure
    }

    if (response.status === 403 && rateLimitRemaining === "0" && rateLimitReset) {
      const resetTime = new Date(parseInt(rateLimitReset) * 1000).toLocaleTimeString();
      errMsg = `GitHub API rate limit exceeded. Retry allowed after ${resetTime}.`;
    } else if (response.status === 401) {
      errMsg = "Unauthorized: Invalid Personal Access Token. Please verify in Settings.";
    } else if (response.status === 403) {
      errMsg = "Forbidden: Lacking repository access permissions. Please verify PAT scopes.";
    } else if (response.status === 404) {
      errMsg = "Repository or path not found on GitHub.";
    } else if (response.status === 409) {
      errMsg = "Conflict: Remote version is newer or branch diverged. Save cancelled.";
    }
    
    throw new Error(errMsg);
  }

  return response;
}

export async function testConnection(config: GitHubConfig): Promise<boolean> {
  try {
    await githubFetch(config, `/repos/${config.owner}/${config.repo}`);
    return true;
  } catch (err) {
    console.error("GitHub Connection Test failed:", err);
    throw err;
  }
}

export async function fetchNotes(config: GitHubConfig): Promise<GitHubFile[]> {
  try {
    // Normalize folder path: remove leading and trailing slashes
    let cleanFolder = config.folderPath.trim().replace(/^\/+|\/+$/g, "");
    const endpoint = cleanFolder 
      ? `/repos/${config.owner}/${config.repo}/contents/${cleanFolder}?ref=${config.branch}`
      : `/repos/${config.owner}/${config.repo}/contents?ref=${config.branch}`;
      
    const response = await githubFetch(config, endpoint);
    const data = await response.json();

    if (Array.isArray(data)) {
      return data
        .filter(
          (item: any) =>
            item.type === "file" &&
            (item.name.endsWith(".md") || item.name.endsWith(".markdown"))
        )
        .map((item: any) => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
        }));
    }
    return [];
  } catch (err: any) {
    // If folder/file not found, verify if it is just a missing folder or a missing repo
    if (err.message && (err.message.includes("not found") || err.message.includes("Not Found"))) {
      try {
        await githubFetch(config, `/repos/${config.owner}/${config.repo}`);
      } catch (repoErr: any) {
        // The repository itself is missing or inaccessible
        throw new Error(`Repository not found: ${config.owner}/${config.repo}`);
      }
      return []; // Repo is fine, just folder path is empty/missing
    }
    throw err;
  }
}

export async function fetchFileContent(
  config: GitHubConfig,
  path: string
): Promise<{ content: string; sha: string }> {
  const response = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/contents/${path}?ref=${config.branch}`
  );
  const data = await response.json();
  
  if (data && typeof data.content === "string") {
    return {
      content: decodeBase64Utf8(data.content),
      sha: data.sha,
    };
  }
  
  throw new Error("Invalid file content structure returned from GitHub");
}

export async function saveFileContent(
  config: GitHubConfig,
  path: string,
  content: string,
  sha?: string
): Promise<string> {
  const commitMessage = sha 
    ? `Update ${path.split("/").pop()} via RepoNote` 
    : `Create ${path.split("/").pop()} via RepoNote`;
    
  const body = {
    message: commitMessage,
    content: encodeBase64Utf8(content),
    branch: config.branch,
    sha: sha, // required if file already exists
  };

  const response = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/contents/${path}`,
    {
      method: "PUT",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  
  const data = await response.json();
  if (data && data.content && data.content.sha) {
    return data.content.sha;
  }
  
  throw new Error("Failed to get updated SHA from GitHub");
}

export async function getLatestFileSha(config: GitHubConfig, path: string): Promise<string | null> {
  try {
    const response = await githubFetch(
      config,
      `/repos/${config.owner}/${config.repo}/contents/${path}?ref=${config.branch}`,
      { method: "GET" }
    );
    const data = await response.json();
    return data?.sha || null;
  } catch (err: any) {
    if (err.message && (err.message.includes("not found") || err.message.includes("Not Found"))) {
      return null;
    }
    throw err;
  }
}
