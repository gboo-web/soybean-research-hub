(() => {
  const DATA = window.SOYBEAN_DATA || { updatedAt: "-", domains: [], topics: [], papers: [] };
  const CLOUD = window.SOYBEAN_CLOUD || {};
  const CLOUD_API = (CLOUD.apiBase || "").replace(/\/+$/, "");
  const HAS_CLOUD = Boolean(CLOUD_API);
  const STORAGE_KEY = "soybean_hub_saved_ids_v1";
  const PAGE_SIZE = 20;

  const TOPIC_QUERIES = {
    flowering: 'TITLE_ABS:(flowering OR photoperiod OR maturity OR "FT2a" OR "FT5a" OR circadian OR "long-juvenile")',
    architecture: 'TITLE_ABS:("plant height" OR branching OR canopy OR photosynthesis OR lodging OR "leaf shape" OR "plant architecture")',
    root: 'TITLE_ABS:("root system" OR "root architecture" OR "lateral root" OR "root hair" OR rhizosphere OR mycorrhiza OR "root development")',
    seed_dev: 'TITLE_ABS:(germination OR "seed development" OR "pod shattering" OR "seed filling" OR "seed dormancy" OR "seed vigor" OR senescence)',
    abiotic_stress: 'TITLE_ABS:(drought OR salinity OR "salt stress" OR "cold stress" OR "heat stress" OR flooding OR waterlogging OR shade OR cadmium OR aluminum)',
    biotic_stress: 'TITLE_ABS:(phytophthora OR "cyst nematode" OR "soybean rust" OR "mosaic virus" OR aphid OR pest OR pathogen OR fungal OR herbicide OR weed)',
    nitrogen: 'TITLE_ABS:(nodulation OR nodule OR "nitrogen fixation" OR rhizobium OR bradyrhizobium OR symbiosis)',
    mineral: 'TITLE_ABS:(phosphorus OR phosphate OR "iron deficiency" OR "iron chlorosis" OR potassium OR "nitrogen uptake" OR "nutrient use efficiency")',
    yield: 'TITLE_ABS:("seed weight" OR "seed size" OR "grain yield" OR "seed yield" OR "pod number" OR "yield component" OR "harvest index")',
    seed_quality: 'TITLE_ABS:("oil content" OR "protein content" OR isoflavone OR "fatty acid" OR oleic OR saponin OR "trypsin inhibitor" OR "storage protein")',
    food_feed: 'TITLE_ABS:("soy protein" OR tofu OR fermentation OR "soybean meal" OR digestibility OR "human health" OR "functional food" OR aquaculture OR feed)',
    genomics: 'TITLE_ABS:("pan-genome" OR "genome sequence" OR domestication OR "Glycine soja" OR transcriptome OR epigenetic OR multi-omics OR germplasm)',
    breeding: 'TITLE_ABS:(CRISPR OR "gene editing" OR GWAS OR "genome-wide association" OR QTL OR "genomic selection" OR transformation OR "marker-assisted")',
    agronomy: 'TITLE_ABS:(intercropping OR tillage OR irrigation OR "planting density" OR "remote sensing" OR UAV OR phenotyping OR "machine learning" OR "crop rotation")',
  };

  const TOPIC_RULES = {
    flowering: [
      /\bflower/i, /\bphotoperiod/i, /\bmaturity\b/i, /\bcircadian\b/i,
      /\bFT2a\b/, /\bFT5a\b/, /\bGmFT/, /\bE1\b/, /\bE2\b/, /\bE3\b/, /\bE4\b/,
      /\blong[- ]juvenile\b/i, /\blatitude\b/i,
    ],
    architecture: [
      /\bplant height\b/i, /\bbranch/i, /\bcanopy\b/i, /\bphotosynth/i,
      /\blodging\b/i, /\bleaf shape\b/i, /\bpetiole\b/i, /\bnode number\b/i,
      /\bplant architecture\b/i, /\bchlorophyll\b/i, /\bstomata/i,
    ],
    root: [
      /\broot\b/i, /\broots\b/i, /\brhizosphere\b/i, /\blateral root/i,
      /\broot hair/i, /\broot architecture\b/i, /\broot system\b/i, /\bmycorrhiz/i,
    ],
    seed_dev: [
      /\bgerminat/i, /\bseed development\b/i, /\bpod shatter/i, /\bseed filling\b/i,
      /\bdormancy\b/i, /\bseed vigor\b/i, /\bsenescen/i, /\bseed coat\b/i,
    ],
    abiotic_stress: [
      /\bdrought\b/i, /\bsalt\b/i, /\bsalinity\b/i, /\babiotic\b/i, /\bcold\b/i,
      /\bchilling\b/i, /\bheat\b/i, /\bflood/i, /\bwaterlog/i, /\bshade\b/i,
      /\boxidative\b/i, /\bcadmium\b/i, /\baluminum\b/i, /\balkali/i, /\bheavy metal/i,
    ],
    biotic_stress: [
      /\bpathogen\b/i, /\bfungal\b/i, /\bphytophthora\b/i, /\bnematode\b/i,
      /\baphid\b/i, /\bpest/i, /\brust\b/i, /\bmosaic virus\b/i, /\bSMV\b/,
      /\bSCN\b/, /\bsclerotinia\b/i, /\bfusarium\b/i, /\bherbicide\b/i, /\bweed\b/i, /\bdefense\b/i,
    ],
    nitrogen: [
      /\bnodul/i, /\bnitrogen fix/i, /\brhizobi/i, /\bbradyrhizobi/i,
      /\bsymbiosis\b/i, /\bsymbiotic\b/i, /\bGmNIN\b/, /\bGmNARK\b/, /\bleghemoglobin\b/i,
    ],
    mineral: [
      /\bphosphorus\b/i, /\bphosphate\b/i, /\biron deficien/i, /\bchlorosis\b/i,
      /\bpotassium\b/i, /\bnutrient\b/i, /\bnitrate\b/i, /\bammonium\b/i, /\bmineral\b/i,
    ],
    yield: [
      /\byield\b/i, /\bseed weight\b/i, /\bseed size\b/i, /\bpod number\b/i,
      /\bseeds per pod\b/i, /\bharvest index\b/i, /\bbiomass\b/i, /\b100-seed\b/i,
    ],
    seed_quality: [
      /\boil content\b/i, /\bprotein content\b/i, /\bisoflavone/i, /\bfatty acid/i,
      /\boleic\b/i, /\blipid\b/i, /\bstorage protein\b/i, /\bsaponin/i,
      /\btrypsin inhibitor\b/i, /\bflavonoid\b/i,
    ],
    food_feed: [
      /\bsoy protein\b/i, /\btofu\b/i, /\bferment/i, /\bsoybean meal\b/i,
      /\bfeed\b/i, /\baquaculture\b/i, /\bdigestibil/i, /\bnutrition/i, /\bpeptide/i,
    ],
    genomics: [
      /\bpan-?genome\b/i, /\bgenome\b/i, /\bdomestication\b/i, /\bGlycine soja\b/i,
      /\bwild soybean\b/i, /\btranscriptome\b/i, /\bproteome\b/i, /\bepigenet/i, /\bgermplasm\b/i,
    ],
    breeding: [
      /\bCRISPR\b/i, /\bCas9\b/i, /\bgene editing\b/i, /\bGWAS\b/i, /\bQTL\b/i,
      /\bbreeding\b/i, /\bgenomic selection\b/i, /\bmarker-assisted\b/i, /\btransformation\b/i,
    ],
    agronomy: [
      /\bintercrop/i, /\btillage\b/i, /\birrigation\b/i, /\bplanting density\b/i,
      /\bremote sensing\b/i, /\bUAV\b/i, /\bphenotyp/i, /\bmachine learning\b/i,
      /\bcrop rotation\b/i, /\bagronom/i,
    ],
  };

  const TOPIC_DIGEST = {
    flowering: "解析大豆开花与光周期调控通路，服务品种跨纬度适应性与生育期育种。",
    architecture: "研究大豆株型构型、光合效率或抗倒伏性状，支撑密植高产育种。",
    root: "探讨大豆根系发育、构型优化或根际微生物互作机制，提升水肥吸收能力。",
    seed_dev: "聚焦大豆种子发育、灌浆、萌发活力或抗炸荚机制，改善成苗与收获性状。",
    abiotic_stress: "解析大豆应对干旱、盐碱、高低温、涝渍或重金属等非生物逆境的抗性机制。",
    biotic_stress: "研究大豆病害、线虫、害虫或草害抗性及免疫机制，助力抗病虫绿色防控。",
    nitrogen: "探讨大豆结瘤发育与共生固氮调控机制，提升生物固氮效率并减少氮肥依赖。",
    mineral: "围绕大豆氮、磷、钾、铁等矿质养分吸收转运与高效利用机制展开研究。",
    yield: "聚焦百粒重、单株荚数等产量构成因子，为大豆高产协同改良提供依据。",
    seed_quality: "解析大豆蛋白、油脂、脂肪酸及异黄酮等籽粒品质性状与次生代谢调控。",
    food_feed: "研究大豆蛋白加工特性、食品营养健康或饲用消化率，拓展下游应用价值。",
    genomics: "基于基因组、泛基因组、多组学或野生大豆资源解析遗传演化与功能基因。",
    breeding: "应用 GWAS/QTL、基因组选择或 CRISPR 基因编辑推进大豆分子设计育种。",
    agronomy: "面向田间栽培管理、间作套种、水肥调控或遥感/AI 智慧表型与产量预测。",
  };

  function loadSaved() {
    try {
      return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
    } catch {
      return new Set();
    }
  }

  function persistSaved(set) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    } catch {
      // Ignore storage quota errors
    }
  }

  const state = {
    mode: HAS_CLOUD ? "cloud" : "curated", // "cloud" | "curated" | "global"
    papers: DATA.papers.slice(),
    paperMap: new Map(DATA.papers.map((p) => [p.id, p])),
    domains: DATA.domains || [],
    topics: DATA.topics || [],
    domainMap: Object.fromEntries((DATA.domains || []).map((d) => [d.id, d])),
    topicMap: Object.fromEntries((DATA.topics || []).map((t) => [t.id, t])),
    scopeType: "all", // "all" | "today" | "domain" | "topic"
    scopeId: "all",
    activeView: "all",
    jcrFilter: "all",
    casFilter: "all",
    yearFilter: "all",
    search: "",
    sortBy: "date",
    visibleCount: PAGE_SIZE,
    updatedAt: DATA.updatedAt,
    savedIds: loadSaved(),
    // Supabase 45,000+ cloud DB state
    cloudStats: null,
    cloudPapers: [],
    cloudTotal: 0,
    cloudOffset: 0,
    cloudHasMore: false,
    cloudLoading: false,
    // Global 45,152+ live Europe PMC search state
    globalPapers: [],
    globalTotal: 45152,
    globalCursor: "*",
    globalHasMore: false,
    globalLoading: false,
    globalLoadedOnce: false,
  };

  const els = {
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    sidebar: document.getElementById("sidebar"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    sidebarNav: document.getElementById("sidebarNav"),
    modeTabs: document.getElementById("modeTabs"),
    curatedCountBadge: document.getElementById("curatedCountBadge"),
    globalCountBadge: document.getElementById("globalCountBadge"),
    modeHint: document.getElementById("modeHint"),
    lastUpdatedPill: document.getElementById("lastUpdatedPill"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    liveCheckBtn: document.getElementById("liveCheckBtn"),
    liveCheckText: document.getElementById("liveCheckText"),
    liveBanner: document.getElementById("liveBanner"),
    breadcrumb: document.getElementById("breadcrumb"),
    summaryTitle: document.getElementById("summaryTitle"),
    summaryDesc: document.getElementById("summaryDesc"),
    kpiRow: document.getElementById("kpiRow"),
    topGenes: document.getElementById("topGenes"),
    topJournals: document.getElementById("topJournals"),
    trendBars: document.getElementById("trendBars"),
    viewSwitch: document.getElementById("viewSwitch"),
    savedCount: document.getElementById("savedCount"),
    searchInput: document.getElementById("searchInput"),
    globalSearchBtn: document.getElementById("globalSearchBtn"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    jcrSelect: document.getElementById("jcrSelect"),
    casSelect: document.getElementById("casSelect"),
    yearSelect: document.getElementById("yearSelect"),
    sortSelect: document.getElementById("sortSelect"),
    resultCount: document.getElementById("resultCount"),
    paperList: document.getElementById("paperList"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripHtml(text) {
    const raw = String(text || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"');
    return raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function extractJournal(raw) {
    const j = raw && raw.journalInfo && raw.journalInfo.journal ? raw.journalInfo.journal : {};
    const book = (raw && raw.bookOrReportDetails) || {};
    const cands = [
      j.title,
      j.medlineAbbreviation,
      j.isoabbreviation,
      raw && raw.journalTitle,
      book.seriesName,
      book.publisher,
    ];
    for (const c of cands) {
      if (c && String(c).trim()) return stripHtml(c);
    }
    if (raw && raw.source === "PPR") return "bioRxiv / 预印本";
    if (raw && raw.source === "PAT") return "专利文献";
    return "未标注期刊";
  }

  function classifyTopics(title, abstract) {
    const blob = `${title} ${abstract}`;
    const scored = Object.entries(TOPIC_RULES)
      .map(([id, pats]) => ({ id, score: pats.reduce((n, p) => n + (p.test(blob) ? 1 : 0), 0) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored.length ? scored.slice(0, 3).map((x) => x.id) : ["genomics"];
  }

  function extractGenes(title, abstract) {
    const blob = `${title} ${abstract}`;
    const matches = [
      ...(blob.match(/\bGm[A-Z][A-Za-z0-9]{1,10}\b/g) || []),
      ...(blob.match(/\bGlyma\.\d{2}[Gg]\d{4,6}\b/g) || []),
    ];
    if (/flower|photoperiod|maturity|locus|allele|gene/i.test(blob)) {
      matches.push(...(blob.match(/\b(?:FT2a|FT5a|E1|E2|E3|E4)\b/g) || []));
    }
    const uniq = [];
    for (const m of matches) {
      const clean = m.replace(/[-.,;:()]+$/, "");
      if (clean.length >= 2 && clean !== "GmbH" && !uniq.includes(clean)) {
        uniq.push(clean);
      }
      if (uniq.length >= 6) break;
    }
    return uniq;
  }

  function makeCnDigest(abstract, topics, genes) {
    const base = TOPIC_DIGEST[topics[0]] || TOPIC_DIGEST.genomics;
    const parts = [base];
    if (genes.length) parts.push(`涉及关键基因/位点：${genes.slice(0, 4).join(", ")}。`);
    if (abstract) {
      let first = abstract.split(/(?<=[.!?])\s+/)[0] || "";
      if (first.length > 200) first = first.slice(0, 197).trimEnd() + "...";
      if (first) parts.push(`英文首句：${first}`);
    }
    return parts.join(" ");
  }

  function normalizeEpmcRow(raw, isFresh = false) {
    const title = stripHtml(raw.title || "").replace(/\.$/, "");
    if (!title) return null;
    const doi = (raw.doi || "").trim();
    const pmid = (raw.pmid || "").trim();
    const id = doi || (pmid ? `PMID:${pmid}` : raw.id || title.slice(0, 48));

    // Enrich automatically if this paper is already in our AI Chinese curated library
    const cached = state.paperMap.get(id);
    if (cached && !isFresh) return cached;

    const today = new Date().toISOString().slice(0, 10);
    let pubDate = raw.firstPublicationDate || `${raw.pubYear || new Date().getFullYear()}-01-01`;
    if (pubDate > today) pubDate = today;

    const abstract = stripHtml(raw.abstractText || "");
    const topics = classifyTopics(title, abstract);
    const genes = extractGenes(title, abstract);

    return {
      id,
      title,
      cnTitle: cached?.cnTitle || "",
      authors: (raw.authorString || "未知作者").slice(0, 120),
      journal: extractJournal(raw),
      pubDate,
      year: Number(pubDate.slice(0, 4)) || 0,
      citations: Number(raw.citedByCount || 0),
      isOpenAccess: raw.isOpenAccess === "Y",
      isPreprint: raw.source === "PPR",
      doi,
      pmid,
      url: doi
        ? `https://doi.org/${doi}`
        : pmid
          ? `https://europepmc.org/article/MED/${pmid}`
          : `https://europepmc.org/search?query=${encodeURIComponent(title)}`,
      topics,
      genes,
      category: Number(raw.citedByCount || 0) >= 50 ? "classic" : "latest",
      isFresh,
      abstract: abstract ? abstract.slice(0, 1400) : "暂无公开摘要，可点击原文链接查看详情。",
      cnSummary: cached?.cnSummary || makeCnDigest(abstract, topics, genes),
      deepRead: cached?.deepRead || null,
      summarySource: cached?.summarySource || "rule",
    };
  }

  function topicIdsInDomain(domainId) {
    return new Set(state.topics.filter((t) => t.domain === domainId).map((t) => t.id));
  }

  function daysAgoIso(days) {
    return new Date(Date.now() - days * 86400 * 1000).toISOString().slice(0, 10);
  }

  function papersInScope(scopeType = state.scopeType, scopeId = state.scopeId) {
    if (scopeType === "all") return state.papers;
    if (scopeType === "today") {
      const cutoff = daysAgoIso(30);
      return state.papers.filter((p) => (p.pubDate || "") >= cutoff);
    }
    if (scopeType === "topic") return state.papers.filter((p) => p.topics.includes(scopeId));
    const tset = topicIdsInDomain(scopeId);
    return state.papers.filter((p) => p.topics.some((tid) => tset.has(tid)));
  }

  function getFilteredCurated() {
    let list = papersInScope();

    if (state.jcrFilter !== "all") {
      list = list.filter((p) => p.jcrQuartile === state.jcrFilter);
    }
    if (state.casFilter !== "all") {
      list = list.filter((p) => p.casTier === state.casFilter);
    }

    if (state.activeView === "latest") {
      list = list.filter((p) => p.category === "latest" || p.isFresh);
    } else if (state.activeView === "classic") {
      list = list.filter((p) => p.category === "classic" || p.citations >= 50);
    } else if (state.activeView === "oa") {
      list = list.filter((p) => p.isOpenAccess);
    } else if (state.activeView === "saved") {
      list = list.filter((p) => state.savedIds.has(p.id));
    }

    if (state.yearFilter !== "all") {
      if (state.yearFilter === "2020-2023") {
        list = list.filter((p) => p.year >= 2020 && p.year <= 2023);
      } else if (state.yearFilter === "legacy") {
        list = list.filter((p) => p.year > 0 && p.year <= 2019);
      } else {
        const y = Number(state.yearFilter);
        list = list.filter((p) => p.year === y);
      }
    }

    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const deepTxt = p.deepRead
          ? `${p.deepRead.background || ""} ${p.deepRead.findings || ""} ${p.deepRead.significance || ""}`
          : "";
        const hay = [p.title, p.cnTitle, p.authors, p.journal, p.cnSummary, deepTxt, p.abstract, ...(p.genes || [])]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    const sorted = list.slice();
    if (state.sortBy === "if") {
      sorted.sort((a, b) => (Number(b.impactFactor || 0) - Number(a.impactFactor || 0)) || (b.citations - a.citations) || b.pubDate.localeCompare(a.pubDate));
    } else if (state.sortBy === "citations") {
      sorted.sort((a, b) => (b.citations - a.citations) || b.pubDate.localeCompare(a.pubDate));
    } else {
      sorted.sort(
        (a, b) =>
          (Number(!!b.isFresh) - Number(!!a.isFresh)) ||
          b.pubDate.localeCompare(a.pubDate) ||
          (b.citations - a.citations)
      );
    }
    return sorted;
  }

  function buildGlobalEpmcQuery() {
    const parts = ['TITLE:(soybean OR "Glycine max" OR "Glycine soja")'];

    if (state.scopeType === "topic" && TOPIC_QUERIES[state.scopeId]) {
      parts.push(TOPIC_QUERIES[state.scopeId]);
    } else if (state.scopeType === "domain") {
      const subQs = state.topics
        .filter((t) => t.domain === state.scopeId && TOPIC_QUERIES[t.id])
        .map((t) => `(${TOPIC_QUERIES[t.id]})`);
      if (subQs.length) parts.push(`(${subQs.join(" OR ")})`);
    }

    if (state.activeView === "oa") {
      parts.push("OPEN_ACCESS:y");
    } else if (state.activeView === "latest") {
      const today = new Date().toISOString().slice(0, 10);
      parts.push(`FIRST_PDATE:[${new Date().getFullYear() - 1}-01-01 TO ${today}]`);
    }

    if (state.yearFilter === "2020-2023") {
      parts.push("PUB_YEAR:[2020 TO 2023]");
    } else if (state.yearFilter === "legacy") {
      parts.push("PUB_YEAR:[1900 TO 2019]");
    } else if (/^\d{4}$/.test(state.yearFilter)) {
      parts.push(`PUB_YEAR:${state.yearFilter}`);
    }

    const q = state.search.trim();
    if (q) {
      const safe = q.replace(/"/g, "");
      parts.push(`("${safe}" OR ${safe})`);
    }

    return parts.join(" AND ");
  }

  async function loadCloudStats() {
    if (!HAS_CLOUD) return;
    try {
      const resp = await fetch(`${CLOUD_API}/api/stats`);
      if (!resp.ok) return;
      state.cloudStats = await resp.json();
      if (state.cloudStats.updatedAt) state.updatedAt = state.cloudStats.updatedAt;
      renderAll();
    } catch {
      // Fallback silently to local stats
    }
  }

  async function runCloudQuery(reset = true) {
    if (!HAS_CLOUD || state.cloudLoading) return;
    state.cloudLoading = true;
    if (reset) {
      state.cloudPapers = [];
      state.cloudOffset = 0;
      state.cloudHasMore = false;
    }
    renderPapers();

    const params = new URLSearchParams({
      scopeType: state.scopeType,
      scopeId: state.scopeId,
      view: state.activeView === "saved" ? "all" : state.activeView,
      jcr: state.jcrFilter,
      cas: state.casFilter,
      year: state.yearFilter,
      q: state.search.trim(),
      sort: state.sortBy,
      limit: String(PAGE_SIZE),
      offset: String(state.cloudOffset),
    });

    try {
      const resp = await fetch(`${CLOUD_API}/api/papers?${params.toString()}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      state.cloudTotal = Number(json.total || 0);
      const items = json.items || [];
      const seen = new Set(state.cloudPapers.map((p) => p.id));
      for (const p of items) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          state.cloudPapers.push(p);
        }
      }
      state.cloudOffset += items.length;
      state.cloudHasMore = Boolean(json.hasMore);
      els.liveBanner.classList.add("hidden");
    } catch (err) {
      showBanner(`Cloudflare D1 云库连接失败（${err.message}），已切回本地精选库。`, true);
      state.mode = "curated";
    } finally {
      state.cloudLoading = false;
      renderAll();
    }
  }

  async function runGlobalSearch(reset = true) {
    if (state.globalLoading) return;
    state.globalLoading = true;
    if (reset) {
      state.globalPapers = [];
      state.globalCursor = "*";
      state.globalHasMore = false;
    }
    renderPapers();

    const query = buildGlobalEpmcQuery();
    const sort =
      state.activeView === "classic" || state.sortBy === "citations"
        ? "CITED desc"
        : "FIRST_PDATE_D desc";
    const url =
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}` +
      `&resultType=core&pageSize=${PAGE_SIZE}&cursorMark=${encodeURIComponent(state.globalCursor)}` +
      `&sort=${encodeURIComponent(sort)}&format=json`;

    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      state.globalTotal = Number(json.hitCount || 0);
      state.globalLoadedOnce = true;

      const rows = (json.resultList && json.resultList.result) || [];
      const seen = new Set(state.globalPapers.map((p) => p.id));
      for (const raw of rows) {
        const rec = normalizeEpmcRow(raw, false);
        if (rec && !seen.has(rec.id)) {
          seen.add(rec.id);
          state.globalPapers.push(rec);
        }
      }

      const nextMark = json.nextCursorMark;
      state.globalHasMore = Boolean(nextMark && nextMark !== state.globalCursor && rows.length === PAGE_SIZE);
      if (nextMark) state.globalCursor = nextMark;

      els.globalCountBadge.textContent = `${state.globalTotal.toLocaleString()} 篇`;
      els.liveBanner.classList.add("hidden");
    } catch (err) {
      showBanner(`全球全库检索请求失败（${err.message}）。可先切回“AI 中文精读库”离线浏览。`, true);
    } finally {
      state.globalLoading = false;
      renderAll();
    }
  }

  function renderSidebar() {
    const useCloudCounts = state.mode === "cloud" && state.cloudStats && state.cloudStats.topics;
    const allCount = useCloudCounts ? state.cloudStats.total : state.papers.length;
    const todayCount = useCloudCounts
      ? Number(state.cloudStats.todayCount || 0)
      : papersInScope("today", "today").length;
    const allActive = state.scopeType === "all";
    const todayActive = state.scopeType === "today";
    const parts = [
      `<button class="nav-all-btn ${allActive ? "active" : ""}" data-scope="all" data-id="all" type="button">
        <span>总览</span>
        <span class="nav-count">${allCount.toLocaleString()}</span>
      </button>`,
      `<button class="nav-today-btn ${todayActive ? "active" : ""}" data-scope="today" data-id="today" type="button">
        <span>前沿速递（最新发表）</span>
        <span class="nav-count">${todayCount.toLocaleString()}</span>
      </button>`,
    ];

    // Sidebar journal partition quick filters (JCR & CAS 2025)
    const jcrMap = (state.cloudStats && state.cloudStats.jcrCounts) || {};
    const casMap = (state.cloudStats && state.cloudStats.casCounts) || {};
    parts.push(`<div class="domain-group">
      <div class="domain-header" style="cursor:default"><span>按 JCR 分区</span></div>
      ${["Q1", "Q2", "Q3", "Q4"]
        .map((q) => {
          const cnt = useCloudCounts
            ? Number(jcrMap[q] || 0)
            : state.papers.filter((p) => p.jcrQuartile === q).length;
          const active = state.jcrFilter === q;
          return `<button class="nav-item ${active ? "active" : ""}" data-jcr="${q}" type="button">
            <span>JCR ${q}</span>
            <span class="nav-count">${cnt.toLocaleString()}</span>
          </button>`;
        })
        .join("")}
    </div>`);

    parts.push(`<div class="domain-group">
      <div class="domain-header" style="cursor:default"><span>按中科院 2025 分区</span></div>
      ${["1区", "2区", "3区", "4区"]
        .map((c) => {
          const cnt = useCloudCounts
            ? Number(casMap[c] || 0)
            : state.papers.filter((p) => p.casTier === c).length;
          const active = state.casFilter === c;
          return `<button class="nav-item ${active ? "active" : ""}" data-cas="${c}" type="button">
            <span>中科院 2025 · ${c}</span>
            <span class="nav-count">${cnt.toLocaleString()}</span>
          </button>`;
        })
        .join("")}
    </div>`);

    for (const d of state.domains) {
      const subTopics = state.topics.filter((t) => t.domain === d.id);
      const domPapers = useCloudCounts
        ? subTopics.reduce((s, t) => s + Number(state.cloudStats.topics[t.id] || 0), 0)
        : papersInScope("domain", d.id).length;
      const domActive = state.scopeType === "domain" && state.scopeId === d.id;

      parts.push(`<div class="domain-group">
        <button class="domain-header ${domActive ? "active" : ""}" data-scope="domain" data-id="${esc(d.id)}" type="button">
          <span>${esc(d.name)}</span>
          <span class="nav-count">${domPapers.toLocaleString()}</span>
        </button>
        ${subTopics
          .map((t) => {
            const cnt = useCloudCounts
              ? Number(state.cloudStats.topics[t.id] || 0)
              : papersInScope("topic", t.id).length;
            const active = state.scopeType === "topic" && state.scopeId === t.id;
            return `<button class="nav-item ${active ? "active" : ""}" data-scope="topic" data-id="${esc(t.id)}" type="button">
              <span>${esc(t.name)}</span>
              <span class="nav-count">${cnt.toLocaleString()}</span>
            </button>`;
          })
          .join("")}
      </div>`);
    }

    els.sidebarNav.innerHTML = parts.join("");
  }

  function renderSummary() {
    const scope =
      state.mode === "cloud" && state.cloudPapers.length
        ? state.cloudPapers
        : state.mode === "global" && state.globalPapers.length
          ? state.globalPapers
          : papersInScope();
    if (state.scopeType === "today") {
      els.breadcrumb.textContent = "最新前沿追踪";
      els.summaryTitle.textContent = "前沿速递 · 最新发表";
      els.summaryDesc.textContent = "严格按发布日期倒序汇总近 30 天全球最新发表的大豆论文与预印本，实时追踪学科前沿";
    } else if (state.scopeType === "topic") {
      const t = state.topicMap[state.scopeId];
      const d = t ? state.domainMap[t.domain] : null;
      els.breadcrumb.textContent = d ? `${d.name} / ${t.name}` : t?.name || "";
      els.summaryTitle.textContent = `${t?.name || ""} · ${state.mode === "global" ? "全球全库检索" : "AI 精读汇总"}`;
      els.summaryDesc.textContent = t ? `${t.en} — ${t.desc}` : "";
    } else if (state.scopeType === "domain") {
      const d = state.domainMap[state.scopeId];
      const subs = state.topics.filter((t) => t.domain === state.scopeId).map((t) => t.name);
      els.breadcrumb.textContent = "五大研究领域";
      els.summaryTitle.textContent = `${d?.name || ""} · ${state.mode === "global" ? "全球全库检索" : "领域总览"}`;
      els.summaryDesc.textContent = `包含板块：${subs.join("、")}`;
    } else {
      els.breadcrumb.textContent = state.mode === "global" ? "全球大豆文献全库（Europe PMC）" : "总览";
      els.summaryTitle.textContent =
        state.mode === "global" ? "总览 · 全球大豆全库检索" : "总览";
      els.summaryDesc.textContent =
        state.mode === "global"
          ? "直连 Europe PMC 检索全部大豆相关英文论文，支持按板块、年份、基因、关键词无限翻页"
          : "覆盖生长发育、逆境植保、养分固氮、产量品质与基因组育种，支持按 JCR 与中科院 2025 分区精准筛选";
    }

    const currentYear = new Date().getFullYear();
    const recentCount = scope.filter((p) => p.year >= currentYear - 1).length;
    const aiCount = scope.filter((p) => p.summarySource === "ai").length;
    const maxCitations = scope.reduce((m, p) => Math.max(m, p.citations || 0), 0);

    if (state.mode === "cloud") {
      const st = state.cloudStats;
      els.kpiRow.innerHTML = `
        <div class="kpi"><div class="kpi-value">${(st ? st.total : state.cloudTotal).toLocaleString()}</div><div class="kpi-label">D1 云库总收录</div></div>
        <div class="kpi"><div class="kpi-value">${(st ? st.aiCount : aiCount).toLocaleString()}</div><div class="kpi-label">已完成 AI 解读</div></div>
        <div class="kpi"><div class="kpi-value">${(st ? st.recentCount : recentCount).toLocaleString()}</div><div class="kpi-label">近两年新成果</div></div>
        <div class="kpi"><div class="kpi-value">${(st ? st.maxCitations : maxCitations).toLocaleString()}</div><div class="kpi-label">最高被引</div></div>
      `;
    } else if (state.mode === "global") {
      els.kpiRow.innerHTML = `
        <div class="kpi"><div class="kpi-value">${state.globalTotal.toLocaleString()}</div><div class="kpi-label">全球命中总数</div></div>
        <div class="kpi"><div class="kpi-value">${state.globalPapers.length}</div><div class="kpi-label">已加载篇数</div></div>
        <div class="kpi"><div class="kpi-value">${aiCount}</div><div class="kpi-label">含 AI 深度解读</div></div>
        <div class="kpi"><div class="kpi-value">${maxCitations}</div><div class="kpi-label">当前最高被引</div></div>
      `;
    } else {
      els.kpiRow.innerHTML = `
        <div class="kpi"><div class="kpi-value">${scope.length}</div><div class="kpi-label">精读文献</div></div>
        <div class="kpi"><div class="kpi-value">${aiCount}</div><div class="kpi-label">深度 AI 解读</div></div>
        <div class="kpi"><div class="kpi-value">${recentCount}</div><div class="kpi-label">近两年新成果</div></div>
        <div class="kpi"><div class="kpi-value">${maxCitations}</div><div class="kpi-label">最高被引</div></div>
      `;
    }

    const geneFreq = new Map();
    const journalFreq = new Map();
    for (const p of scope) {
      for (const g of p.genes || []) geneFreq.set(g, (geneFreq.get(g) || 0) + 1);
      if (p.journal) journalFreq.set(p.journal, (journalFreq.get(p.journal) || 0) + 1);
    }

    const topGenes = [...geneFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    els.topGenes.innerHTML = topGenes.length
      ? topGenes
          .map(([g, n]) => `<button class="chip chip-btn" data-gene="${esc(g)}" type="button">${esc(g)} (${n})</button>`)
          .join("")
      : `<span class="muted" style="font-size:12px;">当前范围暂无明确 Gm/Glyma 基因标签</span>`;

    const topJournals = [...journalFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    els.topJournals.innerHTML = topJournals
      .map(([j, n]) => `<span class="chip">${esc(j)} (${n})</span>`)
      .join("");

    const buckets = [
      { label: "≤21", count: scope.filter((p) => p.year > 0 && p.year <= 2021).length },
      { label: "22-23", count: scope.filter((p) => p.year === 2022 || p.year === 2023).length },
      { label: "2024", count: scope.filter((p) => p.year === 2024).length },
      { label: "2025", count: scope.filter((p) => p.year === 2025).length },
      { label: "2026", count: scope.filter((p) => p.year >= 2026).length },
    ];
    const maxB = Math.max(1, ...buckets.map((b) => b.count));
    els.trendBars.innerHTML = buckets
      .map((b) => {
        const pct = Math.max(8, Math.round((b.count / maxB) * 100));
        return `<div class="trend-col">
          <span class="trend-num">${b.count}</span>
          <div class="trend-bar" style="height:${pct}%"></div>
          <span class="trend-lbl">${b.label}</span>
        </div>`;
      })
      .join("");
  }

  function renderCard(p, idx) {
    const isSaved = state.savedIds.has(p.id);
    const topicBadges = p.topics
      .map((tid) => `<span class="badge badge-topic">${esc(state.topicMap[tid]?.name || tid)}</span>`)
      .join("");
    const freshBadge = p.isFresh ? `<span class="badge badge-fresh">实时新发现</span>` : "";
    const aiBadge = p.summarySource === "ai" ? `<span class="badge badge-ai">深度 AI 解读</span>` : "";
    const classicBadge = p.citations >= 50 ? `<span class="badge badge-classic">高引 ${p.citations}</span>` : "";
    const oaBadge = p.isOpenAccess ? `<span class="badge badge-oa">开放获取</span>` : "";
    const genesHtml = (p.genes || []).length
      ? `<div class="gene-row">${p.genes
          .map((g) => `<button class="gene-tag" data-gene="${esc(g)}" type="button">${esc(g)}</button>`)
          .join("")}</div>`
      : "";

    const digestLabel = p.summarySource === "ai" ? "AI 核心导读" : "自动中文导读";
    const titleBlock = p.cnTitle
      ? `<h3 class="paper-cn-title"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.cnTitle)}</a></h3>
         <div class="paper-title"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></div>`
      : `<h3 class="paper-title primary-en"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a></h3>`;

    const deepReadHtml = p.deepRead
      ? `<div class="deep-read-box" id="deep-${idx}">
          <div class="deep-item"><span class="deep-label">研究背景</span><span>${esc(p.deepRead.background)}</span></div>
          <div class="deep-item"><span class="deep-label">核心发现</span><span>${esc(p.deepRead.findings)}</span></div>
          <div class="deep-item"><span class="deep-label">应用价值</span><span>${esc(p.deepRead.significance)}</span></div>
        </div>`
      : "";

    const journalBadge = p.journal && p.journal !== "学术期刊" && p.journal !== "未标注期刊"
      ? `<span class="badge badge-journal" title="发表期刊">${esc(p.journal)}</span>`
      : "";
    const ifBadge = Number(p.impactFactor || 0) > 0
      ? `<span class="badge badge-if" title="期刊影响因子 IF">IF ${Number(p.impactFactor).toFixed(1)}</span>`
      : "";
    const jcrBadge = p.jcrQuartile
      ? `<span class="badge badge-jcr" title="JCR 期刊分区">JCR ${esc(p.jcrQuartile)}</span>`
      : "";
    const casBadge = p.casTier
      ? `<span class="badge badge-cas ${p.casTier === "1区" ? "cas-1" : ""}" title="中科院 2025 期刊分区">中科院 ${esc(p.casTier)}</span>`
      : "";

    return `
      <article class="paper-card ${p.isFresh ? "is-fresh" : ""}">
        <div class="card-top">
          <div class="card-badges">${freshBadge}${aiBadge}${journalBadge}${ifBadge}${jcrBadge}${casBadge}${topicBadges}${classicBadge}${oaBadge}</div>
          <button class="save-btn ${isSaved ? "saved" : ""}" data-save="${esc(p.id)}" type="button">
            ${isSaved ? "已收藏" : "收藏"}
          </button>
        </div>
        ${titleBlock}
        <div class="paper-meta">
          <span class="meta-journal">期刊：<strong>${esc(p.journal || "未标注期刊")}</strong></span>
          <span>发布：${esc(p.pubDate)}</span>
          <span>被引：${p.citations}</span>
          <span>作者：${esc(p.authors)}</span>
        </div>
        <div class="cn-digest">
          <span class="digest-tag">${digestLabel}</span>${esc(p.cnSummary)}
        </div>
        ${deepReadHtml}
        ${genesHtml}
        <div class="card-footer">
          <div class="footer-left-actions">
            ${p.deepRead ? `<button class="toggle-deep" data-idx="${idx}" type="button">收起深度解读</button>` : ""}
            <button class="toggle-abstract" data-idx="${idx}" type="button">展开英文摘要</button>
          </div>
          <div class="card-links">
            <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">查看原文</a>
            ${p.pmid ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${esc(p.pmid)}/" target="_blank" rel="noopener noreferrer">PubMed</a>` : ""}
            ${p.genes && p.genes[0] ? `<a href="https://www.soybase.org/search/index.php?searchterm=${encodeURIComponent(p.genes[0])}" target="_blank" rel="noopener noreferrer">SoyBase 查 ${esc(p.genes[0])}</a>` : ""}
          </div>
        </div>
        <div class="abstract-box hidden" id="abs-${idx}">${esc(p.abstract)}</div>
      </article>
    `;
  }

  function renderPapers() {
    els.savedCount.textContent = String(state.savedIds.size);

    if (state.mode === "cloud") {
      if (state.cloudLoading && !state.cloudPapers.length) {
        els.resultCount.textContent = "正在查询 Cloudflare D1 云数据库...";
        els.paperList.innerHTML = `<div class="empty-state">正在从 Cloudflare D1 读取大豆文献，请稍候...</div>`;
        els.loadMoreWrap.classList.add("hidden");
        return;
      }
      const list = state.activeView === "saved"
        ? state.cloudPapers.filter((p) => state.savedIds.has(p.id))
        : state.cloudPapers;
      els.resultCount.textContent = `Cloudflare D1 云库命中 ${state.cloudTotal.toLocaleString()} 篇（当前已加载 ${list.length} 篇）`;
      els.loadMoreWrap.classList.toggle("hidden", !state.cloudHasMore);
      els.loadMoreBtn.textContent = state.cloudLoading ? "正在加载下一页..." : "加载更多云库文献（+20 篇）";
      els.loadMoreBtn.disabled = state.cloudLoading;
      if (!list.length) {
        els.paperList.innerHTML = `<div class="empty-state">云库当前筛选无命中结果，可尝试更换关键词或年份。</div>`;
        return;
      }
      els.paperList.innerHTML = list.map((p, idx) => renderCard(p, idx)).join("");
      return;
    }

    if (state.mode === "global") {
      if (state.globalLoading && !state.globalPapers.length) {
        els.resultCount.textContent = "正在联网检索全球大豆文献全库...";
        els.paperList.innerHTML = `<div class="empty-state">正在连接 Europe PMC 检索全球 45,152+ 篇大豆论文，请稍候...</div>`;
        els.loadMoreWrap.classList.add("hidden");
        return;
      }
      const list = state.activeView === "saved"
        ? state.globalPapers.filter((p) => state.savedIds.has(p.id))
        : state.globalPapers;
      els.resultCount.textContent = `全球全库命中 ${state.globalTotal.toLocaleString()} 篇（当前已加载 ${list.length} 篇）`;
      els.loadMoreWrap.classList.toggle("hidden", !state.globalHasMore);
      els.loadMoreBtn.textContent = state.globalLoading ? "正在加载下一页..." : "加载更多全库结果（+20 篇）";
      els.loadMoreBtn.disabled = state.globalLoading;

      if (!list.length) {
        els.paperList.innerHTML = `<div class="empty-state">未在全库中命中结果，请尝试换英文关键词（如 drought / GmFT2a / nodulation）或切换板块。</div>`;
        return;
      }
      els.paperList.innerHTML = list.map((p, idx) => renderCard(p, idx)).join("");
      return;
    }

    const fullList = getFilteredCurated();
    const list = fullList.slice(0, state.visibleCount);
    els.resultCount.textContent = `AI 精读库命中 ${fullList.length} 篇（已显示 ${list.length} 篇）`;
    els.loadMoreWrap.classList.toggle("hidden", list.length >= fullList.length);
    els.loadMoreBtn.textContent = "加载更多文献";
    els.loadMoreBtn.disabled = false;

    if (!list.length) {
      els.paperList.innerHTML = `<div class="empty-state">当前精读库无匹配结果。可点上方“全球全库实时检索”在 45,152+ 篇大豆论文中搜索。</div>`;
      return;
    }
    els.paperList.innerHTML = list.map((p, idx) => renderCard(p, idx)).join("");
  }

  function renderModeUi() {
    const primaryBtn = els.modeTabs.querySelector('[data-mode="curated"], [data-mode="cloud"]');
    if (HAS_CLOUD && primaryBtn) {
      primaryBtn.dataset.mode = "cloud";
      const total = state.cloudStats ? state.cloudStats.total.toLocaleString() : state.papers.length;
      primaryBtn.innerHTML = `Cloudflare D1 全库 <span class="mode-badge" id="curatedCountBadge">${total} 篇</span>`;
    } else {
      els.curatedCountBadge.textContent = `${state.papers.length} 篇`;
    }
    for (const btn of els.modeTabs.querySelectorAll(".mode-tab")) {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    }
    const isRemote = state.mode === "global" || state.mode === "cloud";
    els.globalSearchBtn.classList.toggle("hidden", !isRemote);
    els.globalSearchBtn.textContent = state.mode === "cloud" ? "检索云库" : "检索全库";
    els.searchInput.placeholder =
      state.mode === "cloud"
        ? "输入中英文关键词、基因名（如 GmFT2a / 干旱 / CRISPR）回车检索 D1 云库..."
        : state.mode === "global"
          ? "输入英文关键词、基因名（如 GmFT2a / drought / CRISPR）回车检索全球 4.5 万篇全库..."
          : "搜索中英文标题、基因名（如 GmFT2a / E1 / GmNIN）、深度解读关键词...";
    els.modeHint.textContent =
      state.mode === "cloud"
        ? "当前已连接 Cloudflare D1 云数据库：毫秒级检索全量大豆论文，并优先展示 Codex AI 深度中文解读。"
        : state.mode === "global"
          ? "当前为全球实时检索模式：直查 Europe PMC 全部大豆论文（命中精选库的论文自动显示 AI 中文解读）。"
          : "精选库含全中文标题与结构化深度 AI 解读；切换“全球全库”可直查 Europe PMC 全部大豆论文。";
  }

  function renderAll() {
    els.lastUpdatedPill.textContent = `数据更新：${state.updatedAt}`;
    els.clearSearchBtn.classList.toggle("hidden", !state.search.trim());
    renderModeUi();
    renderSidebar();
    renderSummary();
    renderPapers();
  }

  function showBanner(msg, isError = false) {
    els.liveBanner.textContent = msg;
    els.liveBanner.classList.toggle("error", isError);
    els.liveBanner.classList.remove("hidden");
  }

  function exportCsv() {
    const rows =
      state.mode === "cloud"
        ? state.cloudPapers
        : state.mode === "global"
          ? state.globalPapers
          : getFilteredCurated();
    if (!rows.length) {
      showBanner("当前筛选结果为空，无法导出。", true);
      return;
    }
    const headers = ["发布日期", "板块", "中文标题", "英文标题", "AI核心导读", "期刊", "被引次数", "关键基因", "作者", "原文链接"];
    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...rows.map((p) =>
        [
          p.pubDate,
          p.topics.map((tid) => state.topicMap[tid]?.name || tid).join(" / "),
          p.cnTitle || "",
          p.title,
          p.cnSummary || "",
          p.journal,
          p.citations,
          (p.genes || []).join(" "),
          p.authors,
          p.url,
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `soybean-papers-${state.mode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function runLiveCheck() {
    els.liveCheckBtn.disabled = true;
    els.liveCheckText.textContent = "正在连接 Europe PMC 检测...";

    const today = new Date().toISOString().slice(0, 10);
    const startYear = new Date().getFullYear() - 1;
    const query = `TITLE:(soybean OR "Glycine max" OR "Glycine soja") AND FIRST_PDATE:[${startYear}-01-01 TO ${today}]`;
    const url =
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}` +
      `&resultType=core&pageSize=30&sort=${encodeURIComponent("FIRST_PDATE_D desc")}&format=json`;

    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      const rows = (json.resultList && json.resultList.result) || [];
      const existingIds = new Set(state.papers.map((p) => p.id));

      const added = [];
      const topicHits = new Map();

      for (const raw of rows) {
        const rec = normalizeEpmcRow(raw, true);
        if (!rec || existingIds.has(rec.id)) continue;
        existingIds.add(rec.id);
        state.paperMap.set(rec.id, rec);
        added.push(rec);
        for (const tid of rec.topics) topicHits.set(tid, (topicHits.get(tid) || 0) + 1);
      }

      const now = new Date();
      state.updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

      if (added.length) {
        state.papers = [...added, ...state.papers];
        const summaryParts = [...topicHits.entries()].map(
          ([tid, n]) => `${state.topicMap[tid]?.name || tid} +${n}`
        );
        showBanner(`实时检测完成：新增 ${added.length} 篇大豆最新论文（${summaryParts.join("，")}），已自动归类置顶。`);
      } else {
        showBanner(`实时检测完成：已核对线上最新 ${rows.length} 篇大豆论文，当前精读库已是最新。`);
      }
      renderAll();
    } catch (err) {
      showBanner(`实时检测连接失败（${err.message}）。可继续浏览本地精读文献库。`, true);
    } finally {
      els.liveCheckBtn.disabled = false;
      els.liveCheckText.textContent = "实时检测最新成果";
    }
  }

  function refreshCurrentView(reset = true) {
    if (state.mode === "cloud") runCloudQuery(reset);
    else if (state.mode === "global") runGlobalSearch(reset);
    else renderAll();
  }

  // Event wiring
  els.modeTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mode]");
    if (!btn || btn.dataset.mode === state.mode) return;
    state.mode = btn.dataset.mode;
    state.visibleCount = PAGE_SIZE;
    refreshCurrentView(true);
  });

  els.sidebarNav.addEventListener("click", (e) => {
    const jcrBtn = e.target.closest("[data-jcr]");
    if (jcrBtn) {
      state.jcrFilter = state.jcrFilter === jcrBtn.dataset.jcr ? "all" : jcrBtn.dataset.jcr;
      els.jcrSelect.value = state.jcrFilter;
      state.visibleCount = PAGE_SIZE;
      els.sidebar.classList.remove("open");
      refreshCurrentView(true);
      return;
    }
    const casBtn = e.target.closest("[data-cas]");
    if (casBtn) {
      state.casFilter = state.casFilter === casBtn.dataset.cas ? "all" : casBtn.dataset.cas;
      els.casSelect.value = state.casFilter;
      state.visibleCount = PAGE_SIZE;
      els.sidebar.classList.remove("open");
      refreshCurrentView(true);
      return;
    }
    const btn = e.target.closest("[data-scope]");
    if (!btn) return;
    state.scopeType = btn.dataset.scope;
    state.scopeId = btn.dataset.id;
    if (state.scopeType === "today") {
      state.sortBy = "date";
      els.sortSelect.value = "date";
    }
    state.visibleCount = PAGE_SIZE;
    els.sidebar.classList.remove("open");
    refreshCurrentView(true);
  });

  els.mobileMenuBtn.addEventListener("click", () => els.sidebar.classList.add("open"));
  els.sidebarCloseBtn.addEventListener("click", () => els.sidebar.classList.remove("open"));

  els.viewSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-view]");
    if (!btn) return;
    state.activeView = btn.dataset.view;
    state.visibleCount = PAGE_SIZE;
    for (const b of els.viewSwitch.querySelectorAll(".seg-btn")) {
      b.classList.toggle("active", b === btn);
    }
    if ((state.mode === "cloud" || state.mode === "global") && state.activeView !== "saved") {
      refreshCurrentView(true);
    } else {
      renderPapers();
    }
  });

  els.searchInput.addEventListener("input", () => {
    state.search = els.searchInput.value;
    state.visibleCount = PAGE_SIZE;
    els.clearSearchBtn.classList.toggle("hidden", !state.search.trim());
    if (state.mode === "curated") renderPapers();
  });

  els.searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (state.mode === "global" || state.mode === "cloud")) {
      refreshCurrentView(true);
    }
  });

  els.globalSearchBtn.addEventListener("click", () => refreshCurrentView(true));

  els.clearSearchBtn.addEventListener("click", () => {
    state.search = "";
    els.searchInput.value = "";
    state.visibleCount = PAGE_SIZE;
    refreshCurrentView(true);
  });

  els.jcrSelect.addEventListener("change", () => {
    state.jcrFilter = els.jcrSelect.value;
    state.visibleCount = PAGE_SIZE;
    refreshCurrentView(true);
  });

  els.casSelect.addEventListener("change", () => {
    state.casFilter = els.casSelect.value;
    state.visibleCount = PAGE_SIZE;
    refreshCurrentView(true);
  });

  els.yearSelect.addEventListener("change", () => {
    state.yearFilter = els.yearSelect.value;
    state.visibleCount = PAGE_SIZE;
    if (state.mode === "cloud" || state.mode === "global") refreshCurrentView(true);
    else renderPapers();
  });

  els.sortSelect.addEventListener("change", () => {
    state.sortBy = els.sortSelect.value;
    if (state.mode === "cloud" || state.mode === "global") refreshCurrentView(true);
    else renderPapers();
  });

  els.loadMoreBtn.addEventListener("click", () => {
    if (state.mode === "cloud") {
      runCloudQuery(false);
    } else if (state.mode === "global") {
      runGlobalSearch(false);
    } else {
      state.visibleCount += PAGE_SIZE;
      renderPapers();
    }
  });

  els.exportCsvBtn.addEventListener("click", exportCsv);
  els.liveCheckBtn.addEventListener("click", runLiveCheck);

  document.addEventListener("click", (e) => {
    const geneBtn = e.target.closest("[data-gene]");
    if (geneBtn) {
      state.search = geneBtn.dataset.gene;
      els.searchInput.value = state.search;
      state.visibleCount = PAGE_SIZE;
      refreshCurrentView(true);
      els.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const saveBtn = e.target.closest("[data-save]");
    if (saveBtn) {
      const id = saveBtn.dataset.save;
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      persistSaved(state.savedIds);
      renderPapers();
      return;
    }

    const deepBtn = e.target.closest(".toggle-deep");
    if (deepBtn) {
      const box = document.getElementById(`deep-${deepBtn.dataset.idx}`);
      if (!box) return;
      const isHidden = box.classList.toggle("hidden");
      deepBtn.textContent = isHidden ? "展开深度解读" : "收起深度解读";
      return;
    }

    const absBtn = e.target.closest(".toggle-abstract");
    if (absBtn) {
      const box = document.getElementById(`abs-${absBtn.dataset.idx}`);
      if (!box) return;
      const isHidden = box.classList.toggle("hidden");
      absBtn.textContent = isHidden ? "展开英文摘要" : "收起英文摘要";
    }
  });

  if (HAS_CLOUD) {
    loadCloudStats();
    runCloudQuery(true);
  } else {
    renderAll();
  }
})();
