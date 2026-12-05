const visitorSource = new URLSearchParams(location.search).get('utm_source');

if (visitorSource) {
    const referrerEncodedSource = encodeURIComponent(encodeURIComponent(visitorSource));
    for (const playLink of document.querySelectorAll('a[href*="play.google.com/store/apps/details"]')) {
        playLink.href = playLink.href.replace('utm_source%3Dflipperhelper.app', 'utm_source%3D' + referrerEncodedSource);
    }
}
