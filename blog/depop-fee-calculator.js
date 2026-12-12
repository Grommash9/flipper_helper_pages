(function () {
    var COUNTRIES = {
        us: { symbol: '$', processingRate: 3.3, processingFixedFee: 0.45, boostingRate: 12, buyerPaysSalesTax: true },
        uk: { symbol: '£', processingRate: 2.9, processingFixedFee: 0.30, boostingRate: 12, buyerPaysSalesTax: false },
        au: { symbol: 'A$', processingRate: 2.6, processingFixedFee: 0.30, boostingRate: 8, buyerPaysSalesTax: false }
    };

    var HIGHEST_ITEM_PRICE_CENTS = 10000000;
    var CENTS_RECHECKED_FOR_ROUNDING = 100;

    function roundToCents(amount) {
        return Math.round(Number((amount * 100).toFixed(6))) / 100;
    }

    function percentOf(amount, rate) {
        return amount * rate / 100;
    }

    function salesTaxOf(input, priceAndShipping) {
        if (!COUNTRIES[input.country].buyerPaysSalesTax) return 0;
        return roundToCents(percentOf(priceAndShipping, input.salesTaxRate));
    }

    function processingFeeOf(country, totalSale) {
        if (totalSale <= 0) return 0;
        return roundToCents(percentOf(totalSale, country.processingRate) + country.processingFixedFee);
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
        var totalSale = roundToCents(priceAndShipping + salesTax);
        var fees = {
            priceAndShipping: roundToCents(priceAndShipping),
            salesTax: salesTax,
            totalSale: totalSale,
            processingFee: processingFeeOf(country, totalSale),
            boostingFee: roundToCents(percentOf(boostedAmountOf(input), country.boostingRate))
        };
        fees.totalFees = roundToCents(fees.processingFee + fees.boostingFee);
        fees.afterFees = roundToCents(priceAndShipping - fees.totalFees);
        fees.costs = roundToCents(input.itemCost + input.shippingCost + input.otherCosts);
        fees.profit = roundToCents(fees.afterFees - fees.costs);
        return fees;
    }

    function profitAtItemPrice(input, itemPrice) {
        return calculateDepopFees(Object.assign({}, input, { itemPrice: itemPrice })).profit;
    }

    function lowestReachingCents(reaches, fromCents, toCents) {
        while (fromCents < toCents) {
            var middleCents = Math.floor((fromCents + toCents) / 2);
            if (reaches(middleCents)) toCents = middleCents;
            else fromCents = middleCents + 1;
        }
        return fromCents;
    }

    function itemPriceForProfit(input, targetProfit) {
        function reaches(cents) {
            return profitAtItemPrice(input, cents / 100) >= targetProfit;
        }
        if (!reaches(HIGHEST_ITEM_PRICE_CENTS)) return null;
        var crossingCents = lowestReachingCents(reaches, 0, HIGHEST_ITEM_PRICE_CENTS);
        var cents = Math.min(crossingCents + CENTS_RECHECKED_FOR_ROUNDING, HIGHEST_ITEM_PRICE_CENTS);
        while (cents > 0 && reaches(cents - 1)) cents--;
        return cents / 100;
    }

    function formatMoney(amount, countryCode) {
        var sign = amount < 0 ? '−' : '';
        return sign + COUNTRIES[countryCode].symbol + Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

    function amountFrom(name) {
        var amount = parseFloat(form.elements[name].value);
        return amount > 0 ? amount : 0;
    }

    function readInput() {
        return {
            country: form.elements.country.value,
            itemPrice: amountFrom('price'),
            shippingCharged: amountFrom('shipping'),
            salesTaxRate: Math.min(amountFrom('tax'), 100),
            boost: form.elements.boost.value,
            itemCost: amountFrom('cost'),
            shippingCost: amountFrom('shippingcost'),
            otherCosts: amountFrom('other'),
            targetProfit: amountFrom('target')
        };
    }

    function line(input, label, amount, className) {
        return '<div class="calc-line' + (className ? ' ' + className : '') + '"><span>' + label + '</span><span>' + formatMoney(amount, input.country) + '</span></div>';
    }

    function deductionLine(input, label, amount) {
        return amount > 0 ? line(input, label, -amount) : '';
    }

    function percentText(part, whole) {
        return whole > 0 ? (part / whole * 100).toFixed(1) + '%' : '0%';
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
            formatMoney(fees.totalFees, input.country) + ' (' + percentText(fees.totalFees, fees.priceAndShipping) + '). After Depop fees, ' +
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
            '<div class="calc-line"><span>Margin (profit &divide; (item price + shipping))</span><span>' + percentText(fees.profit, fees.priceAndShipping) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + percentText(fees.profit, input.itemCost) + '</span></div>';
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
            line(input, 'Total Depop fees (' + percentText(fees.totalFees, fees.priceAndShipping) + ' of item price + shipping)', -fees.totalFees, 'calc-total') +
            line(input, 'Item price + shipping after Depop fees', fees.afterFees) +
            profitLines(input, fees) +
            pricingLines(input, fees) +
            '</div>';
    }

    function applyLinkValues() {
        var params = new URLSearchParams(window.location.search);
        FIELD_NAMES.forEach(function (name) {
            var value = params.get(name);
            if (value === null) return;
            var field = form.elements[name];
            if (field.tagName === 'SELECT' && !field.querySelector('option[value="' + CSS.escape(value) + '"]')) return;
            field.value = value;
        });
    }

    function linkToThisCalculation() {
        var params = new URLSearchParams();
        FIELD_NAMES.forEach(function (name) {
            var value = form.elements[name].value;
            if (value !== '') params.set(name, value);
        });
        return window.location.origin + window.location.pathname + '?' + params.toString();
    }

    function copyLink() {
        var link = linkToThisCalculation();
        history.replaceState(null, '', link);
        Promise.resolve().then(function () {
            return navigator.clipboard.writeText(link);
        }).then(function () {
            shareStatus.textContent = 'Link copied.';
        }, function () {
            shareStatus.textContent = 'Copy the link from the address bar.';
        });
    }

    applyLinkValues();
    form.addEventListener('input', render);
    shareButton.addEventListener('click', copyLink);
    render();
})();
