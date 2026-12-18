import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect } from "chai";
import { describe, it } from "mocha";
import { TestLanguageClient } from "./helpers.mjs";

describe("Nested .markdownlint/config over stdio", () => {
	it("offers the nested rule's quick fix and clears the diagnostic after the edit", async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), "markdownlint rc-"));
		const client = new TestLanguageClient({
			rootUri: pathToFileURL(root).href,
		});
		const docs = path.join(root, "docs");
		const uri = pathToFileURL(path.join(docs, "note.md")).href;
		try {
			await fs.mkdir(path.join(docs, ".markdownlint"), { recursive: true });
			await fs.writeFile(
				path.join(root, ".markdownlint.json"),
				'{"default":false,"MD041":true}',
			);
			await fs.writeFile(
				path.join(docs, ".markdownlint", "config"),
				'{"default":false,"MD018":true}',
			);

			await client.start();
			const first = client.waitForDiagnostics(uri);
			await client.openTextDocument(uri, "#Heading\n");
			const { diagnostics, version } = await first;
			expect(version).to.equal(1);
			expect(diagnostics.map(({ code }) => code)).to.deep.equal(["MD018"]);

			const actions = await client.requestCodeActions(
				uri,
				diagnostics[0].range,
				diagnostics,
			);
			const fix = actions.find(({ kind }) => kind === "quickfix");
			const edits = fix.edit.changes[uri];
			const position = { line: 0, character: 1 };
			expect(edits).to.deep.equal([
				{ range: { start: position, end: position }, newText: " " },
			]);

			const next = client.waitForDiagnostics(uri);
			await client.changeTextDocument(
				uri,
				2,
				edits.map(({ range, newText }) => ({ range, text: newText })),
			);
			expect(await next).to.deep.include({ version: 2, diagnostics: [] });
		} finally {
			await client.stop();
			await fs.rm(root, { recursive: true, force: true });
		}
	});
});
