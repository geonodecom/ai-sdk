import { createMCPClient, type MCPClient } from "@ai-sdk/mcp";

/** Geonode's hosted MCP server, which defines every Geonode tool. */
export const GEONODE_MCP_URL = "https://mcp.geonode.com/mcp";

export interface GeonodeToolsOptions {
  /** Geonode API key. Defaults to the GEONODE_API_KEY environment variable. */
  apiKey?: string;
  /** MCP server URL. Defaults to GEONODE_MCP_URL. */
  url?: string;
}

export type GeonodeToolSet = Awaited<ReturnType<MCPClient["tools"]>>;

export interface GeonodeTools {
  /** AI SDK tools: pass them as `tools` to generateText, streamText or an agent. */
  tools: GeonodeToolSet;
  /** The server's usage guidance, suitable for a system prompt. */
  instructions?: string;
  /** Closes the connection to the Geonode server. Call it when you are done. */
  close(): Promise<void>;
}

function readEnvKey(): string | undefined {
  // process is absent in some edge runtimes.
  return typeof process === "undefined" ? undefined : process.env.GEONODE_API_KEY;
}

/** Rejects a wrong key up front. statistics only reads usage, so it costs nothing. */
async function checkKey(client: MCPClient): Promise<void> {
  let result: Awaited<ReturnType<MCPClient["callTool"]>>;
  try {
    result = await client.callTool({ name: "statistics", arguments: {} });
  } catch {
    return;
  }
  const text = JSON.stringify(result.content ?? "");
  // Only a rejected key stops here: other errors (a key without usage access, an outage) are left to the tools.
  if (result.isError && text.includes("UNAUTHORIZED")) {
    throw new Error("Geonode rejected the API key. Check GEONODE_API_KEY or get a key at https://app.geonode.com");
  }
}

/** Connects to Geonode and returns its tools for the AI SDK. */
export async function geonodeTools(options: GeonodeToolsOptions = {}): Promise<GeonodeTools> {
  const apiKey = options.apiKey ?? readEnvKey();
  if (!apiKey) {
    throw new Error(
      "Geonode API key is missing. Set GEONODE_API_KEY or pass { apiKey }. Get a key at https://app.geonode.com",
    );
  }

  const url = options.url ?? GEONODE_MCP_URL;
  // The key travels in a header, so refuse plain http except for local testing.
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:" && hostname !== "localhost" && hostname !== "127.0.0.1") {
    throw new Error(`Geonode server URL must use https: ${url}`);
  }

  const client = await createMCPClient({
    transport: {
      type: "http",
      url,
      headers: { "X-Api-Key": apiKey },
    },
  });

  try {
    const [tools] = await Promise.all([client.tools(), checkKey(client)]);
    return {
      tools,
      instructions: client.instructions,
      close: () => client.close(),
    };
  } catch (error) {
    // Keep the original error if closing fails too.
    await client.close().catch(() => {});
    throw error;
  }
}
