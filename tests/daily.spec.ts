import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Bank = { prompts: Record<string, { text: string; answers: { name: string }[] }> };
const bank: Bank = JSON.parse(readFileSync('src/lib/server/bank.json', 'utf8'));
const byText = new Map(Object.values(bank.prompts).map((p) => [p.text.toUpperCase(), p]));

test('plays a full daily flight on a phone and lands on a shareable debrief', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'AVILLION' })).toBeVisible();
	await page.getByRole('link', { name: /begin ascent/i }).click();
	await page.waitForURL('**/play');

	const prompt = page.locator('main h1');
	const input = page.locator('#answer');

	for (let i = 0; i < 7; i++) {
		await expect(page.getByText(`SORTIE ${String(i + 1).padStart(2, '0')} / 07`)).toBeVisible();
		await expect(page.getByRole('button', { name: /submit climb/i })).toBeEnabled();
		await expect(prompt).not.toHaveText(/acquiring/i);
		const text = (await prompt.innerText()).trim().toUpperCase();
		const entry = byText.get(text);
		expect(entry, `prompt "${text}" should exist in the bank`).toBeTruthy();

		if (i === 0) {
			// A nonsense guess is rejected and costs time.
			await input.fill('qwxzv nonsense');
			await input.press('Enter');
			await expect(page.getByText(/NOT ON RADAR/)).toBeVisible();
		}
		if (i === 6) {
			await page.getByRole('button', { name: /eject/i }).click();
			await expect(page.getByText(/EJECTED/)).toBeVisible();
		} else {
			await input.fill(entry!.answers[0].name);
			await input.press('Enter');
			await expect(page.getByText(/TARGET LOCKED/)).toBeVisible();
		}
	}

	await page.waitForURL(/\/flight\/\d+$/);
	await expect(page.getByRole('heading', { name: 'Flight Debrief' })).toBeVisible();
	await expect(page.getByText('6/7 locked')).toBeVisible();
	await expect(page.getByText(/PERCENTILE/)).toBeVisible();
	await expect(page.getByText(/AVILLION #\d+ ✈️ [\d,]+ ft — .+ tier/)).toBeVisible();

	// Coming back home now offers the debrief instead of a second attempt.
	await page.goto('/');
	await expect(page.getByRole('link', { name: /view debrief/i })).toBeVisible();
	await page.goto('/play');
	await page.waitForURL(/\/flight\/\d+$/);
});

test('future flights and unknown packs 404', async ({ page }) => {
	expect((await page.goto('/flight/99999'))?.status()).toBe(404);
	expect((await page.goto('/packs/nope'))?.status()).toBe(404);
});
