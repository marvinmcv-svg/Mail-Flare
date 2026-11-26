import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const directory = mkdtempSync(join(tmpdir(), "mailflare-provider-presets-"));
after(() => rmSync(directory, { recursive: true, force: true }));
const outfile = join(directory, "entry.mjs");
await build({
	stdin: {
		contents: `
			export * from "./src/lib/agent/provider-models-utils.ts";
			export { AGENT_PROVIDER_PRESET_IDS, PROVIDER_BASE_URLS } from "./src/lib/agent/provider-constants.ts";
			export { PROVIDER_PRESETS } from "./src/app/(admin)/agent/utils.ts";
		`,
		resolveDir: root,
		loader: "ts",
	},
	outfile,
	bundle: true,
	platform: "node",
	format: "esm",
	packages: "external",
	alias: { "@": join(root, "src") },
	logLevel: "silent",
});
const { AGENT_PROVIDER_PRESET_IDS, PROVIDER_BASE_URLS, PROVIDER_PRESETS, modelListUrl, parseModelList } = await import(pathToFileURL(outfile).href);

test("every preset has a base URL, a picker entry and a validation id", () => {
	const named = Object.keys(PROVIDER_BASE_URLS);
	assert.deepEqual([...AGENT_PROVIDER_PRESET_IDS].sort(), [...named, "custom"].sort());
	assert.deepEqual(PROVIDER_PRESETS.map((item) => item.id).sort(), [...AGENT_PROVIDER_PRESET_IDS].sort());
	for (const url of Object.values(PROVIDER_BASE_URLS)) {
		const parsed = new URL(url);
		assert.equal(parsed.protocol, "https:");
		assert.equal(url.endsWith("/"), false);
	}
});

test("model list comes from the GitHub catalog, otherwise from /models", () => {
	assert.equal(modelListUrl(PROVIDER_BASE_URLS.github, false), "https://models.github.ai/catalog/models");
	assert.equal(modelListUrl(PROVIDER_BASE_URLS.mistral, false), "https://api.mistral.ai/v1/models");
	assert.equal(modelListUrl(PROVIDER_BASE_URLS.anthropic, true), "https://api.anthropic.com/v1/models?limit=1000");
});

test("parses a bare-array catalog (GitHub Models)", () => {
	const models = parseModelList([{ id: "openai/gpt-4.1-mini", name: "OpenAI GPT-4.1-mini" }, { id: 7 }], "github");
	assert.deepEqual(models, [{ id: "openai/gpt-4.1-mini", name: "OpenAI GPT-4.1-mini", rates: undefined }]);
});

test("strips Gemini's models/ prefix from ids", () => {
	const models = parseModelList({ data: [{ id: "models/gemini-2.5-flash" }] }, "gemini");
	assert.deepEqual(models, [{ id: "gemini-2.5-flash", name: "gemini-2.5-flash", rates: undefined }]);
});

test("keeps OpenRouter free models at zero cost and leaves other ids untouched", () => {
	const [model] = parseModelList({ data: [{ id: "models/x:free", name: "X (free)", pricing: { prompt: "0", completion: "0" } }] }, "openrouter");
	assert.deepEqual(model, { id: "models/x:free", name: "X (free)", rates: { input: 0, output: 0 } });
	assert.deepEqual(parseModelList({ unexpected: true }, "mistral"), []);
});
