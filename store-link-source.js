const visitorSource = new URLSearchParams(location.search).get('utm_source')
    ?? new URLSearchParams(location.hash.slice(1)).get('utm_source');

if (visitorSource) {
    const referrerEncodedSource = encodeURIComponent(encodeURIComponent(visitorSource));
    for (const playLink of document.querySelectorAll('a[href*="play.google.com/store/apps/details"]')) {
        playLink.href = playLink.href.replace('utm_source%3Dflipperhelper.app', 'utm_source%3D' + referrerEncodedSource);
    }

    for (const appStoreLink of document.querySelectorAll('a[href*="apps.apple.com/"][href*="pt=128590278"]')) {
        const campaignLink = new URL(appStoreLink.href);
        const siteSection = campaignLink.searchParams.get('ct').replace(/^web-/, '');
        const shortSource = visitorSource.slice(0, 30 - siteSection.length - 1);
        campaignLink.searchParams.set('ct', `${shortSource}-${siteSection}`);
        appStoreLink.href = campaignLink;
    }

    for (const trackedLink of document.querySelectorAll('[data-goatcounter-click]')) {
        trackedLink.dataset.goatcounterReferrer = visitorSource;
    }

    for (const getTheAppLink of document.querySelectorAll('a[href$="/get-the-app.html"]')) {
        getTheAppLink.hash = 'utm_source=' + encodeURIComponent(visitorSource);
    }
}
