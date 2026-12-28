import { expect, test } from "@playwright/test";

import { DUMMY_CREDS } from "../helpers/auth";

const ROLES = ["admin", "manager", "auditor"] as const;
const REJECTED_MESSAGE = "Invalid email or password.";

/** The sign-in response is mocked, so these tests run without a backend. */
test.describe("@web-ui sign-in page", () => {
	for (const role of ROLES) {
		test(`a rejected ${role} sign-in shows the error and no account details`, async ({ page }) => {
			await page.route("**/playspace/auth/login", route =>
				route.fulfill({ status: 401, json: { detail: REJECTED_MESSAGE } })
			);
			await page.goto("/login");

			await page.getByTestId(`${role}-email-input`).fill("visitor@example.com");
			await page.getByTestId(`${role}-password-input`).fill("not-the-password");
			await page.getByTestId(`${role}-submit-button`).click();
			await expect(page.getByText(REJECTED_MESSAGE)).toBeVisible();

			const pageText = await page.locator("body").innerText();
			expect(pageText).not.toMatch(/\S+@\S+/);
			for (const { password } of Object.values(DUMMY_CREDS)) expect(pageText).not.toContain(password);
		});
	}
});
