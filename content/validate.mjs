// Validates a raw prompt-bank file against content/SPEC.md.
// Usage: node content/validate.mjs content/raw/<domain>.json [...more]
import { readFileSync } from 'node:fs';

const norm = (s) =>
	s
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/^the\s+/, '')
		.replace(/[^a-z0-9]/g, '');

let failed = false;
for (const file of process.argv.slice(2)) {
	const errors = [];
	const warn = [];
	let data;
	try {
		data = JSON.parse(readFileSync(file, 'utf8'));
	} catch (e) {
		console.error(`${file}: invalid JSON: ${e.message}`);
		failed = true;
		continue;
	}
	if (!Array.isArray(data.prompts)) errors.push('missing prompts[]');
	const ids = new Set();
	const texts = new Set();
	for (const p of data.prompts ?? []) {
		const at = p.id ?? '(no id)';
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id ?? '')) errors.push(`${at}: bad id`);
		if (ids.has(p.id)) errors.push(`${at}: duplicate id`);
		ids.add(p.id);
		if (typeof p.text !== 'string' || !/^Name /.test(p.text)) errors.push(`${at}: text must start with "Name "`);
		if ((p.text ?? '').length > 60) errors.push(`${at}: text over 60 chars`);
		if (texts.has(norm(p.text ?? ''))) errors.push(`${at}: duplicate text`);
		texts.add(norm(p.text ?? ''));
		if (!/^[a-z-]+$/.test(p.kind ?? '')) errors.push(`${at}: bad kind`);
		if (![1, 2, 3].includes(p.difficulty)) errors.push(`${at}: difficulty must be 1|2|3`);
		if (!Array.isArray(p.answers) || p.answers.length < 6) errors.push(`${at}: needs ≥6 answers`);
		const aIds = new Set();
		const keys = new Map();
		let sum = 0;
		for (const a of p.answers ?? []) {
			if (!a.id || aIds.has(a.id)) errors.push(`${at}: answer id missing/duplicate (${a.id})`);
			aIds.add(a.id);
			if (!a.name) errors.push(`${at}/${a.id}: missing name`);
			if (!(a.p > 0 && a.p < 1)) errors.push(`${at}/${a.id}: p must be in (0,1)`);
			sum += a.p || 0;
			for (const k of new Set([a.name, ...(a.aliases ?? [])].map(norm))) {
				if (!k) continue;
				if (keys.has(k) && keys.get(k) !== a.id)
					errors.push(`${at}: "${k}" used by both ${keys.get(k)} and ${a.id}`);
				keys.set(k, a.id);
			}
		}
		if (sum < 0.8 || sum > 1.2) warn.push(`${at}: p sums to ${sum.toFixed(2)} (aim for ~1.0)`);
	}
	const n = data.prompts?.length ?? 0;
	console.log(`${file}: ${n} prompts, ${errors.length} errors, ${warn.length} warnings`);
	for (const e of errors) console.log('  ERROR ' + e);
	for (const w of warn) console.log('  warn  ' + w);
	if (errors.length) failed = true;
}
process.exit(failed ? 1 : 0);
