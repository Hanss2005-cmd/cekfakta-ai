import re
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from typing import Optional
from urllib.parse import quote_plus, urlparse

import requests
from bs4 import BeautifulSoup

from text_cleaner import INDONESIAN_STOPWORDS

REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    )
}

TRUSTED_NEWS_DOMAINS = (
    "kompas.com", "detik.com", "antaranews.com", "tempo.co", "liputan6.com",
    "cnnindonesia.com", "tirto.id", "kumparan.com", "republika.co.id",
    "cnbcindonesia.com", "bisnis.com", "katadata.co.id", "bbc.com",
    "mediaindonesia.com", "suara.com", "merdeka.com", "viva.co.id",
    "okezone.com", "sindonews.com", "tribunnews.com", "komdigi.go.id",
    "kemkominfo.go.id", "kemenkes.go.id", "who.int", "go.id",
)

FACTCHECK_DOMAINS = ("turnbackhoax.id", "cekfakta.com", "mafindo.or.id")

HOAX_TITLE_MARKERS = (
    "[salah]", "[hoaks]", "[hoax]", "[disinformasi]", "[misinformasi]",
    "[penipuan]", "[fitnah]", "[hasutan]", "[konten palsu]", "[keliru]",
    "hoaks:", "hoax:", "cek fakta", "fakta atau hoaks", "kabar bohong",
    "tidak benar", "disinformasi", "klarifikasi",
)


def check_domain_credibility(url: Optional[str]) -> Optional[dict]:
    if not url:
        return None
    target = url.strip()
    if not target.startswith(("http://", "https://")):
        target = "https://" + target
    parsed = urlparse(target)
    domain = parsed.netloc.lower()
    if domain.startswith("www."):
        domain = domain[4:]
    if not domain:
        return None

    if any(domain == d or domain.endswith("." + d) for d in FACTCHECK_DOMAINS):
        return {
            "domain": domain,
            "tier": "fact_checker",
            "note": "Domain portal pemeriksa fakta resmi.",
        }
    if any(domain == d or domain.endswith("." + d) for d in TRUSTED_NEWS_DOMAINS):
        return {
            "domain": domain,
            "tier": "trusted",
            "note": "Domain media arus utama / instansi resmi terverifikasi.",
        }
    return {
        "domain": domain,
        "tier": "unverified",
        "note": "Domain belum termasuk daftar media arus utama terverifikasi.",
    }


def _tokenize_simple(text: str) -> list:
    words = re.findall(r"[a-z]{3,}", text.lower())
    return [w for w in words if w not in INDONESIAN_STOPWORDS]


def build_search_query(raw_text: str, title: str = "") -> str:
    source = title.strip() if title and len(title.strip()) >= 15 else raw_text
    tokens = _tokenize_simple(source)
    seen = []
    for tok in tokens:
        if tok not in seen:
            seen.append(tok)
        if len(seen) >= 7:
            break
    return " ".join(seen)


def _overlap_score(query_tokens: set, target_text: str) -> float:
    if not query_tokens:
        return 0.0
    target_tokens = set(_tokenize_simple(target_text))
    if not target_tokens:
        return 0.0
    return len(query_tokens & target_tokens) / len(query_tokens)


def _has_hoax_marker(title: str) -> bool:
    lower = title.lower()
    return any(marker in lower for marker in HOAX_TITLE_MARKERS)


def _search_turnbackhoax(query: str, query_tokens: set) -> list:
    if not query:
        return []
    url = f"https://turnbackhoax.id/?s={quote_plus(query)}"
    results = []
    try:
        resp = requests.get(url, headers=REQUEST_HEADERS, timeout=6)
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "html.parser")
        for article in soup.select("article, .mh-loop-item, .post")[:6]:
            link_tag = article.find("a", href=True)
            heading = article.find(["h2", "h3", "h4"])
            title_text = heading.get_text(" ", strip=True) if heading else (
                link_tag.get_text(" ", strip=True) if link_tag else ""
            )
            href = link_tag["href"] if link_tag else ""
            if heading and heading.find("a", href=True):
                href = heading.find("a", href=True)["href"]
            if not title_text or not href:
                continue
            overlap = _overlap_score(query_tokens, title_text)
            if overlap >= 0.25:
                results.append({
                    "title": title_text,
                    "url": href,
                    "source": "TurnBackHoax.id",
                    "tier": "fact_checker",
                    "is_debunk": _has_hoax_marker(title_text) or "[salah]" in title_text.lower(),
                    "overlap": round(overlap, 2),
                })
    except requests.RequestException:
        return []
    return results


def _search_google_news(query: str, query_tokens: set) -> list:
    if not query:
        return []
    url = f"https://news.google.com/rss/search?q={quote_plus(query)}&hl=id&gl=ID&ceid=ID:id"
    results = []
    try:
        resp = requests.get(url, headers=REQUEST_HEADERS, timeout=6)
        if resp.status_code != 200:
            return []
        root = ET.fromstring(resp.content)
        for item in root.findall("./channel/item")[:10]:
            title_el = item.find("title")
            link_el = item.find("link")
            source_el = item.find("source")
            title_text = title_el.text.strip() if title_el is not None and title_el.text else ""
            href = link_el.text.strip() if link_el is not None and link_el.text else ""
            source_name = source_el.text.strip() if source_el is not None and source_el.text else "Google News"
            source_url = source_el.attrib.get("url", "") if source_el is not None else ""
            if not title_text or not href:
                continue
            overlap = _overlap_score(query_tokens, title_text)
            if overlap < 0.25:
                continue
            domain_check = check_domain_credibility(source_url)
            tier = domain_check["tier"] if domain_check else "unverified"
            results.append({
                "title": title_text,
                "url": href,
                "source": source_name,
                "tier": tier,
                "is_debunk": _has_hoax_marker(title_text),
                "overlap": round(overlap, 2),
            })
    except (requests.RequestException, ET.ParseError):
        return []
    return results


def verify_fact_online(raw_text: str, title: str = "", source_url: Optional[str] = None) -> dict:
    domain_info = check_domain_credibility(source_url)
    query = build_search_query(raw_text, title=title)
    query_tokens = set(_tokenize_simple(query))

    with ThreadPoolExecutor(max_workers=2) as executor:
        tbh_future = executor.submit(_search_turnbackhoax, query, query_tokens)
        gnews_future = executor.submit(_search_google_news, query, query_tokens)
        tbh_results = tbh_future.result()
        gnews_results = gnews_future.result()

    all_sources = sorted(
        tbh_results + gnews_results,
        key=lambda x: (x["tier"] == "fact_checker", x["overlap"]),
        reverse=True,
    )

    strong_debunks = [
        s for s in all_sources
        if s["is_debunk"] and s["overlap"] >= 0.35 and s["tier"] in ("fact_checker", "trusted")
    ]
    trusted_corroborations = [
        s for s in all_sources
        if not s["is_debunk"] and s["overlap"] >= 0.35 and s["tier"] == "trusted"
    ]

    if strong_debunks:
        return {
            "status": "TERVERIFIKASI_HOAKS",
            "verdict": "HOAKS",
            "strength": "strong",
            "summary": f"Ditemukan {len(strong_debunks)} artikel klarifikasi/cek fakta yang menandai klaim serupa sebagai hoaks atau tidak benar.",
            "query": query,
            "domain_credibility": domain_info,
            "sources": all_sources[:5],
        }

    if len(trusted_corroborations) >= 2:
        return {
            "status": "TERVERIFIKASI_FAKTA",
            "verdict": "FAKTA",
            "strength": "moderate",
            "summary": f"Klaim serupa diberitakan oleh {len(trusted_corroborations)} media arus utama terverifikasi tanpa indikasi disinformasi.",
            "query": query,
            "domain_credibility": domain_info,
            "sources": all_sources[:5],
        }

    if domain_info and domain_info["tier"] == "trusted" and not _has_hoax_marker(title):
        return {
            "status": "TERVERIFIKASI_FAKTA",
            "verdict": "FAKTA",
            "strength": "moderate",
            "summary": f"Artikel berasal langsung dari domain media/instansi terverifikasi ({domain_info['domain']}).",
            "query": query,
            "domain_credibility": domain_info,
            "sources": all_sources[:5],
        }

    return {
        "status": "TIDAK_DITEMUKAN_RUJUKAN",
        "verdict": None,
        "strength": "none",
        "summary": "Tidak ditemukan rujukan cek fakta atau koroborasi kuat di media arus utama; hasil mengandalkan analisis pola bahasa AI.",
        "query": query,
        "domain_credibility": domain_info,
        "sources": all_sources[:5],
    }
