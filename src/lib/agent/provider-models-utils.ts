import type { AgentModelOption, AgentModelRates, AgentProviderPreset } from "./provider-types";
import { GITHUB_MODELS_CATALOG_URL, PROVIDER_BASE_URLS } from "./provider-constants";

export function perMillion(value: unknown, perToken: boolean): number | null {
	const price = typeof value === "string" ? Number(value) : value;
	if (typeof price !== "number" || !Number.isFinite(price) || price < 0) return null;
	return Number((perToken ? price * 1_000_000 : price).toPrecision(10));
}

// OpenRouter publishes pricing.prompt / pricing.completion as USD per token (strings). Other providers omit pricing.
function openRouterRates(pricing: unknown): AgentModelRates | undefined {
	if (!pricing || typeof pricing !== "object") return undefined;
	const input = perMillion((pricing as { prompt?: unknown }).prompt, true);
	const output = perMillion((pricing as { completion?: unknown }).completion, true);
	return input === null || output === null ? undefined : { input, output };
}

export function modelListUrl(baseUrl: string, anthropic: boolean) {
	if (baseUrl === PROVIDER_BASE_URLS.github) return GITHUB_MODELS_CATALOG_URL;
	return `${baseUrl}/models${anthropic ? "?limit=1000" : ""}`;
}

type ModelListItem = { id?: unknown; name?: unknown; display_name?: unknown; pricing?: unknown };

// Most providers answer { data: [...] }; the GitHub Models catalog answers a bare array.
// Gemini's ids carry a "models/" prefix that its chat endpoint does not need.
export function parseModelList(json: unknown, preset: AgentProviderPreset): AgentModelOption[] {
	const items: ModelListItem[] = Array.isArray(json) ? json : Array.isArray((json as { data?: unknown } | null)?.data) ? (json as { data: ModelListItem[] }).data : [];
	return items
		.filter((item) => item && typeof item.id === "string" && item.id.length <= 200)
		.map((item) => {
			const id = preset === "gemini" ? (item.id as string).replace(/^models\//, "") : item.id as string;
			const name = typeof item.name === "string" ? item.name : typeof item.display_name === "string" ? item.display_name : id;
			return { id, name, rates: preset === "openrouter" ? openRouterRates(item.pricing) : undefined };
		})
		.slice(0, 2_000)
		.sort((a, b) => a.name.localeCompare(b.name));
}
