import { test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import * as path from "node:path";

test("Manual SpeechGenerator testing", async ({ page }) => {
    // Load mock API response
    const mockResponse = await readFile(
        path.resolve(process.cwd(), "./tests/mock_response.json"),
        "utf-8"
    );

    // Intercept API calls
    await page.route("**/speeches/generate/synthesis", async (route) => {
        console.log("Mock API called!");

        const requestBody = route.request().postDataJSON();
        console.log("Request payload:", requestBody);

        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockResponse,
        });
    });

    // Open application
    await page.goto("http://localhost:3000");

    // Keep browser open for manual interaction
    console.log("Ready for manual testing!");

    await page.pause();
});