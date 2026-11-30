(() => {
  const DATA = window.SOYBEAN_DATA || { updatedAt: "-", domains: [], topics: [], papers: [] };
  const CLOUD = window.SOYBEAN_CLOUD || {};
  const CLOUD_API = (CLOUD.apiBase || "").replace(/\/+$/, "");
  const HAS_CLOUD = Boolean(CLOUD_API);
  const STORAGE_KEY = "soybean_hub_saved_ids_v1";
  const PAGE_SIZE = 50;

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

  const TISSUE_DEFS = [
    // 地上营养与茎叶
    { id: "sam", name: "茎尖 / 分生组织", short: "茎尖", en: "Shoot Apical Meristem", zone: "shoot", color: "#10b981", desc: "控制顶芽生长、开花转变（如 FT/FD 复合体）与侧芽萌发。", rx: /\b(?:shoot apical meristem|apical meristem|shoot apex|axillary bud\w*|floral bud\w*|apical bud\w*|vegetative bud\w*|meristem(?:atic)?)\b|茎尖|分生组织|顶芽|腋芽/i },
    { id: "leaf", name: "三出复叶 / 叶肉", short: "叶片", en: "Trifoliate Leaf & Mesophyll", zone: "shoot", color: "#22c55e", desc: "光合作用、光周期信号感知（E1/FT2a）、叶色与衰老核心组织。", rx: /\b(?:trifoliate|unifoliate|leaf|leaves|foliar|leaflet\w*|mesophyll|chloroplast\w*|photosynthe\w*|leaf senescence|canopy)\b|三出复叶|叶片|叶肉|叶绿体/i },
    { id: "stomata", name: "气孔 / 表皮茸毛", short: "气孔/表皮", en: "Stomata, Epidermis & Trichome", zone: "shoot", color: "#06b6d4", desc: "调控蒸腾失水、抗旱气孔关闭、表皮角质层与抗虫茸毛发育。", rx: /\b(?:stomat\w*|guard cell\w*|trichome\w*|leaf epidermis|epidermal cell\w*|cuticular|cuticle|pubescence)\b|气孔|保卫细胞|表皮毛|茸毛|角质层/i },
    { id: "petiole", name: "叶柄 / 叶枕", short: "叶柄", en: "Petiole & Pulvinus", zone: "shoot", color: "#84cc16", desc: "支撑叶片受光姿态、叶枕运动与叶柄夹角（理想密植株型）。", rx: /\b(?:petiole\w*|pulvinus|stipule\w*|leaf stalk)\b|叶柄|叶枕|托叶/i },
    { id: "stem", name: "主茎 / 节间与分枝", short: "茎/分枝", en: "Stem, Internode & Branch", zone: "shoot", color: "#16a34a", desc: "决定株高、节数、分枝数、抗倒伏强度与密植耐受性。", rx: /\b(?:main stem|stems?|internodes?|branching|branch number|shoot architecture|lodging|plant height|node number|axillary branch\w*)\b|主茎|茎秆|节间|分枝|抗倒伏/i },
    { id: "vascular", name: "维管束（木质部/韧皮部）", short: "维管束", en: "Vascular (Xylem & Phloem)", zone: "shoot", color: "#0ea5e9", desc: "水肥长距离运输、光合产物韧皮部转运与系统信号（如 AON）传递。", rx: /\b(?:vascular|xylem|phloem|stele|cambium|sieve tube|vessel element|vascular bundle)\b|维管束|木质部|韧皮部|形成层/i },
    { id: "hypocotyl", name: "下胚轴 / 根颈", short: "下胚轴", en: "Hypocotyl & Crown", zone: "shoot", color: "#d97706", desc: "光形态建成、避荫伸长、疫霉根茎腐病侵染与遗传转化关键位点。", rx: /\b(?:hypocotyl\w*|epicotyl\w*|root[- ]shoot junction|stem base)\b|下胚轴|上胚轴|根颈/i },
    // 生殖与荚籽
    { id: "flower", name: "花器官 / 花序", short: "花器官", en: "Flower, Pollen & Floral Organ", zone: "repro", color: "#c026d3", desc: "开花时间、花色、花粉育性、杂交制种雄性不育与花荚脱落调控。", rx: /\b(?:flower\w*|floral|floret\w*|petal\w*|anther\w*|pollen|stamen\w*|pistil\w*|ovule\w*|anthesis|inflorescence|photoperiod\w*|circadian)\b|开花|花器官|花冠|花粉|花药|胚珠|花序/i },
    { id: "pod", name: "豆荚 / 荚皮开裂区", short: "豆荚", en: "Pod Wall & Dehiscence", zone: "repro", color: "#65a30d", desc: "单株荚数、荚粒数、抗炸荚（SHAT1-5/PDH1）与荚果发育。", rx: /\b(?:pods?|pod[- ]?(?:wall|shatter\w*|number|length|width|fill\w*|set\w*|dehiscen\w*|borer)|pericarp|dehiscence|shattering|seed[- ]?pod|soybean hull\w*)\b|豆荚|荚皮|炸荚|荚果/i },
    { id: "seed_coat", name: "种皮 / 种脐", short: "种皮", en: "Seed Coat (Testa) & Hilum", zone: "repro", color: "#b45309", desc: "种皮色泽（黄/黑/青豆）、硬实透水性、裂皮抗性与花青素合成。", rx: /\b(?:seed coat|testa|hilum|seed surface|impermeable seed)\b|种皮|种脐/i },
    { id: "cotyledon", name: "子叶（蛋白/油脂贮藏）", short: "子叶", en: "Cotyledon & Storage Tissue", zone: "repro", color: "#eab308", desc: "大豆蛋白、油脂、油酸脂肪酸与异黄酮贮藏代谢主战场。", rx: /\b(?:cotyledon\w*|storage protein|oil body|protein body|seed oil|seed protein|oil content|protein content|fatty acid\w*|isoflavone\w*|oleic|glycinin|conglycinin)\b|子叶|贮藏蛋白|油脂含量|蛋白含量/i },
    { id: "embryo", name: "胚 / 胚轴萌发核心", short: "胚/萌发", en: "Embryo, Radicle & Germination", zone: "repro", color: "#f97316", desc: "胚胎发育、种子休眠与萌发活力、低温/盐碱出苗耐性。", rx: /\b(?:embryo\w*|radicle\w*|plumule\w*|germinat\w*|seed dormancy|seed vigor|somatic embryogenesis)\b|胚轴|胚根|胚芽|种子萌发|休眠|活力/i },
    // 根系与共生微生态
    { id: "primary_root", name: "主根 / 根系构型", short: "主根", en: "Primary Root & Architecture", zone: "root", color: "#ca8a04", desc: "主根伸长、深根抗旱、铝毒/盐碱逆境响应与养分吸收骨架。", rx: /\b(?:primary root\w*|taproot\w*|root system|root architecture|root growth|root development|root biomass|root length|\broots?\b)\b|主根|根系构型|根系发育/i },
    { id: "lateral_root", name: "侧根 / 不定根", short: "侧根", en: "Lateral & Adventitious Root", zone: "root", color: "#a16207", desc: "浅层磷高效吸收、耐涝不定根形成与生长素介导侧根发生。", rx: /\b(?:lateral root\w*|adventitious root\w*|secondary root\w*|root branching)\b|侧根|不定根/i },
    { id: "root_tip", name: "根尖 / 伸长区", short: "根尖", en: "Root Tip & Elongation Zone", zone: "root", color: "#14b8a6", desc: "根尖分生区细胞分裂、铝毒/重金属敏感靶点与向地性感知。", rx: /\b(?:root tip\w*|root apex|root cap|root meristem|elongation zone|root apical meristem)\b|根尖|根冠|伸长区/i },
    { id: "root_hair", name: "根毛（侵染位点）", short: "根毛", en: "Root Hair & Infection Thread", zone: "root", color: "#0d9488", desc: "根瘤菌识别卷曲与侵染线起始位点、微区磷铁离子吸收。", rx: /\b(?:root hair\w*|infection thread\w*)\b|根毛|侵染线/i },
    { id: "nodule", name: "根瘤（共生固氮器官）", short: "根瘤", en: "Root Nodule & Symbiosome", zone: "root", color: "#e11d48", desc: "豆血红蛋白与类菌体固氮工厂，受 GmNIN / GmNARK 结瘤自调控。", rx: /\b(?:nodul\w*|symbiosome\w*|bacteroid\w*|leghemoglobin|nitrogen fix\w*|rhizobi\w*|bradyrhizobi\w*|autoregulation of nodulation|\bAON\b)\b|根瘤|结瘤|固氮|类菌体|根瘤菌/i },
    { id: "rhizosphere", name: "根际 / 菌根微生态", short: "根际/菌根", en: "Rhizosphere & Mycorrhiza", zone: "root", color: "#059669", desc: "根系分泌物（异黄酮/独脚金内酯）、丛枝菌根共生与土壤菌群互作。", rx: /\b(?:rhizosphere|mycorrhiz\w*|root exudate\w*|soil microbiome|arbuscular)\b|根际|菌根|根系分泌物/i },
  ];
  const TISSUE_MAP = Object.fromEntries(TISSUE_DEFS.map((t) => [t.id, t]));
  const TISSUE_ZONES = [
    { id: "shoot", title: "地上茎叶（7）" },
    { id: "repro", title: "花荚与籽粒（5）" },
    { id: "root", title: "根系与共生（6）" },
  ];
  const QUICK_ATLAS_GENES = ["GmFT2a", "GmNARK", "GmSWEET10a", "E1", "GmNIN"];

  function getPaperTissues(p) {
    if (!p) return [];
    if (Array.isArray(p.tissues) && p.tissues.length) {
      return p.tissues.map((t) => (typeof t === "string" ? t : t.id)).filter((id) => TISSUE_MAP[id]);
    }
    if (Array.isArray(p._inferredTissues)) return p._inferredTissues;
    const blob = `${p.title || ""} ${p.abstract || ""} ${p.cnTitle || ""} ${p.cnSummary || ""}`;
    const found = TISSUE_DEFS.filter((t) => t.rx.test(blob)).map((t) => t.id);
    p._inferredTissues = found;
    return found;
  }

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
    tissueFilter: "all",
    search: "",
    sortBy: "date",
    visibleCount: PAGE_SIZE,
    updatedAt: DATA.updatedAt,
    savedIds: loadSaved(),
    // Soybean Plant Functional Atlas state
    atlasOpen: typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
    atlasExpanded: false,
    atlasLoading: false,
    atlasData: { q: "", matchedPapers: 0, counts: {}, aiCounts: {}, evidence: {} },
    atlasHoverTissue: null,
    atlasInspectTissue: null,
    atlasPinnedPaper: null,
    atlasHoverPaper: null,
    // Cloudflare D1 45,000+ cloud DB state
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
    lastUpdatedPill: document.getElementById("lastUpdatedPill"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    liveCheckBtn: document.getElementById("liveCheckBtn"),
    liveCheckText: document.getElementById("liveCheckText"),
    liveBanner: document.getElementById("liveBanner"),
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
    activeTissuePill: document.getElementById("activeTissuePill"),
    paperList: document.getElementById("paperList"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    plantAtlasRoot: document.getElementById("plantAtlasRoot"),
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
    if (state.tissueFilter !== "all") {
      list = list.filter((p) => getPaperTissues(p).includes(state.tissueFilter));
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
      if (state.cloudStats.tissues && !state.search.trim() && state.scopeType === "all") {
        state.atlasData = {
          q: "",
          matchedPapers: Number(state.cloudStats.total || 0),
          counts: state.cloudStats.tissues || {},
          aiCounts: state.cloudStats.tissueAi || {},
          evidence: {},
        };
      }
      renderAll();
    } catch {
      // Fallback silently to local stats
    }
  }

  let atlasFetchSeq = 0;
  async function refreshTissueAtlas() {
    if (state.mode === "cloud" && HAS_CLOUD) {
      const seq = ++atlasFetchSeq;
      state.atlasLoading = true;
      updatePlantAtlas();
      const params = new URLSearchParams({
        scopeType: state.scopeType,
        scopeId: state.scopeId,
        view: state.activeView === "saved" ? "all" : state.activeView,
        jcr: state.jcrFilter,
        cas: state.casFilter,
        year: state.yearFilter,
        q: state.search.trim(),
      });
      try {
        const resp = await fetch(`${CLOUD_API}/api/tissues?${params.toString()}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();
        if (seq !== atlasFetchSeq) return;
        state.atlasData = {
          q: json.q || "",
          matchedPapers: Number(json.matchedPapers || 0),
          counts: json.counts || {},
          aiCounts: json.aiCounts || {},
          evidence: json.evidence || {},
        };
      } catch {
        // Keep last valid counts on transient error
      } finally {
        if (seq === atlasFetchSeq) {
          state.atlasLoading = false;
          updatePlantAtlas();
        }
      }
      return;
    }

    // Local aggregation for curated / global mode
    const savedTissue = state.tissueFilter;
    state.tissueFilter = "all";
    const pool = state.mode === "global" ? state.globalPapers : getFilteredCurated();
    state.tissueFilter = savedTissue;
    const counts = {};
    const evidence = {};
    for (const p of pool) {
      for (const tid of getPaperTissues(p)) {
        counts[tid] = (counts[tid] || 0) + 1;
        const list = evidence[tid] || (evidence[tid] = []);
        if (list.length < 3) {
          list.push({
            id: p.id,
            title: p.cnTitle || p.title,
            enTitle: p.title,
            journal: p.journal || "",
            pubDate: p.pubDate || "",
            citations: p.citations || 0,
            url: p.url || "",
            source: p.summarySource || "rule",
            evidence: "",
          });
        }
      }
    }
    state.atlasData = {
      q: state.search.trim(),
      matchedPapers: pool.length,
      counts,
      aiCounts: {},
      evidence,
    };
    updatePlantAtlas();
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
      tissue: state.tissueFilter,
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
        <div class="kpi"><div class="kpi-value">${(st ? st.total : state.cloudTotal).toLocaleString()}</div><div class="kpi-label">收录文献</div></div>
        <div class="kpi"><div class="kpi-value">${(st ? st.aiCount : aiCount).toLocaleString()}</div><div class="kpi-label">AI 中文解读</div></div>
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
    const paperTissues = getPaperTissues(p);
    const isPinned = Boolean(state.atlasPinnedPaper && state.atlasPinnedPaper.id === p.id);
    const tissuesHtml = paperTissues.length
      ? `<div class="tissue-row">
          <span class="tissue-row-label">研究组织：</span>
          ${paperTissues
            .map((tid) => {
              const td = TISSUE_MAP[tid];
              if (!td) return "";
              const act = state.tissueFilter === tid ? "active" : "";
              return `<button class="tissue-tag ${act}" data-tissue-filter="${esc(tid)}" type="button" title="${esc(td.name)} · 点击筛选该组织文献">
                <span class="tissue-dot" style="background:${td.color}"></span>${esc(td.short)}
              </button>`;
            })
            .join("")}
          <button class="btn-light-plant ${isPinned ? "active" : ""}" data-pin-paper="${esc(p.id)}" type="button" title="在右下角大豆植株上点亮该文研究组织">
            ${isPinned ? "已点亮植株" : "点亮植株"}
          </button>
        </div>`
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
      <article class="paper-card ${p.isFresh ? "is-fresh" : ""} ${isPinned ? "is-atlas-pinned" : ""}" data-paper-id="${esc(p.id)}">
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
        ${tissuesHtml}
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
      els.resultCount.textContent = `当前筛选命中 ${state.cloudTotal.toLocaleString()} 篇（已加载 ${list.length} 篇）`;
      els.loadMoreWrap.classList.toggle("hidden", !state.cloudHasMore);
      els.loadMoreBtn.textContent = state.cloudLoading ? "正在加载下一页..." : "加载更多文献（+50 篇）";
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
      els.loadMoreBtn.textContent = state.globalLoading ? "正在加载下一页..." : "加载更多全库结果（+50 篇）";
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
    const isRemote = state.mode === "global" || state.mode === "cloud";
    els.globalSearchBtn.classList.toggle("hidden", !isRemote);
    els.globalSearchBtn.textContent = "检索";
    els.searchInput.placeholder =
      "搜索中英文标题、基因名（如 GmFT2a / E1 / GmNIN）、期刊或关键词，回车检索...";
  }

  function renderActiveTissuePill() {
    if (!els.activeTissuePill) return;
    if (state.tissueFilter === "all" || !TISSUE_MAP[state.tissueFilter]) {
      els.activeTissuePill.classList.add("hidden");
      els.activeTissuePill.innerHTML = "";
      return;
    }
    const td = TISSUE_MAP[state.tissueFilter];
    els.activeTissuePill.classList.remove("hidden");
    els.activeTissuePill.innerHTML = `<span class="tissue-dot" style="background:${td.color}"></span>组织筛选：${esc(td.name)} <button type="button" data-clear-tissue aria-label="清除组织筛选">×</button>`;
  }

  function renderAll() {
    els.lastUpdatedPill.textContent = `数据更新：${state.updatedAt}`;
    els.clearSearchBtn.classList.toggle("hidden", !state.search.trim());
    renderModeUi();
    renderActiveTissuePill();
    renderSidebar();
    renderPapers();
    updatePlantAtlas();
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

  function refreshCurrentView(reset = true, refreshAtlas = true) {
    if (reset) {
      state.atlasPinnedPaper = null;
      state.atlasHoverPaper = null;
    }
    if (state.mode === "cloud") {
      runCloudQuery(reset);
      if (refreshAtlas) refreshTissueAtlas();
    } else if (state.mode === "global") {
      runGlobalSearch(reset);
      if (refreshAtlas) refreshTissueAtlas();
    } else {
      renderAll();
      if (refreshAtlas) refreshTissueAtlas();
    }
  }

  function toggleTissueFilter(tid) {
    state.tissueFilter = state.tissueFilter === tid ? "all" : tid;
    state.atlasInspectTissue = state.tissueFilter !== "all" ? state.tissueFilter : tid;
    state.visibleCount = PAGE_SIZE;
    renderActiveTissuePill();
    refreshCurrentView(true, false);
    updatePlantAtlas();
  }

  function findLoadedPaperById(pid) {
    return (
      state.cloudPapers.find((p) => p.id === pid) ||
      state.globalPapers.find((p) => p.id === pid) ||
      state.paperMap.get(pid) ||
      null
    );
  }

  function buildSoybeanSvgHtml() {
    return `
      <svg class="atlas-svg" id="soybeanAtlasSvg" viewBox="0 0 360 440" role="img" aria-label="交互式大豆 18 组织功能点亮植株图谱">
        <defs>
          <linearGradient id="atlasSkyBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f7fcf7" />
            <stop offset="100%" stop-color="#edf6ee" />
          </linearGradient>
          <linearGradient id="atlasSoilBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f3eadf" />
            <stop offset="100%" stop-color="#e3d2bd" />
          </linearGradient>
          <filter id="atlasGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="atlasGlowStrong" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- 背景：地上/土壤分层 -->
        <rect x="0" y="0" width="360" height="270" rx="10" fill="url(#atlasSkyBg)" />
        <rect x="0" y="270" width="360" height="170" rx="10" fill="url(#atlasSoilBg)" />
        <path d="M 0 270 Q 90 264 180 270 T 360 270" fill="none" stroke="#bda285" stroke-width="1.6" />
        <text x="10" y="264" font-size="9" fill="#8d745a">地表</text>
        <text x="10" y="284" font-size="9" fill="#8d745a">根际土壤</text>

        <!-- 引出虚线（解剖放大视窗连接） -->
        <line x1="68" y1="78" x2="94" y2="96" stroke="#85a492" stroke-width="1" stroke-dasharray="3 2" />
        <line x1="64" y1="194" x2="136" y2="188" stroke="#85a492" stroke-width="1" stroke-dasharray="3 2" />
        <line x1="212" y1="186" x2="244" y2="104" stroke="#85a492" stroke-width="1" stroke-dasharray="3 2" />
        <line x1="192" y1="340" x2="244" y2="346" stroke="#a68a6d" stroke-width="1" stroke-dasharray="3 2" />

        <!-- 18. 根际/菌根微生态（底层光晕） -->
        <g class="atlas-organ" data-tissue="rhizosphere">
          <path class="organ-fill organ-stroke" d="M 68 286 Q 140 274 214 288 Q 230 342 206 392 Q 140 430 74 390 Q 52 340 68 286 Z"
            fill="#10b981" fill-opacity="0.22" stroke="#059669" stroke-width="1.3" stroke-dasharray="4 3" />
          <path class="organ-stroke" d="M 76 312 Q 66 322 72 332 M 204 316 Q 214 326 206 338 M 88 378 Q 96 390 108 386 M 176 382 Q 186 394 196 386"
            fill="none" stroke="#059669" stroke-width="1.2" stroke-linecap="round" />
          <circle class="organ-fill" cx="72" cy="348" r="2.2" fill="#059669" />
          <circle class="organ-fill" cx="212" cy="356" r="2.2" fill="#059669" />
          <circle class="organ-fill" cx="102" cy="402" r="2.2" fill="#059669" />
          <circle class="organ-fill" cx="182" cy="400" r="2.2" fill="#059669" />
        </g>

        <!-- 13. 主根 -->
        <g class="atlas-organ" data-tissue="primary_root">
          <path class="organ-fill organ-stroke" d="M 135 273 Q 136 326 138 388 L 143 388 Q 145 326 146 273 Z"
            fill="#ca8a04" stroke="#854d0e" stroke-width="1.2" />
        </g>

        <!-- 14. 侧根 / 不定根 -->
        <g class="atlas-organ" data-tissue="lateral_root">
          <path class="organ-stroke" d="M 137 294 Q 112 300 84 318 M 114 302 Q 100 318 92 334" fill="none" stroke="#a16207" stroke-width="3.2" stroke-linecap="round" />
          <path class="organ-stroke" d="M 144 298 Q 170 304 198 320 M 168 306 Q 184 322 192 340" fill="none" stroke="#a16207" stroke-width="3.2" stroke-linecap="round" />
          <path class="organ-stroke" d="M 138 330 Q 112 342 82 364 M 112 345 Q 102 362 98 376" fill="none" stroke="#a16207" stroke-width="2.6" stroke-linecap="round" />
          <path class="organ-stroke" d="M 143 336 Q 168 348 196 368 M 168 352 Q 176 368 180 382" fill="none" stroke="#a16207" stroke-width="2.6" stroke-linecap="round" />
          <path class="organ-stroke" d="M 139 362 Q 124 374 114 388 M 142 364 Q 158 376 166 390" fill="none" stroke="#a16207" stroke-width="2.1" stroke-linecap="round" />
        </g>

        <!-- 15. 根尖 / 伸长区 -->
        <g class="atlas-organ" data-tissue="root_tip">
          <path class="organ-fill organ-stroke" d="M 137 385 Q 140 422 144 385 Z" fill="#14b8a6" stroke="#0f766e" stroke-width="1.3" />
          <circle class="organ-fill organ-stroke" cx="140.5" cy="404" r="6.5" fill="#14b8a6" fill-opacity="0.35" stroke="#0f766e" stroke-width="1.2" />
          <text x="150" y="416" font-size="9" fill="#0f766e" font-weight="600">根尖</text>
        </g>

        <!-- 17. 根瘤（固氮器官） -->
        <g class="atlas-organ" data-tissue="nodule">
          <circle class="organ-fill organ-stroke" cx="131" cy="296" r="6.5" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="151" cy="303" r="7.2" fill="#fb7185" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="114" cy="308" r="5.8" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="169" cy="312" r="6.2" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="132" cy="324" r="6.8" fill="#fb7185" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="150" cy="333" r="6" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="101" cy="322" r="5.2" fill="#fb7185" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="182" cy="326" r="5.5" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
          <circle class="organ-fill organ-stroke" cx="122" cy="346" r="5.4" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
        </g>

        <!-- 7. 下胚轴 / 根颈 -->
        <g class="atlas-organ" data-tissue="hypocotyl">
          <path class="organ-fill organ-stroke" d="M 134 242 Q 133 258 134 274 L 147 274 Q 148 258 147 242 Z"
            fill="#f59e0b" stroke="#b45309" stroke-width="1.3" />
          <text x="152" y="261" font-size="9" fill="#92400e" font-weight="600">下胚轴</text>
        </g>

        <!-- 5. 主茎 / 节间与分枝 -->
        <g class="atlas-organ" data-tissue="stem">
          <path class="organ-fill organ-stroke" d="M 136 58 L 144 58 L 146 244 L 135 244 Z" fill="#22c55e" stroke="#166534" stroke-width="1.3" />
          <!-- 侧分枝 -->
          <path class="organ-stroke" d="M 142 184 Q 168 164 182 132" fill="none" stroke="#16a34a" stroke-width="4.5" stroke-linecap="round" />
          <!-- 茎节 -->
          <ellipse class="organ-fill organ-stroke" cx="140.5" cy="96" rx="6" ry="3" fill="#16a34a" stroke="#14532d" stroke-width="1" />
          <ellipse class="organ-fill organ-stroke" cx="140.5" cy="160" rx="6.2" ry="3" fill="#16a34a" stroke="#14532d" stroke-width="1" />
          <ellipse class="organ-fill organ-stroke" cx="140.5" cy="216" rx="6.2" ry="3" fill="#16a34a" stroke="#14532d" stroke-width="1" />
        </g>

        <!-- 6. 维管束（主茎中柱通道 + 左侧横切放大镜） -->
        <g class="atlas-organ" data-tissue="vascular">
          <rect class="organ-fill organ-stroke" x="138.2" y="138" width="4.6" height="96" rx="2" fill="#0ea5e9" stroke="#0369a1" stroke-width="0.9" />
          <circle cx="44" cy="194" r="22" fill="#ffffff" stroke="#b8d5c5" stroke-width="1.3" />
          <circle class="organ-fill organ-stroke" cx="44" cy="194" r="15" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2" />
          <circle class="organ-fill organ-stroke" cx="44" cy="194" r="8" fill="#38bdf8" stroke="#0369a1" stroke-width="1.4" />
          <circle class="organ-fill" cx="36" cy="186" r="2.1" fill="#0284c7" />
          <circle class="organ-fill" cx="52" cy="186" r="2.1" fill="#0284c7" />
          <circle class="organ-fill" cx="36" cy="202" r="2.1" fill="#0284c7" />
          <circle class="organ-fill" cx="52" cy="202" r="2.1" fill="#0284c7" />
          <text x="44" y="227" text-anchor="middle" font-size="9" fill="#0369a1" font-weight="600">维管束</text>
        </g>

        <!-- 4. 叶柄 / 叶枕 -->
        <g class="atlas-organ" data-tissue="petiole">
          <path class="organ-stroke" d="M 136 96 Q 112 96 96 106" fill="none" stroke="#84cc16" stroke-width="4.5" stroke-linecap="round" />
          <path class="organ-stroke" d="M 145 94 Q 168 82 184 74" fill="none" stroke="#84cc16" stroke-width="4.5" stroke-linecap="round" />
          <path class="organ-stroke" d="M 136 160 Q 108 158 92 156" fill="none" stroke="#84cc16" stroke-width="4.5" stroke-linecap="round" />
          <circle class="organ-fill organ-stroke" cx="132" cy="96" r="3.4" fill="#a3e635" stroke="#4d7c0f" stroke-width="1" />
          <circle class="organ-fill organ-stroke" cx="149" cy="92" r="3.4" fill="#a3e635" stroke="#4d7c0f" stroke-width="1" />
          <circle class="organ-fill organ-stroke" cx="132" cy="160" r="3.4" fill="#a3e635" stroke="#4d7c0f" stroke-width="1" />
        </g>

        <!-- 2. 三出复叶（叶片/叶肉） -->
        <g class="atlas-organ" data-tissue="leaf">
          <!-- 左上三出复叶 -->
          <path class="organ-fill organ-stroke" d="M 96 106 C 84 88 54 90 48 108 C 56 124 84 124 96 106 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 98 104 C 90 84 102 68 116 74 C 122 86 112 102 98 104 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 96 108 C 82 114 78 134 92 138 C 106 136 108 118 96 108 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
          <!-- 右上三出复叶 -->
          <path class="organ-fill organ-stroke" d="M 184 74 C 196 52 224 54 228 72 C 218 90 194 88 184 74 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 182 72 C 172 54 182 38 198 44 C 204 56 194 70 182 72 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 185 76 C 194 86 212 96 204 108 C 190 108 180 92 185 76 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
          <!-- 左中三出复叶 -->
          <path class="organ-fill organ-stroke" d="M 92 156 C 78 138 48 140 42 158 C 52 174 78 174 92 156 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 94 154 C 86 136 100 122 112 130 C 116 142 106 154 94 154 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 92 158 C 78 166 76 184 90 188 C 102 184 104 168 92 158 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
        </g>

        <!-- 1. 茎尖 / 分生组织（顶芽 + 腋芽） -->
        <g class="atlas-organ" data-tissue="sam">
          <path class="organ-fill organ-stroke" d="M 140 24 C 130 38 130 52 136 58 L 144 58 C 150 52 150 38 140 24 Z" fill="#10b981" stroke="#047857" stroke-width="1.4" />
          <path class="organ-fill organ-stroke" d="M 140 34 C 126 30 120 44 134 52 Z" fill="#34d399" stroke="#047857" stroke-width="1.2" />
          <path class="organ-fill organ-stroke" d="M 140 34 C 154 30 160 44 146 52 Z" fill="#34d399" stroke="#047857" stroke-width="1.2" />
          <!-- 腋芽 -->
          <path class="organ-fill organ-stroke" d="M 144 156 C 152 146 158 150 152 160 Z" fill="#34d399" stroke="#047857" stroke-width="1.1" />
          <text x="140" y="18" text-anchor="middle" font-size="9" fill="#047857" font-weight="600">茎尖/分生组织</text>
        </g>

        <!-- 3. 气孔 / 表皮茸毛（左上放大镜） -->
        <g class="atlas-organ" data-tissue="stomata">
          <circle cx="44" cy="64" r="24" fill="#ffffff" stroke="#b8d5c5" stroke-width="1.3" />
          <circle class="organ-fill" cx="44" cy="64" r="20" fill="#cffafe" fill-opacity="0.7" />
          <!-- 两个保卫细胞 + 气孔裂口 -->
          <path class="organ-fill organ-stroke" d="M 44 50 C 31 50 31 78 44 78 C 39 71 39 57 44 50 Z" fill="#06b6d4" stroke="#0e7490" stroke-width="1.2" />
          <path class="organ-fill organ-stroke" d="M 44 50 C 57 50 57 78 44 78 C 49 71 49 57 44 50 Z" fill="#06b6d4" stroke="#0e7490" stroke-width="1.2" />
          <ellipse cx="44" cy="64" rx="2.6" ry="8" fill="#164e63" />
          <path class="organ-stroke" d="M 27 48 L 21 41 M 61 48 L 67 42" stroke="#0e7490" stroke-width="1.3" stroke-linecap="round" />
          <text x="44" y="99" text-anchor="middle" font-size="9" fill="#0e7490" font-weight="600">气孔/表皮</text>
        </g>

        <!-- 8. 花器官（蝶形花序） -->
        <g class="atlas-organ" data-tissue="flower">
          <g transform="translate(178, 128)">
            <ellipse class="organ-fill organ-stroke" cx="0" cy="-5" rx="7.5" ry="6.5" fill="#d946ef" stroke="#86198f" stroke-width="1.2" />
            <ellipse class="organ-fill organ-stroke" cx="-5" cy="2" rx="4.5" ry="4" fill="#f0abfc" stroke="#86198f" stroke-width="1" />
            <ellipse class="organ-fill organ-stroke" cx="5" cy="2" rx="4.5" ry="4" fill="#f0abfc" stroke="#86198f" stroke-width="1" />
            <circle cx="0" cy="0" r="2.2" fill="#fef08a" />
          </g>
          <g transform="translate(197, 118) scale(0.88)">
            <ellipse class="organ-fill organ-stroke" cx="0" cy="-5" rx="7.5" ry="6.5" fill="#c026d3" stroke="#86198f" stroke-width="1.2" />
            <ellipse class="organ-fill organ-stroke" cx="-5" cy="2" rx="4.5" ry="4" fill="#e879f9" stroke="#86198f" stroke-width="1" />
            <ellipse class="organ-fill organ-stroke" cx="5" cy="2" rx="4.5" ry="4" fill="#e879f9" stroke="#86198f" stroke-width="1" />
            <circle cx="0" cy="0" r="2.2" fill="#fef08a" />
          </g>
          <g transform="translate(206, 136) scale(0.82)">
            <ellipse class="organ-fill organ-stroke" cx="0" cy="-5" rx="7.5" ry="6.5" fill="#d946ef" stroke="#86198f" stroke-width="1.2" />
            <ellipse class="organ-fill organ-stroke" cx="-5" cy="2" rx="4.5" ry="4" fill="#f0abfc" stroke="#86198f" stroke-width="1" />
            <ellipse class="organ-fill organ-stroke" cx="5" cy="2" rx="4.5" ry="4" fill="#f0abfc" stroke="#86198f" stroke-width="1" />
            <circle cx="0" cy="0" r="2.2" fill="#fef08a" />
          </g>
          <text x="196" y="152" text-anchor="middle" font-size="9" fill="#86198f" font-weight="600">花器官</text>
        </g>

        <!-- 9. 豆荚 / 荚皮 -->
        <g class="atlas-organ" data-tissue="pod">
          <!-- 上豆荚 -->
          <path class="organ-fill organ-stroke" d="M 164 176 C 178 162 204 166 218 184 C 222 192 214 202 204 198 C 190 194 174 192 164 184 Z"
            fill="#84cc16" stroke="#3f6212" stroke-width="1.4" />
          <circle cx="179" cy="179" r="4.2" fill="#bef264" fill-opacity="0.7" />
          <circle cx="193" cy="182" r="4.5" fill="#bef264" fill-opacity="0.7" />
          <circle cx="207" cy="187" r="4.2" fill="#bef264" fill-opacity="0.7" />
          <!-- 下豆荚 -->
          <path class="organ-fill organ-stroke" d="M 160 194 C 174 198 192 212 198 232 C 196 240 184 240 178 230 C 170 218 162 208 158 198 Z"
            fill="#65a30d" stroke="#3f6212" stroke-width="1.4" />
          <circle cx="170" cy="208" r="3.8" fill="#bef264" fill-opacity="0.65" />
          <circle cx="182" cy="222" r="4.1" fill="#bef264" fill-opacity="0.65" />
          <text x="202" y="216" font-size="9" fill="#3f6212" font-weight="600">豆荚</text>
        </g>

        <!-- 右上放大视窗：籽粒纵切（种皮 / 子叶 / 胚） -->
        <rect x="244" y="24" width="106" height="140" rx="12" fill="#ffffff" fill-opacity="0.92" stroke="#c8decb" stroke-width="1.2" />
        <text x="297" y="40" text-anchor="middle" font-size="9.5" fill="#2c4a38" font-weight="700">籽粒纵切放大</text>

        <!-- 10. 种皮 / 种脐 -->
        <g class="atlas-organ" data-tissue="seed_coat">
          <path class="organ-fill organ-stroke" d="M 299 52 C 325 52 339 74 337 102 C 335 129 318 145 296 145 C 276 145 262 131 262 104 C 262 77 274 52 299 52 Z"
            fill="#d97706" stroke="#92400e" stroke-width="1.8" />
          <!-- 种脐 -->
          <ellipse class="organ-fill" cx="264" cy="102" rx="3.2" ry="9" fill="#78350f" />
          <text x="331" y="61" text-anchor="end" font-size="8.5" fill="#92400e" font-weight="600">种皮</text>
        </g>

        <!-- 11. 子叶（贮藏组织） -->
        <g class="atlas-organ" data-tissue="cotyledon">
          <path class="organ-fill organ-stroke" d="M 299 60 C 319 60 329 78 327 101 C 325 122 313 136 296 136 C 282 136 271 124 271 103 C 271 83 280 60 299 60 Z"
            fill="#facc15" stroke="#ca8a04" stroke-width="1.3" />
          <circle cx="305" cy="84" r="3.2" fill="#fef08a" />
          <circle cx="314" cy="102" r="3.6" fill="#fef08a" />
          <circle cx="303" cy="118" r="3" fill="#fef08a" />
          <text x="307" y="103" text-anchor="middle" font-size="9" fill="#854d0e" font-weight="700">子叶</text>
        </g>

        <!-- 12. 胚 / 胚轴萌发核心 -->
        <g class="atlas-organ" data-tissue="embryo">
          <path class="organ-fill organ-stroke" d="M 275 78 C 268 92 268 112 277 125 C 282 128 286 122 282 114 C 277 104 277 92 284 82 C 282 76 277 75 275 78 Z"
            fill="#f97316" stroke="#9a3412" stroke-width="1.3" />
          <path class="organ-fill organ-stroke" d="M 282 81 C 287 74 294 75 290 84 Z" fill="#fb923c" stroke="#9a3412" stroke-width="1" />
          <text x="279" y="157" text-anchor="middle" font-size="8.5" fill="#9a3412" font-weight="600">胚/胚根</text>
        </g>

        <!-- 右下放大视窗：根毛放大 -->
        <rect x="244" y="292" width="106" height="120" rx="12" fill="#ffffff" fill-opacity="0.92" stroke="#d8c6b2" stroke-width="1.2" />
        <text x="297" y="308" text-anchor="middle" font-size="9.5" fill="#5a432c" font-weight="700">根毛放大</text>

        <!-- 16. 根毛 -->
        <g class="atlas-organ" data-tissue="root_hair">
          <!-- 根表皮段 -->
          <rect x="290" y="318" width="14" height="82" rx="6" fill="#d6b48c" stroke="#9a744d" stroke-width="1.2" />
          <!-- 两侧纤细根毛 -->
          <path class="organ-stroke" d="M 290 328 C 276 326 266 322 256 324 M 290 344 C 274 345 264 340 254 346 M 290 362 C 276 364 266 360 256 366 M 290 380 C 278 382 268 380 260 386"
            fill="none" stroke="#0d9488" stroke-width="2.6" stroke-linecap="round" />
          <path class="organ-stroke" d="M 304 332 C 318 330 328 326 338 330 M 304 350 C 320 350 330 346 340 352 M 304 368 C 318 370 328 368 338 374 M 304 386 C 316 388 326 386 334 392"
            fill="none" stroke="#0d9488" stroke-width="2.6" stroke-linecap="round" />
          <!-- 侵染线/卷曲微点 -->
          <circle class="organ-fill" cx="256" cy="346" r="2.6" fill="#14b8a6" />
          <circle class="organ-fill" cx="340" cy="352" r="2.6" fill="#14b8a6" />
          <circle class="organ-fill" cx="256" cy="366" r="2.2" fill="#14b8a6" />
          <text x="297" y="407" text-anchor="middle" font-size="8.5" fill="#0f766e" font-weight="600">点击筛根毛文献</text>
        </g>
      </svg>
    `;
  }

  let atlasDomReady = false;
  function ensureAtlasDom() {
    if (!els.plantAtlasRoot || atlasDomReady) return;
    atlasDomReady = true;
    els.plantAtlasRoot.innerHTML = `
      <button class="plant-atlas-fab hidden" id="atlasFab" type="button" aria-label="展开大豆植株功能图谱">
        <span class="pulse-dot" aria-hidden="true"></span>
        <span>大豆植株图谱</span>
        <span class="atlas-fab-badge" id="atlasFabBadge">0/18 已点亮</span>
      </button>

      <aside class="plant-atlas-dock" id="atlasDock" aria-label="大豆功能组织点亮图谱">
        <div class="atlas-header">
          <div class="atlas-title-wrap">
            <span class="atlas-title">大豆功能植株图谱</span>
            <span class="atlas-lit-pill" id="atlasLitPill">0/18 已点亮</span>
          </div>
          <div class="atlas-head-btns">
            <button class="atlas-icon-btn" id="atlasExpandBtn" type="button">放大</button>
            <button class="atlas-icon-btn" id="atlasCloseBtn" type="button">收起</button>
          </div>
        </div>

        <div class="atlas-search-wrap">
          <div class="atlas-search-row">
            <input id="atlasSearchInput" type="search" placeholder="输入基因/功能点亮对应组织（如 GmFT2a）..." autocomplete="off" />
            <button class="atlas-search-btn" id="atlasSearchBtn" type="button">点亮</button>
          </div>
          <div class="atlas-quick-genes" id="atlasQuickGenes">
            <span class="atlas-quick-lbl">示例：</span>
            ${QUICK_ATLAS_GENES.map((g) => `<button class="atlas-gene-chip" data-atlas-gene="${esc(g)}" type="button">${esc(g)}</button>`).join("")}
          </div>
        </div>

        <div class="atlas-status-bar" id="atlasStatusBar">
          <span class="atlas-status-text" id="atlasStatusText">正在加载 18 组织功能图谱...</span>
          <button class="atlas-reset-btn hidden" id="atlasResetBtn" type="button">返回全库</button>
        </div>

        <div class="atlas-body">
          <div class="atlas-stage" id="atlasStage">
            ${buildSoybeanSvgHtml()}
            <div class="atlas-tooltip hidden" id="atlasTooltip"></div>
            <div class="atlas-legend">
              <span>点击组织筛文献 · 悬停卡片即点亮</span>
              <span class="atlas-legend-scale">
                <span>未研究</span>
                <span class="atlas-scale-bar"></span>
                <span>高热</span>
              </span>
            </div>
          </div>

          <div class="atlas-side" id="atlasSide">
            <div id="atlasZonesWrap"></div>
            <div class="atlas-detail-card" id="atlasDetailCard"></div>
          </div>
        </div>
      </aside>
    `;

    const fab = document.getElementById("atlasFab");
    const dock = document.getElementById("atlasDock");
    const expandBtn = document.getElementById("atlasExpandBtn");
    const closeBtn = document.getElementById("atlasCloseBtn");
    const searchInput = document.getElementById("atlasSearchInput");
    const searchBtn = document.getElementById("atlasSearchBtn");
    const resetBtn = document.getElementById("atlasResetBtn");
    const svg = document.getElementById("soybeanAtlasSvg");

    fab.addEventListener("click", () => {
      state.atlasOpen = true;
      updatePlantAtlas();
    });
    closeBtn.addEventListener("click", () => {
      state.atlasOpen = false;
      updatePlantAtlas();
    });
    expandBtn.addEventListener("click", () => {
      state.atlasExpanded = !state.atlasExpanded;
      updatePlantAtlas();
    });

    const triggerAtlasSearch = (val) => {
      state.atlasPinnedPaper = null;
      state.atlasHoverPaper = null;
      state.search = val.trim();
      els.searchInput.value = state.search;
      state.visibleCount = PAGE_SIZE;
      refreshCurrentView(true, true);
    };

    searchBtn.addEventListener("click", () => triggerAtlasSearch(searchInput.value));
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") triggerAtlasSearch(searchInput.value);
    });

    dock.addEventListener("click", (e) => {
      const geneBtn = e.target.closest("[data-atlas-gene]");
      if (geneBtn) {
        searchInput.value = geneBtn.dataset.atlasGene;
        triggerAtlasSearch(geneBtn.dataset.atlasGene);
        return;
      }
      const chipBtn = e.target.closest("[data-atlas-chip]");
      if (chipBtn) {
        toggleTissueFilter(chipBtn.dataset.atlasChip);
        return;
      }
    });

    resetBtn.addEventListener("click", () => {
      if (state.atlasPinnedPaper) {
        state.atlasPinnedPaper = null;
        renderPapers();
        updatePlantAtlas();
        return;
      }
      state.tissueFilter = "all";
      state.search = "";
      els.searchInput.value = "";
      searchInput.value = "";
      state.visibleCount = PAGE_SIZE;
      refreshCurrentView(true, true);
    });

    svg.addEventListener("mousemove", (e) => {
      const organ = e.target.closest("[data-tissue]");
      const tid = organ ? organ.dataset.tissue : null;
      if (tid !== state.atlasHoverTissue) {
        state.atlasHoverTissue = tid;
        renderAtlasTooltip();
        renderAtlasDetail();
      }
    });
    svg.addEventListener("mouseleave", () => {
      if (state.atlasHoverTissue) {
        state.atlasHoverTissue = null;
        renderAtlasTooltip();
        renderAtlasDetail();
      }
    });
    svg.addEventListener("click", (e) => {
      const organ = e.target.closest("[data-tissue]");
      if (!organ) return;
      toggleTissueFilter(organ.dataset.tissue);
    });
  }

  function renderAtlasTooltip() {
    const tip = document.getElementById("atlasTooltip");
    if (!tip) return;
    const tid = state.atlasHoverTissue;
    if (!tid || !TISSUE_MAP[tid]) {
      tip.classList.add("hidden");
      return;
    }
    const td = TISSUE_MAP[tid];
    const focusPaper = state.atlasPinnedPaper || state.atlasHoverPaper;
    const counts = state.atlasData.counts || {};
    const aiCounts = state.atlasData.aiCounts || {};
    const cnt = Number(counts[tid] || 0);
    const aiCnt = Number(aiCounts[tid] || 0);
    const inPaper = focusPaper ? getPaperTissues(focusPaper).includes(tid) : false;

    tip.classList.remove("hidden");
    tip.innerHTML = `
      <div><strong>${esc(td.name)}</strong></div>
      <div style="opacity:.82;font-size:10.5px;">${esc(td.en)}</div>
      <div style="margin-top:3px;">
        ${focusPaper
          ? (inPaper ? "当前文献已研究该组织" : "当前文献未涉及该组织")
          : (cnt > 0
              ? `已点亮：<b>${cnt.toLocaleString()}</b> 篇相关文献${aiCnt > 0 ? `（AI验证 ${aiCnt}）` : ""}`
              : "当前检索条件下暂无研究（未点亮）")}
      </div>
    `;
  }

  function renderAtlasDetail() {
    const card = document.getElementById("atlasDetailCard");
    if (!card) return;
    const focusPaper = state.atlasPinnedPaper || state.atlasHoverPaper;
    const counts = state.atlasData.counts || {};
    const aiCounts = state.atlasData.aiCounts || {};
    const evidenceMap = state.atlasData.evidence || {};

    if (focusPaper && !state.atlasHoverTissue) {
      const tids = getPaperTissues(focusPaper);
      card.innerHTML = `
        <div class="atlas-detail-head">
          <strong>单篇文献组织点亮</strong>
          <span class="muted">${tids.length} 个组织</span>
        </div>
        <div class="atlas-detail-desc">${esc(focusPaper.cnTitle || focusPaper.title)}</div>
        <div class="atlas-chip-grid">
          ${tids.map((id) => TISSUE_MAP[id]
            ? `<button class="atlas-chip is-paper-focus" data-atlas-chip="${esc(id)}" type="button">${esc(TISSUE_MAP[id].name)}</button>`
            : "").join("")}
        </div>
      `;
      return;
    }

    const activeTid =
      state.atlasHoverTissue ||
      (state.tissueFilter !== "all" ? state.tissueFilter : null) ||
      state.atlasInspectTissue ||
      TISSUE_DEFS.slice().sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))[0]?.id;

    const td = TISSUE_MAP[activeTid];
    if (!td) return;
    const cnt = Number(counts[td.id] || 0);
    const aiCnt = Number(aiCounts[td.id] || 0);
    const evs = evidenceMap[td.id] || [];

    card.innerHTML = `
      <div class="atlas-detail-head">
        <strong><span class="tissue-dot" style="background:${td.color};margin-right:5px;"></span>${esc(td.name)}</strong>
        <span class="muted">${cnt.toLocaleString()} 篇${aiCnt > 0 ? ` · AI ${aiCnt}` : ""}</span>
      </div>
      <div class="atlas-detail-desc">${esc(td.desc)}</div>
      ${evs.length
        ? `<div class="atlas-ev-list">${evs
            .map(
              (ev) => `<div class="atlas-ev-item">
                <a href="${esc(ev.url || "#")}" target="_blank" rel="noopener noreferrer">${esc(ev.title)}</a>
                ${ev.evidence ? `<div class="atlas-ev-note">AI功能证据：${esc(ev.evidence)}</div>` : `<div class="atlas-ev-note">${esc(ev.journal)} · ${esc(ev.pubDate)} · 被引 ${ev.citations}</div>`}
              </div>`
            )
            .join("")}</div>`
        : `<div class="muted" style="font-size:11px;">${cnt > 0 ? "点击植株上该组织或标签，即可直接筛选对应文献；搜索基因可查看功能证据。" : "该检索条件下此组织尚未被点亮（潜在研究空白）。"}</div>`}
    `;
  }

  function updatePlantAtlas() {
    ensureAtlasDom();
    const fab = document.getElementById("atlasFab");
    const dock = document.getElementById("atlasDock");
    if (!fab || !dock) return;

    dock.classList.toggle("hidden", !state.atlasOpen);
    dock.classList.toggle("is-expanded", state.atlasExpanded);
    fab.classList.toggle("hidden", state.atlasOpen);

    const expandBtn = document.getElementById("atlasExpandBtn");
    if (expandBtn) expandBtn.textContent = state.atlasExpanded ? "还原" : "放大";

    const searchInput = document.getElementById("atlasSearchInput");
    if (searchInput && document.activeElement !== searchInput) {
      searchInput.value = state.search;
    }

    const focusPaper = state.atlasPinnedPaper || state.atlasHoverPaper;
    const focusSet = focusPaper ? new Set(getPaperTissues(focusPaper)) : null;
    const counts = state.atlasData.counts || {};
    const maxCnt = Math.max(1, ...TISSUE_DEFS.map((t) => Number(counts[t.id] || 0)));
    const litTotal = focusSet
      ? focusSet.size
      : TISSUE_DEFS.filter((t) => Number(counts[t.id] || 0) > 0).length;

    const litLabel = `${litTotal}/${TISSUE_DEFS.length} 已点亮`;
    const litPill = document.getElementById("atlasLitPill");
    const fabBadge = document.getElementById("atlasFabBadge");
    if (litPill) litPill.textContent = litLabel;
    if (fabBadge) fabBadge.textContent = litLabel;

    // Quick gene highlight
    for (const btn of dock.querySelectorAll("[data-atlas-gene]")) {
      btn.classList.toggle("active", state.search.trim().toLowerCase() === btn.dataset.atlasGene.toLowerCase());
    }

    // Status bar
    const statusBar = document.getElementById("atlasStatusBar");
    const statusText = document.getElementById("atlasStatusText");
    const resetBtn = document.getElementById("atlasResetBtn");
    if (statusBar && statusText && resetBtn) {
      statusBar.classList.toggle("is-paper-mode", Boolean(focusPaper));
      if (state.atlasPinnedPaper) {
        statusText.textContent = `已锁定单篇：${(state.atlasPinnedPaper.cnTitle || state.atlasPinnedPaper.title).slice(0, 26)}...`;
        resetBtn.textContent = "解除锁定";
        resetBtn.classList.remove("hidden");
      } else if (state.atlasHoverPaper) {
        statusText.textContent = `预览单篇组织：${(state.atlasHoverPaper.cnTitle || state.atlasHoverPaper.title).slice(0, 24)}...`;
        resetBtn.classList.add("hidden");
      } else if (state.atlasLoading) {
        statusText.textContent = "正在计算组织功能点亮图谱...";
        resetBtn.classList.add("hidden");
      } else if (state.search.trim()) {
        statusText.textContent = `「${state.search.trim()}」命中 ${Number(state.atlasData.matchedPapers || 0).toLocaleString()} 篇 · 点亮 ${litTotal} 个组织`;
        resetBtn.textContent = "清空检索";
        resetBtn.classList.remove("hidden");
      } else if (state.tissueFilter !== "all" && TISSUE_MAP[state.tissueFilter]) {
        statusText.textContent = `正在筛选「${TISSUE_MAP[state.tissueFilter].name}」相关文献`;
        resetBtn.textContent = "显示全部";
        resetBtn.classList.remove("hidden");
      } else {
        statusText.textContent = `全库 ${Number(state.atlasData.matchedPapers || state.cloudStats?.total || state.papers.length).toLocaleString()} 篇 · 18 细分组织实时点亮`;
        resetBtn.classList.add("hidden");
      }
    }

    // Update SVG organs
    const svg = document.getElementById("soybeanAtlasSvg");
    if (svg) {
      for (const el of svg.querySelectorAll(".atlas-organ[data-tissue]")) {
        const tid = el.dataset.tissue;
        const cnt = Number(counts[tid] || 0);
        el.classList.remove("is-lit", "is-unlit", "is-dim", "is-selected", "is-paper-focus");

        if (focusSet) {
          if (focusSet.has(tid)) {
            el.classList.add("is-paper-focus");
            el.style.setProperty("--lit-opacity", "1");
          } else {
            el.classList.add("is-dim");
          }
        } else if (cnt > 0) {
          const ratio = Math.log1p(cnt) / Math.log1p(maxCnt);
          const op = (0.45 + 0.55 * ratio).toFixed(2);
          el.style.setProperty("--lit-opacity", op);
          el.classList.add("is-lit");
          if (state.tissueFilter === tid) {
            el.classList.add("is-selected");
          } else if (state.tissueFilter !== "all") {
            el.classList.add("is-dim");
          }
        } else {
          el.classList.add("is-unlit");
        }
      }
    }

    // Render grouped 18-tissue chips
    const zonesWrap = document.getElementById("atlasZonesWrap");
    if (zonesWrap) {
      zonesWrap.innerHTML = TISSUE_ZONES.map((z) => {
        const items = TISSUE_DEFS.filter((t) => t.zone === z.id);
        return `<div class="atlas-zone-block">
          <div class="atlas-zone-title">${esc(z.title)}</div>
          <div class="atlas-chip-grid">
            ${items
              .map((t) => {
                const cnt = Number(counts[t.id] || 0);
                const inFocus = focusSet ? focusSet.has(t.id) : false;
                const cls = [
                  "atlas-chip",
                  inFocus ? "is-paper-focus" : cnt > 0 ? "is-lit" : "",
                  state.tissueFilter === t.id ? "is-selected" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return `<button class="${cls}" data-atlas-chip="${esc(t.id)}" type="button" title="${esc(t.name)}（${cnt} 篇）">
                  <span class="tissue-dot" style="background:${inFocus || cnt > 0 ? t.color : "#b5c2b8"}"></span>
                  <span>${esc(t.short)}</span>
                  <span class="atlas-chip-cnt">${cnt > 0 ? cnt.toLocaleString() : "0"}</span>
                </button>`;
              })
              .join("")}
          </div>
        </div>`;
      }).join("");
    }

    renderAtlasTooltip();
    renderAtlasDetail();
  }

  // Event wiring
  els.sidebarNav.addEventListener("click", (e) => {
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

  els.paperList.addEventListener("mouseover", (e) => {
    if (state.atlasPinnedPaper) return;
    const card = e.target.closest(".paper-card[data-paper-id]");
    const pid = card ? card.dataset.paperId : null;
    if ((state.atlasHoverPaper && state.atlasHoverPaper.id) === pid) return;
    state.atlasHoverPaper = pid ? findLoadedPaperById(pid) : null;
    updatePlantAtlas();
  });

  els.paperList.addEventListener("mouseleave", () => {
    if (state.atlasHoverPaper && !state.atlasPinnedPaper) {
      state.atlasHoverPaper = null;
      updatePlantAtlas();
    }
  });

  document.addEventListener("click", (e) => {
    const clearTissueBtn = e.target.closest("[data-clear-tissue]");
    if (clearTissueBtn) {
      state.tissueFilter = "all";
      state.visibleCount = PAGE_SIZE;
      renderActiveTissuePill();
      refreshCurrentView(true, false);
      updatePlantAtlas();
      return;
    }

    const tissueTagBtn = e.target.closest("[data-tissue-filter]");
    if (tissueTagBtn) {
      toggleTissueFilter(tissueTagBtn.dataset.tissueFilter);
      return;
    }

    const pinBtn = e.target.closest("[data-pin-paper]");
    if (pinBtn) {
      const pid = pinBtn.dataset.pinPaper;
      if (state.atlasPinnedPaper && state.atlasPinnedPaper.id === pid) {
        state.atlasPinnedPaper = null;
      } else {
        state.atlasPinnedPaper = findLoadedPaperById(pid);
        state.atlasOpen = true;
      }
      renderPapers();
      updatePlantAtlas();
      return;
    }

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
    refreshTissueAtlas();
  } else {
    renderAll();
    refreshTissueAtlas();
  }
})();
