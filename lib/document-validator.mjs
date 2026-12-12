import { fileURLToPath } from "node:url";
import { lint } from "markdownlint/promise";
import { Diagnostic, DiagnosticSeverity } from "vscode-languageserver/node";
import { IgnorePatternSet } from "./ignore-pattern-set.mjs";
import mergeOptions from "./merge-options.mjs";
import { resolveOptionModules } from "./module-loader.mjs";

// Matches markdownlint-cli2: markdown-it is loaded lazily, only when a custom
// rule needs it, with HTML enabled and any configured plugins applied.
const createMarkdownItFactory =
	(plugins = []) =>
	async () => {
		const { default: markdownIt } = await import("markdown-it");
		const md = markdownIt({ html: true });
		for (const plugin of plugins) {
			md.use(...plugin);
		}
		return md;
	};

// Includes markdownlint's per-violation detail and context (when present) so
// diagnostics say what's wrong, not just which rule fired. The format follows
// markdownlint-cli2's default output and the VS Code extension.
const formatMessage = (issue) => {
	let message = `${issue.ruleNames.join("/")}: ${issue.ruleDescription}`;
	if (issue.errorDetail) {
		message += ` [${issue.errorDetail}]`;
	}
	if (issue.errorContext) {
		message += ` [Context: "${issue.errorContext}"]`;
	}
	return message;
};

export class DocumentValidator {
	#codec;
	#logger;
	#resolvedSettings = new WeakMap();
	#reportedRuleErrors = new Set();

	constructor({ codec, logger = () => {} }) {
		this.#codec = codec;
		this.#logger = logger;
	}

	async validate({
		document,
		documentOptions,
		settings,
		workspaceRoot,
		allowJavaScriptConfig = false,
	}) {
		const resolvedSettings = await this.#resolveSettings(
			settings,
			workspaceRoot,
			allowJavaScriptConfig,
		);
		const mergedOptions = mergeOptions(documentOptions, resolvedSettings);

		if (this.#isIgnored(document.uri, mergedOptions, workspaceRoot)) {
			this.#logger(`Ignoring ${document.uri} (matched ignores pattern)`);
			return {
				ignored: true,
				diagnostics: [],
				issues: [],
				diagnosticFixPairs: [],
			};
		}

		const options = this.#buildLintOptions(document, mergedOptions);
		const results = await this.#lint(options);
		const issues = results[document.uri] || [];
		const { diagnostics, diagnosticFixPairs } = this.#buildDiagnostics(issues);

		return {
			ignored: false,
			issues,
			diagnosticFixPairs,
			diagnostics: this.#codec.convertDiagnosticsFromUtf16(
				diagnostics,
				document,
			),
		};
	}

	async #lint(options) {
		try {
			return await lint(options);
		} catch (error) {
			if (!options.customRules?.length) {
				throw error;
			}
			// A broken custom rule shouldn't hide diagnostics from built-in rules.
			const message = `Custom rules failed, linting without them: ${error}`;
			if (!this.#reportedRuleErrors.has(message)) {
				this.#reportedRuleErrors.add(message);
				this.#logger(message, "error");
			}
			const { customRules: _customRules, ...builtInOptions } = options;
			return lint(builtInOptions);
		}
	}

	// Settings have no config file to resolve against, so module paths in them
	// resolve relative to the workspace root. Results are cached per settings
	// object, which is replaced whenever the client sends new settings.
	#resolveSettings(settings, workspaceRoot, allowJavaScriptConfig) {
		if (!settings) {
			return settings;
		}
		let byRoot = this.#resolvedSettings.get(settings);
		if (!byRoot) {
			byRoot = new Map();
			this.#resolvedSettings.set(settings, byRoot);
		}
		const key = `${workspaceRoot}\0${allowJavaScriptConfig}`;
		if (!byRoot.has(key)) {
			byRoot.set(
				key,
				resolveOptionModules(settings, {
					dir: workspaceRoot,
					source: "settings",
					allowJavaScriptConfig,
					logger: this.#logger,
				}),
			);
		}
		return byRoot.get(key);
	}

	#isIgnored(documentUri, mergedOptions, workspaceRoot) {
		if (!documentUri.startsWith("file:")) {
			return false;
		}

		const filePath = fileURLToPath(documentUri);

		const patternSet = new IgnorePatternSet({
			cli2IgnoreEntries: mergedOptions._ignoreEntries || [],
			standardIgnores: mergedOptions.ignores || [],
			logger: this.#logger,
			markdownlintIgnoreEntries: mergedOptions._markdownlintIgnoreEntries || [],
			workspaceRoot,
		});

		return patternSet.matches(filePath, workspaceRoot);
	}

	#buildLintOptions(document, mergedOptions) {
		const {
			_ignoreEntries: _ignored,
			_markdownlintIgnoreEntries: _markdownlintIgnored,
			ignores: _settingsIgnores,
			markdownItPlugins,
			modulePaths: _modulePaths,
			// CLI2 batch selector. The editor buffer is the only lint input.
			files: _files,
			...lintOptions
		} = mergedOptions;

		return {
			...lintOptions,
			// A factory set by a JavaScript config takes precedence over plugins
			markdownItFactory:
				lintOptions.markdownItFactory ??
				createMarkdownItFactory(markdownItPlugins),
			strings: {
				[document.uri]: document.getText(),
			},
			handleRuleFailures: true,
		};
	}

	#buildDiagnostics(issues) {
		const diagnostics = [];
		const diagnosticFixPairs = [];

		for (const issue of issues) {
			const line = (issue.lineNumber || 1) - 1;
			const [startChar, length] = issue.errorRange
				? [(issue.errorRange[0] || 1) - 1, issue.errorRange[1]]
				: [0, 1];

			const diagnostic = Diagnostic.create(
				{
					start: { line, character: startChar },
					end: { line, character: startChar + length },
				},
				formatMessage(issue),
				DiagnosticSeverity.Warning,
				issue.ruleNames[0],
				"markdownlint",
			);

			// Lets clients render the rule code as a link to the rule's docs.
			// Custom rules without an `information` URL report null, so skip those.
			if (issue.ruleInformation) {
				diagnostic.codeDescription = { href: issue.ruleInformation };
			}

			diagnostics.push(diagnostic);

			if (issue.fixInfo) {
				diagnosticFixPairs.push({
					diagnostic,
					fixInfo: issue.fixInfo,
				});
			}
		}

		return { diagnostics, diagnosticFixPairs };
	}
}
