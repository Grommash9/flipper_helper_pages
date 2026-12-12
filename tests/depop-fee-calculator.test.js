const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const calculator = require('../blog/depop-fee-calculator.js');
const ebayCalculator = require('../blog/ebay-fee-calculator-us.js');

function sale(overrides) {
    return Object.assign({
        country: 'us',
        itemPrice: 25,
        shippingCharged: 5,
        salesTaxRate: 6,
        boost: 'none',
        itemCost: 0,
        shippingCost: 0,
        otherCosts: 0
    }, overrides);
}

test('US processing fee is 3.3% of the item, shipping and sales tax plus $0.45', () => {
    const fees = calculator.calculateDepopFees(sale());
    assert.equal(fees.salesTax, 1.8);
    assert.equal(fees.totalSale, 31.8);
    assert.equal(fees.processingFee, 1.5);
    assert.equal(fees.boostingFee, 0);
    assert.equal(fees.afterFees, 28.5);
});

test('UK processing fee is 2.9% plus 30 pence and the UK has no sales tax', () => {
    const fees = calculator.calculateDepopFees(sale({ country: 'uk', itemPrice: 45, shippingCharged: 5 }));
    assert.equal(fees.salesTax, 0);
    assert.equal(fees.processingFee, 1.75);
});

test('Australian processing fee is 2.6% plus A$0.30 and the boosting fee is 8%', () => {
    const fees = calculator.calculateDepopFees(sale({ country: 'au', itemPrice: 40, shippingCharged: 10, boost: 'ownShipping' }));
    assert.equal(fees.processingFee, 1.6);
    assert.equal(fees.boostingFee, 4);
    assert.equal(fees.totalFees, 5.6);
});

test('the boosting fee leaves out the shipping when a Depop shipping label is used', () => {
    const withLabel = calculator.calculateDepopFees(sale({ boost: 'depopLabel' }));
    const ownShipping = calculator.calculateDepopFees(sale({ boost: 'ownShipping' }));
    assert.equal(withLabel.boostingFee, 3);
    assert.equal(ownShipping.boostingFee, 3.6);
});

test('a boosted UK sale of £50 with own shipping pays a £6 boosting fee and £7.75 in total at the fee-table rate', () => {
    const fees = calculator.calculateDepopFees(sale({ country: 'uk', itemPrice: 45, shippingCharged: 5, boost: 'ownShipping' }));
    assert.equal(fees.boostingFee, 6);
    assert.equal(fees.totalFees, 7.75);
});

test('a sale with no price and no shipping has no fees', () => {
    const fees = calculator.calculateDepopFees(sale({ itemPrice: 0, shippingCharged: 0 }));
    assert.equal(fees.totalFees, 0);
});

test('profit subtracts the item cost, the shipping cost and other costs', () => {
    const fees = calculator.calculateDepopFees(sale({ itemCost: 5, shippingCost: 5, otherCosts: 1 }));
    assert.equal(fees.costs, 11);
    assert.equal(fees.profit, 17.5);
});

function priceFromWhichEveryHigherCentReaches(input, targetProfit) {
    let lastMissedCents = -1;
    for (let cents = 0; cents <= 25000; cents++) {
        const profit = calculator.calculateDepopFees(Object.assign({}, input, { itemPrice: cents / 100 })).profit;
        if (profit < targetProfit) lastMissedCents = cents;
    }
    return (lastMissedCents + 1) / 100;
}

test('the price for a target profit is the price from which every higher price reaches it', () => {
    const inputs = [
        sale({ itemCost: 5, shippingCost: 5 }),
        sale({ boost: 'depopLabel', shippingCharged: 0.37, salesTaxRate: 4, itemCost: 59.97 }),
        sale({ boost: 'ownShipping', itemCost: 12.5, otherCosts: 0.8 }),
        sale({ country: 'uk', boost: 'ownShipping', itemCost: 5, shippingCost: 5 }),
        sale({ country: 'au', boost: 'depopLabel', shippingCharged: 10, itemCost: 20, shippingCost: 10 })
    ];
    for (const input of inputs) {
        for (const target of [0, 1, 10, 37.5]) {
            assert.equal(calculator.itemPriceForProfit(input, target), priceFromWhichEveryHigherCentReaches(input, target),
                `${input.country} ${input.boost}, shipping ${input.shippingCharged}, cost ${input.itemCost}, target ${target}`);
        }
    }
});

test('the price for a target profit is null when no price reaches it', () => {
    assert.equal(calculator.itemPriceForProfit(sale(), 1e9), null);
});

test('money is shown with the currency of the country', () => {
    assert.equal(calculator.formatMoney(1234.5, 'us'), '$1,234.50');
    assert.equal(calculator.formatMoney(-7.75, 'uk'), '−£7.75');
    assert.equal(calculator.formatMoney(1.6, 'au'), 'A$1.60');
});

test('worked examples on the page match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'depop-fee-calculator.html'), 'utf8');
    const rows = [...page.matchAll(/<tr data-country="(\w+)" data-price="([\d.]+)" data-shipping="([\d.]+)" data-tax="([\d.]+)" data-boost="(\w+)">([\s\S]*?)<\/tr>/g)];
    assert.ok(rows.length >= 6, 'the page has the worked examples table');
    for (const [, country, itemPrice, shippingCharged, salesTaxRate, boost, cells] of rows) {
        const fees = calculator.calculateDepopFees(sale({
            country, boost, itemPrice: Number(itemPrice), shippingCharged: Number(shippingCharged), salesTaxRate: Number(salesTaxRate)
        }));
        const text = cells.replace(/&pound;/g, '£');
        const label = `${country} ${itemPrice} ${boost}`;
        assert.ok(text.includes(calculator.formatMoney(fees.totalFees, country)), `${label}: total fees ${fees.totalFees}`);
        assert.ok(text.includes(calculator.formatMoney(fees.afterFees, country)), `${label}: after fees ${fees.afterFees}`);
        assert.ok(text.includes((fees.totalFees / fees.priceAndShipping * 100).toFixed(1) + '%'), `${label}: share`);
    }
});

test('fee figures in the page text match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'depop-fee-calculator.html'), 'utf8').replace(/&pound;/g, '£');
    const small = calculator.calculateDepopFees(sale());
    const large = calculator.calculateDepopFees(sale({ itemPrice: 100, shippingCharged: 8 }));
    const largeBoosted = calculator.calculateDepopFees(sale({ itemPrice: 100, shippingCharged: 8, boost: 'depopLabel' }));
    const smallBoosted = calculator.calculateDepopFees(sale({ boost: 'depopLabel' }));
    const ukBoosted = calculator.calculateDepopFees(sale({ country: 'uk', itemPrice: 45, shippingCharged: 5, boost: 'ownShipping' }));
    const ebay = ebayCalculator.calculateEbayFees({
        category: ebayCalculator.findCategory('most'), itemPrice: 25, shippingCharged: 5, salesTaxRate: 6, buyerLocation: 'us',
        promotedRate: 0, sellerLevel: 'standard', itemCost: 0, shippingCost: 0, otherCosts: 0
    });
    const expected = [
        `the processing fee is ${calculator.formatMoney(small.processingFee, 'us')}. That is ${(small.totalFees / small.priceAndShipping * 100).toFixed(1)}% of the $30 you charge`,
        `Depop takes ${calculator.formatMoney(large.totalFees, 'us')}. That is 3.3% of the ${calculator.formatMoney(large.totalSale, 'us')} total`,
        `The total is then ${calculator.formatMoney(largeBoosted.totalFees, 'us')}`,
        `Depop takes ${calculator.formatMoney(small.totalFees, 'us')}. eBay takes ${calculator.formatMoney(ebay.totalFees, 'us')} in most categories`,
        `label pays ${calculator.formatMoney(smallBoosted.totalFees, 'us')}`,
        `so it gives ${calculator.formatMoney(ukBoosted.totalFees, 'uk')} for the same sale`,
        `matches the US rate of ${calculator.COUNTRIES.us.processingRate}% plus ${calculator.formatMoney(calculator.COUNTRIES.us.processingFixedFee, 'us')}`,
        `gives the UK rate: ${calculator.COUNTRIES.uk.processingRate}% plus ${Math.round(calculator.COUNTRIES.uk.processingFixedFee * 100)} pence`
    ];
    for (const text of expected) {
        assert.ok(page.includes(text), text);
    }
});
