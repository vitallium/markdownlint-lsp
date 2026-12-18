import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expect } from "chai";
import { after, before, describe, it } from "mocha";
import { createTestDocumentUri, TestLanguageClient } from "./helpers.mjs";

describe("Rule default settings precedence", () => {
	const cases = [
		{
			name: "preserves file defaults with absent pulled settings",
			configurationSettings: null,
		},
		{
			name: "preserves file defaults with empty pulled settings",
			configurationSettings: {},
		},
		{
			name: "preserves file defaults with an empty pulled config",
			configurationSettings: { config: {} },
		},
		{
			name: "preserves file defaults without configuration capability",
			capabilities: { workspace: { configuration: false } },
		},
		{
			name: "preserves initialization defaults with absent pulled settings",
			fileConfig: { default: true, MD018: true },
			initializationOptions: { config: { default: false } },
			configurationSettings: null,
		},
		{
			name: "preserves initialization defaults with empty pulled settings",
			fileConfig: { default: true, MD018: true },
			initializationOptions: { config: { default: false } },
			configurationSettings: {},
		},
		{
			name: "allows explicit initialization defaults to override file defaults",
			initializationOptions: { config: { default: true } },
			configurationSettings: {},
			expectedCodes: ["MD041"],
		},
		{
			name: "allows explicit pulled defaults to override initialization and file defaults",
			initializationOptions: { config: { default: false } },
			configurationSettings: { config: { default: true } },
			expectedCodes: ["MD041"],
		},
		{
			name: "allows explicit pulled false defaults to override initialization and file defaults",
			fileConfig: { default: true, MD018: true },
			initializationOptions: { config: { default: true } },
			configurationSettings: { config: { default: false } },
		},
		{
			name: "allows explicit rule settings to override initialization and file rules",
			initializationOptions: { config: { MD041: false } },
			configurationSettings: { config: { MD041: true } },
			expectedCodes: ["MD041"],
		},
		{
			name: "uses markdownlint defaults when no source specifies defaults",
			fileConfig: {},
			configurationSettings: {},
			expectedCodes: ["MD041"],
		},
	];

	for (const {
		name,
		fileConfig = { default: false, MD018: true },
		expectedCodes = [],
		...options
	} of cases) {
		it(name, async () => {
			const root = await fs.mkdtemp(
				fileURLToPath(
					new URL("./fixtures/temp-rule-defaults-", import.meta.url),
				),
			);
			const client = new TestLanguageClient({
				rootUri: pathToFileURL(root).href,
				...options,
			});
			const uri = pathToFileURL(path.join(root, "defaults.md")).href;

			try {
				await fs.writeFile(
					path.join(root, ".markdownlint.json"),
					JSON.stringify(fileConfig),
				);
				await client.start();
				await client.openTextDocument(uri, "text\n");
				const diagnostics = await client.waitForDiagnosticsArray(uri);
				expect(diagnostics.map((diagnostic) => diagnostic.code)).to.deep.equal(
					expectedCodes,
				);

				await client.changeTextDocument(uri, 2, [{ text: "#No space\n" }]);
				const changedDiagnostics = await client.waitForDiagnosticsArray(uri);
				expect(
					changedDiagnostics.map((diagnostic) => diagnostic.code),
				).to.include("MD018");
			} finally {
				await client.stop();
				await fs.rm(root, { recursive: true, force: true });
			}
		});
	}
});

describe("Initialization Settings", () => {
	let client;

	before(async () => {
		client = new TestLanguageClient({
			initializationOptions: {
				noInlineConfig: true,
			},
		});
		await client.start();
	});

	after(async () => {
		await client.stop();
	});

	it("should honor noInlineConfig from initialization options", async () => {
		const uri = createTestDocumentUri("inline-config.md");
		const content = `<!-- markdownlint-disable MD013 -->
This is a very long line that should trigger MD013 even though the inline config attempts to disable it.
`;

		await client.openTextDocument(uri, content);
		const diagnostics = await client.waitForDiagnosticsArray(uri);

		const md013 = diagnostics.find((diagnostic) => diagnostic.code === "MD013");
		expect(md013).to.exist;
	});
});

describe("Client configuration on startup", () => {
	it("uses pulled settings before validating a document opened immediately", async () => {
		const client = new TestLanguageClient({
			configurationSettings: { config: { MD013: false } },
			configurationResponseDelay: 100,
		});
		const uri = createTestDocumentUri("cold-start-settings.md");
		const content = `# Title

${Array(26).fill("word").join(" ")}
`;

		try {
			await client.start();
			await client.openTextDocument(uri, content);
			const diagnostics = await client.waitForDiagnosticsArray(uri);
			expect(diagnostics.map((diagnostic) => diagnostic.code)).not.to.include(
				"MD013",
			);
		} finally {
			await client.stop();
		}
	});
});

const change = (client) =>
	client.sendRawNotification("workspace/didChangeConfiguration", {
		settings: {},
	});
const settings = (enabled) => ({
	result: [{ config: { default: false, MD018: enabled } }],
});

describe("Workspace settings refresh", () => {
	const uri = "untitled:settings.md";
	const barrier = (client) =>
		client.requestCodeActions(uri, {
			start: { line: 0, character: 0 },
			end: { line: 0, character: 0 },
		});

	it("serializes changes and waits for the latest settings when opening a document", async () => {
		const first = Promise.withResolvers();
		const second = Promise.withResolvers();
		let pulls = 0;
		const client = new TestLanguageClient({
			configurationResponder(reply) {
				pulls++;
				if (pulls === 1) {
					reply(settings(false));
				} else if (pulls === 2) {
					first.resolve(reply);
				} else {
					second.resolve(reply);
				}
			},
		});
		try {
			await client.start();
			await barrier(client);
			await change(client);
			const respond = await first.promise;
			const report = client.waitForDiagnosticsArray(uri);
			await client.openTextDocument(uri, "#Heading\n");
			// Save forces validation without waiting for the edit debounce.
			await client.sendRawNotification("textDocument/didSave", {
				textDocument: { uri },
			});
			await change(client);
			await barrier(client);
			expect(pulls).to.equal(2);
			respond(settings(false));
			const finish = await second.promise;
			finish(settings(true));
			expect((await report).map(({ code }) => code)).to.deep.equal(["MD018"]);
		} finally {
			await client.stop();
		}
	});

	it("retains the last good settings after a failed pull and accepts later changes", async () => {
		const replies = [
			settings(true),
			{ error: { code: -32_603, message: "Unavailable" } },
			settings(false),
		];
		const client = new TestLanguageClient({
			initializationOptions: { config: { default: false } },
			configurationResponder: (reply) => reply(replies.shift()),
		});
		try {
			await client.start();
			await client.openTextDocument(uri, "#Heading\n");
			for (const expected of [["MD018"], ["MD018"], []]) {
				const diagnostics = await client.waitForDiagnosticsArray(uri);
				expect(diagnostics.map(({ code }) => code)).to.deep.equal(expected);
				if (replies.length) {
					await change(client);
				}
			}
		} finally {
			await client.stop();
		}
	});

	it("reloads files without pulling settings from an unsupported client", async () => {
		const root = await fs.mkdtemp(
			fileURLToPath(new URL("./fixtures/temp-refresh-", import.meta.url)),
		);
		const file = pathToFileURL(path.join(root, "test.md")).href;
		const config = path.join(root, ".markdownlint.json");
		let pulls = 0;
		const client = new TestLanguageClient({
			rootUri: pathToFileURL(root).href,
			capabilities: { workspace: { configuration: false } },
			configurationResponder(reply) {
				pulls++;
				reply({ result: [{}] });
			},
		});
		try {
			await fs.writeFile(config, '{"default":false}');
			await client.start();
			await client.openTextDocument(file, "#Heading\n");
			expect(await client.waitForDiagnosticsArray(file)).to.deep.equal([]);
			await fs.writeFile(config, '{"default":false,"MD018":true}');
			await change(client);
			const diagnostics = await client.waitForDiagnosticsArray(file);
			expect(diagnostics.map(({ code }) => code)).to.deep.equal(["MD018"]);
			expect(pulls).to.equal(0);
		} finally {
			await client.stop();
			await fs.rm(root, { recursive: true, force: true });
		}
	});
});

describe("Initialization Settings ignores", () => {
	let client;

	before(async () => {
		client = new TestLanguageClient({
			initializationOptions: {
				ignores: ["ignored-by-settings.md"],
			},
		});
		await client.start();
	});

	after(async () => {
		await client.stop();
	});

	it("should honor ignores from initialization options", async () => {
		const uri = createTestDocumentUri("ignored-by-settings.md");
		const content = "Not a heading\n\n# Heading\n";

		await client.openTextDocument(uri, content);
		const diagnostics = await client.waitForDiagnosticsArray(uri);

		expect(diagnostics).to.have.length(0);
	});
});
