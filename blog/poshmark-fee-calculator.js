(function () {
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
    var HIGHEST_SALE_PRICE_CENTS = 10000000;
    var CENTS_RECHECKED_FOR_ROUNDING = 100;

    function roundToCents(amount) {
        return Math.round(Number((amount * 100).toFixed(6))) / 100;
    }

    function percentOf(amount, rate) {
        return amount * rate / 100;
    }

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
        return roundToCents(percentOf(salePrice, countryFees.percentFee));
    }

    function taxOnFeeOf(input, poshmarkFee) {
        if (input.country === 'ca') return roundToCents(percentOf(poshmarkFee, findProvince(input.province).taxRate));
        return roundToCents(percentOf(percentOf(poshmarkFee, TEXAS_TAXED_SHARE_OF_FEE), input.texasTaxRate));
    }

    function calculatePoshmarkFees(input) {
        var poshmarkFee = poshmarkFeeOf(COUNTRIES[input.country], input.salePrice);
        var fees = {
            poshmarkFee: poshmarkFee,
            taxOnFee: taxOnFeeOf(input, poshmarkFee)
        };
        fees.totalFees = roundToCents(fees.poshmarkFee + fees.taxOnFee);
        fees.earnings = roundToCents(input.salePrice - fees.totalFees - input.shippingDiscount);
        fees.costs = roundToCents(input.itemCost + input.otherCosts);
        fees.profit = roundToCents(fees.earnings - fees.costs);
        return fees;
    }

    function profitAtSalePrice(input, salePrice) {
        return calculatePoshmarkFees(Object.assign({}, input, { salePrice: salePrice })).profit;
    }

    function lowestReachingCents(reaches, fromCents, toCents) {
        while (fromCents < toCents) {
            var middleCents = Math.floor((fromCents + toCents) / 2);
            if (reaches(middleCents)) toCents = middleCents;
            else fromCents = middleCents + 1;
        }
        return fromCents;
    }

    function salePriceForProfit(input, targetProfit) {
        function reaches(cents) {
            return profitAtSalePrice(input, cents / 100) >= targetProfit;
        }
        if (!reaches(HIGHEST_SALE_PRICE_CENTS)) return null;
        var percentFeeFromCents = COUNTRIES[input.country].percentFeeFrom * 100;
        var crossingCents = lowestReachingCents(reaches, percentFeeFromCents, HIGHEST_SALE_PRICE_CENTS);
        var cents = Math.min(crossingCents + CENTS_RECHECKED_FOR_ROUNDING, HIGHEST_SALE_PRICE_CENTS);
        while (cents > 0 && reaches(cents - 1)) cents--;
        return cents / 100;
    }

    function formatMoney(amount, countryCode) {
        var sign = amount < 0 ? '−' : '';
        return sign + COUNTRIES[countryCode].symbol + Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

    function amountFrom(name) {
        var amount = parseFloat(form.elements[name].value);
        return amount > 0 ? amount : 0;
    }

    function readInput() {
        var country = form.elements.country.value;
        return {
            country: country,
            salePrice: amountFrom('price'),
            shippingDiscount: amountFrom('discount'),
            texasTaxRate: Math.min(amountFrom('texas'), 100),
            province: form.elements.province.value,
            itemCost: amountFrom('cost'),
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
            formatMoney(fees.totalFees, input.country) + ' (' + percentText(fees.totalFees, input.salePrice) + '). You earn ' +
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
            '<div class="calc-line"><span>Margin (profit &divide; sale price)</span><span>' + percentText(fees.profit, input.salePrice) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + percentText(fees.profit, input.itemCost) + '</span></div>';
        }
        return html;
    }

    function priceSentence(input, label, price) {
        if (price === null) return '<p class="calc-answer">' + label + ': it needs a sale price over ' + formatMoney(HIGHEST_SALE_PRICE_CENTS / 100, input.country) + '.</p>';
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
            line(input, 'Total Poshmark fees (' + percentText(fees.totalFees, input.salePrice) + ' of the sale price)', -fees.totalFees, 'calc-total') +
            deductionLine(input, shippingDiscountLabel(input), input.shippingDiscount) +
            line(input, 'You earn', fees.earnings) +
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

    addProvinceOptions();
    applyLinkValues();
    form.addEventListener('input', render);
    shareButton.addEventListener('click', copyLink);
    render();
})();
