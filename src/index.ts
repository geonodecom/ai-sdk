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

/** Connects to Geonode and returns its tools for the AI SDK. */
export async function geonodeTools(options: GeonodeToolsOptions = {}): Promise<GeonodeTools> {
  const apiKey = options.apiKey ?? readEnvKey();
  if (!apiKey) {
    throw new Error(
      "Geonode API key is missing. Set GEONODE_API_KEY or pass { apiKey }. Get a key at https://app.geonode.com",
    );
  }

  const client = await createMCPClient({
    transport: {
      type: "http",
      url: options.url ?? GEONODE_MCP_URL,
      headers: { "X-Api-Key": apiKey },
    },
  });

  try {
    const tools = await client.tools();
    return {
      tools,
      instructions: client.instructions,
      close: () => client.close(),
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}
