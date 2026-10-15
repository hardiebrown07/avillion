import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: 'tests',
	timeout: 60_000,
	use: {
		baseURL: 'http://localhost:4173',
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
		deviceScaleFactor: 2,
		trace: 'retain-on-failure'
	},
	webServer: {
		command: 'npm run build && npx vite preview --port 4173',
		port: 4173,
		reuseExistingServer: true,
		timeout: 120_000
	}
});
