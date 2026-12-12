(function () {
    var NO_UPPER_LIMIT = Infinity;
    var RATE_6_9_TO_1000_THEN_3 = [[1000, 6.9], [NO_UPPER_LIMIT, 3]];
    var RATE_10_9_TO_500_7_9_TO_1000_THEN_3 = [[500, 10.9], [1000, 7.9], [NO_UPPER_LIMIT, 3]];
    var RATE_6_9_TO_400_THEN_3 = [[400, 6.9], [NO_UPPER_LIMIT, 3]];
    var RATE_6_9_TO_750_THEN_3 = [[750, 6.9], [NO_UPPER_LIMIT, 3]];
    var TRAINERS_REDUCED_RATE = 7;
    var TRAINERS_REDUCED_FROM_ITEM_PRICE = 100;

    var CATEGORY_GROUPS = [
        { name: 'Antiques', categories: [
            { id: '20081', name: 'Antiques', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Art', categories: [
            { id: '550', name: 'Art', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Baby', categories: [
            { id: '2984', name: 'Baby', bands: [[NO_UPPER_LIMIT, 10.9]] }] },
        { name: 'Books, Comics & Magazines', categories: [
            { id: '267', name: 'Books, Comics & Magazines', bands: [[NO_UPPER_LIMIT, 9.9]] }] },
        { name: 'Business, Office & Industrial', categories: [
            { id: '12576', name: 'Business, Office & Industrial', bands: [[NO_UPPER_LIMIT, 12.5]] }] },
        { name: 'Cameras & Photography', categories: [
            { id: '625', name: 'Other cameras & photography', bands: [[NO_UPPER_LIMIT, 9.9]] },
            { id: '11724', name: 'Camcorders', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '31388', name: 'Digital cameras', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '69323', name: 'Film photography', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '78997', name: 'Lenses & filters', bands: RATE_6_9_TO_1000_THEN_3 }] },
        { name: 'Clothes, Shoes & Accessories', categories: [
            { id: '11450', name: 'Other clothes, shoes & accessories', bands: [[NO_UPPER_LIMIT, 11.9]] },
            { id: '169291', name: "Women's bags & handbags", bands: [[800, 12.9], [NO_UPPER_LIMIT, 7]] },
            { id: '15709', name: "Men's trainers", bands: [[NO_UPPER_LIMIT, 11.9]], trainers: true },
            { id: '95672', name: "Women's trainers", bands: [[NO_UPPER_LIMIT, 11.9]], trainers: true }] },
        { name: 'Coins', categories: [
            { id: '11116', name: 'Coins', bands: [[450, 10.9], [NO_UPPER_LIMIT, 3]], smallOrderFee: true }] },
        { name: 'Collectables', categories: [
            { id: '1', name: 'Collectables', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Computers, Tablets & Networking', categories: [
            { id: '58058', name: 'Other computers & networking', bands: [[NO_UPPER_LIMIT, 9.9]] },
            { id: '175672', name: 'Laptops & netbooks', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '171485', name: 'Tablets & eBook readers', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '171957', name: 'Desktops & all-in-ones', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '165', name: 'Drives, storage & blank media', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '175698', name: 'Enterprise networking & servers', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '171961', name: 'Printers, scanners & supplies', bands: RATE_6_9_TO_1000_THEN_3 }] },
        { name: 'Crafts', categories: [
            { id: '14339', name: 'Crafts', bands: [[NO_UPPER_LIMIT, 12.9]] }] },
        { name: 'Dolls & Bears', categories: [
            { id: '237', name: 'Dolls & Bears', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Event Tickets', categories: [
            { id: '1305', name: 'Event Tickets', bands: [[NO_UPPER_LIMIT, 12.9]] }] },
        { name: 'Films & TV', categories: [
            { id: '11232', name: 'Films & TV', bands: [[NO_UPPER_LIMIT, 9.9]] }] },
        { name: 'Garden & Patio', categories: [
            { id: '159912', name: 'Garden & Patio', bands: [[NO_UPPER_LIMIT, 10.9]] }] },
        { name: 'Health & Beauty', categories: [
            { id: '26395', name: 'Other health & beauty', bands: [[NO_UPPER_LIMIT, 10.9]] },
            { id: '182101', name: 'Hair extensions & wigs', bands: [[NO_UPPER_LIMIT, 11.9]] },
            { id: '183497', name: 'Electronic smoking, parts & accessories', bands: [[NO_UPPER_LIMIT, 12.9]] }] },
        { name: 'Holidays & Travel', categories: [
            { id: '3252', name: 'Holidays & Travel', bands: [[650, 7.9], [NO_UPPER_LIMIT, 3]] }] },
        { name: 'Home, Furniture & DIY', categories: [
            { id: '11700', name: 'Other home, furniture & DIY', bands: [[500, 11.9], [NO_UPPER_LIMIT, 7.9]], smallOrderFee: true },
            { id: '3197', name: 'Furniture', bands: RATE_10_9_TO_500_7_9_TO_1000_THEN_3, smallOrderFee: true },
            { id: '26677', name: 'Bath', bands: RATE_10_9_TO_500_7_9_TO_1000_THEN_3, smallOrderFee: true },
            { id: '3191', name: 'Other home plumbing & fixtures', bands: RATE_10_9_TO_500_7_9_TO_1000_THEN_3, smallOrderFee: true },
            { id: '20710', name: 'Appliances', bands: RATE_6_9_TO_400_THEN_3, smallOrderFee: true },
            { id: '631', name: 'DIY tools & workshop equipment', bands: RATE_6_9_TO_400_THEN_3, smallOrderFee: true },
            { id: '67779', name: 'Power strips & surge protectors', bands: [[250, 9.9], [NO_UPPER_LIMIT, 7.9]], smallOrderFee: true }] },
        { name: 'Jewellery & Watches', categories: [
            { id: '281', name: 'Jewellery (all except watches)', bands: [[1000, 14.9], [NO_UPPER_LIMIT, 4]] },
            { id: '260324', name: 'Watches, parts & accessories', bands: [[750, 12.9], [NO_UPPER_LIMIT, 3]] }] },
        { name: 'Mobile Phones & Communication', categories: [
            { id: '15032', name: 'Other phones & communication', bands: [[NO_UPPER_LIMIT, 9.9]] },
            { id: '9355', name: 'Mobile & smart phones', bands: RATE_6_9_TO_1000_THEN_3 }] },
        { name: 'Music', categories: [
            { id: '11233', name: 'Music (records, CDs, cassettes)', bands: [[NO_UPPER_LIMIT, 9.9]] }] },
        { name: 'Musical Instruments & DJ Equipment', categories: [
            { id: '619', name: 'Musical Instruments & DJ Equipment', bands: [[NO_UPPER_LIMIT, 10.9]] }] },
        { name: 'Pet Supplies', categories: [
            { id: '1281', name: 'Pet Supplies', bands: [[NO_UPPER_LIMIT, 12.9]] }] },
        { name: 'Pottery, Ceramics & Glass', categories: [
            { id: '870', name: 'Pottery, Ceramics & Glass', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Sound & Vision', categories: [
            { id: '293', name: 'Other sound & vision', bands: [[NO_UPPER_LIMIT, 9.9]] },
            { id: '112529', name: 'Headphones', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '11071', name: 'Televisions', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '14969', name: 'Home audio & HiFi separates', bands: RATE_6_9_TO_1000_THEN_3 },
            { id: '32852', name: 'DVD, Blu-ray & home cinema', bands: RATE_6_9_TO_1000_THEN_3 }] },
        { name: 'Sporting Goods', categories: [
            { id: '888', name: 'Sporting Goods', bands: [[NO_UPPER_LIMIT, 10.9]] }] },
        { name: 'Sports Memorabilia', categories: [
            { id: '64482', name: 'Sports Memorabilia', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Stamps', categories: [
            { id: '260', name: 'Stamps', bands: [[NO_UPPER_LIMIT, 10.9]], smallOrderFee: true }] },
        { name: 'Toys & Games', categories: [
            { id: '220', name: 'Other toys & games', bands: [[NO_UPPER_LIMIT, 10.9]] },
            { id: '117213', name: 'Play tents (outdoor toys)', bands: [[250, 10.9], [NO_UPPER_LIMIT, 7.9]] }] },
        { name: 'Vehicle Parts & Accessories', categories: [
            { id: '131090', name: 'Other vehicle parts & accessories', bands: [[750, 9.5], [NO_UPPER_LIMIT, 3]] },
            { id: '179680', name: 'Tyres', bands: RATE_6_9_TO_750_THEN_3 },
            { id: '139835', name: 'GPS & sat nav devices', bands: RATE_6_9_TO_750_THEN_3 },
            { id: '35000', name: 'Power tools & equipment', bands: RATE_6_9_TO_750_THEN_3 }] },
        { name: 'Video Games & Consoles', categories: [
            { id: '1249', name: 'Video games & accessories', bands: [[NO_UPPER_LIMIT, 9.9]] },
            { id: '139971', name: 'Video game consoles', bands: [[400, 6.9], [NO_UPPER_LIMIT, 2]] }] },
        { name: 'Wholesale & Job Lots', categories: [
            { id: '40005', name: 'Wholesale & Job Lots', bands: [[NO_UPPER_LIMIT, 12.9]] }] },
        { name: 'Everything Else', categories: [
            { id: '99', name: 'Everything Else', bands: [[NO_UPPER_LIMIT, 12.9]] }] }
    ];

    var REGULATORY_FEE_RATE = 0.35;
    var VAT_RATE = 20;
    var PRIVATE_INTERNATIONAL_FEE_RATE = 3;
    var BUSINESS_INTERNATIONAL_FEE_RATES = { europe: 1.05, northAmerica: 1.8, otherCountry: 2.0 };
    var SELLER_LEVELS = {
        standard: { feeDiscount: 0, extraPoints: 0 },
        topRatedPremium: { feeDiscount: 0.10, extraPoints: 0 },
        belowStandard: { feeDiscount: 0, extraPoints: 6 },
        belowStandardFourMonths: { feeDiscount: 0, extraPoints: 7 }
    };
    var BUYER_PROTECTION_FLAT_FEE = 0.10;
    var BUYER_PROTECTION_BANDS = [[20, 7], [300, 4], [4000, 2], [NO_UPPER_LIMIT, 0]];
    var SMALL_ORDER_LIMIT_PENCE = 1000;
    var HIGHEST_ITEM_PRICE_PENCE = 10000000;
    var PENCE_RECHECKED_FOR_ROUNDING = 100;

    function roundToPence(amount) {
        return Math.round(Number((amount * 100).toFixed(6))) / 100;
    }

    function percentOf(amount, rate) {
        return amount * rate / 100;
    }

    function findCategory(id) {
        for (var g = 0; g < CATEGORY_GROUPS.length; g++) {
            var categories = CATEGORY_GROUPS[g].categories;
            for (var c = 0; c < categories.length; c++) {
                if (categories[c].id === id) return categories[c];
            }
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

    function categoryBands(category, itemPrice) {
        if (category.trainers && itemPrice >= TRAINERS_REDUCED_FROM_ITEM_PRICE) return [[NO_UPPER_LIMIT, TRAINERS_REDUCED_RATE]];
        return category.bands;
    }

    function finalValueFeePercentPart(category, itemPrice, totalSale, sellerLevel) {
        var level = SELLER_LEVELS[sellerLevel];
        var categoryFee = bandedFee(totalSale, categoryBands(category, itemPrice)) * (1 - level.feeDiscount);
        return categoryFee + percentOf(totalSale, level.extraPoints);
    }

    function perOrderFee(category, totalSale) {
        if (totalSale > SMALL_ORDER_LIMIT_PENCE / 100) return 0.40;
        return category.smallOrderFee ? 0.10 : 0.30;
    }

    function internationalFeeRate(sellerType, buyerLocation) {
        if (buyerLocation === 'uk' || buyerLocation === 'internationalShipping') return 0;
        if (sellerType === 'private') return PRIVATE_INTERNATIONAL_FEE_RATE;
        return BUSINESS_INTERNATIONAL_FEE_RATES[buyerLocation];
    }

    function buyerProtectionFee(itemPrice) {
        if (itemPrice <= 0) return 0;
        return roundToPence(BUYER_PROTECTION_FLAT_FEE + bandedFee(itemPrice, BUYER_PROTECTION_BANDS));
    }

    function calculateEbayFees(input) {
        var totalSale = input.itemPrice + input.postageCharged;
        var isBusiness = input.sellerType === 'business';
        var fees = {
            finalValueFee: isBusiness ? roundToPence(finalValueFeePercentPart(input.category, input.itemPrice, totalSale, input.sellerLevel)) : 0,
            perOrderFee: isBusiness && totalSale > 0 ? perOrderFee(input.category, totalSale) : 0,
            regulatoryFee: isBusiness ? roundToPence(percentOf(totalSale, REGULATORY_FEE_RATE)) : 0,
            internationalFee: roundToPence(percentOf(totalSale, internationalFeeRate(input.sellerType, input.buyerLocation))),
            promotedFee: roundToPence(percentOf(totalSale, input.promotedRate))
        };
        var feesBeforeVat = fees.finalValueFee + fees.perOrderFee + fees.regulatoryFee + fees.promotedFee +
            (isBusiness ? fees.internationalFee : 0);
        var feesWithVatIncluded = isBusiness ? 0 : fees.internationalFee;
        fees.vat = roundToPence(percentOf(feesBeforeVat, VAT_RATE));
        fees.totalFees = roundToPence(feesBeforeVat + fees.vat + feesWithVatIncluded);
        fees.totalSale = roundToPence(totalSale);
        fees.payout = roundToPence(totalSale - fees.totalFees);
        fees.costs = roundToPence(input.itemCost + input.postageCost + input.otherCosts);
        fees.profit = roundToPence(fees.payout - fees.costs);
        fees.buyerProtectionFee = isBusiness ? 0 : buyerProtectionFee(input.itemPrice);
        return fees;
    }

    function profitAtItemPrice(input, itemPrice) {
        var priced = Object.assign({}, input, { itemPrice: itemPrice });
        return calculateEbayFees(priced).profit;
    }

    function lowestReachingPence(reaches, fromPence, toPence) {
        while (fromPence < toPence) {
            var middlePence = Math.floor((fromPence + toPence) / 2);
            if (reaches(middlePence)) toPence = middlePence;
            else fromPence = middlePence + 1;
        }
        return fromPence;
    }

    function itemPriceForProfit(input, targetProfit) {
        function reaches(pence) {
            return profitAtItemPrice(input, pence / 100) >= targetProfit;
        }
        if (!reaches(HIGHEST_ITEM_PRICE_PENCE)) return null;
        var firstPenceOverSmallOrderLimit = Math.max(0, SMALL_ORDER_LIMIT_PENCE + 1 - Math.round(input.postageCharged * 100));
        var crossingPence = lowestReachingPence(reaches, firstPenceOverSmallOrderLimit, HIGHEST_ITEM_PRICE_PENCE);
        var pence = Math.min(crossingPence + PENCE_RECHECKED_FOR_ROUNDING, HIGHEST_ITEM_PRICE_PENCE);
        while (pence > 0 && reaches(pence - 1)) pence--;
        return pence / 100;
    }

    function formatPounds(amount) {
        var sign = amount < 0 ? '−' : '';
        return sign + '£' + Math.abs(amount).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function formatBandsLabel(bands) {
        if (bands.length === 1) return bands[0][1] + '%';
        var parts = [bands[0][1] + '% up to £' + bands[0][0].toLocaleString('en-GB')];
        for (var i = 1; i < bands.length - 1; i++) {
            parts.push(bands[i][1] + '% to £' + bands[i][0].toLocaleString('en-GB'));
        }
        parts.push('then ' + bands[bands.length - 1][1] + '%');
        return parts.join(', ');
    }

    function categoryOptionLabel(category) {
        if (category.trainers) {
            return category.name + ' (' + category.bands[0][1] + '%, or ' + TRAINERS_REDUCED_RATE + '% from £' + TRAINERS_REDUCED_FROM_ITEM_PRICE + ')';
        }
        return category.name + ' (' + formatBandsLabel(category.bands) + ')';
    }

    var calculator = {
        CATEGORY_GROUPS: CATEGORY_GROUPS,
        findCategory: findCategory,
        buyerProtectionFee: buyerProtectionFee,
        calculateEbayFees: calculateEbayFees,
        itemPriceForProfit: itemPriceForProfit,
        formatPounds: formatPounds,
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
    var DEFAULT_CATEGORY_ID = '11450';
    var FIELD_NAMES = ['seller', 'category', 'price', 'postage', 'buyer', 'ad', 'level', 'cost', 'postagecost', 'other', 'target'];

    function addCategoryOptions() {
        CATEGORY_GROUPS.forEach(function (group) {
            var optionGroup = document.createElement('optgroup');
            optionGroup.label = group.name;
            categorySelect.appendChild(optionGroup);
            group.categories.forEach(function (category) {
                optionGroup.appendChild(new Option(categoryOptionLabel(category), category.id));
            });
        });
        categorySelect.value = DEFAULT_CATEGORY_ID;
    }

    function amountFrom(name) {
        var amount = parseFloat(form.elements[name].value);
        return amount > 0 ? amount : 0;
    }

    function readInput() {
        return {
            sellerType: form.elements.seller.value,
            category: findCategory(form.elements.category.value),
            itemPrice: amountFrom('price'),
            postageCharged: amountFrom('postage'),
            buyerLocation: form.elements.buyer.value,
            promotedRate: Math.min(amountFrom('ad'), 100),
            sellerLevel: form.elements.level.value,
            itemCost: amountFrom('cost'),
            postageCost: amountFrom('postagecost'),
            otherCosts: amountFrom('other'),
            targetProfit: amountFrom('target')
        };
    }

    function line(label, amount, className) {
        return '<div class="calc-line' + (className ? ' ' + className : '') + '"><span>' + label + '</span><span>' + formatPounds(amount) + '</span></div>';
    }

    function deductionLine(label, amount) {
        return amount > 0 ? line(label, -amount) : '';
    }

    function percentText(part, whole) {
        return whole > 0 ? (part / whole * 100).toFixed(1) + '%' : '0%';
    }

    function finalValueFeeLabel(input) {
        var level = SELLER_LEVELS[input.sellerLevel];
        var label = 'Final value fee (' + formatBandsLabel(categoryBands(input.category, input.itemPrice));
        if (level.feeDiscount) label += ', ' + level.feeDiscount * 100 + '% off';
        if (level.extraPoints) label += ', +' + level.extraPoints + ' points';
        return label + ')';
    }

    function feeLines(input, fees) {
        if (input.sellerType === 'private') {
            return deductionLine('International fee (' + PRIVATE_INTERNATIONAL_FEE_RATE + '%, VAT included)', fees.internationalFee) +
                deductionLine('Promoted Listings fee (' + input.promotedRate + '%)', fees.promotedFee) +
                deductionLine('VAT on the Promoted Listings fee (' + VAT_RATE + '%)', fees.vat);
        }
        return deductionLine(finalValueFeeLabel(input), fees.finalValueFee) +
            deductionLine('Per-order fee', fees.perOrderFee) +
            deductionLine('Regulatory operating fee (' + REGULATORY_FEE_RATE + '%)', fees.regulatoryFee) +
            deductionLine('International fee (' + internationalFeeRate('business', input.buyerLocation) + '%)', fees.internationalFee) +
            deductionLine('Promoted Listings fee (' + input.promotedRate + '%)', fees.promotedFee) +
            deductionLine('VAT on eBay fees (' + VAT_RATE + '%)', fees.vat);
    }

    function summarySentence(input, fees) {
        var sentence = 'On a ' + formatPounds(fees.totalSale) + ' sale (item plus postage), eBay takes ' +
            formatPounds(fees.totalFees) + ' (' + percentText(fees.totalFees, fees.totalSale) + '). You receive ' +
            formatPounds(fees.payout) + '.';
        if (fees.costs > 0) {
            sentence += ' After your costs of ' + formatPounds(fees.costs) + ', your ' +
                (fees.profit >= 0 ? 'profit is ' + formatPounds(fees.profit) : 'loss is ' + formatPounds(-fees.profit)) + '.';
        }
        return sentence;
    }

    function profitLines(input, fees) {
        if (fees.costs <= 0) return '';
        var html = '<div class="calc-section-label">Profit</div>' +
            deductionLine('What you paid for the item', input.itemCost) +
            deductionLine('Your postage cost', input.postageCost) +
            deductionLine('Packaging and other costs', input.otherCosts) +
            line(fees.profit >= 0 ? 'Your profit' : 'Your loss', fees.profit, 'calc-total ' + (fees.profit >= 0 ? 'calc-profit' : 'calc-loss')) +
            '<div class="calc-line"><span>Margin (profit &divide; (sale price + postage))</span><span>' + percentText(fees.profit, fees.totalSale) + '</span></div>';
        if (input.itemCost > 0) {
            html += '<div class="calc-line"><span>Return on the item cost (ROI)</span><span>' + percentText(fees.profit, input.itemCost) + '</span></div>';
        }
        return html;
    }

    function priceSentence(label, price, postageCharged) {
        if (price === null) return '<p class="calc-answer">' + label + ': no item price reaches it with these settings.</p>';
        return '<p class="calc-answer">' + label + ': list the item at <strong>' + formatPounds(price) + '</strong> or more, plus ' +
            formatPounds(postageCharged) + ' postage.</p>';
    }

    function pricingLines(input, fees) {
        if (fees.costs <= 0 && input.targetProfit <= 0) return '';
        var html = '<div class="calc-section-label">What to charge</div>';
        if (fees.costs > 0) html += priceSentence('Break-even price', itemPriceForProfit(input, 0), input.postageCharged);
        if (input.targetProfit > 0) {
            html += priceSentence('Price for ' + formatPounds(input.targetProfit) + ' profit', itemPriceForProfit(input, input.targetProfit), input.postageCharged);
        }
        return html;
    }

    function buyerLines(input, fees) {
        if (input.sellerType !== 'private' || input.itemPrice <= 0) return '';
        return '<p class="private-note">You pay no final value fee. Your buyer pays a Buyer Protection fee of ' +
            formatPounds(fees.buyerProtectionFee) + ' on top of your price, so the buyer sees ' +
            formatPounds(input.itemPrice + fees.buyerProtectionFee) + ' plus ' + formatPounds(input.postageCharged) + ' postage.</p>';
    }

    function render() {
        var input = readInput();
        var fees = calculateEbayFees(input);
        form.classList.toggle('is-private', input.sellerType === 'private');
        summary.textContent = summarySentence(input, fees);
        results.innerHTML =
            '<div class="calc-results">' +
            '<h3>Fee breakdown</h3>' +
            line('Sale price + postage', fees.totalSale) +
            feeLines(input, fees) +
            line('Total eBay fees (' + percentText(fees.totalFees, fees.totalSale) + ' of the sale)', -fees.totalFees, 'calc-total') +
            line('You receive', fees.payout) +
            profitLines(input, fees) +
            pricingLines(input, fees) +
            '</div>' +
            buyerLines(input, fees);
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
