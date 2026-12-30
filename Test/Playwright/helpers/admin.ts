import {expect, Page} from '@playwright/test';
import {execFileSync} from 'node:child_process';

export const adminPath = process.env.MAGENTO_BACKEND_FRONTNAME || process.env.ADMIN_PATH || 'admin';

export async function adminLogin(page: Page, username: string, password: string): Promise<void> {
    await page.goto(`/${adminPath}/`);
    await page.locator('input[name="login[username]"]').fill(username);
    await page.locator('input[name="login[password]"]').fill(password);
    await page.getByRole('button', {name: /sign in/i}).click();
    await expect(page.getByRole('heading', {name: 'Dashboard', exact: true})).toBeVisible();
}

export function magento(input: string, ...args: string[]): string {
    const root = process.env.MAGENTO_CLI_ROOT || process.env.MAGENTO_ROOT || '/tmp/magento';
    const phpContainer = process.env.PHP_CONTAINER;
    return (phpContainer
        ? execFileSync('docker', ['exec', '-i', '-w', root, phpContainer, ...args], {encoding: 'utf8', input})
        : execFileSync(args[0], args.slice(1), {cwd: root, encoding: 'utf8', input})
    ).trimEnd();
}

export async function gotoMenuLink(page: Page, routePart: string): Promise<void> {
    const href = await page.locator(`a[href*="/${routePart}"]`).first().getAttribute('href');
    expect(href).toBeTruthy();
    await page.goto(href!);
}
