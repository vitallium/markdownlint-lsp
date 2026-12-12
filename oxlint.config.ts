import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
	extends: [cloudflare],
	env: cloudflare.env,
	ignorePatterns: cloudflare.ignorePatterns,
	overrides: [
		{
			files: ["test/**/*.test.mjs"],
			// Chai uses property access for assertions such as expect(value).to.be.true.
			rules: { "no-unused-expressions": "off" },
		},
	],
});
