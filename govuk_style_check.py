import argparse
import html
import re
import sys

WORDS_TO_AVOID = [
    'agenda', 'collaborate', 'combat', 'commit', 'pledge',
    'deploy', 'dialogue', 'disincentivise', 'empower', 'facilitate', 'focus', 'foster', 'impact',
    'incentivise', 'initiate', 'leverage', 'liaise', 'overarching', 'progress',
    'promote', 'robust', 'slim down', 'streamline', 'strengthening', 'tackle', 'transform',
    'utilise', 'drive out', 'going forward', 'moving forward', 'in order to', 'hub',
    'portal', 'one-stop shop', 'ring fencing',
]
NEGATIVE_CONTRACTION = re.compile(r"\b\w+n[’']t\b", re.I)
TITLE_CASE_WORDS = {
    'To', 'For', 'And', 'Or', 'Of', 'In', 'On', 'With', 'Your', 'You', 'How', 'What', 'Why', 'When',
    'Where', 'Is', 'Are', 'The', 'From', 'Best', 'Sell', 'Selling', 'Guide', 'Fees', 'Tips', 'Online',
    'Free', 'Things', 'Items', 'Money', 'Complete',
}
QUOTED = re.compile(r'“[^”]*”|‘[^’]*’(?!\w)')


def word_forms(word):
    if word.endswith('e'):
        return re.escape(word[:-1]) + r'(e|es|ed|ing)'
    return re.escape(word) + r'(s|es|ed|ing|ted|ting|led|ling|ment|ments)?'


def plain_text(fragment):
    without_tags = re.sub(r'<[^>]+>', ' ', fragment)
    return re.sub(r'\s+', ' ', html.unescape(without_tags)).strip()


def article_body(page):
    body = re.search(r'<article[^>]*>(.*?)</article>', page, re.S) or re.search(r'<main[^>]*>(.*?)</main>', page, re.S)
    content = body.group(1) if body else page
    content = re.sub(r'<(script|style|nav|footer)[^>]*>.*?</\1>', ' ', content, flags=re.S)
    content = re.sub(r'<p class="cite">.*?</p>', ' ', content, flags=re.S)
    return re.sub(r'<section[^>]*class="[^"]*post-cta[^"]*"[^>]*>.*?</section>', ' ', content, flags=re.S)


def split_sentences(text):
    return [s for s in re.split(r'(?:(?<=[.!?])|(?<=[.!?][”’]))\s+(?=[A-Z“‘£0-9]|[a-z][A-Z])', text) if s.strip()]


def word_count(sentence):
    return len(re.findall(r"[\w£%’'.,-]+", sentence))


def check_sentences_and_paragraphs(content, report):
    all_sentences = []
    for _, paragraph in re.findall(r'<(p|li|td|dd)\b[^>]*>(.*?)</\1>', content, re.S):
        sentences = split_sentences(plain_text(paragraph))
        all_sentences += sentences
        if len(sentences) > 5:
            report('paragraph over 5 sentences', plain_text(paragraph)[:90])
        for sentence in sentences:
            if word_count(sentence) > 25:
                report(f'sentence of {word_count(sentence)} words', sentence)
    return all_sentences


def check_words(text, report):
    unquoted = QUOTED.sub(' ', text)
    for match in NEGATIVE_CONTRACTION.finditer(unquoted):
        report('negative contraction', unquoted[max(0, match.start() - 40):match.end() + 20])
    for word in WORDS_TO_AVOID:
        for match in re.finditer(r'\b' + word_forms(word) + r'\b', unquoted):
            report(f'word to avoid "{word}"', unquoted[max(0, match.start() - 40):match.end() + 30])
    for match in re.finditer(r'\b(e\.?g|i\.?e|etc)\b\.?', unquoted, re.I):
        report('eg, ie or etc', unquoted[max(0, match.start() - 30):match.end() + 20])
    for match in re.finditer(r'£\d[\d,]*\.00\b|£0\.\d\d\b|\b\d{1,2}p\b', unquoted):
        report('money format (no .00, write pence in full)', unquoted[max(0, match.start() - 30):match.end() + 20])
    for match in re.finditer(r'[£\d%]\s?[–—-]\s?[£\d]', unquoted):
        report('range with a dash (use "to")', unquoted[max(0, match.start() - 30):match.end() + 20])
    for match in re.finditer(r'\s&\s', unquoted):
        report('ampersand (use "and")', unquoted[max(0, match.start() - 30):match.end() + 20])


def check_bullets(content, report):
    for match in re.finditer(r'<ul[^>]*>(.*?)</ul>', content, re.S):
        if not plain_text(content[:match.start()]).endswith(':'):
            report('list without a lead-in line ending in a colon', plain_text(match.group(1))[:90])
        bullets = [plain_text(item) for item in re.findall(r'<li[^>]*>(.*?)</li>', match.group(1), re.S)]
        for bullet in bullets:
            if len(split_sentences(bullet)) > 1:
                report('bullet with more than one sentence', bullet[:90])
            if bullet.endswith(';') or re.search(r'\b(and|or)$', bullet):
                report('bullet ends with a semicolon, "and" or "or"', bullet[:90])
        if bullets and bullets[-1].endswith('.'):
            report('full stop after the last bullet', bullets[-1][:90])


def check_headings(page, report):
    for level, heading in re.findall(r'<h([1-3])[^>]*>(.*?)</h\1>', page, re.S):
        words = plain_text(heading).split()
        capitalised_common_words = [w for w in words[1:] if w.strip(',:?') in TITLE_CASE_WORDS]
        if capitalised_common_words:
            report(f'h{level} in title case (use sentence case)', plain_text(heading))


def places_of(keyword, text):
    return keyword.lower() in text.lower()


def first_match(pattern, text):
    match = re.search(pattern, text, re.S)
    return match.group(1) if match else ''


def check_title_and_summary(page, keywords, report):
    title = plain_text(first_match(r'<title>(.*?)</title>', page))
    description = html.unescape(first_match(r'<meta name="description" content="([^"]*)"', page))
    for name, text in [('<title>', title), ('meta description', description)]:
        if not text:
            report(f'missing {name}', name)
    if len(title) > 65:
        report(f'title of {len(title)} characters (65 or less, always under 70)', title)
    check_words(f'{title}. {description}', report)
    if len(description) > 160:
        report(f'description of {len(description)} characters (max 160)', description)
    h1 = plain_text(first_match(r'<h1[^>]*>(.*?)</h1>', page))
    first_paragraph = plain_text(first_match(r'<p>(.*?)</p>', article_body(page)))
    headings = ' '.join(plain_text(h) for h in re.findall(r'<h2[^>]*>(.*?)</h2>', page, re.S))
    body = plain_text(article_body(page)).lower()
    for keyword in keywords:
        places = {name: places_of(keyword, text) for name, text in
                  [('title', title), ('h1', h1), ('description', description), ('first paragraph', first_paragraph), ('h2', headings)]}
        found = [name for name, present in places.items() if present]
        print(f'keyword "{keyword}": body x{body.count(keyword.lower())}, in: {", ".join(found) or "none of title/h1/description/first paragraph/h2"}')
    if keywords and not (places_of(keywords[0], title) and places_of(keywords[0], h1)):
        report('main keyword (the first one) missing from the title or the h1', keywords[0])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('page')
    parser.add_argument('--keywords', default='')
    args = parser.parse_args()
    page = open(args.page, encoding='utf-8').read()
    findings = []

    def report(rule, text):
        findings.append((rule, text))

    content = article_body(page)
    sentences = check_sentences_and_paragraphs(content, report)
    check_words(plain_text(content), report)
    check_bullets(content, report)
    check_headings(page, report)
    check_title_and_summary(page, [k.strip() for k in args.keywords.split(',') if k.strip()], report)
    average = sum(word_count(s) for s in sentences) / max(1, len(sentences))
    print(f'sentences {len(sentences)}, average {average:.1f} words, findings {len(findings)}')
    for rule, text in findings:
        print(f'- {rule}: {text}')
    sys.exit(1 if findings else 0)


if __name__ == '__main__':
    main()
