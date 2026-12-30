<p align="center"><img src="https://raw.githubusercontent.com/geonodecom/ai-sdk/main/assets/geonode-logo.svg" width="64" alt="Geonode"></p>

# Geonode tools for the Vercel AI SDK

Give your AI SDK app live web data. Geonode tools let the model search the web, turn web pages into clean Markdown or HTML, map the URLs of a site, crawl it, and run long lists of URLs as background jobs.

[Try Geonode for free](https://geonode.com) · [Vercel AI SDK guide](https://docs.geonode.com/docs/scraper-api/guides/sdks/vercel-ai-sdk)

## Install

```bash
npm install @geonode_scraper/ai-sdk @ai-sdk/mcp ai
```

The example below also uses `@ai-sdk/openai`; any AI SDK model provider works.

Get an API key in the [Geonode dashboard](https://app.geonode.com) and set it in your environment:

```bash
export GEONODE_API_KEY=your-key
```

## Use

```ts
import { generateText, isStepCount } from "ai";
import { openai } from "@ai-sdk/openai";
import { geonodeTools } from "@geonode_scraper/ai-sdk";

const geonode = await geonodeTools();

try {
  const { text } = await generateText({
    model: openai("gpt-6-luna"),
    tools: geonode.tools,
    stopWhen: isStepCount(5),
    prompt: "What is the latest Python release on python.org? Answer with the version only.",
  });
  console.log(text);
} finally {
  await geonode.close();
}
```

`geonodeTools()` connects to Geonode and loads the full, current set of Geonode tools. New tools Geonode adds appear without a package update. The same tools work with `streamText` and AI SDK agents.

### Options

| Option | Default | What it does |
|---|---|---|
| `apiKey` | `process.env.GEONODE_API_KEY` | Your Geonode API key |
| `url` | `https://mcp.geonode.com/mcp` | Geonode server URL |

The result also has `instructions`: Geonode's own guidance on which tool fits which task. Add it to your system prompt if the model picks tools poorly.

## Errors

A missing or wrong key throws when you call `geonodeTools()`. A blocked URL or an empty balance comes back to the model as a tool error with a code such as `VALIDATION_ERROR`. Models do not always pass these errors on to the user, so check `toolResults` in the steps if an answer looks wrong.

## Links

- [Guide](https://docs.geonode.com/docs/scraper-api/guides/sdks/vercel-ai-sdk)
- [Geonode](https://geonode.com/integrations/vercel-ai-sdk)
- [Pricing](https://geonode.com/pricing/scraper-api)

## License

MIT
