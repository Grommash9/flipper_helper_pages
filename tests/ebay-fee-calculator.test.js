const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const calculator = require('../blog/ebay-fee-calculator.js');

function sale(overrides) {
    return Object.assign({
        sellerType: 'business',
        category: calculator.findCategory('11450'),
        itemPrice: 25,
        postageCharged: 4.5,
        buyerLocation: 'uk',
        promotedRate: 0,
        sellerLevel: 'standard',
        itemCost: 0,
        postageCost: 0,
        otherCosts: 0
    }, overrides);
}

function inCategory(id, overrides) {
    return sale(Object.assign({ category: calculator.findCategory(id) }, overrides));
}

test('business clothing sale charges 11.9%, 40p, 0.35% and VAT on the total with postage', () => {
    const fees = calculator.calculateEbayFees(sale());
    assert.equal(fees.totalSale, 29.5);
    assert.equal(fees.finalValueFee, 3.51);
    assert.equal(fees.perOrderFee, 0.40);
    assert.equal(fees.regulatoryFee, 0.10);
    assert.equal(fees.vat, 0.80);
    assert.equal(fees.totalFees, 4.81);
    assert.equal(fees.payout, 24.69);
});

test('per-order fee is 30p up to £10, 10p in the small-order categories and 40p above £10', () => {
    const fee = (id, itemPrice) => calculator.calculateEbayFees(inCategory(id, { itemPrice, postageCharged: 0 })).perOrderFee;
    assert.equal(fee('11450', 10), 0.30);
    assert.equal(fee('11450', 10.01), 0.40);
    assert.equal(fee('20081', 10), 0.10);
    assert.equal(fee('3197', 9.99), 0.10);
    assert.equal(fee('20081', 10.01), 0.40);
});

test('tiered categories charge each band of the total at its own rate', () => {
    const fvf = (id, itemPrice) => calculator.calculateEbayFees(inCategory(id, { itemPrice, postageCharged: 0 })).finalValueFee;
    assert.equal(fvf('175672', 1200), 75);
    assert.equal(fvf('3197', 1500), 109);
    assert.equal(fvf('139971', 500), 29.6);
    assert.equal(fvf('11700', 600), 67.4);
    assert.equal(fvf('281', 1000), 149);
});

test('trainers drop to 7% of the total when the item price alone is £100 or more', () => {
    const fvf = (itemPrice) => calculator.calculateEbayFees(inCategory('15709', { itemPrice, postageCharged: 5 })).finalValueFee;
    assert.equal(fvf(99.99), 12.49);
    assert.equal(fvf(100), 7.35);
});

test('seller level changes only the percentage part of the final value fee', () => {
    const fvf = (sellerLevel) => calculator.calculateEbayFees(inCategory('267', { itemPrice: 100, postageCharged: 0, sellerLevel })).finalValueFee;
    assert.equal(fvf('standard'), 9.9);
    assert.equal(fvf('topRatedPremium'), 8.91);
    assert.equal(fvf('belowStandard'), 15.9);
    assert.equal(fvf('belowStandardFourMonths'), 16.9);
});

test('business international fee depends on the buyer region and is zero with eBay International Shipping', () => {
    const intl = (buyerLocation) => calculator.calculateEbayFees(sale({ itemPrice: 100, postageCharged: 0, buyerLocation })).internationalFee;
    assert.equal(intl('europe'), 1.05);
    assert.equal(intl('northAmerica'), 1.8);
    assert.equal(intl('otherCountry'), 2);
    assert.equal(intl('internationalShipping'), 0);
    assert.equal(intl('uk'), 0);
});

test('promoted fee is a share of the total with postage and VAT is added for business sellers', () => {
    const fees = calculator.calculateEbayFees(sale({ itemPrice: 20, postageCharged: 0, promotedRate: 5 }));
    assert.equal(fees.promotedFee, 1);
    assert.equal(fees.finalValueFee, 2.38);
    assert.equal(fees.regulatoryFee, 0.07);
    assert.equal(fees.vat, 0.77);
    assert.equal(fees.totalFees, 4.62);
});

test('UK private sellers pay nothing on a UK sale', () => {
    const fees = calculator.calculateEbayFees(sale({ sellerType: 'private', itemCost: 5, postageCost: 3.5 }));
    assert.equal(fees.totalFees, 0);
    assert.equal(fees.payout, 29.5);
    assert.equal(fees.profit, 21);
});

test('private sellers pay a 3% international fee with VAT included and VAT on top of promoted fees', () => {
    const fees = calculator.calculateEbayFees(sale({ sellerType: 'private', itemPrice: 30, postageCharged: 0, buyerLocation: 'northAmerica', promotedRate: 5 }));
    assert.equal(fees.internationalFee, 0.90);
    assert.equal(fees.promotedFee, 1.50);
    assert.equal(fees.vat, 0.30);
    assert.equal(fees.totalFees, 2.70);
});

test('Buyer Protection fee matches the examples on eBay UK help page 5594', () => {
    assert.equal(calculator.buyerProtectionFee(5), 0.45);
    assert.equal(calculator.buyerProtectionFee(20), 1.50);
    assert.equal(calculator.buyerProtectionFee(60), 3.10);
    assert.equal(calculator.buyerProtectionFee(1500), 36.70);
    assert.equal(calculator.buyerProtectionFee(7500), 86.70);
    assert.equal(calculator.buyerProtectionFee(0), 0);
});

test('profit subtracts item cost, postage cost and other costs from the payout', () => {
    const fees = calculator.calculateEbayFees(sale({ itemCost: 5, postageCost: 3.5, otherCosts: 0.5 }));
    assert.equal(fees.costs, 9);
    assert.equal(fees.profit, 15.69);
});

function priceFromWhichEveryHigherPenceReaches(input, targetProfit) {
    let lastMissedPence = -1;
    for (let pence = 0; pence <= 5000; pence++) {
        const profit = calculator.calculateEbayFees(Object.assign({}, input, { itemPrice: pence / 100 })).profit;
        if (profit < targetProfit) lastMissedPence = pence;
    }
    return (lastMissedPence + 1) / 100;
}

test('price for a target profit is the price from which every higher price reaches it', () => {
    const inputs = [
        inCategory('1', { postageCharged: 0, itemCost: 8.5 }),
        inCategory('1', { postageCharged: 1.55, itemCost: 6.49 }),
        inCategory('3197', { postageCharged: 3.2, itemCost: 4 }),
        sale({ itemCost: 1.26 }),
        sale({ itemCost: 5, postageCost: 3.5, otherCosts: 0.5 }),
        sale({ postageCharged: 12, itemCost: 3 }),
        sale({ buyerLocation: 'northAmerica', promotedRate: 12, sellerLevel: 'belowStandard', itemCost: 7 }),
        sale({ sellerType: 'private', postageCharged: 0, itemCost: 10, buyerLocation: 'europe', promotedRate: 5 })
    ];
    for (const input of inputs) {
        for (const target of [0, 1, 2, 10]) {
            assert.equal(calculator.itemPriceForProfit(input, target), priceFromWhichEveryHigherPenceReaches(input, target),
                `${input.category.name}, postage ${input.postageCharged}, cost ${input.itemCost}, target ${target}`);
        }
    }
    assert.equal(calculator.itemPriceForProfit(inCategory('1', { postageCharged: 0, itemCost: 8.5 }), 0), 10.38);
    assert.equal(calculator.itemPriceForProfit(sale({ sellerType: 'private', postageCharged: 0, itemCost: 10 }), 0), 10);
});

test('price for a target profit is null when no price can reach it', () => {
    assert.equal(calculator.itemPriceForProfit(sale({ promotedRate: 100 }), 1), null);
});

test('category list has unique ids and ascending bands that end with no upper limit', () => {
    const ids = new Set();
    for (const group of calculator.CATEGORY_GROUPS) {
        for (const category of group.categories) {
            assert.ok(!ids.has(category.id), `duplicate id ${category.id}`);
            ids.add(category.id);
            const limits = category.bands.map((band) => band[0]);
            assert.equal(limits[limits.length - 1], Infinity, category.name);
            assert.deepEqual([...limits].sort((a, b) => a - b), limits, category.name);
        }
    }
});

test('category labels show the bands the way the calculator charges them', () => {
    assert.equal(calculator.categoryOptionLabel(calculator.findCategory('3197')), 'Furniture (10.9% up to £500, 7.9% to £1,000, then 3%)');
    assert.equal(calculator.categoryOptionLabel(calculator.findCategory('15709')), "Men's trainers (11.9%, or 7% from £100)");
    assert.equal(calculator.categoryOptionLabel(calculator.findCategory('267')), 'Books, Comics & Magazines (9.9%)');
});

test('worked examples on the page match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'ebay-fee-calculator-uk.html'), 'utf8');
    const rows = [...page.matchAll(/<tr data-seller="(\w+)" data-category="(\d+)" data-price="([\d.]+)" data-postage="([\d.]+)">([\s\S]*?)<\/tr>/g)];
    assert.ok(rows.length >= 5, 'the page has the worked examples table');
    for (const [, sellerType, categoryId, itemPrice, postageCharged, cells] of rows) {
        const fees = calculator.calculateEbayFees(inCategory(categoryId, { sellerType, itemPrice: Number(itemPrice), postageCharged: Number(postageCharged) }));
        const text = cells.replace(/&pound;/g, '£');
        assert.ok(text.includes(calculator.formatPounds(fees.totalFees)), `${categoryId} ${itemPrice}: total fees ${fees.totalFees}`);
        assert.ok(text.includes(calculator.formatPounds(fees.payout)), `${categoryId} ${itemPrice}: payout ${fees.payout}`);
    }
});
