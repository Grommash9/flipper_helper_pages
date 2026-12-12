(function () {
    var HIGHEST_PRICE_CENTS = 10000000;
    var CENTS_RECHECKED_FOR_ROUNDING = 100;

    function roundMoney(amount) {
        return Math.round(Number((amount * 100).toFixed(6))) / 100;
    }

    function percentOf(amount, rate) {
        return amount * rate / 100;
    }

    function percentText(part, whole) {
        return whole > 0 ? (part / whole * 100).toFixed(1) + '%' : '0%';
    }

    function formatMoney(amount, currencySymbol) {
        var sign = amount < 0 ? '−' : '';
        return sign + currencySymbol + Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function lowestReachingCents(reaches, fromCents, toCents) {
        while (fromCents < toCents) {
            var middleCents = Math.floor((fromCents + toCents) / 2);
            if (reaches(middleCents)) toCents = middleCents;
            else fromCents = middleCents + 1;
        }
        return fromCents;
    }

    function priceForProfit(profitAtPrice, targetProfit, searchFromCents) {
        function reaches(cents) {
            return profitAtPrice(cents / 100) >= targetProfit;
        }
        if (!reaches(HIGHEST_PRICE_CENTS)) return null;
        var crossingCents = lowestReachingCents(reaches, searchFromCents, HIGHEST_PRICE_CENTS);
        var cents = Math.min(crossingCents + CENTS_RECHECKED_FOR_ROUNDING, HIGHEST_PRICE_CENTS);
        while (cents > 0 && reaches(cents - 1)) cents--;
        return cents / 100;
    }

    function amountFrom(form, name) {
        var amount = parseFloat(form.elements[name].value);
        return amount > 0 ? amount : 0;
    }

    function applyLinkValues(form, fieldNames) {
        var params = new URLSearchParams(window.location.search);
        fieldNames.forEach(function (name) {
            var value = params.get(name);
            if (value === null) return;
            var field = form.elements[name];
            if (field.tagName === 'SELECT' && !field.querySelector('option[value="' + CSS.escape(value) + '"]')) return;
            field.value = value;
        });
    }

    function linkToCalculation(form, fieldNames) {
        var params = new URLSearchParams();
        fieldNames.forEach(function (name) {
            var value = form.elements[name].value;
            if (value !== '') params.set(name, value);
        });
        return window.location.origin + window.location.pathname + '?' + params.toString();
    }

    function copyLinkOnClick(form, fieldNames, shareButton, shareStatus) {
        shareButton.addEventListener('click', function () {
            var link = linkToCalculation(form, fieldNames);
            history.replaceState(null, '', link);
            Promise.resolve().then(function () {
                return navigator.clipboard.writeText(link);
            }).then(function () {
                shareStatus.textContent = 'Link copied.';
            }, function () {
                shareStatus.textContent = 'Copy the link from the address bar.';
            });
        });
    }

    var shared = {
        HIGHEST_PRICE_CENTS: HIGHEST_PRICE_CENTS,
        roundMoney: roundMoney,
        percentOf: percentOf,
        percentText: percentText,
        formatMoney: formatMoney,
        lowestReachingCents: lowestReachingCents,
        priceForProfit: priceForProfit,
        amountFrom: amountFrom,
        applyLinkValues: applyLinkValues,
        copyLinkOnClick: copyLinkOnClick
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = shared;
        return;
    }
    window.FeeCalculatorShared = shared;
})();
