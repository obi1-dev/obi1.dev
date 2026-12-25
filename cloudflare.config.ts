import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "p-obi1-dev",
		compatibilityDate: "2026-09-18",
		domains: ["obi1.dev"],
		workersDev: false,
		previewUrls: true,
		observability: {
			enabled: true,
		},
	},
});
