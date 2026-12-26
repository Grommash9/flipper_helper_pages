const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SITE_FOLDER = path.join(__dirname, '..');
const PAGES_WITHOUT_MENU = ['email-welcome.html', 'startupranking1371221320541910.html'];

const pagePaths = fs.readdirSync(SITE_FOLDER, { recursive: true })
    .filter((filePath) => filePath.endsWith('.html') && !filePath.startsWith('.git'))
    .map((filePath) => filePath.split(path.sep).join('/'))
    .filter((pagePath) => !PAGES_WITHOUT_MENU.includes(pagePath));

for (const pagePath of pagePaths) {
    test(`the menu of ${pagePath} has one sign in link counted for this page`, () => {
        const html = fs.readFileSync(path.join(SITE_FOLDER, pagePath), 'utf8');
        const menu = html.match(/<div class="nav-menu" id="nav-menu">([\s\S]*?)<\/div>/);
        assert.ok(menu, 'the page has no menu');
        const countedPath = `/${pagePath}`.replace(/\/index\.html$/, '') || '/';
        const link = `<a data-goatcounter-click="web-app:${countedPath}" href="https://web.flipperhelper.app">Sign in</a>`;
        assert.equal(menu[1].split(link).length - 1, 1);
        assert.equal(menu[1].split('>Sign in</a>').length - 1, 1);
    });
}
