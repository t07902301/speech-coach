import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import * as path from "node:path";

test("SpeechGenerator renders mocked speech", async ({ page }) => {
    // 1. Read the mock API response
    const mockResponse = await readFile(
        path.resolve(process.cwd(), "./tests/mock_response.json"),
        "utf-8"
    );

    // 2. Intercept the synthesis API
    await page.route("**/speeches/generate/synthesis", async (route) => {

        // Verify request method
        expect(route.request().method()).toBe("POST");

        // Verify request payload
        const requestBody = route.request().postDataJSON();
        expect(requestBody.language).toBe("fr");

        // Return fake API response
        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockResponse,
        });
    });

    // 3. Open your actual React application
    await page.goto("http://localhost:3000");

    // 4. Enter text
    await page.locator("textarea").fill("Bonjour, comment allez-vous ?");


    // 5. Wait for API request

    const responsePromise = page.waitForResponse(response =>
        response.url().includes("/speeches/generate/synthesis")
    );

    // 6. Trigger speech generation
    await page.getByRole("button", {
        name: "Sample Reading"
    }).click();
    
    const response = await responsePromise;
    
    expect(response.status()).toBe(200);

    // 7. Verify loading has finished
    await expect(
        page.getByRole("button", { name: "Sample Reading" })
    ).toBeEnabled();

    // Additional rendering assertions will depend on
    // the DOM produced by TextSelector and AudioSnippetPlayer.
});