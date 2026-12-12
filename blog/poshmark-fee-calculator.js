(function () {
    var shared = typeof module !== 'undefined' && module.exports ? require('./fee-calculator-shared.js') : window.FeeCalculatorShared;
    var COUNTRIES = {
        us: { symbol: '$', flatFee: 2.95, percentFeeFrom: 15, percentFee: 20 },
        ca: { symbol: 'C$', flatFee: 3.95, percentFeeFrom: 20, percentFee: 20 }
    };

    var PROVINCES = [
        { id: 'AB', name: 'Alberta', taxRate: 5 },
        { id: 'BC', name: 'British Columbia', taxRate: 5 },
        { id: 'MB', name: 'Manitoba', taxRate: 5 },
        { id: 'NB', name: 'New Brunswick', taxRate: 15 },
        { id: 'NL', name: 'Newfoundland and Labrador', taxRate: 15 },
        { id: 'NT', name: 'Northwest Territories', taxRate: 5 },
        { id: 'NS', name: 'Nova Scotia', taxRate: 14 },
        { id: 'NU', name: 'Nunavut', taxRate: 5 },
        { id: 'ON', name: 'Ontario', taxRate: 13 },
        { id: 'PE', name: 'Prince Edward Island', taxRate: 15 },
        { id: 'QC', name: 'Quebec', taxRate: 5 },
        { id: 'SK', name: 'Saskatchewan', taxRate: 5 },
        { id: 'YT', name: 'Yukon', taxRate: 5 }
    ];

    var TEXAS_TAXED_SHARE_OF_FEE = 80;

    function findProvince(id) {
        for (var i = 0; i < PROVINCES.length; i++) {
            if (PROVINCES[i].id === id) return PROVINCES[i];
        }
        return null;
    }

    function isFlatFeeSale(countryFees, salePrice) {
        return salePrice < countryFees.percentFeeFrom;
    }

    function poshmarkFeeOf(countryFees, salePrice) {
        if (salePrice <= 0) return 0;
        if (isFlatFeeSale(countryFees, salePrice)) return countryFees.flatFee;
        return shared.roundMoney(shared.percentOf(salePrice, countryFees.percentFee));
    }

    function taxOnFeeOf(input, poshmarkFee) {
        if (input.country === 'ca') return shared.roundMoney(shared.percentOf(poshmarkFee, findProvince(input.province).taxRate));
        return shared.roundMoney(shared.percentOf(shared.percentOf(poshmarkFee, TEXAS_TAXED_SHARE_OF_FEE), input.texasTaxRate));
    }

    function calculatePoshmarkFees(input) {
        var poshmarkFee = poshmarkFeeOf(COUNTRIES[input.country], input.salePrice);
        var fees = {
            poshmarkFee: poshmarkFee,
            taxOnFee: taxOnFeeOf(input, poshmarkFee)
        };
        fees.totalFees = shared.roundMoney(fees.poshmarkFee + fees.taxOnFee);
        fees.earnings = shared.roundMoney(input.salePrice - fees.totalFees - input.shippingDiscount);
        fees.costs = shared.roundMoney(input.itemCost + input.otherCosts);
        fees.profit = shared.roundMoney(fees.earnings - fees.costs);
        return fees;
    }

    function profitAtSalePrice(input, salePrice) {
        return calculatePoshmarkFees(Object.assign({}, input, { salePrice: salePrice })).profit;
    }

    function salePriceForProfit(input, targetProfit) {
        return shared.priceForProfit(function (salePrice) {
            return profitAtSalePrice(input, salePrice);
        }, targetProfit, COUNTRIES[input.country].percentFeeFrom * 100);
    }

    function formatMoney(amount, countryCode) {
        return shared.formatMoney(amount, COUNTRIES[countryCode].symbol);
    }

    var calculator = {
        COUNTRIES: COUNTRIES,
        PROVINCES: PROVINCES,
        calculatePoshmarkFees: calculatePoshmarkFees,
        salePriceForProfit: salePriceForProfit,
        formatMoney: formatMoney
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = calculator;
        return;
    }

    var form = document.getElementById('feeCalculator');
    var summary = document.getElementById('calcSummary');
    var results = document.getElementById('resultsSection');
    var texasField = document.getElementById('texasField');
    var provinceField = document.getElementById('provinceField');
    var provinceSelect = document.getElementById('province');
    var shareButton = document.getElementById('shareLink');
    var shareStatus = document.getElementById('shareStatus');
    var DEFAULT_PROVINCE_ID = 'ON';
    var FIELD_NAMES = ['country', 'price', 'discount', 'texas', 'province', 'cost', 'other', 'target'];

    function addProvinceOptions() {
        PROVINCES.forEach(function (province) {
            provinceSelect.appendChild(new Option(province.name + ' (' + province.taxRate + '%)', province.id));
        });
        provinceSelect.value = DEFAULT_PROVINCE_ID;
    }

    function readInput() {
        var country = form.elements.country.value;
        return {
            country: country,
            salePrice: shared.amountFrom(form, 'price'),
            shippingDiscount: shared.amountFrom(form, 'discount'),
            texasTaxRate: Math.min(shared.amountFrom(form, 'texas'), 100),
            province: form.elements.province.value,
            itemCost: shared.amountFrom(form, 'cost'),
            otherCosts: shared.amountFrom(form, 'other'),
            targetProfit: shared.amountFrom(form, 'target')
        };
    }

    function line(input, label, amount, className) {
        return '<div class="calc-line' + (className ? ' ' + className : '') + '"><span>' + label + '</span><span>' + formatMoney(amount, input.country) + '</span></div>';
    }

    function deductionLine(input, label, amount) {
        return amount > 0 ? line(input, label, -amount) : '';
    }

    function shippingDiscountLabel(input) {
        if (input.country === 'ca') return 'Shipping discount you offer (GST/HST on it not included)';
        return 'Shipping discount you offer';
    }

    function poshmarkFeeLabel(input) {
        var countryFees = COUNTRIES[input.country];
        if (isFlatFeeSale(countryFees, input.salePrice)) {
            return 'Poshmark fee (flat fee on sales under ' + formatMoney(countryFees.percentFeeFrom, input.country) + ')';
        }
        return 'Poshmark fee (' + countryFees.percentFee + '%)';
    }

    function taxOnFeeLabel(input) {
        if (input.country === 'ca') return 'GST/HST on the Poshmark fee (' + findProvince(input.province).taxRate + '%)';
        return 'Texas Seller Fee Tax (' + input.texasTaxRate + '% of ' + TEXAS_TAXED_SHARE_OF_FEE + '% of the fee)';
    }

    function summarySentence(input, fees) {
        var sentence = 'For a sale of ' + formatMoney(input.salePrice, input.country) + ', Poshmark takes ' +
            formatMoney(fees.totalFees, input.country) + ' (' + shared.percentText(fees.totalFees, input.salePrice) + '). You earn ' +
            formatMoney(fees.earnings, input.country) + '.';
        if (fees.costs > 0) {
            sentence += ' After your costs of ' + formatMoney(fees.costs, input.country) + ', your ' +
                (fees.profit >= 0 ? 'profit is ' + formatMoney(fees.profit, input.country) : 'loss is ' + formatMoney(-fees.profit, input.country)) + '.';
        }
        return sentence;
    }

    function profitLines(input, fees) {
        if (fees.costs <= 0) return '';
        var html = '<div class="calc-section-label">Profit</div>' +
            deductionLine(input, 'What you paid for the item', input.itemCost) +
            deductionLine(input, 'Packaging and other costs', input.otherCosts) +
            line(input, fees.profit >= 0 ? 'Your profit' : 'Your loss', fees.profit, 'calc-total ' + (fees.profit >= 0 ? 'calc-profit' : 'calc-loss')) +
            '<div class="calc-line"><span>Margin (profit &divide; sale price)</span><span>' + shared.percentText(fees.profit, input.salePrice) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + shared.percentText(fees.profit, input.itemCost) + '</span></div>';
        }
        return html;
    }

    function priceSentence(input, label, price) {
        if (price === null) return '<p class="calc-answer">' + label + ': it needs a sale price over ' + formatMoney(shared.HIGHEST_PRICE_CENTS / 100, input.country) + '.</p>';
        return '<p class="calc-answer">' + label + ': sell the item for <strong>' + formatMoney(price, input.country) + '</strong> or more.</p>';
    }

    function pricingLines(input, fees) {
        if (fees.costs <= 0 && input.targetProfit <= 0) return '';
        var html = '<div class="calc-section-label">What to charge</div>';
        if (fees.costs > 0) html += priceSentence(input, 'Break-even price', salePriceForProfit(input, 0));
        if (input.targetProfit > 0) {
            html += priceSentence(input, 'Price for ' + formatMoney(input.targetProfit, input.country) + ' profit', salePriceForProfit(input, input.targetProfit));
        }
        return html;
    }

    function render() {
        var input = readInput();
        var fees = calculatePoshmarkFees(input);
        texasField.hidden = input.country !== 'us';
        provinceField.hidden = input.country !== 'ca';
        summary.textContent = summarySentence(input, fees);
        results.innerHTML =
            '<div class="calc-results">' +
            '<h3>Fee breakdown</h3>' +
            line(input, 'Sale price', input.salePrice) +
            deductionLine(input, poshmarkFeeLabel(input), fees.poshmarkFee) +
            deductionLine(input, taxOnFeeLabel(input), fees.taxOnFee) +
            line(input, 'Total Poshmark fees (' + shared.percentText(fees.totalFees, input.salePrice) + ' of the sale price)', -fees.totalFees, 'calc-total') +
            deductionLine(input, shippingDiscountLabel(input), input.shippingDiscount) +
            line(input, 'You earn', fees.earnings) +
            profitLines(input, fees) +
            pricingLines(input, fees) +
            '</div>';
    }

    addProvinceOptions();
    shared.applyLinkValues(form, FIELD_NAMES);
    form.addEventListener('input', render);
    shared.copyLinkOnClick(form, FIELD_NAMES, shareButton, shareStatus);
    render();
})();
