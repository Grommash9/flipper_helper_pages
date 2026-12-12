const test = require('node:test');
const assert = require('node:assert/strict');
const shared = require('../blog/fee-calculator-shared.js');

test('money rounds to the nearest hundredth, with halves up', () => {
    assert.equal(shared.roundMoney(1.005), 1.01);
    assert.equal(shared.roundMoney(0.1 + 0.2), 0.3);
    assert.equal(shared.roundMoney(2.344), 2.34);
    assert.equal(shared.roundMoney(0), 0);
});

test('a percent of an amount and a percent text', () => {
    assert.equal(shared.percentOf(50, 20), 10);
    assert.equal(shared.percentText(5, 25), '20.0%');
    assert.equal(shared.percentText(5, 0), '0%');
});

test('money has the currency symbol, thousands commas, two decimals and a minus sign', () => {
    assert.equal(shared.formatMoney(1234.5, '£'), '£1,234.50');
    assert.equal(shared.formatMoney(-3, 'C$'), '−C$3.00');
    assert.equal(shared.formatMoney(0, '$'), '$0.00');
});

test('the lowest cents value that reaches a condition', () => {
    assert.equal(shared.lowestReachingCents((cents) => cents >= 1234, 0, 100000), 1234);
    assert.equal(shared.lowestReachingCents((cents) => cents >= 0, 500, 100000), 500);
});

test('the price for a profit is the lowest price from which every higher cent reaches it', () => {
    const profitAtPrice = (price) => shared.roundMoney(price * 0.8) - 5;
    const price = shared.priceForProfit(profitAtPrice, 10, 0);
    assert.equal(price, 18.75);
    assert.ok(profitAtPrice(price) >= 10);
    assert.ok(profitAtPrice(price - 0.01) < 10);
});

test('the price for a profit is null when it needs a price over the highest price', () => {
    assert.equal(shared.priceForProfit((price) => price - 200000, 0, 0), null);
    assert.equal(shared.HIGHEST_PRICE_CENTS, 10000000);
});

test('an amount from a form field is a positive number or 0', () => {
    const formWith = (value) => ({ elements: { price: { value: value } } });
    assert.equal(shared.amountFrom(formWith('2.5'), 'price'), 2.5);
    assert.equal(shared.amountFrom(formWith('-1'), 'price'), 0);
    assert.equal(shared.amountFrom(formWith('abc'), 'price'), 0);
    assert.equal(shared.amountFrom(formWith(''), 'price'), 0);
});
