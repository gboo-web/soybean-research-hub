#!/usr/bin/env python3
"""Soybean Research Hub data pipeline (5 domains, 14 sections).

- Zero third-party dependencies (Python stdlib only).
- Concurrent fetch from Europe PMC across all 14 soybean research sections.
- Incremental merge: preserves historical papers and cached AI Chinese summaries.
- Optional DeepSeek / OpenAI-compatible AI translation & summarization via DEEPSEEK_API_KEY.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
OUT_FILE = Path(__file__).parent / "data.js"

DOMAINS = [
    {"id": "dev", "name": "生长发育与农艺性状"},
    {"id": "stress_group", "name": "逆境胁迫与植保"},
    {"id": "nutrition_group", "name": "养分与固氮"},
    {"id": "quality_group", "name": "产量、品质与加工"},
    {"id": "breeding_group", "name": "基因组、育种与栽培"},
]

TOPICS = [
    # 1. 生长发育与农艺性状
    {
        "id": "flowering",
        "domain": "dev",
        "name": "开花与光周期",
        "en": "Flowering & Photoperiod",
        "desc": "开花时间、生育期（E1–E4、J、FT2a/5a）、光温反应与纬度适应性",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(flowering OR photoperiod OR maturity OR "FT2a" OR "FT5a" OR circadian OR "long-juvenile")',
        "keywords": [
            r"\bflower", r"\bphotoperiod", r"\bmaturity\b", r"\bcircadian\b",
            r"\bFT2a\b", r"\bFT5a\b", r"\bGmFT", r"\bE1\b", r"\bE2\b", r"\bE3\b",
            r"\bE4\b", r"\blong[- ]juvenile\b", r"\blatitude\b", r"\bvernalization\b",
        ],
    },
    {
        "id": "architecture",
        "domain": "dev",
        "name": "株型与光合",
        "en": "Plant Architecture & Photosynthesis",
        "desc": "株高、分枝、节数、叶型、光合效率、耐密植与抗倒伏",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:("plant height" OR branching OR canopy OR photosynthesis OR lodging OR "leaf shape" OR "stem growth" OR "plant architecture")',
        "keywords": [
            r"\bplant height\b", r"\bbranch", r"\bcanopy\b", r"\bphotosynth",
            r"\blodging\b", r"\bleaf shape\b", r"\bpetiole\b", r"\bnode number\b",
            r"\bplant architecture\b", r"\bchlorophyll\b", r"\bstomata", r"\bdeterminate\b",
        ],
    },
    {
        "id": "root",
        "domain": "dev",
        "name": "根系与根际",
        "en": "Root & Rhizosphere",
        "desc": "根系构型（RSA）、侧根/根毛发育、根际微生物组与菌根互作",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:("root system" OR "root architecture" OR "lateral root" OR "root hair" OR rhizosphere OR mycorrhiza OR "root development")',
        "keywords": [
            r"\broot\b", r"\broots\b", r"\brhizosphere\b", r"\blateral root",
            r"\broot hair", r"\broot architecture\b", r"\broot system\b", r"\bmycorrhiz",
            r"\broot microbiome\b",
        ],
    },
    {
        "id": "seed_dev",
        "domain": "dev",
        "name": "种子发育与萌发",
        "en": "Seed Development & Germination",
        "desc": "籽粒灌浆、休眠萌发、抗炸荚（pod shattering）与成熟衰老",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(germination OR "seed development" OR "pod shattering" OR "seed filling" OR "seed dormancy" OR "seed vigor" OR senescence)',
        "keywords": [
            r"\bgerminat", r"\bseed development\b", r"\bpod shatter", r"\bseed filling\b",
            r"\bdormancy\b", r"\bseed vigor\b", r"\bsenescen", r"\bembryo", r"\bseed coat\b",
            r"\bseed longevity\b",
        ],
    },
    # 2. 逆境胁迫与植保
    {
        "id": "abiotic_stress",
        "domain": "stress_group",
        "name": "非生物胁迫",
        "en": "Abiotic Stress",
        "desc": "干旱、盐碱、高低温、涝渍、遮荫/避荫反应、重金属与铝毒",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(drought OR salinity OR "salt stress" OR "cold stress" OR "heat stress" OR flooding OR waterlogging OR shade OR cadmium OR aluminum)',
        "keywords": [
            r"\bdrought\b", r"\bsalt\b", r"\bsalinity\b", r"\babiotic\b", r"\bcold\b",
            r"\bchilling\b", r"\bheat\b", r"\bflood", r"\bwaterlog", r"\bshade\b",
            r"\boxidative\b", r"\bcadmium\b", r"\baluminum\b", r"\balkali", r"\bheavy metal",
            r"\bosmotic\b", r"\bsubmergence\b",
        ],
    },
    {
        "id": "biotic_stress",
        "domain": "stress_group",
        "name": "病虫草害与抗性",
        "en": "Biotic Stress & Pest Resistance",
        "desc": "疫霉根腐病、胞囊线虫（SCN）、锈病、花叶病毒（SMV）、害虫与杂草抗性",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(phytophthora OR "cyst nematode" OR "soybean rust" OR "mosaic virus" OR aphid OR pest OR pathogen OR fungal OR herbicide OR weed)',
        "keywords": [
            r"\bpathogen\b", r"\bfungal\b", r"\bphytophthora\b", r"\bnematode\b",
            r"\baphid\b", r"\bpest", r"\brust\b", r"\bmosaic virus\b", r"\bSMV\b",
            r"\bSCN\b", r"\bsclerotinia\b", r"\bfusarium\b", r"\bherbicide\b",
            r"\bweed\b", r"\binsect\b", r"\bbioti", r"\bimmune\b", r"\bdefense\b",
        ],
    },
    # 3. 养分与固氮
    {
        "id": "nitrogen",
        "domain": "nutrition_group",
        "name": "共生固氮与根瘤",
        "en": "Symbiotic Nitrogen Fixation",
        "desc": "根瘤发育、根瘤菌互作、结瘤自调控（AON）与生物固氮效率",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(nodulation OR nodule OR "nitrogen fixation" OR rhizobium OR bradyrhizobium OR symbiosis)',
        "keywords": [
            r"\bnodul", r"\bnitrogen fix", r"\brhizobi", r"\bbradyrhizobi",
            r"\bsymbiosis\b", r"\bsymbiotic\b", r"\bGmNIN\b", r"\bGmNARK\b",
            r"\bleghemoglobin\b", r"\bautoregulation\b",
        ],
    },
    {
        "id": "mineral",
        "domain": "nutrition_group",
        "name": "矿质营养高效",
        "en": "Mineral Nutrition & Efficiency",
        "desc": "氮、磷、钾、铁（缺铁黄化 IDC）及微量元素吸收转运与高效利用",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(phosphorus OR phosphate OR "iron deficiency" OR "iron chlorosis" OR potassium OR "nitrogen uptake" OR "nutrient use efficiency" OR micronutrient)',
        "keywords": [
            r"\bphosphorus\b", r"\bphosphate\b", r"\biron deficien", r"\bchlorosis\b",
            r"\bpotassium\b", r"\bnutrient\b", r"\bnitrate\b", r"\bammonium\b",
            r"\bmineral\b", r"\bzinc\b", r"\bmagnesium\b", r"\bcalcium\b", r"\btransporter\b",
        ],
    },
    # 4. 产量、品质与加工
    {
        "id": "yield",
        "domain": "quality_group",
        "name": "产量构成",
        "en": "Yield & Yield Components",
        "desc": "百粒重、单株荚数、单荚粒数、生物量与收获指数",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:("seed weight" OR "seed size" OR "grain yield" OR "seed yield" OR "pod number" OR "yield component" OR "harvest index")',
        "keywords": [
            r"\byield\b", r"\bseed weight\b", r"\bseed size\b", r"\bpod number\b",
            r"\bseeds per pod\b", r"\bharvest index\b", r"\bbiomass\b", r"\b100-seed\b",
        ],
    },
    {
        "id": "seed_quality",
        "domain": "quality_group",
        "name": "籽粒品质与代谢",
        "en": "Seed Quality & Metabolites",
        "desc": "蛋白/油脂含量、脂肪酸（高油酸）、异黄酮、皂苷与抗营养因子",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:("oil content" OR "protein content" OR isoflavone OR "fatty acid" OR oleic OR saponin OR "trypsin inhibitor" OR "storage protein")',
        "keywords": [
            r"\boil content\b", r"\bprotein content\b", r"\bisoflavone", r"\bfatty acid",
            r"\boleic\b", r"\blinolenic\b", r"\blipid\b", r"\bstorage protein\b",
            r"\bsaponin", r"\btrypsin inhibitor\b", r"\btocopherol\b", r"\braffinose\b",
            r"\bmetabolome\b", r"\bflavonoid\b",
        ],
    },
    {
        "id": "food_feed",
        "domain": "quality_group",
        "name": "食品、饲料与营养健康",
        "en": "Food, Feed & Nutrition",
        "desc": "大豆蛋白加工、豆制品、功能营养保健及畜禽/水产饲料利用",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:("soy protein" OR tofu OR fermentation OR "soybean meal" OR digestibility OR "human health" OR "functional food" OR aquaculture OR feed)',
        "keywords": [
            r"\bsoy protein\b", r"\btofu\b", r"\bferment", r"\bsoybean meal\b",
            r"\bfeed\b", r"\baquaculture\b", r"\bdigestibil", r"\bnutrition",
            r"\bfunctional food\b", r"\bpeptide", r"\bemulsion\b", r"\bsoy milk\b",
        ],
    },
    # 5. 基因组、育种与栽培
    {
        "id": "genomics",
        "domain": "breeding_group",
        "name": "基因组与多组学",
        "en": "Genomics, Multi-omics & Germplasm",
        "desc": "参考基因组、泛基因组、转录/蛋白/表观组、野生大豆驯化与种质资源",
        "query": 'TITLE:(soybean OR "Glycine max" OR "Glycine soja") AND TITLE_ABS:("pan-genome" OR "genome sequence" OR domestication OR "Glycine soja" OR transcriptome OR epigenetic OR multi-omics OR germplasm)',
        "keywords": [
            r"\bpan-?genome\b", r"\bgenome\b", r"\bdomestication\b", r"\bGlycine soja\b",
            r"\bwild soybean\b", r"\btranscriptome\b", r"\bproteome\b", r"\bepigenet",
            r"\bmethylation\b", r"\bmulti-?omics\b", r"\bgermplasm\b", r"\bsingle-cell\b",
        ],
    },
    {
        "id": "breeding",
        "domain": "breeding_group",
        "name": "分子育种与生物技术",
        "en": "Molecular Breeding & Biotechnology",
        "desc": "GWAS/QTL 定位、分子标记选择、基因组选择、CRISPR 基因编辑与遗传转化",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(CRISPR OR "gene editing" OR GWAS OR "genome-wide association" OR QTL OR "genomic selection" OR transformation OR "marker-assisted")',
        "keywords": [
            r"\bCRISPR\b", r"\bCas9\b", r"\bgene editing\b", r"\bGWAS\b", r"\bQTL\b",
            r"\bbreeding\b", r"\bgenomic selection\b", r"\bmarker-assisted\b",
            r"\btransformation\b", r"\btransgenic\b", r"\bheterosis\b", r"\bSNP\b",
        ],
    },
    {
        "id": "agronomy",
        "domain": "breeding_group",
        "name": "栽培农艺与智慧农业",
        "en": "Agronomy & Smart Agriculture",
        "desc": "间作套种（玉米大豆带状复合种植）、密植水肥、表型组/遥感与 AI 预测",
        "query": 'TITLE:(soybean OR "Glycine max") AND TITLE_ABS:(intercropping OR tillage OR irrigation OR "planting density" OR "remote sensing" OR UAV OR phenotyping OR "machine learning" OR "crop rotation")',
        "keywords": [
            r"\bintercrop", r"\btillage\b", r"\birrigation\b", r"\bplanting density\b",
            r"\bremote sensing\b", r"\bUAV\b", r"\bdrone\b", r"\bphenotyp",
            r"\bmachine learning\b", r"\bdeep learning\b", r"\bcrop rotation\b",
            r"\bagronom", r"\bsoil\b", r"\bfertiliz",
        ],
    },
]

GENE_PATTERNS = [
    re.compile(r"\bGm[A-Z][A-Za-z0-9]{1,10}\b"),
    re.compile(r"\bGlyma\.\d{2}[Gg]\d{4,6}\b"),
    re.compile(r"\b(?:FT2a|FT5a|E1|E2|E3|E4|J|GmFT2a|GmFT5a|GmNIN|GmNARK|GmDREB|GmNAC|GmMYB|GmWRKY|GmSWEET|GmPHR)\b"),
]

TOPIC_DIGEST = {
    "flowering": "解析大豆开花与光周期调控通路，服务品种跨纬度适应性与生育期育种。",
    "architecture": "研究大豆株型构型、光合效率或抗倒伏性状，支撑密植高产育种。",
    "root": "探讨大豆根系发育、构型优化或根际微生物互作机制，提升水肥吸收能力。",
    "seed_dev": "聚焦大豆种子发育、灌浆、萌发活力或抗炸荚机制，改善成苗与收获性状。",
    "abiotic_stress": "解析大豆应对干旱、盐碱、高低温、涝渍或重金属等非生物逆境的抗性机制。",
    "biotic_stress": "研究大豆病害、线虫、害虫或草害抗性及免疫机制，助力抗病虫绿色防控。",
    "nitrogen": "探讨大豆结瘤发育与共生固氮调控机制，提升生物固氮效率并减少氮肥依赖。",
    "mineral": "围绕大豆氮、磷、钾、铁等矿质养分吸收转运与高效利用机制展开研究。",
    "yield": "聚焦百粒重、单株荚数等产量构成因子，为大豆高产协同改良提供依据。",
    "seed_quality": "解析大豆蛋白、油脂、脂肪酸及异黄酮等籽粒品质性状与次生代谢调控。",
    "food_feed": "研究大豆蛋白加工特性、食品营养健康或饲用消化率，拓展下游应用价值。",
    "genomics": "基于基因组、泛基因组、多组学或野生大豆资源解析遗传演化与功能基因。",
    "breeding": "应用 GWAS/QTL、基因组选择或 CRISPR 基因编辑推进大豆分子设计育种。",
    "agronomy": "面向田间栽培管理、间作套种、水肥调控或遥感/AI 智慧表型与产量预测。",
}


def http_get_json(url: str, timeout: int = 25) -> dict:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "SoybeanResearchHub/2.0 (Academic Aggregator)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def strip_html(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def classify_topics(title: str, abstract: str, hint_topic: str | None = None) -> list[str]:
    blob = f"{title} {abstract}"
    scored: list[tuple[int, str]] = []
    for t in TOPICS:
        score = sum(1 for pat in t["keywords"] if re.search(pat, blob, re.I))
        if score > 0:
            scored.append((score, t["id"]))
    scored.sort(reverse=True)
    tags = [tid for _, tid in scored[:3]]
    if hint_topic and hint_topic not in tags:
        tags.insert(0, hint_topic)
    return tags[:3] if tags else ["genomics"]


def extract_genes(title: str, abstract: str) -> list[str]:
    blob = f"{title} {abstract}"
    found: list[str] = []
    seen: set[str] = set()
    flowering_ctx = bool(re.search(r"flower|photoperiod|maturity|locus|allele|gene", blob, re.I))
    for pat in GENE_PATTERNS:
        for m in pat.findall(blob):
            token = m.strip("-.,;:()")
            if len(token) < 2 or token in {"Gm", "GmbH"}:
                continue
            if token in {"E1", "E2", "E3", "E4", "J"} and not flowering_ctx:
                continue
            if token not in seen:
                seen.add(token)
                found.append(token)
            if len(found) >= 6:
                return found
    return found


def make_cn_digest(abstract: str, topics: list[str], genes: list[str]) -> str:
    primary = topics[0] if topics else "genomics"
    parts = [TOPIC_DIGEST.get(primary, TOPIC_DIGEST["genomics"])]
    if genes:
        parts.append(f"涉及关键基因/位点：{', '.join(genes[:4])}。")
    if abstract:
        first_sent = re.split(r"(?<=[.!?])\s+", abstract)[0]
        if len(first_sent) > 200:
            first_sent = first_sent[:197].rstrip() + "..."
        if first_sent:
            parts.append(f"英文首句：{first_sent}")
    return " ".join(parts)


def query_epmc(query: str, sort: str, page_size: int) -> list[dict]:
    params = urllib.parse.urlencode(
        {
            "query": query,
            "resultType": "core",
            "pageSize": str(page_size),
            "sort": sort,
            "format": "json",
        }
    )
    data = http_get_json(f"{BASE_URL}?{params}")
    return data.get("resultList", {}).get("result", [])


def normalize_record(raw: dict, category: str, hint_topic: str | None = None) -> dict | None:
    title = strip_html(raw.get("title", "")).rstrip(".")
    if not title:
        return None
    pub_date = raw.get("firstPublicationDate") or f"{raw.get('pubYear', '')}-01-01"
    today_str = datetime.now().strftime("%Y-%m-%d")
    if pub_date > today_str:
        pub_date = today_str

    abstract = strip_html(raw.get("abstractText", ""))
    doi = (raw.get("doi") or "").strip()
    pmid = (raw.get("pmid") or "").strip()
    paper_id = doi or (f"PMID:{pmid}" if pmid else "") or raw.get("id") or title[:48]
    url = (
        f"https://doi.org/{doi}"
        if doi
        else (
            f"https://europepmc.org/article/MED/{pmid}"
            if pmid
            else f"https://europepmc.org/search?query={urllib.parse.quote(title)}"
        )
    )
    topics = classify_topics(title, abstract, hint_topic)
    genes = extract_genes(title, abstract)

    journal = (
        raw.get("journalTitle")
        or raw.get("bookOrReportDetails", {}).get("publisher")
        or ("bioRxiv / 预印本" if raw.get("source") == "PPR" else "学术期刊")
    )
    authors = raw.get("authorString") or "未知作者"
    if len(authors) > 120:
        authors = authors[:117].rsplit(",", 1)[0] + " et al."

    return {
        "id": paper_id,
        "title": title,
        "cnTitle": "",
        "authors": authors,
        "journal": journal,
        "pubDate": pub_date,
        "year": int(pub_date[:4]) if pub_date[:4].isdigit() else 0,
        "citations": int(raw.get("citedByCount") or 0),
        "isOpenAccess": raw.get("isOpenAccess") == "Y",
        "isPreprint": raw.get("source") == "PPR",
        "doi": doi,
        "pmid": pmid,
        "url": url,
        "topics": topics,
        "genes": genes,
        "category": category,
        "abstract": abstract[:1400] if abstract else "暂无公开摘要，可点击原文链接查看详情。",
        "cnSummary": make_cn_digest(abstract, topics, genes),
        "summarySource": "rule",
    }


def load_existing() -> dict[str, dict]:
    if not OUT_FILE.exists():
        return {}
    try:
        txt = OUT_FILE.read_text(encoding="utf-8")
        _, json_part = txt.split("window.SOYBEAN_DATA = ", 1)
        data = json.loads(json_part.rstrip(";\r\n "))
        valid_ids = {t["id"] for t in TOPICS}
        out: dict[str, dict] = {}
        for p in data.get("papers", []):
            # Re-classify legacy 6-topic records into 14-topic taxonomy while keeping AI summaries
            if not any(t in valid_ids for t in p.get("topics", [])):
                p["topics"] = classify_topics(p.get("title", ""), p.get("abstract", ""))
                p["genes"] = extract_genes(p.get("title", ""), p.get("abstract", ""))
                if p.get("summarySource") != "ai":
                    p["cnSummary"] = make_cn_digest(p.get("abstract", ""), p["topics"], p["genes"])
            out[p["id"]] = p
        return out
    except Exception:
        return {}


def optional_ai_summarize(papers: list[dict], max_items: int = 30) -> int:
    """Upgrade papers without AI summaries using DeepSeek / OpenAI-compatible API."""
    api_key = os.getenv("DEEPSEEK_API_KEY") or os.getenv("LLM_API_KEY")
    if not api_key:
        return 0
    base_url = os.getenv("LLM_BASE_URL", "https://api.deepseek.com/v1/chat/completions")
    model = os.getenv("LLM_MODEL", "deepseek-chat")

    targets = [p for p in papers if p.get("summarySource") != "ai"][:max_items]
    done = 0
    for p in targets:
        prompt = (
            "你是大豆生物学科研编辑。根据英文标题与摘要，返回严格JSON（不要Markdown代码块）：\n"
            '{"cnTitle":"简洁准确的中文标题","cnSummary":"90字以内中文要点：研究对象/基因 + 核心发现 + 应用意义"}\n'
            f"标题：{p['title']}\n摘要：{p['abstract'][:900]}"
        )
        body = json.dumps(
            {
                "model": model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
                "max_tokens": 240,
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            base_url,
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                out = json.loads(resp.read().decode("utf-8"))
                raw_text = out["choices"][0]["message"]["content"].strip()
                raw_text = re.sub(r"^```(?:json)?|```$", "", raw_text, flags=re.M).strip()
                parsed = json.loads(raw_text)
                if parsed.get("cnSummary"):
                    p["cnTitle"] = parsed.get("cnTitle", "").strip()
                    p["cnSummary"] = parsed["cnSummary"].strip()
                    p["summarySource"] = "ai"
                    done += 1
        except Exception as exc:
            print(f"[warn] AI summary skipped for {p['id']}: {exc}", file=sys.stderr)
            break
    return done


def build_dataset(per_topic: int = 6, global_latest: int = 30, ai_limit: int = 30, merge: bool = True) -> dict:
    today_str = datetime.now().strftime("%Y-%m-%d")
    today_year = datetime.now().year
    papers_by_id: dict[str, dict] = load_existing() if merge else {}

    tasks: list[tuple[str, str, int, str, str | None]] = [
        (
            f'TITLE:(soybean OR "Glycine max") AND FIRST_PDATE:[{today_year - 1}-01-01 TO {today_str}]',
            "FIRST_PDATE_D desc",
            global_latest,
            "latest",
            None,
        )
    ]
    for t in TOPICS:
        tasks.append(
            (
                f'{t["query"]} AND FIRST_PDATE:[{today_year - 2}-01-01 TO {today_str}]',
                "FIRST_PDATE_D desc",
                per_topic,
                "latest",
                t["id"],
            )
        )
        tasks.append((t["query"], "CITED desc", per_topic, "classic", t["id"]))

    def run_task(item: tuple[str, str, int, str, str | None]) -> list[dict]:
        q, sort, size, cat, hint = item
        try:
            rows = query_epmc(q, sort, size)
        except Exception as exc:
            print(f"[warn] query failed ({hint or 'global'} {cat}): {exc}", file=sys.stderr)
            return []
        recs = []
        for r in rows:
            rec = normalize_record(r, cat, hint_topic=hint)
            if rec:
                recs.append(rec)
        return recs

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for recs in pool.map(run_task, tasks):
            for rec in recs:
                pid = rec["id"]
                if pid in papers_by_id:
                    existing = papers_by_id[pid]
                    existing["citations"] = max(existing.get("citations", 0), rec["citations"])
                    merged_topics = list(dict.fromkeys(existing.get("topics", []) + rec["topics"]))[:3]
                    existing["topics"] = merged_topics
                    if rec["category"] == "classic" and rec["citations"] >= 50:
                        existing["category"] = "classic"
                else:
                    papers_by_id[pid] = rec

    papers = sorted(papers_by_id.values(), key=lambda x: (x["pubDate"], x["citations"]), reverse=True)
    ai_done = optional_ai_summarize(papers, max_items=ai_limit)
    if ai_done:
        print(f"AI summarized {ai_done} papers via LLM API")

    return {
        "updatedAt": datetime.now(timezone.utc).astimezone().strftime("%Y-%m-%d %H:%M"),
        "source": "Europe PMC (PubMed + bioRxiv + 全球植物与农学期刊)",
        "domains": DOMAINS,
        "topics": [{k: v for k, v in t.items() if k in {"id", "domain", "name", "en", "desc"}} for t in TOPICS],
        "papers": papers,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch soybean literature across all 14 sections.")
    parser.add_argument("--per-topic", type=int, default=6, help="Papers per topic per sort (latest & classic)")
    parser.add_argument("--global-latest", type=int, default=30, help="Global latest soybean papers")
    parser.add_argument("--ai-limit", type=int, default=30, help="Max new papers to AI-summarize per run")
    parser.add_argument("--fresh", action="store_true", help="Rebuild data.js from scratch without merging old records")
    args = parser.parse_args()

    dataset = build_dataset(
        per_topic=args.per_topic,
        global_latest=args.global_latest,
        ai_limit=args.ai_limit,
        merge=not args.fresh,
    )
    js_content = (
        "// Auto-generated by fetch_papers.py — real soybean literature across 5 domains / 14 sections\n"
        f"window.SOYBEAN_DATA = {json.dumps(dataset, ensure_ascii=False, indent=2)};\n"
    )
    OUT_FILE.write_text(js_content, encoding="utf-8")
    print(f"Wrote {len(dataset['papers'])} papers to {OUT_FILE}")
    for t in dataset["topics"]:
        cnt = sum(1 for p in dataset["papers"] if t["id"] in p["topics"])
        print(f"  - [{t['domain']}] {t['name']} ({t['id']}): {cnt}")


if __name__ == "__main__":
    main()
