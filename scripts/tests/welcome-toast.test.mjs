import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(
	"src/components/features/WelcomeToast.astro",
	"utf8",
);
const script = ts.transpileModule(
	source.match(/<script>([\s\S]*?)<\/script>/)[1],
	{
		compilerOptions: { target: ts.ScriptTarget.ES2022 },
	},
).outputText;

test("the companion layout never repositions the fixed welcome toast", () => {
	const home = readFileSync("src/styles/immersive-home.css", "utf8");
	assert.doesNotMatch(
		home,
		/welcome-toast\.welcome-toast\s*\{[^}]*\b(?:bottom|left|right|inset)\s*:/,
	);
	assert.match(
		source,
		/bottom: max\(var\(--toast-gap\), env\(safe-area-inset-bottom\)\)/,
	);
});

test("the carousel clears a changing greeting and returns after dismissal", () => {
	const style = new Map();
	const hero = {
		style: {
			setProperty: style.set.bind(style),
			removeProperty: style.delete.bind(style),
		},
	};
	let Toast;
	let observer;
	let dismiss;
	let show;
	let phone = false;
	const pet = new EventTarget();
	const button = {
		disabled: true,
		addEventListener: (_, fn) => {
			dismiss = fn;
		},
	};
	vm.runInNewContext(script, {
		AbortController,
		customElements: {
			get() {},
			define: (_, ctor) => {
				Toast = ctor;
			},
		},
		HTMLElement: class {
			dataset = { showLocation: "false" };
			parentElement = { querySelectorAll: () => [pet] };
			querySelector(selector) {
				return selector === ".welcome-toast-close" ? button : null;
			}
		},
		ResizeObserver: class {
			constructor(callback) {
				observer = callback;
			}
			observe() {}
			disconnect() {
				observer = null;
			}
		},
		document: { querySelector: () => hero },
		getComputedStyle: () => ({ bottom: "20px" }),
		sessionStorage: { getItem() {}, setItem() {} },
		window: {
			matchMedia: () => ({ matches: phone }),
			setTimeout(fn) {
				show ??= fn;
				return 1;
			},
			clearTimeout() {},
		},
	});
	const toast = new Toast();
	toast.connectedCallback();
	assert.equal(style.size, 0);
	show();
	assert.equal(button.disabled, false);
	for (const height of [95, 115, 0, 75]) {
		toast.offsetHeight = height;
		observer();
		assert.equal(
			style.get("--welcome-clearance"),
			height ? `${height + 32}px` : undefined,
		);
	}
	pet.dispatchEvent(new Event("pointerdown"));
	assert.equal(button.disabled, false);
	phone = true;
	pet.dispatchEvent(new Event("pointerdown"));
	assert.equal(toast.dataset.state, "closed");
	assert.equal(button.disabled, true);
	assert.equal(observer, null);
	assert.equal(style.size, 0);
	show = undefined;
	phone = false;
	const next = new Toast();
	next.connectedCallback();
	show();
	dismiss();
	assert.equal(next.dataset.state, "closed");
});
