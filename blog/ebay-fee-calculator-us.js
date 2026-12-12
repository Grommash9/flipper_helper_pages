(function () {
    var NO_UPPER_LIMIT = Infinity;
    var ATHLETIC_SHOES_REDUCED_RATE = 8;
    var ATHLETIC_SHOES_REDUCED_FROM_TOTAL = 150;

    var CATEGORIES = [
        { id: 'most', name: 'Most categories', bands: [[7500, 13.6], [NO_UPPER_LIMIT, 2.35]] },
        { id: 'books-movies-music', name: 'Books, magazines, movies and music (not vinyl records)', bands: [[7500, 15.3], [NO_UPPER_LIMIT, 2.35]] },
        { id: 'coins-cards-comics', name: 'Coins and paper money (not bullion), trading cards and comics', bands: [[7500, 13.25], [NO_UPPER_LIMIT, 2.35]] },
        { id: 'bullion', name: 'Bullion', wholeSaleRates: [[7500, 13.6], [NO_UPPER_LIMIT, 7]] },
        { id: 'womens-bags', name: "Women's bags and handbags", wholeSaleRates: [[2000, 15], [NO_UPPER_LIMIT, 9]] },
        { id: 'jewelry', name: 'Jewelry (not watches)', wholeSaleRates: [[5000, 15], [NO_UPPER_LIMIT, 9]] },
        { id: 'watches', name: 'Watches, parts and accessories', bands: [[1000, 15], [7500, 6.5], [NO_UPPER_LIMIT, 3]] },
        { id: 'guitars', name: 'Guitars and basses', bands: [[7500, 6.7], [NO_UPPER_LIMIT, 2.35]] },
        { id: 'athletic-shoes', name: "Men's and women's athletic shoes", bands: [[NO_UPPER_LIMIT, 13.6]], athleticShoes: true }
    ];

    var SMALL_ORDER_LIMIT = 10;
    var SMALL_ORDER_FEE = 0.30;
    var ORDER_FEE = 0.40;
    var INTERNATIONAL_FEE_RATE = 1.65;
    var BELOW_STANDARD_EXTRA_RATES = { standard: 0, belowStandard: 6, belowStandardFourMonths: 7 };
    var HIGHEST_ITEM_PRICE_CENTS = 10000000;
    var CENTS_RECHECKED_FOR_ROUNDING = 100;

    function roundToCents(amount) {
        return Math.round(Number((amount * 100).toFixed(6))) / 100;
    }

    function percentOf(amount, rate) {
        return amount * rate / 100;
    }

    function findCategory(id) {
        for (var i = 0; i < CATEGORIES.length; i++) {
            if (CATEGORIES[i].id === id) return CATEGORIES[i];
        }
        return null;
    }

    function bandedFee(amount, bands) {
        var fee = 0;
        var bandStart = 0;
        for (var i = 0; i < bands.length && amount > bandStart; i++) {
            var bandEnd = bands[i][0];
            fee += percentOf(Math.min(amount, bandEnd) - bandStart, bands[i][1]);
            bandStart = bandEnd;
        }
        return fee;
    }

    function wholeSaleRate(rates, totalSale) {
        for (var i = 0; i < rates.length; i++) {
            if (totalSale <= rates[i][0]) return rates[i][1];
        }
    }

    function hasReducedAthleticShoesRate(category, totalSale) {
        return Boolean(category.athleticShoes) && totalSale >= ATHLETIC_SHOES_REDUCED_FROM_TOTAL;
    }

    function categoryFee(category, totalSale) {
        if (hasReducedAthleticShoesRate(category, totalSale)) return percentOf(totalSale, ATHLETIC_SHOES_REDUCED_RATE);
        if (category.wholeSaleRates) return percentOf(totalSale, wholeSaleRate(category.wholeSaleRates, totalSale));
        return bandedFee(totalSale, category.bands);
    }

    function perOrderFee(category, totalSale) {
        if (totalSale <= 0 || hasReducedAthleticShoesRate(category, totalSale)) return 0;
        return totalSale > SMALL_ORDER_LIMIT ? ORDER_FEE : SMALL_ORDER_FEE;
    }

    function totalSaleOf(itemPrice, shippingCharged, salesTaxRate) {
        var priceAndShipping = itemPrice + shippingCharged;
        return roundToCents(priceAndShipping + roundToCents(percentOf(priceAndShipping, salesTaxRate)));
    }

    function calculateEbayFees(input) {
        var priceAndShipping = input.itemPrice + input.shippingCharged;
        var totalSale = totalSaleOf(input.itemPrice, input.shippingCharged, input.salesTaxRate);
        var fees = {
            priceAndShipping: roundToCents(priceAndShipping),
            salesTax: roundToCents(totalSale - priceAndShipping),
            totalSale: totalSale,
            finalValueFee: roundToCents(categoryFee(input.category, totalSale) +
                percentOf(totalSale, BELOW_STANDARD_EXTRA_RATES[input.sellerLevel])),
            perOrderFee: perOrderFee(input.category, totalSale),
            internationalFee: input.buyerLocation === 'outsideUs' ? roundToCents(percentOf(totalSale, INTERNATIONAL_FEE_RATE)) : 0,
            promotedFee: roundToCents(percentOf(totalSale, input.promotedRate))
        };
        fees.totalFees = roundToCents(fees.finalValueFee + fees.perOrderFee + fees.internationalFee + fees.promotedFee);
        fees.payout = roundToCents(priceAndShipping - fees.totalFees);
        fees.costs = roundToCents(input.itemCost + input.shippingCost + input.otherCosts);
        fees.profit = roundToCents(fees.payout - fees.costs);
        return fees;
    }

    function profitAtItemPrice(input, itemPrice) {
        return calculateEbayFees(Object.assign({}, input, { itemPrice: itemPrice })).profit;
    }

    function lowestReachingCents(reaches, fromCents, toCents) {
        while (fromCents < toCents) {
            var middleCents = Math.floor((fromCents + toCents) / 2);
            if (reaches(middleCents)) toCents = middleCents;
            else fromCents = middleCents + 1;
        }
        return fromCents;
    }

    function firstItemPriceCentsOverSmallOrderLimit(input) {
        return lowestReachingCents(function (cents) {
            return totalSaleOf(cents / 100, input.shippingCharged, input.salesTaxRate) > SMALL_ORDER_LIMIT;
        }, 0, HIGHEST_ITEM_PRICE_CENTS);
    }

    function itemPriceForProfit(input, targetProfit) {
        function reaches(cents) {
            return profitAtItemPrice(input, cents / 100) >= targetProfit;
        }
        if (!reaches(HIGHEST_ITEM_PRICE_CENTS)) return null;
        var crossingCents = lowestReachingCents(reaches, firstItemPriceCentsOverSmallOrderLimit(input), HIGHEST_ITEM_PRICE_CENTS);
        var cents = Math.min(crossingCents + CENTS_RECHECKED_FOR_ROUNDING, HIGHEST_ITEM_PRICE_CENTS);
        while (cents > 0 && reaches(cents - 1)) cents--;
        return cents / 100;
    }

    function formatDollars(amount) {
        var sign = amount < 0 ? '−' : '';
        return sign + '$' + Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function formatLimit(amount) {
        return '$' + amount.toLocaleString('en-US');
    }

    function formatBandsLabel(bands) {
        if (bands.length === 1) return bands[0][1] + '%';
        var parts = [bands[0][1] + '% up to ' + formatLimit(bands[0][0])];
        for (var i = 1; i < bands.length - 1; i++) {
            parts.push(bands[i][1] + '% to ' + formatLimit(bands[i][0]));
        }
        parts.push('then ' + bands[bands.length - 1][1] + '%');
        return parts.join(', ');
    }

    function formatWholeSaleRatesLabel(rates) {
        return rates[0][1] + '%, or ' + rates[1][1] + '% on the whole sale over ' + formatLimit(rates[0][0]);
    }

    function categoryRateLabel(category) {
        if (category.athleticShoes) {
            return category.bands[0][1] + '%, or ' + ATHLETIC_SHOES_REDUCED_RATE + '% from ' + formatLimit(ATHLETIC_SHOES_REDUCED_FROM_TOTAL) + ' with no per-order fee';
        }
        if (category.wholeSaleRates) return formatWholeSaleRatesLabel(category.wholeSaleRates);
        return formatBandsLabel(category.bands);
    }

    function categoryOptionLabel(category) {
        return category.name + ' (' + categoryRateLabel(category) + ')';
    }

    function appliedRateLabel(category, totalSale) {
        if (hasReducedAthleticShoesRate(category, totalSale)) return ATHLETIC_SHOES_REDUCED_RATE + '%';
        if (category.wholeSaleRates) return wholeSaleRate(category.wholeSaleRates, totalSale) + '%';
        return formatBandsLabel(category.bands);
    }

    var calculator = {
        CATEGORIES: CATEGORIES,
        findCategory: findCategory,
        calculateEbayFees: calculateEbayFees,
        itemPriceForProfit: itemPriceForProfit,
        formatDollars: formatDollars,
        categoryOptionLabel: categoryOptionLabel
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = calculator;
        return;
    }

    var form = document.getElementById('feeCalculator');
    var summary = document.getElementById('calcSummary');
    var results = document.getElementById('resultsSection');
    var categorySelect = document.getElementById('category');
    var shareButton = document.getElementById('shareLink');
    var shareStatus = document.getElementById('shareStatus');
    var DEFAULT_CATEGORY_ID = 'most';
    var FIELD_NAMES = ['category', 'price', 'shipping', 'tax', 'buyer', 'ad', 'level', 'cost', 'shippingcost', 'other', 'target'];

    function addCategoryOptions() {
        CATEGORIES.forEach(function (category) {
            categorySelect.appendChild(new Option(categoryOptionLabel(category), category.id));
        });
        categorySelect.value = DEFAULT_CATEGORY_ID;
    }

    function amountFrom(name) {
        var amount = parseFloat(form.elements[name].value);
        return amount > 0 ? amount : 0;
    }

    function readInput() {
        return {
            category: findCategory(form.elements.category.value),
            itemPrice: amountFrom('price'),
            shippingCharged: amountFrom('shipping'),
            salesTaxRate: Math.min(amountFrom('tax'), 100),
            buyerLocation: form.elements.buyer.value,
            promotedRate: Math.min(amountFrom('ad'), 100),
            sellerLevel: form.elements.level.value,
            itemCost: amountFrom('cost'),
            shippingCost: amountFrom('shippingcost'),
            otherCosts: amountFrom('other'),
            targetProfit: amountFrom('target')
        };
    }

    function line(label, amount, className) {
        return '<div class="calc-line' + (className ? ' ' + className : '') + '"><span>' + label + '</span><span>' + formatDollars(amount) + '</span></div>';
    }

    function deductionLine(label, amount) {
        return amount > 0 ? line(label, -amount) : '';
    }

    function percentText(part, whole) {
        return whole > 0 ? (part / whole * 100).toFixed(1) + '%' : '0%';
    }

    function finalValueFeeLabel(input, totalSale) {
        var extraRate = BELOW_STANDARD_EXTRA_RATES[input.sellerLevel];
        var label = 'Final value fee (' + appliedRateLabel(input.category, totalSale);
        if (extraRate) label += ', +' + extraRate + '% for Below Standard';
        return label + ')';
    }

    function feeLines(input, fees) {
        return deductionLine(finalValueFeeLabel(input, fees.totalSale), fees.finalValueFee) +
            deductionLine('Per-order fee', fees.perOrderFee) +
            deductionLine('International fee (' + INTERNATIONAL_FEE_RATE + '%)', fees.internationalFee) +
            deductionLine('Promoted Listings fee (' + input.promotedRate + '%)', fees.promotedFee);
    }

    function summarySentence(fees) {
        var sentence = 'On a ' + formatDollars(fees.priceAndShipping) + ' sale (item plus shipping), eBay takes ' +
            formatDollars(fees.totalFees) + ' (' + percentText(fees.totalFees, fees.priceAndShipping) + '). You receive ' +
            formatDollars(fees.payout) + '.';
        if (fees.costs > 0) {
            sentence += ' After your costs of ' + formatDollars(fees.costs) + ', your ' +
                (fees.profit >= 0 ? 'profit is ' + formatDollars(fees.profit) : 'loss is ' + formatDollars(-fees.profit)) + '.';
        }
        return sentence;
    }

    function saleLines(input, fees) {
        if (fees.salesTax <= 0) return line('Item price + shipping', fees.priceAndShipping);
        return line('Item price + shipping', fees.priceAndShipping) +
            line('Sales tax the buyer pays (' + input.salesTaxRate + '%)', fees.salesTax) +
            line('Total amount of the sale (eBay charges its fee on this)', fees.totalSale);
    }

    function profitLines(input, fees) {
        if (fees.costs <= 0) return '';
        var html = '<div class="calc-section-label">Profit</div>' +
            deductionLine('What you paid for the item', input.itemCost) +
            deductionLine('Your shipping cost', input.shippingCost) +
            deductionLine('Packaging and other costs', input.otherCosts) +
            line(fees.profit >= 0 ? 'Your profit' : 'Your loss', fees.profit, 'calc-total ' + (fees.profit >= 0 ? 'calc-profit' : 'calc-loss')) +
            '<div class="calc-line"><span>Margin (profit &divide; (item price + shipping))</span><span>' + percentText(fees.profit, fees.priceAndShipping) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + percentText(fees.profit, input.itemCost) + '</span></div>';
        }
        return html;
    }

    function priceSentence(label, price, shippingCharged) {
        if (price === null) return '<p class="calc-answer">' + label + ': no item price reaches it with these settings.</p>';
        return '<p class="calc-answer">' + label + ': list the item at <strong>' + formatDollars(price) + '</strong> or more, plus ' +
            formatDollars(shippingCharged) + ' shipping.</p>';
    }

    function pricingLines(input, fees) {
        if (fees.costs <= 0 && input.targetProfit <= 0) return '';
        var html = '<div class="calc-section-label">What to charge</div>';
        if (fees.costs > 0) html += priceSentence('Break-even price', itemPriceForProfit(input, 0), input.shippingCharged);
        if (input.targetProfit > 0) {
            html += priceSentence('Price for ' + formatDollars(input.targetProfit) + ' profit', itemPriceForProfit(input, input.targetProfit), input.shippingCharged);
        }
        return html;
    }

    function render() {
        var input = readInput();
        var fees = calculateEbayFees(input);
        summary.textContent = summarySentence(fees);
        results.innerHTML =
            '<div class="calc-results">' +
            '<h3>Fee breakdown</h3>' +
            saleLines(input, fees) +
            feeLines(input, fees) +
            line('Total eBay fees (' + percentText(fees.totalFees, fees.priceAndShipping) + ' of item price + shipping)', -fees.totalFees, 'calc-total') +
            line('You receive', fees.payout) +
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

    addCategoryOptions();
    applyLinkValues();
    form.addEventListener('input', render);
    shareButton.addEventListener('click', copyLink);
    render();
})();
