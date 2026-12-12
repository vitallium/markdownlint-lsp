import { expect } from "chai";
import { after, before, describe, it } from "mocha";
import { PositionEncodingKind } from "vscode-languageserver/node";
import { TestLanguageClient } from "./helpers.mjs";

describe("Position Encoding Negotiation", () => {
	let client;

	before(async () => {
		client = new TestLanguageClient({
			capabilities: {
				general: {
					positionEncodings: [
						PositionEncodingKind.UTF8,
						PositionEncodingKind.UTF16,
					],
				},
			},
		});
		await client.start();
	});

	after(async () => {
		await client.stop();
	});

	it("should prefer UTF-16 when supported", () => {
		expect(client.capabilities.positionEncoding).to.equal(
			PositionEncodingKind.UTF16,
		);
	});
});
