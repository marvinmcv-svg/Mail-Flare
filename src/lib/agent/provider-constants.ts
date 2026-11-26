import type { AgentProviderPreset } from "./provider-types";

export const AGENT_SETTINGS_ID = "default";
export const DEFAULT_CLOUDFLARE_MODEL = "@cf/moonshotai/kimi-k2.5";
export const PROVIDER_BASE_URLS: Record<Exclude<AgentProviderPreset, "custom">, string> = {
	openai: "https://api.openai.com/v1",
	anthropic: "https://api.anthropic.com/v1",
	openrouter: "https://openrouter.ai/api/v1",
	groq: "https://api.groq.com/openai/v1",
	// OpenAI-compatible endpoints of providers with a free tier.
	gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
	mistral: "https://api.mistral.ai/v1",
	cerebras: "https://api.cerebras.ai/v1",
	github: "https://models.github.ai/inference",
	huggingface: "https://router.huggingface.co/v1",
	nvidia: "https://integrate.api.nvidia.com/v1",
	sambanova: "https://api.sambanova.ai/v1",
};
// Every preset id, for request validation. Keep in step with AgentProviderPreset.
export const AGENT_PROVIDER_PRESET_IDS = ["openai", "anthropic", "openrouter", "groq", "gemini", "mistral", "cerebras", "github", "huggingface", "nvidia", "sambanova", "custom"] as const satisfies readonly AgentProviderPreset[];
// GitHub Models serves its model list from a catalog outside the inference base URL.
export const GITHUB_MODELS_CATALOG_URL = "https://models.github.ai/catalog/models";
// The Gemini preset lists models through the OpenAI-compatible URL above; chat goes through the native API here.
export const GEMINI_NATIVE_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
