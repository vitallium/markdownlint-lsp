import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect } from "chai";
import { describe, it } from "mocha";
import { TestLanguageClient } from "./helpers.mjs";

describe("Configuration logs over LSP", function () {
	this.timeout(10_000);

	for (const filename of [".markdownlint.yaml", ".markdownlint-cli2.jsonc"]) {
		it(`reports invalid ${filename} without logging source text`, async () => {
			const root = await fs.mkdtemp(
				path.join(os.tmpdir(), "markdownlint-lsp-parse-log-"),
			);
			const configPath = path.join(root, filename);
			const uri = pathToFileURL(path.join(root, "test.md")).href;
			const client = new TestLanguageClient({
				rootUri: pathToFileURL(root).href,
			});
			const marker = "dummy-api-key-parse-log";

			try {
				await fs.writeFile(configPath, `apiKey: ${marker}\nconfig: [\n`);
				await client.start();
				const report = client.waitForDiagnostics(uri);
				await client.openTextDocument(uri, "#Missing space\n");
				const { diagnostics } = await report;
				expect(diagnostics.map(({ code }) => code)).to.include("MD018");

				const logs = client.logMessages
					.map(({ message }) => message)
					.join("\n");
				expect(logs).not.to.include(marker);
				const warning = client.logMessages.find(
					({ type, message }) => type === 2 && message.includes(configPath),
				);
				expect(warning?.message).to.match(
					/Invalid YAML at line \d+, column \d+/,
				);
			} finally {
				await client.stop();
				await fs.rm(root, { recursive: true, force: true });
			}
		});
	}

	for (const trace of ["messages", "verbose"]) {
		for (const source of [
			"initialization",
			"pulled settings",
			"document config",
		]) {
			it(`does not disclose ${source} credentials with ${trace} tracing`, async () => {
				const tempDir = await fs.mkdtemp(
					path.join(os.tmpdir(), "markdownlint-lsp-trace-"),
				);
				const configPath = path.join(tempDir, ".markdownlint-cli2.jsonc");
				const uri = pathToFileURL(path.join(tempDir, "test.md")).href;
				const credentials = {
					apiKey: "dummy-api-key-123",
					token: "dummy-token-456",
					password: "dummy-password-789",
				};
				const options = {
					config: { default: true, pluginOptions: credentials },
					markdownItPlugins: [["dummy-plugin", credentials]],
				};
				const client = new TestLanguageClient({
					rootUri: pathToFileURL(tempDir).href,
					trace,
					initializationOptions: source === "initialization" ? options : {},
					configurationSettings: source === "pulled settings" ? options : {},
				});

				try {
					if (source === "document config") {
						await fs.writeFile(configPath, JSON.stringify(options));
					}
					await client.start();
					const diagnosticsPromise = client.waitForDiagnostics(uri);
					await client.openTextDocument(uri, "#Missing space\n");
					const { diagnostics } = await diagnosticsPromise;
					expect(diagnostics.some(({ code }) => code === "MD018")).to.equal(
						true,
					);
				} finally {
					await client.stop();
					await fs.rm(tempDir, { recursive: true, force: true });
				}

				const traceOutput = client.traceMessages
					.map(({ message }) => message)
					.join("\n");
				const messageOutput = client.logMessages
					.map(({ message }) => message)
					.join("\n");
				expect(traceOutput).to.include("Server initialized.");
				expect(traceOutput).to.include(`Validating: ${uri}`);
				expect(traceOutput).to.include(`for ${uri} v1`);
				expect(messageOutput).to.include(
					source === "document config"
						? `using config ${configPath}`
						: "using defaults",
				);
				expect(messageOutput).to.include(
					"loading modules requires allowJavaScriptConfig",
				);
				for (const value of Object.values(credentials)) {
					expect(traceOutput).to.not.include(value);
					expect(messageOutput).to.not.include(value);
				}
			});
		}
	}
});
