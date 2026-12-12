(function () {
    var shared = typeof module !== 'undefined' && module.exports ? require('./fee-calculator-shared.js') : window.FeeCalculatorShared;
    var COUNTRIES = {
        us: { symbol: '$', processingRate: 3.3, processingFixedFee: 0.45, boostingRate: 12, buyerPaysSalesTax: true },
        uk: { symbol: '£', processingRate: 2.9, processingFixedFee: 0.30, boostingRate: 12, buyerPaysSalesTax: false },
        au: { symbol: 'A$', processingRate: 2.6, processingFixedFee: 0.30, boostingRate: 8, buyerPaysSalesTax: false }
    };


    function salesTaxOf(input, priceAndShipping) {
        if (!COUNTRIES[input.country].buyerPaysSalesTax) return 0;
        return shared.roundMoney(shared.percentOf(priceAndShipping, input.salesTaxRate));
    }

    function processingFeeOf(country, totalSale) {
        if (totalSale <= 0) return 0;
        return shared.roundMoney(shared.percentOf(totalSale, country.processingRate) + country.processingFixedFee);
    }

    function boostedAmountOf(input) {
        if (input.boost === 'ownShipping') return input.itemPrice + input.shippingCharged;
        if (input.boost === 'depopLabel') return input.itemPrice;
        return 0;
    }

    function calculateDepopFees(input) {
        var country = COUNTRIES[input.country];
        var priceAndShipping = input.itemPrice + input.shippingCharged;
        var salesTax = salesTaxOf(input, priceAndShipping);
        var totalSale = shared.roundMoney(priceAndShipping + salesTax);
        var fees = {
            priceAndShipping: shared.roundMoney(priceAndShipping),
            salesTax: salesTax,
            totalSale: totalSale,
            processingFee: processingFeeOf(country, totalSale),
            boostingFee: shared.roundMoney(shared.percentOf(boostedAmountOf(input), country.boostingRate))
        };
        fees.totalFees = shared.roundMoney(fees.processingFee + fees.boostingFee);
        fees.afterFees = shared.roundMoney(priceAndShipping - fees.totalFees);
        fees.costs = shared.roundMoney(input.itemCost + input.shippingCost + input.otherCosts);
        fees.profit = shared.roundMoney(fees.afterFees - fees.costs);
        return fees;
    }

    function profitAtItemPrice(input, itemPrice) {
        return calculateDepopFees(Object.assign({}, input, { itemPrice: itemPrice })).profit;
    }

    function itemPriceForProfit(input, targetProfit) {
        return shared.priceForProfit(function (itemPrice) {
            return profitAtItemPrice(input, itemPrice);
        }, targetProfit, 0);
    }

    function formatMoney(amount, countryCode) {
        return shared.formatMoney(amount, COUNTRIES[countryCode].symbol);
    }

    var calculator = {
        COUNTRIES: COUNTRIES,
        calculateDepopFees: calculateDepopFees,
        itemPriceForProfit: itemPriceForProfit,
        formatMoney: formatMoney
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = calculator;
        return;
    }

    var form = document.getElementById('feeCalculator');
    var summary = document.getElementById('calcSummary');
    var results = document.getElementById('resultsSection');
    var taxField = document.getElementById('taxField');
    var shareButton = document.getElementById('shareLink');
    var shareStatus = document.getElementById('shareStatus');
    var FIELD_NAMES = ['country', 'price', 'shipping', 'tax', 'boost', 'cost', 'shippingcost', 'other', 'target'];

    function readInput() {
        return {
            country: form.elements.country.value,
            itemPrice: shared.amountFrom(form, 'price'),
            shippingCharged: shared.amountFrom(form, 'shipping'),
            salesTaxRate: Math.min(shared.amountFrom(form, 'tax'), 100),
            boost: form.elements.boost.value,
            itemCost: shared.amountFrom(form, 'cost'),
            shippingCost: shared.amountFrom(form, 'shippingcost'),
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

    function processingFeeLabel(input) {
        var country = COUNTRIES[input.country];
        return 'Payment processing fee (' + country.processingRate + '% + ' + formatMoney(country.processingFixedFee, input.country) + ')';
    }

    function boostingFeeLabel(input) {
        var base = input.boost === 'ownShipping' ? 'item price + shipping' : 'item price';
        return 'Boosting fee (' + COUNTRIES[input.country].boostingRate + '% of the ' + base + ')';
    }

    function summarySentence(input, fees) {
        var sentence = 'For a sale of ' + formatMoney(fees.priceAndShipping, input.country) + ' (item plus shipping), Depop takes ' +
            formatMoney(fees.totalFees, input.country) + ' (' + shared.percentText(fees.totalFees, fees.priceAndShipping) + '). After Depop fees, ' +
            formatMoney(fees.afterFees, input.country) + ' is left.';
        if (fees.costs > 0) {
            sentence += ' After your costs of ' + formatMoney(fees.costs, input.country) + ', your ' +
                (fees.profit >= 0 ? 'profit is ' + formatMoney(fees.profit, input.country) : 'loss is ' + formatMoney(-fees.profit, input.country)) + '.';
        }
        return sentence;
    }

    function saleLines(input, fees) {
        if (fees.salesTax <= 0) return line(input, 'Item price + shipping', fees.priceAndShipping);
        return line(input, 'Item price + shipping', fees.priceAndShipping) +
            line(input, 'Sales tax the buyer pays (' + input.salesTaxRate + '%)', fees.salesTax) +
            line(input, 'Total the processing fee applies to', fees.totalSale);
    }

    function feeLines(input, fees) {
        return deductionLine(input, processingFeeLabel(input), fees.processingFee) +
            deductionLine(input, boostingFeeLabel(input), fees.boostingFee);
    }

    function profitLines(input, fees) {
        if (fees.costs <= 0) return '';
        var html = '<div class="calc-section-label">Profit</div>' +
            deductionLine(input, 'What you paid for the item', input.itemCost) +
            deductionLine(input, 'Your shipping cost', input.shippingCost) +
            deductionLine(input, 'Packaging and other costs', input.otherCosts) +
            line(input, fees.profit >= 0 ? 'Your profit' : 'Your loss', fees.profit, 'calc-total ' + (fees.profit >= 0 ? 'calc-profit' : 'calc-loss')) +
            '<div class="calc-line"><span>Margin (profit &divide; (item price + shipping))</span><span>' + shared.percentText(fees.profit, fees.priceAndShipping) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + shared.percentText(fees.profit, input.itemCost) + '</span></div>';
        }
        return html;
    }

    function priceSentence(input, label, price) {
        if (price === null) return '<p class="calc-answer">' + label + ': no item price reaches it with these settings.</p>';
        return '<p class="calc-answer">' + label + ': list the item at <strong>' + formatMoney(price, input.country) + '</strong> or more, plus ' +
            formatMoney(input.shippingCharged, input.country) + ' shipping.</p>';
    }

    function pricingLines(input, fees) {
        if (fees.costs <= 0 && input.targetProfit <= 0) return '';
        var html = '<div class="calc-section-label">What to charge</div>';
        if (fees.costs > 0) html += priceSentence(input, 'Break-even price', itemPriceForProfit(input, 0));
        if (input.targetProfit > 0) {
            html += priceSentence(input, 'Price for ' + formatMoney(input.targetProfit, input.country) + ' profit', itemPriceForProfit(input, input.targetProfit));
        }
        return html;
    }

    function render() {
        var input = readInput();
        var fees = calculateDepopFees(input);
        taxField.hidden = !COUNTRIES[input.country].buyerPaysSalesTax;
        summary.textContent = summarySentence(input, fees);
        results.innerHTML =
            '<div class="calc-results">' +
            '<h3>Fee breakdown</h3>' +
            saleLines(input, fees) +
            feeLines(input, fees) +
            line(input, 'Total Depop fees (' + shared.percentText(fees.totalFees, fees.priceAndShipping) + ' of item price + shipping)', -fees.totalFees, 'calc-total') +
            line(input, 'Item price + shipping after Depop fees', fees.afterFees) +
            profitLines(input, fees) +
            pricingLines(input, fees) +
            '</div>';
    }

    shared.applyLinkValues(form, FIELD_NAMES);
    form.addEventListener('input', render);
    shared.copyLinkOnClick(form, FIELD_NAMES, shareButton, shareStatus);
    render();
})();
