const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const calculator = require('../blog/poshmark-fee-calculator.js');

function sale(overrides) {
    return Object.assign({
        country: 'us',
        salePrice: 25,
        shippingDiscount: 0,
        texasTaxRate: 0,
        province: 'ON',
        itemCost: 0,
        otherCosts: 0
    }, overrides);
}

test('US sales under $15 pay a flat $2.95 and sales from $15 pay 20%', () => {
    assert.equal(calculator.calculatePoshmarkFees(sale({ salePrice: 14.99 })).poshmarkFee, 2.95);
    assert.equal(calculator.calculatePoshmarkFees(sale({ salePrice: 15 })).poshmarkFee, 3);
    assert.equal(calculator.calculatePoshmarkFees(sale({ salePrice: 25 })).earnings, 20);
});

test('Canadian sales under C$20 pay a flat C$3.95 and sales from C$20 pay 20%', () => {
    assert.equal(calculator.calculatePoshmarkFees(sale({ country: 'ca', salePrice: 19.99 })).poshmarkFee, 3.95);
    assert.equal(calculator.calculatePoshmarkFees(sale({ country: 'ca', salePrice: 20 })).poshmarkFee, 4);
});

test('Poshmark Texas Seller Fee Tax example: 8.25% of 80% of a $20 fee is $1.32', () => {
    const fees = calculator.calculatePoshmarkFees(sale({ salePrice: 100, texasTaxRate: 8.25 }));
    assert.equal(fees.poshmarkFee, 20);
    assert.equal(fees.taxOnFee, 1.32);
    assert.equal(fees.earnings, 78.68);
});

test('Canadian sellers pay GST/HST on the Poshmark fee at their province rate', () => {
    const taxOnFee = (province) => calculator.calculatePoshmarkFees(sale({ country: 'ca', salePrice: 100, province })).taxOnFee;
    assert.equal(taxOnFee('AB'), 1);
    assert.equal(taxOnFee('ON'), 2.6);
    assert.equal(taxOnFee('NS'), 2.8);
    assert.equal(taxOnFee('PE'), 3);
});

test('the province list has unique ids and the GST/HST rates of the CRA table', () => {
    const rates = Object.fromEntries(calculator.PROVINCES.map((province) => [province.id, province.taxRate]));
    assert.equal(Object.keys(rates).length, calculator.PROVINCES.length);
    assert.deepEqual(rates, { AB: 5, BC: 5, MB: 5, NB: 15, NL: 15, NT: 5, NS: 14, NU: 5, ON: 13, PE: 15, QC: 5, SK: 5, YT: 5 });
});

test('a Canadian sale ignores the Texas tax rate', () => {
    const fees = calculator.calculatePoshmarkFees(sale({ country: 'ca', salePrice: 100, province: 'AB', texasTaxRate: 8.25 }));
    assert.equal(fees.taxOnFee, 1);
});

test('a shipping discount comes out of the earnings', () => {
    const fees = calculator.calculatePoshmarkFees(sale({ shippingDiscount: 2.5 }));
    assert.equal(fees.totalFees, 5);
    assert.equal(fees.earnings, 17.5);
});

test('a sale with no price has no fees', () => {
    assert.equal(calculator.calculatePoshmarkFees(sale({ salePrice: 0 })).totalFees, 0);
});

test('profit subtracts the item cost and other costs from the earnings', () => {
    const fees = calculator.calculatePoshmarkFees(sale({ itemCost: 5, otherCosts: 1 }));
    assert.equal(fees.costs, 6);
    assert.equal(fees.profit, 14);
});

function priceFromWhichEveryHigherCentReaches(input, targetProfit) {
    let lastMissedCents = -1;
    for (let cents = 0; cents <= 25000; cents++) {
        const profit = calculator.calculatePoshmarkFees(Object.assign({}, input, { salePrice: cents / 100 })).profit;
        if (profit < targetProfit) lastMissedCents = cents;
    }
    return (lastMissedCents + 1) / 100;
}

test('the price for a target profit is the price from which every higher price reaches it', () => {
    const inputs = [
        sale({ itemCost: 5, otherCosts: 1 }),
        sale({ itemCost: 9.99, texasTaxRate: 8.25 }),
        sale({ itemCost: 3, shippingDiscount: 2 }),
        sale({ country: 'ca', province: 'NS', itemCost: 5, shippingDiscount: 2 }),
        sale({ country: 'ca', province: 'AB', itemCost: 12.34 })
    ];
    for (const input of inputs) {
        for (const target of [0, 6.04, 10, 37.5]) {
            assert.equal(calculator.salePriceForProfit(input, target), priceFromWhichEveryHigherCentReaches(input, target),
                `${input.country} ${input.province}, texas ${input.texasTaxRate}, cost ${input.itemCost}, target ${target}`);
        }
    }
    assert.equal(calculator.salePriceForProfit(sale({ itemCost: 5, otherCosts: 1 }), 0), 8.95);
});

test('the price for a target profit is null when it needs a sale price over the highest price the calculator checks', () => {
    assert.equal(calculator.salePriceForProfit(sale(), 1e9), null);
});

test('money is shown with the currency of the country', () => {
    assert.equal(calculator.formatMoney(1234.5, 'us'), '$1,234.50');
    assert.equal(calculator.formatMoney(-4.46, 'ca'), '−C$4.46');
});

test('worked examples on the page match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'poshmark-fee-calculator.html'), 'utf8');
    const rows = [...page.matchAll(/<tr data-country="(\w+)" data-price="([\d.]+)" data-texas="([\d.]+)" data-province="(\w+)">([\s\S]*?)<\/tr>/g)];
    assert.equal(rows.length, 9);
    for (const [, country, salePrice, texasTaxRate, province, cells] of rows) {
        assert.ok(cells.includes(`<td>${calculator.COUNTRIES[country].symbol}${salePrice}</td>`), `${country} ${salePrice}: price cell`);
        const fees = calculator.calculatePoshmarkFees(sale({ country, province, salePrice: Number(salePrice), texasTaxRate: Number(texasTaxRate) }));
        const label = `${country} ${salePrice} ${province}`;
        assert.ok(cells.includes(calculator.formatMoney(fees.totalFees, country)), `${label}: total fees ${fees.totalFees}`);
        assert.ok(cells.includes(calculator.formatMoney(fees.earnings, country)), `${label}: earnings ${fees.earnings}`);
        assert.ok(cells.includes((fees.totalFees / Number(salePrice) * 100).toFixed(1) + '%'), `${label}: share`);
    }
});

test('fee figures in the page text match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'poshmark-fee-calculator.html'), 'utf8');
    const us25 = calculator.calculatePoshmarkFees(sale());
    const us100 = calculator.calculatePoshmarkFees(sale({ salePrice: 100 }));
    const texas100 = calculator.calculatePoshmarkFees(sale({ salePrice: 100, texasTaxRate: 8.25 }));
    const ontario100 = calculator.calculatePoshmarkFees(sale({ country: 'ca', salePrice: 100, province: 'ON' }));
    const us10 = calculator.calculatePoshmarkFees(sale({ salePrice: 10 }));
    const us15 = calculator.calculatePoshmarkFees(sale({ salePrice: 15 }));
    const expected = [
        `Poshmark takes ${calculator.formatMoney(us25.totalFees, 'us')} and you earn ${calculator.formatMoney(us25.earnings, 'us')}`,
        `Poshmark takes ${calculator.formatMoney(us100.totalFees, 'us')}, so you earn ${calculator.formatMoney(us100.earnings, 'us')}`,
        `it is ${calculator.formatMoney(texas100.taxOnFee, 'us')}, so the seller earns ${calculator.formatMoney(texas100.earnings, 'us')}`,
        `In Ontario, the total is ${calculator.formatMoney(ontario100.totalFees, 'ca')}`,
        `On a $10 sale, it is ${(us10.totalFees / 10 * 100).toFixed(1)}%`,
        `the fee goes up from ${calculator.formatMoney(us10.poshmarkFee, 'us')} to ${calculator.formatMoney(us15.poshmarkFee, 'us')}`,
        `you earn ${calculator.formatMoney(us25.earnings, 'us')}.</p>`
    ];
    for (const text of expected) {
        assert.ok(page.includes(text), text);
    }
});

test('fee rules in the page text match the calculator', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'blog', 'poshmark-fee-calculator.html'), 'utf8');
    const { us, ca } = calculator.COUNTRIES;
    const flatFeeText = (country, code) => `${calculator.formatMoney(country.flatFee, code)} on sales under ${country.symbol}${country.percentFeeFrom}`;
    assert.ok(page.includes(flatFeeText(us, 'us')), flatFeeText(us, 'us'));
    assert.ok(page.includes(flatFeeText(ca, 'ca')), flatFeeText(ca, 'ca'));
    assert.ok(page.includes(`${us.percentFee}% on sales of ${us.symbol}${us.percentFeeFrom} or more`));
    assert.ok(page.includes(`${ca.percentFee}% on sales of ${ca.symbol}${ca.percentFeeFrom} or more`));
    assert.ok(page.includes(`8.25% of $${100 * us.percentFee / 100 * 80 / 100} is $1.32`));
    const rateItems = Object.fromEntries([...page.matchAll(/<li>(\d+)%: (.*?)<\/li>/g)].map(([, rate, names]) => [Number(rate), names]));
    const territories = ['NT', 'NU', 'YT'];
    for (const province of calculator.PROVINCES) {
        const names = rateItems[province.taxRate];
        assert.ok(names, `${province.id}: no list item for ${province.taxRate}%`);
        assert.ok(names.includes(territories.includes(province.id) ? 'territories' : province.name), `${province.id} at ${province.taxRate}%`);
    }
});
