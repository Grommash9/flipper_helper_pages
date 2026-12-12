const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const calculator = require('../blog/ebay-fee-calculator-us.js');

function sale(overrides) {
    return Object.assign({
        category: calculator.findCategory('most'),
        itemPrice: 25,
        shippingCharged: 5,
        salesTaxRate: 6,
        buyerLocation: 'us',
        promotedRate: 0,
        sellerLevel: 'standard',
        itemCost: 0,
        shippingCost: 0,
        otherCosts: 0
    }, overrides);
}

function inCategory(id, overrides) {
    return sale(Object.assign({ category: calculator.findCategory(id) }, overrides));
}

test('eBay help page 4822 auction example: 13.6% of $424 plus $0.40 is $58.06', () => {
    const fees = calculator.calculateEbayFees(sale({ itemPrice: 400, shippingCharged: 0 }));
    assert.equal(fees.salesTax, 24);
    assert.equal(fees.totalSale, 424);
    assert.equal(fees.finalValueFee, 57.66);
    assert.equal(fees.perOrderFee, 0.40);
    assert.equal(fees.totalFees, 58.06);
    assert.equal(fees.payout, 341.94);
});

test('eBay help page 4822 trading card example: 13.25% of $7,500 plus 2.35% of $2,570 plus $0.40 is $1,054.55', () => {
    const fees = calculator.calculateEbayFees(inCategory('coins-cards-comics', { itemPrice: 9500, shippingCharged: 0 }));
    assert.equal(fees.totalSale, 10070);
    assert.equal(fees.totalFees, 1054.55);
});

test('the fee is charged on the item price, shipping and sales tax, and the payout excludes the tax', () => {
    const fees = calculator.calculateEbayFees(sale());
    assert.equal(fees.priceAndShipping, 30);
    assert.equal(fees.salesTax, 1.80);
    assert.equal(fees.totalSale, 31.80);
    assert.equal(fees.finalValueFee, 4.32);
    assert.equal(fees.totalFees, 4.72);
    assert.equal(fees.payout, 25.28);
});

test('per-order fee is $0.30 for a total sale of $10 or less and $0.40 above', () => {
    const fee = (itemPrice) => calculator.calculateEbayFees(sale({ itemPrice, shippingCharged: 0, salesTaxRate: 0 })).perOrderFee;
    assert.equal(fee(10), 0.30);
    assert.equal(fee(10.01), 0.40);
    assert.equal(fee(0), 0);
    assert.equal(calculator.calculateEbayFees(sale({ itemPrice: 9.50, shippingCharged: 0, salesTaxRate: 6 })).perOrderFee, 0.40);
});

test('the part of the sale over $7,500 pays 2.35%', () => {
    const fees = calculator.calculateEbayFees(sale({ itemPrice: 10000, shippingCharged: 0, salesTaxRate: 0 }));
    assert.equal(fees.finalValueFee, 1020 + 58.75);
});

test('whole-sale rates change for the whole sale above the limit', () => {
    const feeFor = (id, itemPrice) => calculator.calculateEbayFees(inCategory(id, { itemPrice, shippingCharged: 0, salesTaxRate: 0 })).finalValueFee;
    assert.equal(feeFor('womens-bags', 2000), 300);
    assert.equal(feeFor('womens-bags', 2500), 225);
    assert.equal(feeFor('jewelry', 5000), 750);
    assert.equal(feeFor('jewelry', 6000), 540);
    assert.equal(feeFor('bullion', 7500), 1020);
    assert.equal(feeFor('bullion', 8000), 560);
});

test('watches pay 15% up to $1,000, 6.5% to $7,500 and 3% above', () => {
    const fees = calculator.calculateEbayFees(inCategory('watches', { itemPrice: 8000, shippingCharged: 0, salesTaxRate: 0 }));
    assert.equal(fees.finalValueFee, 150 + 422.50 + 15);
});

test('athletic shoes pay 8% and no per-order fee from a $150 total sale', () => {
    const shoes = (itemPrice) => calculator.calculateEbayFees(inCategory('athletic-shoes', { itemPrice, shippingCharged: 0, salesTaxRate: 0 }));
    assert.equal(shoes(150).finalValueFee, 12);
    assert.equal(shoes(150).perOrderFee, 0);
    assert.equal(shoes(149.99).finalValueFee, 20.40);
    assert.equal(shoes(149.99).perOrderFee, 0.40);
});

test('international fee is 1.65% of the total sale only when the buyer is outside the US', () => {
    const fee = (buyerLocation) => calculator.calculateEbayFees(sale({ buyerLocation })).internationalFee;
    assert.equal(fee('us'), 0);
    assert.equal(fee('internationalShipping'), 0);
    assert.equal(fee('outsideUs'), 0.52);
});

test('Promoted Listings and Below Standard fees are a share of the total sale with the tax', () => {
    const promoted = calculator.calculateEbayFees(sale({ promotedRate: 5 }));
    assert.equal(promoted.promotedFee, 1.59);
    const belowStandard = calculator.calculateEbayFees(sale({ sellerLevel: 'belowStandard' }));
    assert.equal(belowStandard.finalValueFee, 6.23);
    const fourMonths = calculator.calculateEbayFees(sale({ sellerLevel: 'belowStandardFourMonths' }));
    assert.equal(fourMonths.finalValueFee, 6.55);
});

test('profit subtracts item cost, shipping cost and other costs from the payout', () => {
    const fees = calculator.calculateEbayFees(sale({ itemCost: 5, shippingCost: 4.5, otherCosts: 0.5 }));
    assert.equal(fees.costs, 10);
    assert.equal(fees.profit, 15.28);
});

function priceFromWhichEveryHigherCentReaches(input, targetProfit) {
    let lastMissedCents = -1;
    for (let cents = 0; cents <= 25000; cents++) {
        const profit = calculator.calculateEbayFees(Object.assign({}, input, { itemPrice: cents / 100 })).profit;
        if (profit < targetProfit) lastMissedCents = cents;
    }
    return (lastMissedCents + 1) / 100;
}

test('price for a target profit is the price from which every higher price reaches it', () => {
    const inputs = [
        sale({ shippingCharged: 0, salesTaxRate: 0, itemCost: 8.5 }),
        sale({ shippingCharged: 1.25, itemCost: 6.49 }),
        sale({ itemCost: 1.26 }),
        sale({ itemCost: 5, shippingCost: 4.5, otherCosts: 0.5 }),
        inCategory('athletic-shoes', { shippingCharged: 0, salesTaxRate: 0, itemCost: 120 }),
        inCategory('books-movies-music', { shippingCharged: 4, salesTaxRate: 8.25, itemCost: 2 }),
        sale({ buyerLocation: 'outsideUs', promotedRate: 12, sellerLevel: 'belowStandard', itemCost: 7 })
    ];
    for (const input of inputs) {
        for (const target of [0, 1, 2, 10]) {
            assert.equal(calculator.itemPriceForProfit(input, target), priceFromWhichEveryHigherCentReaches(input, target),
                `${input.category.name}, shipping ${input.shippingCharged}, tax ${input.salesTaxRate}, cost ${input.itemCost}, target ${target}`);
        }
    }
});

test('price for a target profit is null when no price can reach it', () => {
    assert.equal(calculator.itemPriceForProfit(sale({ promotedRate: 100 }), 1), null);
});

test('category list has unique ids and rates that end with no upper limit', () => {
    const ids = new Set();
    for (const category of calculator.CATEGORIES) {
        assert.ok(!ids.has(category.id), `duplicate id ${category.id}`);
        ids.add(category.id);
        const rates = category.bands || category.wholeSaleRates;
        const limits = rates.map((rate) => rate[0]);
        assert.equal(limits[limits.length - 1], Infinity, category.name);
        assert.deepEqual([...limits].sort((a, b) => a - b), limits, category.name);
    }
});

test('category labels show the rates the way the calculator charges them', () => {
    const label = (id) => calculator.categoryOptionLabel(calculator.findCategory(id));
    assert.equal(label('most'), 'Most categories (13.6% up to $7,500, then 2.35%)');
    assert.equal(label('watches'), 'Watches, parts and accessories (15% up to $1,000, 6.5% to $7,500, then 3%)');
    assert.equal(label('womens-bags'), "Women's bags and handbags (15%, or 9% on the whole sale over $2,000)");
    assert.equal(label('athletic-shoes'), "Men's and women's athletic shoes (13.6%, or 8% from $150 with no per-order fee)");
});

test('worked examples on the page match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'ebay-fee-calculator-us.html'), 'utf8');
    const rows = [...page.matchAll(/<tr data-category="([\w-]+)" data-price="([\d.]+)" data-shipping="([\d.]+)" data-tax="([\d.]+)">([\s\S]*?)<\/tr>/g)];
    assert.ok(rows.length >= 5, 'the page has the worked examples table');
    for (const [, categoryId, itemPrice, shippingCharged, salesTaxRate, cells] of rows) {
        const fees = calculator.calculateEbayFees(inCategory(categoryId, {
            itemPrice: Number(itemPrice), shippingCharged: Number(shippingCharged), salesTaxRate: Number(salesTaxRate)
        }));
        assert.ok(cells.includes(calculator.formatDollars(fees.totalFees)), `${categoryId} ${itemPrice}: total fees ${fees.totalFees}`);
        assert.ok(cells.includes(calculator.formatDollars(fees.payout)), `${categoryId} ${itemPrice}: payout ${fees.payout}`);
    }
});
