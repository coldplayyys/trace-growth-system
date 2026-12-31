(() => {
  "use strict";

  const STORAGE_KEY = "trace-growth-os-v1";
  const DAY_MS = 24 * 60 * 60 * 1000;

  const VIEW_META = {
    overview: { kicker: "OVERVIEW / 01", title: "今日总览" },
    week: { kicker: "WEEK / 02", title: "本周计划" },
    people: { kicker: "CONNECTION NETWORK / 03", title: "Connection" },
    profile: { kicker: "PERSONAL ARCHIVE / 04", title: "个人档案" }
  };

  const PROJECT_META = {
    work: { label: "工作", color: "#a64c34", bg: "rgba(166, 76, 52, .1)" },
    life: { label: "生活", color: "#3f7060", bg: "rgba(63, 112, 96, .1)" },
    growth: { label: "成长", color: "#416a7e", bg: "rgba(65, 106, 126, .1)" }
  };

  const TOPIC_META = {
    work: [
      { value: "industry_research", label: "行业研究" },
      { value: "product", label: "产品" },
      { value: "job", label: "职业机会" },
      { value: "project", label: "项目" },
      { value: "collaboration", label: "沟通协作" },
      { value: "career_review", label: "工作复盘" }
    ],
    life: [
      { value: "health", label: "健康" },
      { value: "family", label: "家庭" },
      { value: "home", label: "居住" },
      { value: "finance", label: "财务" },
      { value: "social", label: "社交" },
      { value: "errands", label: "日常事务" },
      { value: "leisure", label: "兴趣娱乐" }
    ],
    growth: [
      { value: "reading", label: "阅读" },
      { value: "course", label: "课程学习" },
      { value: "writing", label: "写作" },
      { value: "research", label: "研究" },
      { value: "reflection", label: "反思复盘" },
      { value: "practice", label: "技能练习" }
    ]
  };

  const GROWTH_TRACK_META = {
    health_life: { label: "健康生活", color: "#3f7060" },
    learning: { label: "阅读学习", color: "#416a7e" },
    work: { label: "工作事业", color: "#a64c34" },
    output: { label: "作品输出", color: "#8a7048" },
    growth: { label: "成长积累", color: "#725a79" },
    social: { label: "社交关系", color: "#52766d" }
  };

  const TRACK_TASK_DEFAULTS = {
    health_life: { project: "life", topic: "health" },
    learning: { project: "growth", topic: "reading" },
    work: { project: "work", topic: "job" },
    output: { project: "work", topic: "project" },
    growth: { project: "growth", topic: "reflection" },
    social: { project: "life", topic: "social" }
  };

  function defaultLifePortfolio() {
    return {
      horizon: "未来 12 个月",
      northStar: "持续创造对他人有价值、也能让自己保持成长的作品。",
      thesis: "用健康、关系、专业能力与作品输出，构建可持续的个人成长系统。",
      principles: [
        "先守住健康、关系与判断力，再追求速度和产出。",
        "用真实作品验证能力，用持续行动积累复利。",
        "从用户研究出发，把洞察转成清晰的产品判断。",
        "保持长期视角，在具体生活与工作中持续创造价值。"
      ],
      accounts: [
        {
          id: "health",
          title: "健康底盘",
          statement: "保持稳定作息与可持续的生活节律。",
          metric: "睡眠节律 · 每周运动",
          growthTrack: "health_life"
        },
        {
          id: "engine",
          title: "专业能力",
          statement: "形成可验证的专业能力，为团队和用户稳定创造价值。",
          metric: "代表作品 · 可迁移能力",
          growthTrack: "work"
        },
        {
          id: "relations",
          title: "关系与环境",
          statement: "维护真诚、健康、能够彼此支持的关系网络。",
          metric: "重要关系不断线 · 彼此能看见与支持",
          growthTrack: "social"
        },
        {
          id: "craft",
          title: "热爱与作品",
          statement: "持续研究用户与真实场景，把洞察转化为作品。",
          metric: "用户研究 · 内容输出 · 产品实践",
          growthTrack: "output"
        },
        {
          id: "legacy",
          title: "长期价值",
          statement: "把个人成长放进更长期的社会与组织价值中。",
          metric: "长期网络 · 可持续贡献",
          growthTrack: "growth"
        }
      ]
    };
  }

  function normalizeLifePortfolio(raw = {}) {
    const defaults = defaultLifePortfolio();
    const incomingAccounts = Array.isArray(raw.accounts) ? raw.accounts : [];
    return {
      ...defaults,
      ...(raw || {}),
      principles: Array.isArray(raw?.principles) ? raw.principles : defaults.principles,
      accounts: defaults.accounts.map((account) => ({
        ...account,
        ...(incomingAccounts.find((item) => item.id === account.id) || {})
      }))
    };
  }

  const LEGACY_DOMAIN_MAP = {
    self: "growth",
    reading: "growth",
    career: "work",
    people: "life"
  };

  const TASK_PRIORITIES = {
    p0: { key: "p0", label: "P0", title: "必须完成", rank: 0, color: "#b7422c", bg: "rgba(223, 101, 69, .14)" },
    p1: { key: "p1", label: "P1", title: "应该完成", rank: 1, color: "#3f7060", bg: "rgba(63, 112, 96, .12)" },
    p2: { key: "p2", label: "P2", title: "可延后", rank: 2, color: "#6d6257", bg: "rgba(109, 98, 87, .12)" }
  };

  const LEGACY_PRIORITY_MAP = { high: "p0", medium: "p1", low: "p2" };

  function normalizeTaskPriority(value) {
    const key = String(value || "").toLowerCase().replace(/\s+/g, "");
    return TASK_PRIORITIES[key] ? key : (LEGACY_PRIORITY_MAP[key] || "p1");
  }

  function taskPriorityMeta(task) {
    return TASK_PRIORITIES[normalizeTaskPriority(task?.priority)];
  }

  function taskPriorityBadge(task) {
    const meta = taskPriorityMeta(task);
    return `<span class="priority-badge priority-${meta.key}" title="${meta.title}">${meta.label}</span>`;
  }

  function normalizeWeeklyRewards(value) {
    const source = value && typeof value === "object" ? value : {};
    return Object.entries(source).reduce((rewards, [rawDate, rawReward]) => {
      const date = String(rawDate || "").slice(0, 10);
      if (!parseISO(date) || !rawReward || typeof rawReward !== "object") return rewards;
      rewards[date] = {
        text: String(rawReward.text || "").trim(),
        threshold: clamp(Math.round(Number(rawReward.threshold) || 80), 0, 100),
        claimed: Boolean(rawReward.claimed),
        updatedAt: rawReward.updatedAt || ""
      };
      return rewards;
    }, {});
  }

  const CONTACT_COLORS = [
    { color: "#d7e77c", text: "#173f36" },
    { color: "#a7d6cd", text: "#173f36" },
    { color: "#efad99", text: "#4e261e" },
    { color: "#b9c6df", text: "#243348" },
    { color: "#d7c4db", text: "#463149" },
    { color: "#d9d3bd", text: "#413d31" }
  ];

  const CONNECTION_LAYER_META = {
    family: { label: "亲友层", color: "#d7e77c", bg: "rgba(215, 231, 124, .24)", priority: 0 },
    keyPartner: { label: "重要伙伴", color: "#df6545", bg: "rgba(223, 101, 69, .12)", priority: 1 },
    friends: { label: "朋友", color: "#7eaabd", bg: "rgba(126, 170, 189, .16)", priority: 2 },
    acquaintances: { label: "认识的人", color: "#a89a8e", bg: "rgba(168, 154, 142, .16)", priority: 3 }
  };

  const RELATION_CATEGORY_PRIORITY = {
    family: 0,
    partner: 1,
    business: 1,
    mentor: 1,
    career: 1,
    friend: 2,
    classmate: 2,
    community: 2
  };

  const MBTI_TYPES = [
    "未知", "INTJ", "INTP", "ENTJ", "ENTP",
    "INFJ", "INFP", "ENFJ", "ENFP",
    "ISTJ", "ISFJ", "ESTJ", "ESFJ",
    "ISTP", "ISFP", "ESTP", "ESFP"
  ];

  const REVIEW_FACTORS = [
    { value: "body", label: "身体" },
    { value: "work", label: "工作推进" },
    { value: "relations", label: "关系" },
    { value: "emotion", label: "情绪" },
    { value: "environment", label: "环境" },
    { value: "output", label: "作品" }
  ];

  const EVENT_TYPES = {
    event: "日程",
    career: "重要节点",
    people: "见面 / 联系",
    focus: "专注时段"
  };

  function inferTaskTopic(task) {
    const byId = {
      "task-morning": "reflection",
      "task-report": "industry_research",
      "task-portfolio": "product",
      "task-thanks": "social",
      "task-read": "reading",
      "task-resume": "job",
      "task-coffee": "social",
      "task-week-review": "reflection",
      "task-yesterday": "career_review",
      "task-read-finished": "reading",
      "task-long": "research"
    };
    if (byId[task.id]) return byId[task.id];
    const text = `${task.title || ""} ${task.project || ""}`;
    if (/面试|简历|投递|岗位|求职|招聘/i.test(text)) return "job";
    if (/产品|需求|原型|体验/i.test(text)) return "product";
    if (/产业|政策|行业/i.test(text)) return "industry_research";
    if (/读|书|章节|笔记/i.test(text)) return "reading";
    if (/课程|学习|练习/i.test(text)) return "course";
    if (/写作|文章|复盘/i.test(text)) return "writing";
    if (/研究|论文|数据/i.test(text)) return "research";
    if (/家|父母|亲人/i.test(text)) return "family";
    if (/运动|健康|睡眠|跑步/i.test(text)) return "health";
    if (/财务|账单|预算|房租/i.test(text)) return "finance";
    if (/朋友|联系人|老师|见面|聊天/i.test(text)) return "social";
    const domain = LEGACY_DOMAIN_MAP[task.project] || task.project || "growth";
    return TOPIC_META[domain]?.[0]?.value || "reflection";
  }

  function inferGrowthTrack(task) {
    if (GROWTH_TRACK_META[task.growthTrack]) return task.growthTrack;
    const text = `${task.title || ""} ${task.topic || ""} ${task.questionId || ""}`;
    const topic = task.topic || inferTaskTopic(task);

    if (task.linkedType === "people" || ["family", "social"].includes(topic)) return "social";
    if (task.linkedType === "reading" || ["reading", "course"].includes(topic)) return "learning";
    if (/作品|输出|咨询|方案|知识图谱|用户研究|消费者|消费者行为|IP|企划|产品化|原型|案例|报告|视频|剪辑/i.test(text)) return "output";
    if (["health", "home", "finance", "errands", "leisure"].includes(topic)) return "health_life";
    if (task.linkedType === "career" || ["job", "industry_research", "product", "collaboration", "career_review"].includes(topic)) return "work";
    if (/健康|睡眠|早睡|早起|运动|跑步|吃饭|体检|身体/i.test(text)) return "health_life";
    if (/读书|阅读|课程|学习|章节|笔记/i.test(text)) return "learning";
    if (/朋友|家人|老师|见面|聊天|联系|请教|发展对象|合作伙伴/i.test(text)) return "social";
    return "growth";
  }

  function normalizeTaskClassification(task) {
    const candidateProject = PROJECT_META[task.project]
      ? task.project
      : (LEGACY_DOMAIN_MAP[task.project] || "growth");
    const topic = task.topic || inferTaskTopic({ ...task, project: candidateProject });
    const topicDomain = Object.keys(TOPIC_META).find((domain) =>
      TOPIC_META[domain].some((item) => item.value === topic)
    );
    const project = topicDomain && !TOPIC_META[candidateProject]?.some((item) => item.value === topic)
      ? topicDomain
      : candidateProject;
    return {
      ...task,
      project,
      topic,
      growthTrack: inferGrowthTrack({ ...task, project, topic }),
      priority: normalizeTaskPriority(task.priority)
    };
  }

  function inferConnectionLayer(contact) {
    if (CONNECTION_LAYER_META[contact.connectionLayer]) return contact.connectionLayer;
    if (contact.category === "family") return "family";
    if (["partner", "business", "career", "mentor"].includes(contact.category)) return "keyPartner";
    if (["friend", "classmate", "community"].includes(contact.category)) return "friends";
    if (contact.core) return "keyPartner";
    return "acquaintances";
  }

  function normalizeConnectionContact(contact) {
    const connectionLayer = inferConnectionLayer(contact);
    return {
      ...contact,
      connectionLayer,
      core: connectionLayer === "keyPartner" || Boolean(contact.core),
      mbti: contact.mbti || "未知",
      needs: contact.needs || "",
      iCanOffer: contact.iCanOffer || "",
      theyCanOffer: contact.theyCanOffer || "",
      empathyNote: contact.empathyNote || "",
      focusFive: Boolean(contact.focusFive)
    };
  }

  function connectionPriority(contact) {
    return RELATION_CATEGORY_PRIORITY[contact.category] ?? 3;
  }

  function compareConnections(a, b) {
    const layerPriority = (CONNECTION_LAYER_META[inferConnectionLayer(a)]?.priority ?? 9)
      - (CONNECTION_LAYER_META[inferConnectionLayer(b)]?.priority ?? 9);
    if (layerPriority !== 0) return layerPriority;
    const categoryPriority = connectionPriority(a) - connectionPriority(b);
    if (categoryPriority !== 0) return categoryPriority;
    return String(a.nextFollowUp || "9999").localeCompare(String(b.nextFollowUp || "9999"));
  }

  function reviewFor(type, date) {
    return (state.reviews || []).find((review) => review.type === type && review.date === date);
  }

  function reviewScoreMeta(score) {
    const value = Number(score);
    if (Number.isNaN(value)) return { label: "未评", color: "#8d9994", bg: "rgba(141, 153, 148, .12)" };
    if (value >= 90) return { label: "稳定丰盛", color: "#4e651f", bg: "rgba(188, 203, 85, .22)" };
    if (value >= 80) return { label: "整体良好", color: "#3f7060", bg: "rgba(63, 112, 96, .12)" };
    if (value >= 60) return { label: "稳定但有拖累", color: "#8a7048", bg: "rgba(138, 112, 72, .12)" };
    if (value >= 40) return { label: "需要收缩", color: "#df6545", bg: "rgba(223, 101, 69, .12)" };
    return { label: "修复日", color: "#79617e", bg: "rgba(121, 97, 126, .12)" };
  }

  const NOTION_RELATION_URL = "";
  const NOTION_SOURCE_PAGES = {};

  function buildDemoContacts() {
    const seeds = [
      ["林舟", "导师", "示例大学", "教授", "mentor", "上海", ["导师", "学术"], "用于演示导师关系。", true],
      ["周明", "同学", "示例大学", "产品经理", "classmate", "上海", ["同学", "产品"], "用于演示校友关系。", false],
      ["陈禾", "合作伙伴", "样本工作室", "主理人", "business", "杭州", ["商业", "合作"], "用于演示合作伙伴关系。", true],
      ["沈老师", "老师", "示例学院", "副教授", "mentor", "南京", ["老师", "研究"], "用于演示师长关系。", false],
      ["苏然", "朋友", "示例公司", "设计师", "friend", "深圳", ["朋友", "设计"], "用于演示朋友关系。", false],
      ["顾清", "亲友", "", "", "family", "苏州", ["亲友"], "用于演示亲友关系。", false],
      ["许前辈", "职业联系人", "示例科技", "研究负责人", "career", "上海", ["职业", "研究"], "用于演示职业联系人。", false],
      ["小满", "重要关系", "示例大学", "研究生", "partner", "上海", ["亲密关系", "核心"], "用于演示重要关系。", true],
      ["林父", "家人", "", "", "family", "苏州", ["家人"], "用于演示家庭关系。", true],
      ["林母", "家人", "", "", "family", "苏州", ["家人"], "用于演示家庭关系。", true]
    ];
    return seeds.map((seed, index) => {
      const [name, relationship, company, role, category, city, tags, note, core] = seed;
      return normalizeConnectionContact({
        id: "demo-contact-" + String(index + 1).padStart(2, "0"),
        connectionLayer: category === "family" ? "family"
          : ["partner", "business", "career", "mentor"].includes(category) ? "keyPartner"
          : ["friend", "classmate", "community"].includes(category) ? "friends"
          : "acquaintances",
        name,
        company,
        role,
        relationship,
        category,
        city,
        email: "",
        phone: "",
        tags,
        lastContact: "",
        nextFollowUp: "",
        note,
        color: index % CONTACT_COLORS.length,
        core: Boolean(core),
        source: "demo",
        sourceKey: "",
        sourceTitle: "示例数据",
        sourceUrl: ""
      });
    });
  }

  let state;
  let activeView = getViewFromHash();
  let contactFilter = "all";
  let contactQuery = "";
  let selectedDate = dateToISO(startOfDay(new Date()));
  let weekCursor = mondayOfWeek(new Date());
  let weeklyRecordSelected = "";
  let weeklyRecordsTrigger = null;
  let toastTimer = null;
  let searchActiveIndex = -1;
  let searchItems = [];
  let lastFocusedElement = null;
  let serverSyncEnabled = false;
  let syncTimer = null;
  let lastRemoteSnapshot = "";

  function dateToISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function parseISO(value) {
    if (!value) return null;
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, amount) {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return next;
  }

  function firstOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function mondayOfWeek(date) {
    const source = startOfDay(date);
    const weekday = (source.getDay() + 6) % 7;
    return addDays(source, -weekday);
  }

  function dayDiff(from, to) {
    return Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);
  }

  function sameDay(a, b) {
    return dateToISO(a) === dateToISO(b);
  }

  function isWithinWeek(iso, base = new Date()) {
    const start = mondayOfWeek(base);
    const end = addDays(start, 6);
    const date = parseISO(iso);
    return Boolean(date && date >= start && date <= end);
  }

  function relativeDateLabel(iso, includeToday = true) {
    const date = parseISO(iso);
    if (!date) return "未排期";
    const diff = dayDiff(new Date(), date);
    if (includeToday && diff === 0) return "今天";
    if (diff === 1) return "明天";
    if (diff === 2) return "后天";
    if (diff === -1) return "昨天";
    if (diff > 2 && diff <= 7) return `周${"日一二三四五六"[date.getDay()]}`;
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  function formatFullDate(date) {
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
  }

  function formatRange(start, end) {
    const format = (date) => `${date.getMonth() + 1}.${String(date.getDate()).padStart(2, "0")}`;
    return `${format(start)} — ${format(end)}`;
  }

  function weekdayEnglish(date) {
    return ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][date.getDay()];
  }

  function weekdayShortEnglish(date) {
    return ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][date.getDay()];
  }

  function monthEnglish(date) {
    return ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][date.getMonth()];
  }

  function escapeHTML(value = "") {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function safeHref(value, fallback = "#") {
    try {
      const parsed = new URL(String(value || ""), window.location.href);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
    } catch (error) {
      console.warn("忽略无效链接。", error);
    }
    return fallback;
  }

  function applyExternalLinks() {
    const links = {
      portfolio: state.links?.portfolio,
      notion: state.links?.notion
    };
    const setLink = (id, value, enabled = true) => {
      const node = document.getElementById(id);
      if (!node) return;
      const available = enabled && Boolean(value);
      node.href = available ? safeHref(value) : "#";
      node.classList.toggle("is-disabled", !available);
      node.setAttribute("aria-disabled", available ? "false" : "true");
      if (node.tagName === "A") node.target = available ? "_blank" : "_self";
    };
    setLink("portfolio-link", links.portfolio, true);
    setLink("notion-profile-link", links.notion, Boolean(links.notion));

    const profileStatus = document.getElementById("notion-profile-status");
    if (profileStatus) {
      profileStatus.textContent = links.notion
        ? "已整理 " + state.contacts.length + " 个关系主体 · 打开来源"
        : "尚未设置外部资料链接。";
    }

  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function uniqueId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function firstCharacter(value = "") {
    return Array.from(value.trim())[0] || "我";
  }

  function getViewFromHash() {
    const value = window.location.hash.replace(/^#\/?/, "");
    if (value === "tasks" || value === "calendar") return "week";
    return ["overview", "week", "people", "profile"].includes(value) ? value : "overview";
  }

  function buildDefaultState() {
    const today = startOfDay(new Date());
    const iso = (offset) => dateToISO(addDays(today, offset));
    const weekStart = mondayOfWeek(today);
    const weekEnd = addDays(weekStart, 6);
    const nowTime = new Date();
    const name = "林知远";

    return {
      version: 13,
      links: {
        portfolio: "",
        notion: ""
      },
      profile: {
        name,
        englishName: "Alex Lin",
        role: "成长实践者",
        location: "示例城市",
        stage: "持续实践中",
        becoming: "让重要的事持续发生",
        focus: "用微小行动积累可持续的成长。",
        motto: "先理解真实问题，再设计下一步。",
        quote: "比起一次做很多，更重要的是让下一步足够清楚。",
        weeklyFocus: "把重要的事\n变成下一步。",
        weeklyTarget: 10,
        startDate: iso(-45),
        tags: ["示例档案", "行动复盘", "长期成长", "通用方法"],
        education: "教育 / 训练背景",
        educationDetail: "专业方向待补充",
        researchFocus: "关注真实问题与持续改进",
        narrative: "一份可替换的通用档案示例。",
        cityPlan: {
          horizon: "未来一年",
          lifeBase: "示例城市",
          workCities: "远程 / 本地",
          statement: "根据机会与生活需要选择城市。"
        },
        skills: ["目标拆解", "沟通协作", "复盘总结", "工具使用"],
        interests: ["阅读", "运动", "观察记录", "兴趣实践"],
        career: {
          entry: "当前能力",
          entryDesc: "从已有经验出发。",
          destination: "下一阶段",
          destinationDesc: "形成更稳定的专业价值。",
          capabilities: ["问题定义", "协作沟通", "复盘改进", "专业判断", "持续学习"]
        },
        growthPhilosophy: {
          title: "微积分式成长",
          statement: "成长不是一次跃迁，而是无数个微小行动在时间中的连续累积。",
          equation: "G(t) = ∫₀ᵗ g(τ)dτ"
        },
        lifePortfolio: defaultLifePortfolio(),
        evidence: [
          {
            type: "项目经历",
            title: "一次完整协作",
            role: "参与 · 推进",
            summary: "把一个目标拆成可执行步骤并交付结果。",
            metrics: [{ value: "6", label: "关键行动" }, { value: "3", label: "阶段成果" }]
          },
          {
            type: "学习沉淀",
            title: "课程与复盘记录",
            role: "输入 · 输出",
            summary: "用稳定复盘检验理解，并形成可复用方法。",
            metrics: [{ value: "4", label: "主题笔记" }, { value: "2", label: "公开分享" }]
          },
          {
            type: "关系经营",
            title: "重要关系维护",
            role: "联系 · 支持",
            summary: "让关键关系保持联系并互相支持。",
            metrics: [{ value: "5", label: "重要关系" }, { value: "8", label: "互动记录" }]
          }
        ]
      },
      tasks: [
        {
          id: "demo-task-1",
          title: "整理本周最重要的三个下一步",
          project: "growth",
          topic: "reflection",
          growthTrack: "growth",
          linkedType: "self",
          linkedId: "",
          due: iso(0),
          time: "09:00",
          duration: 20,
          priority: "p0",
          questionId: "question-learning-system",
          done: true
        },
        {
          id: "demo-task-2",
          title: "阅读《用户研究入门》并整理三条观察",
          project: "growth",
          topic: "reading",
          growthTrack: "learning",
          linkedType: "reading",
          linkedId: "demo-book-03",
          due: iso(0),
          time: "20:00",
          duration: 45,
          priority: "p1",
          questionId: "question-user-insight",
          done: false
        },
        {
          id: "demo-task-3",
          title: "完成一次访谈问题提纲",
          project: "work",
          topic: "product",
          growthTrack: "work",
          linkedType: "experiment",
          linkedId: "experiment-user-interview",
          due: iso(1),
          time: "14:00",
          duration: 60,
          priority: "p0",
          questionId: "question-user-insight",
          done: false
        },
        {
          id: "demo-task-4",
          title: "散步 30 分钟",
          project: "life",
          topic: "health",
          growthTrack: "health_life",
          linkedType: "self",
          linkedId: "",
          due: iso(1),
          time: "18:30",
          duration: 30,
          priority: "p1",
          done: false
        },
        {
          id: "demo-task-5",
          title: "给导师同步近期学习进展",
          project: "life",
          topic: "social",
          growthTrack: "social",
          linkedType: "people",
          linkedId: "demo-contact-01",
          due: iso(2),
          time: "11:00",
          duration: 20,
          priority: "p1",
          done: false
        },
        {
          id: "demo-task-6",
          title: "记录一件计划外完成的小事",
          project: "growth",
          topic: "reflection",
          growthTrack: "growth",
          linkedType: "self",
          linkedId: "",
          due: iso(-1),
          time: "",
          duration: 15,
          priority: "p2",
          done: true
        }
      ].map((task) => normalizeTaskClassification(task)),
      events: [
        {
          id: "demo-event-1",
          title: "用户访谈练习",
          date: iso(0),
          start: "15:30",
          end: "16:30",
          type: "career",
          location: "线上会议",
          linkType: "experiment",
          linkId: "experiment-user-interview"
        },
        {
          id: "demo-event-2",
          title: "阅读与讨论",
          date: iso(2),
          start: "20:00",
          end: "21:00",
          type: "event",
          location: "线上",
          linkType: "reading",
          linkId: "demo-book-03"
        },
        {
          id: "demo-event-3",
          title: "每周整理与回顾",
          date: iso(5),
          start: "10:00",
          end: "11:00",
          type: "focus",
          location: "本地",
          linkType: "self",
          linkId: ""
        }
      ],
      reviews: [],
      rewards: {
        [dateToISO(weekStart)]: {
          text: "给自己一个完整的休息半天。",
          threshold: 80,
          claimed: false,
          updatedAt: ""
        }
      },
      contacts: buildDemoContacts(),
      momentum: [2, 4, 3, 5, 2, 4, 6].map((value, index) => ({
        date: iso(index - 6),
        value
      })),
      weeklyHours: 4.5,
      weekRange: formatRange(weekStart, weekEnd),
      createdAt: nowTime.toISOString()
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") throw new Error("数据格式无效");
    if (!raw.profile || !Array.isArray(raw.tasks)) throw new Error("缺少核心数据");
    const defaults = buildDefaultState();
    const profile = {
      ...defaults.profile,
      ...raw.profile,
      tags: Array.isArray(raw.profile.tags) ? raw.profile.tags : defaults.profile.tags,
      skills: Array.isArray(raw.profile.skills) ? raw.profile.skills : defaults.profile.skills,
      interests: Array.isArray(raw.profile.interests) ? raw.profile.interests : defaults.profile.interests,
      career: {
        ...defaults.profile.career,
        ...(raw.profile.career || {}),
        capabilities: Array.isArray(raw.profile.career?.capabilities)
          ? raw.profile.career.capabilities
          : defaults.profile.career.capabilities
      },
      growthPhilosophy: {
        ...defaults.profile.growthPhilosophy,
        ...(raw.profile.growthPhilosophy || {})
      },
      cityPlan: {
        ...defaults.profile.cityPlan,
        ...(raw.profile.cityPlan || {})
      },
      lifePortfolio: normalizeLifePortfolio(raw.profile.lifePortfolio),
      evidence: Array.isArray(raw.profile.evidence) && raw.profile.evidence.length
        ? raw.profile.evidence
        : defaults.profile.evidence
    };
    const contacts = Array.isArray(raw.contacts)
      ? raw.contacts.map((contact) => normalizeConnectionContact(contact))
      : [];
    const tasks = raw.tasks.map((task) => normalizeTaskClassification(task));
    return {
      ...defaults,
      ...raw,
      version: 14,
      links: {
        portfolio: raw.links?.portfolio || "",
        notion: raw.links?.notion || ""
      },
      profile,
      tasks,
      events: Array.isArray(raw.events) ? raw.events : [],
      reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
      rewards: normalizeWeeklyRewards(raw.rewards ?? defaults.rewards),
      contacts,
      momentum: Array.isArray(raw.momentum) ? raw.momentum : defaults.momentum
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? normalizeState(JSON.parse(saved)) : buildDefaultState();
    } catch (error) {
      console.warn("无法读取本地数据，已载入演示内容。", error);
      return buildDefaultState();
    }
  }

  function saveState(message = "已自动保存") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      queueServerSave();
      if (message) showToast(message);
    } catch (error) {
      console.warn("保存失败", error);
      showToast("保存失败，请导出备份");
    }
  }

  function setSyncStatus(text, isOnline = false) {
    const status = document.getElementById("storage-status");
    if (!status) return;
    status.textContent = text;
    status.closest(".local-note")?.classList.toggle("is-offline", !isOnline);
  }

  async function fetchServerState() {
    if (!/^https?:$/.test(window.location.protocol)) {
      serverSyncEnabled = false;
      setSyncStatus("本机文件模式 · 自动保存");
      return { reachable: false, state: null };
    }
    try {
      const response = await fetch("/api/state", { cache: "no-store" });
      if (response.status === 204) {
        serverSyncEnabled = true;
        setSyncStatus("跨设备同步 · 已连接", true);
        return { reachable: true, state: null };
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.json();
      const remoteState = normalizeState(raw);
      lastRemoteSnapshot = JSON.stringify(remoteState);
      serverSyncEnabled = true;
      setSyncStatus("跨设备同步 · 在线", true);
      return { reachable: true, state: remoteState };
    } catch (error) {
      console.warn("局域网状态服务不可用，继续使用本机存储。", error);
      serverSyncEnabled = false;
      setSyncStatus("本机保存 · 同步未连接");
      return { reachable: false, state: null };
    }
  }

  function queueServerSave(delay = 260) {
    if (!serverSyncEnabled) return;
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        lastRemoteSnapshot = JSON.stringify(state);
        setSyncStatus("跨设备同步 · 在线", true);
      } catch (error) {
        console.warn("同步到局域网服务失败。", error);
        setSyncStatus("本机已保存 · 等待重连");
      }
    }, delay);
  }

  async function refreshStateFromServer() {
    if (!serverSyncEnabled || document.visibilityState === "hidden") return;
    try {
      const response = await fetch("/api/state", { cache: "no-store" });
      if (!response.ok || response.status === 204) return;
      const remote = normalizeState(await response.json());
      const snapshot = JSON.stringify(remote);
      if (snapshot !== lastRemoteSnapshot) {
        state = remote;
        lastRemoteSnapshot = snapshot;
        localStorage.setItem(STORAGE_KEY, snapshot);
        renderAll();
        showToast("已同步其他设备上的更新");
      }
    } catch (error) {
      console.warn("同步刷新失败。", error);
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    const text = document.getElementById("toast-message");
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function projectOf(item) {
    const project = PROJECT_META[item?.project]
      ? item.project
      : (LEGACY_DOMAIN_MAP[item?.project] || "growth");
    return PROJECT_META[project] || PROJECT_META.growth;
  }

  function topicOf(item) {
    const domain = PROJECT_META[item?.project]
      ? item.project
      : (LEGACY_DOMAIN_MAP[item?.project] || "growth");
    return TOPIC_META[domain]?.find((topic) => topic.value === item?.topic)?.label
      || TOPIC_META[domain]?.[0]?.label
      || "未分类";
  }

  function growthTrackOf(item) {
    const track = inferGrowthTrack(item || {});
    return GROWTH_TRACK_META[track] || GROWTH_TRACK_META.growth;
  }

  function growthTrackIdOf(item) {
    const track = inferGrowthTrack(item || {});
    return GROWTH_TRACK_META[track] ? track : "growth";
  }

  function linkLabel(linkedType, linkedId) {
    if (!linkedType || linkedType === "self" || !linkedId) return "";
    if (linkedType === "people") {
      const contact = state.contacts.find((item) => item.id === linkedId);
      return contact ? contact.name : "Connection";
    }
    return "";
  }

  function taskTrackLabel(task) {
    const track = growthTrackOf(task).label;
    const linked = linkLabel(task.linkedType, task.linkedId);
    return linked ? `${track} · ${linked}` : track;
  }

  function companyStyle(company = "") {
    const palette = [
      { bg: "rgba(215, 231, 124, .3)", color: "#284d34" },
      { bg: "rgba(223, 101, 69, .12)", color: "#9b402d" },
      { bg: "rgba(126, 170, 189, .17)", color: "#375c6a" },
      { bg: "rgba(121, 97, 126, .12)", color: "#604465" },
      { bg: "rgba(201, 179, 112, .16)", color: "#665324" },
      { bg: "rgba(23, 63, 54, .09)", color: "#294f44" }
    ];
    const sum = Array.from(company).reduce((total, char) => total + char.codePointAt(0), 0);
    return palette[sum % palette.length];
  }

  function contactPalette(contact) {
    return CONTACT_COLORS[Math.abs(Number(contact.color) || 0) % CONTACT_COLORS.length];
  }

  function renderAll() {
    renderChrome();
    renderOverview();
    renderWeekPlanner();
    renderPeople();
    renderProfile();
    if (document.getElementById("weekly-records-overlay")?.classList.contains("is-open")) {
      renderWeeklyRecords();
    }
  }

  function renderChrome() {
    const now = new Date();
    const meta = VIEW_META[activeView];
    document.getElementById("view-kicker").textContent = meta.kicker;
    document.getElementById("view-title").textContent = meta.title;
    document.getElementById("rail-month").textContent = monthEnglish(now);
    document.getElementById("rail-day").textContent = now.getDate();
    document.getElementById("rail-weekday").textContent = weekdayEnglish(now);
    document.getElementById("rail-name").textContent = state.profile.name;
    document.getElementById("rail-avatar").textContent = firstCharacter(state.profile.name);
    document.getElementById("top-avatar").textContent = firstCharacter(state.profile.name);
    const overviewFocus = document.getElementById("profile-focus");
    if (overviewFocus) overviewFocus.textContent = state.profile.focus;

    const hour = now.getHours();
    const greeting = hour < 11 ? "GOOD MORNING" : hour < 18 ? "GOOD AFTERNOON" : "GOOD EVENING";
    document.getElementById("greeting-line").textContent =
      `${greeting} · ${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
    document.getElementById("hero-weekday").textContent = weekdayShortEnglish(now);
    document.getElementById("hero-day").textContent = String(now.getDate()).padStart(2, "0");
    document.getElementById("hero-month").textContent = `${monthEnglish(now)} ${now.getFullYear()}`;
    document.getElementById("daily-quote").textContent = `“${state.profile.quote}”`;
    const weekStart = mondayOfWeek(now);
    document.getElementById("week-range").textContent = formatRange(weekStart, addDays(weekStart, 6));

    document.querySelectorAll(".nav-item").forEach((item) => {
      const isActive = item.dataset.view === activeView;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-current", isActive ? "page" : "false");
    });
    document.querySelectorAll(".mobile-dock button").forEach((item) => {
      const isActive = item.dataset.view === activeView;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-current", isActive ? "page" : "false");
    });

    document.querySelectorAll("[data-panel]").forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.panel === activeView);
    });
  }

  function openTasksSorted() {
    return [...state.tasks]
      .filter((task) => !task.done)
      .sort((a, b) => {
        const dateCompare = String(a.due || "9999-99-99").localeCompare(String(b.due || "9999-99-99"));
        if (dateCompare !== 0) return dateCompare;
        return String(a.time || "99:99").localeCompare(String(b.time || "99:99"));
      });
  }

  function tasksForDate(iso) {
    return state.tasks
      .filter((task) => task.due === iso)
      .sort((a, b) => String(a.time || "99:99").localeCompare(String(b.time || "99:99")));
  }

  function renderOverview() {
    const today = dateToISO(new Date());
    const weekStart = mondayOfWeek(new Date());
    const weekEnd = addDays(weekStart, 6);
    const weekDone = state.tasks.filter((task) => task.done && task.due && isWithinWeek(task.due));
    const weekOpen = state.tasks.filter((task) => !task.done && task.due && isWithinWeek(task.due));
    const target = Math.max(1, Number(state.profile.weeklyTarget) || 12);
    const progress = clamp(Math.round((weekDone.length / target) * 100), 0, 100);

    document.getElementById("overview-focus").innerHTML = escapeHTML(state.profile.weeklyFocus).replace(/\n/g, "<br>");
    document.getElementById("overview-week-progress-text").textContent = `${weekDone.length} / ${target}`;
    document.getElementById("overview-week-progress-bar").style.width = `${progress}%`;

    const todayTasks = tasksForDate(today);
    const openTodayTasks = todayTasks.filter((task) => !task.done);
    const doneTodayTasks = todayTasks.filter((task) => task.done);
    const overdueTasks = state.tasks.filter((task) => !task.done && task.due && task.due < today);
    const todayEvents = state.events.filter((event) => event.date === today);
    const todayContacts = state.contacts.filter((contact) => contact.nextFollowUp === today);

    const flowItems = [
      ...overdueTasks.map((task) => ({
        id: task.id,
        kind: "task",
        editType: "task",
        time: task.time,
        title: task.title,
        subtitle: `${taskTrackLabel(task)} · 逾期`,
        overdue: true
      })),
      ...openTodayTasks.map((task) => ({
        id: task.id,
        kind: "task",
        editType: "task",
        time: task.time,
        title: task.title,
        subtitle: taskTrackLabel(task)
      })),
      ...todayEvents.map((event) => ({
        id: event.id,
        kind: "event",
        editType: "event",
        time: event.start,
        title: event.title,
        subtitle: event.location || EVENT_TYPES[event.type] || "日程"
      })),
      ...todayContacts.map((contact) => ({
        id: contact.id,
        kind: "people",
        editType: "contact",
        time: "",
        title: `联系 ${contact.name}`,
        subtitle: contact.relationship || "关系维护"
      }))
    ].sort((a, b) => {
      if (Boolean(a.overdue) !== Boolean(b.overdue)) return a.overdue ? -1 : 1;
      return String(a.time || "99:99").localeCompare(String(b.time || "99:99"));
    });
    const completedFlowItems = [...doneTodayTasks]
      .sort((a, b) => String(b.completedAt || "").localeCompare(String(a.completedAt || "")))
      .map((task) => ({
        id: task.id,
        kind: "task",
        editType: "task",
        time: task.time,
        title: task.title,
        subtitle: `${taskTrackLabel(task)} · ${Number(task.duration) || 0} 分钟${task.retrospective ? " · 计划外完成" : ""}`,
        completed: true,
        retrospective: Boolean(task.retrospective)
      }));
    const visibleFlowItems = [
      ...flowItems.slice(0, 5),
      ...completedFlowItems.slice(0, 3)
    ];

    document.getElementById("overview-today-summary").textContent =
      flowItems.length || doneTodayTasks.length
        ? `${flowItems.length} 项待处理 · 已完成 ${doneTodayTasks.length} 项`
        : "今日暂无安排";
    document.getElementById("overview-today-footnote").textContent = flowItems.length > 5
      ? `另有 ${flowItems.length - 5} 项`
      : "";

    const flowRoot = document.getElementById("overview-today-flow");
    flowRoot.innerHTML = visibleFlowItems.length ? visibleFlowItems.map((item) => {
      const icon = {
        task: "#i-task",
        event: "#i-calendar",
        career: "#i-briefcase",
        experiment: "#i-spark",
        people: "#i-people"
      }[item.kind] || "#i-task";
      if (item.kind === "task") {
        return `
          <div class="overview-flow-row is-task ${item.overdue ? "is-overdue" : ""} ${item.completed ? "is-done" : ""}">
            <span class="overview-flow-time">${escapeHTML(item.time || "全天")}</span>
            ${item.completed
              ? item.retrospective
                ? `<span class="task-check is-done is-locked" aria-label="已完成"><svg><use href="#i-check"></use></svg></span>`
                : `<button class="task-check is-done" data-task-toggle="${escapeHTML(item.id)}" aria-label="恢复${escapeHTML(item.title)}"><svg><use href="#i-check"></use></svg></button>`
              : `<button class="task-check" data-task-toggle="${escapeHTML(item.id)}" aria-label="完成${escapeHTML(item.title)}"><svg><use href="#i-check"></use></svg></button>`}
            <button class="overview-flow-copy" data-task-edit="${escapeHTML(item.id)}">
              <strong>${escapeHTML(item.title)}</strong>
              <span>${escapeHTML(item.subtitle)}</span>
            </button>
            <svg class="overview-flow-icon"><use href="${icon}"></use></svg>
          </div>
        `;
      }
      return `
        <button class="overview-flow-row is-${escapeHTML(item.kind)}" data-open-edit="${escapeHTML(item.editType)}" data-edit-id="${escapeHTML(item.id)}">
          <span class="overview-flow-time">${escapeHTML(item.time || "全天")}</span>
          <span class="overview-flow-marker"><svg><use href="${icon}"></use></svg></span>
          <span class="overview-flow-copy">
            <strong>${escapeHTML(item.title)}</strong>
            <span>${escapeHTML(item.subtitle)}</span>
          </span>
          <svg class="overview-flow-icon"><use href="#i-arrow-right"></use></svg>
        </button>
      `;
    }).join("") : `
      <div class="overview-flow-empty">
        <svg><use href="#i-calendar"></use></svg>
        <div><strong>今日暂无安排</strong></div>
        <button data-open-form="task">添加行动</button>
      </div>
    `;

    const nextContact = [...state.contacts]
      .filter((contact) => contact.nextFollowUp)
      .sort((a, b) => String(a.nextFollowUp || "9999").localeCompare(String(b.nextFollowUp || "9999")))[0];
    const signals = [
      nextContact && {
        view: "people",
        icon: "#i-people",
        label: "关系提醒",
        title: nextContact.name,
        meta: `${nextContact.relationship || "重要关系"} · ${relativeDateLabel(nextContact.nextFollowUp, false)}`
      }
    ].filter(Boolean);
    document.getElementById("overview-signals").innerHTML = signals.length ? signals.map((signal) => `
      <button class="overview-signal" data-view="${escapeHTML(signal.view)}">
        <span class="overview-signal-icon"><svg><use href="${signal.icon}"></use></svg></span>
        <span class="overview-signal-copy">
          <small>${escapeHTML(signal.label)}</small>
          <strong>${escapeHTML(signal.title)}</strong>
          <em>${escapeHTML(signal.meta)}</em>
        </span>
        <svg class="overview-signal-arrow"><use href="#i-arrow-right"></use></svg>
      </button>
    `).join("") : `<div class="overview-signal-empty">暂无需要额外关注的信息</div>`;

    const momentum = (Array.isArray(state.momentum) ? state.momentum : []).slice(-7);
    const maxMomentum = Math.max(...momentum.map((item) => Number(item.value) || 0), 1);
    const totalMomentum = momentum.reduce((sum, item) => sum + Number(item.value || 0), 0);
    const activeDays = momentum.filter((item) => Number(item.value) > 0).length;
    const todayISO = dateToISO(new Date());
    const todayMomentum = momentum.find((item) => item.date === todayISO)?.value || 0;
    const firstForestDate = parseISO(momentum[0]?.date);
    const lastForestDate = parseISO(momentum[momentum.length - 1]?.date);
    const compactDate = (date) => date ? `${date.getMonth() + 1}.${String(date.getDate()).padStart(2, "0")}` : "--";
    const treePalette = ["#d7e77c", "#a7d6cd", "#9fcf8a", "#79ad9e", "#bfd765", "#8fc8b8", "#e1ef9d"];
    document.getElementById("momentum-total").textContent = totalMomentum;
    document.getElementById("momentum-active-days").textContent = activeDays;
    document.getElementById("momentum-today").textContent = todayMomentum;
    document.getElementById("momentum-range").textContent = `${compactDate(firstForestDate)} — ${compactDate(lastForestDate)}`;
    document.getElementById("momentum-chart").innerHTML = momentum.map((item, index) => {
      const value = Math.max(0, Number(item.value) || 0);
      const growth = value / maxMomentum;
      const isToday = item.date === todayISO;
      const date = parseISO(item.date);
      const weekday = date ? `周${"日一二三四五六"[date.getDay()]}` : "";
      const crownWidth = Math.round(24 + growth * 22);
      const crownHeight = Math.round(30 + growth * 28);
      const trunkHeight = Math.round(20 + growth * 13);
      return `
        <div class="forest-day ${isToday ? "is-today" : ""} ${value === 0 ? "is-empty" : ""}"
          style="--delay:${index * 55}ms;--crown-width:${crownWidth}px;--crown-height:${crownHeight}px;--trunk-height:${trunkHeight}px;--tree-color:${treePalette[index % treePalette.length]};--trunk-color:#c8b88b"
          title="${escapeHTML(item.date)} · ${value} 次微行动">
          <span class="forest-plant" aria-hidden="true">
            <i class="forest-crown"></i>
            <i class="forest-trunk"></i>
          </span>
          <span class="forest-day-name">${isToday ? "今天" : weekday}</span>
          <span class="forest-day-value">${value}</span>
        </div>
      `;
    }).join("");
    document.getElementById("momentum-chart").setAttribute(
      "aria-label",
      `近七天积分森林，共 ${totalMomentum} 次微行动，${activeDays} 天有新生长`
    );
  }

  function weekItemsForDate(iso) {
    const items = [];
    state.events
      .filter((event) => event.date === iso)
      .forEach((event) => {
        items.push({
          id: event.id,
          type: event.type || "event",
          title: event.title,
          time: event.start,
          end: event.end || "",
          subtitle: event.location || EVENT_TYPES[event.type] || "日程",
          editType: "event"
        });
      });
    state.tasks
      .filter((task) => task.due === iso)
      .forEach((task) => {
        items.push({
          id: task.id,
          type: "task",
          title: task.title,
          time: task.time,
          duration: Number(task.duration) || 30,
          subtitle: `${task.duration || 30} 分钟 · ${taskTrackLabel(task)}`,
          editType: "task",
          priority: task.priority,
          done: task.done
        });
      });
    state.contacts
      .filter((contact) => contact.nextFollowUp === iso)
      .forEach((contact) => {
        items.push({
          id: contact.id,
          type: "people",
          title: `联系 ${contact.name}`,
          time: "",
          subtitle: contact.relationship || "关系维护",
          editType: "contact"
        });
      });
    return items.sort((a, b) => {
      if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
      const priorityCompare = taskPriorityMeta(a).rank - taskPriorityMeta(b).rank;
      if (priorityCompare !== 0) return priorityCompare;
      return String(a.time || "99:99").localeCompare(String(b.time || "99:99"));
    });
  }

  function weekRecordStart(value) {
    const raw = typeof value === "string" ? value.slice(0, 10) : dateToISO(value);
    const date = parseISO(raw);
    return date ? dateToISO(mondayOfWeek(date)) : "";
  }

  function weekRecordFor(startValue) {
    const normalizedStart = weekRecordStart(startValue) || dateToISO(mondayOfWeek(new Date()));
    const start = parseISO(normalizedStart);
    const end = addDays(start, 6);
    const endISO = dateToISO(end);
    const todayISO = dateToISO(new Date());
    const tasks = state.tasks
      .filter((task) => task.due && task.due >= normalizedStart && task.due <= endISO)
      .map((task) => ({
        ...task,
        duration: Number(task.duration) || 0,
        trackLabel: taskTrackLabel(task)
      }))
      .sort((a, b) => {
        const timeCompare = String(a.time || "99:99").localeCompare(String(b.time || "99:99"));
        if (timeCompare !== 0) return timeCompare;
        const priorityCompare = taskPriorityMeta(a).rank - taskPriorityMeta(b).rank;
        if (priorityCompare !== 0) return priorityCompare;
        if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
        return String(a.title || "").localeCompare(String(b.title || ""), "zh-CN");
      });
    const events = state.events
      .filter((event) => event.date >= normalizedStart && event.date <= endISO)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return String(a.start || "99:99").localeCompare(String(b.start || "99:99"));
      });
    const dayReviews = (state.reviews || [])
      .filter((review) => review.type === "day" && review.date >= normalizedStart && review.date <= endISO)
      .sort((a, b) => a.date.localeCompare(b.date));
    const scores = dayReviews.map((review) => Number(review.score)).filter((score) => Number.isFinite(score));
    const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
    const doneTasks = tasks.filter((task) => task.done);
    const openTasks = tasks.filter((task) => !task.done);
    const completionRate = tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0;
    const minutes = doneTasks.reduce((sum, task) => sum + (Number(task.duration) || 0), 0);
    const weeklyReview = reviewFor("week", normalizedStart);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index);
      const iso = dateToISO(date);
      const dayTasks = tasks.filter((task) => task.due === iso);
      const dayEvents = events.filter((event) => event.date === iso);
      const review = dayReviews.find((item) => item.date === iso) || null;
      return {
        iso,
        date,
        weekday: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][index],
        shortWeekday: ["一", "二", "三", "四", "五", "六", "日"][index],
        tasks: dayTasks,
        events: dayEvents,
        review,
        active: Boolean(dayTasks.length || dayEvents.length || review),
        isToday: iso === todayISO
      };
    });
    return {
      startISO: normalizedStart,
      endISO,
      start,
      end,
      tasks,
      doneTasks,
      openTasks,
      events,
      dayReviews,
      average,
      completionRate,
      minutes,
      weeklyReview,
      p0Tasks: tasks.filter((task) => normalizeTaskPriority(task.priority) === "p0"),
      p0DoneTasks: tasks.filter((task) => normalizeTaskPriority(task.priority) === "p0" && task.done),
      days,
      hasData: Boolean(tasks.length || events.length || dayReviews.length || weeklyReview)
    };
  }

  function weeklyRewardStatus(record) {
    const reward = (state.rewards || {})[record.startISO] || null;
    const threshold = clamp(Math.round(Number(reward?.threshold) || 80), 0, 100);
    const text = String(reward?.text || "").trim();
    const p0Total = record.p0Tasks.length;
    const p0Done = record.p0DoneTasks.length;
    const p0Complete = p0Total === 0 || p0Total === p0Done;
    const rateComplete = record.tasks.length > 0 && record.completionRate >= threshold;
    const unlocked = Boolean(text) && record.tasks.length > 0 && p0Complete && rateComplete;
    const status = !text
      ? "未设置"
      : unlocked
        ? "可兑现"
        : record.tasks.length
          ? "进行中"
          : "待安排";
    return {
      reward,
      text,
      threshold,
      p0Total,
      p0Done,
      completionRate: record.completionRate,
      p0Complete,
      rateComplete,
      unlocked,
      claimed: Boolean(reward?.claimed),
      status,
      statusLabel: reward?.claimed ? "已兑现" : status
    };
  }

  function allWeekRecordSummaries() {
    const currentStart = weekRecordStart(new Date());
    const knownStarts = new Set([currentStart]);
    const add = (value) => {
      const candidate = weekRecordStart(value);
      if (candidate && candidate <= currentStart) knownStarts.add(candidate);
    };
    state.tasks.forEach((task) => add(task.due));
    state.events.forEach((event) => add(event.date));
    (state.reviews || []).forEach((review) => add(review.date));
    const cursorStart = weekRecordStart(weekCursor);
    if (cursorStart && cursorStart <= currentStart) knownStarts.add(cursorStart);
    const sortedStarts = [...knownStarts].filter(Boolean).sort();
    const earliest = parseISO(sortedStarts[0]) || addDays(parseISO(currentStart), -35);
    let cursor = mondayOfWeek(earliest);
    const end = parseISO(currentStart);
    const continuous = [];
    while (cursor <= end) {
      continuous.push(dateToISO(cursor));
      cursor = addDays(cursor, 7);
    }
    const recent = continuous.slice(-26).reverse();
    return recent.map(weekRecordFor);
  }

  function defaultWeeklyRecordStart(summaries) {
    const currentStart = weekRecordStart(new Date());
    const cursorStart = weekRecordStart(weekCursor);
    if (cursorStart && cursorStart !== currentStart && summaries.some((record) => record.startISO === cursorStart)) {
      return cursorStart;
    }
    return summaries.find((record) => record.startISO < currentStart && record.hasData)?.startISO
      || summaries.find((record) => record.hasData)?.startISO
      || currentStart;
  }

  function renderWeeklyRecordDetail(record, currentStart) {
    const year = record.start.getFullYear();
    const range = formatRange(record.start, record.end);
    const isCurrent = record.startISO === currentStart;
    const weeklyReviewScore = record.weeklyReview ? Number(record.weeklyReview.score) : null;
    const displayScore = Number.isFinite(weeklyReviewScore) ? weeklyReviewScore : record.average;
    const scoreLabel = record.weeklyReview ? "周评分" : (record.average !== null ? "日均" : "未评分");
    const scoreColor = reviewScoreMeta(displayScore).color;
    const editLabel = record.weeklyReview ? "编辑每周复盘" : "记录每周复盘";
    const dayPills = record.days.map((day) => {
      const dayDone = day.tasks.filter((task) => task.done).length;
      const dayRate = day.tasks.length ? Math.round((dayDone / day.tasks.length) * 100) : 0;
      const dayScore = day.review ? Number(day.review.score) : null;
      const detail = day.tasks.length
        ? `${dayDone}/${day.tasks.length}`
        : day.events.length
          ? `${day.events.length} 日程`
          : Number.isFinite(dayScore)
            ? `${dayScore} 分`
            : "—";
      return `
        <button class="weekly-record-day-pill ${day.active ? "has-data" : ""} ${day.isToday ? "is-today" : ""}"
          data-week-record-day="${day.iso}" ${day.active ? "" : "disabled"}
          aria-label="${day.date.getMonth() + 1}月${day.date.getDate()}日 ${day.weekday}${day.active ? `，${detail}` : "，无记录"}">
          <span>${day.shortWeekday}</span>
          <strong>${String(day.date.getDate()).padStart(2, "0")}</strong>
          <i><b style="--day-rate:${dayRate}%"></b></i>
          <small>${escapeHTML(detail)}</small>
        </button>
      `;
    }).join("");
    const activeDays = record.days.filter((day) => day.active);
    const dayMarkup = activeDays.map((day) => {
      const dayDone = day.tasks.filter((task) => task.done).length;
      const taskMarkup = day.tasks.map((task) => `
        <button class="weekly-record-item is-task ${task.done ? "is-done" : "is-open"}" data-task-edit="${escapeHTML(task.id)}">
          <span class="weekly-record-item-icon"><svg><use href="#i-check"></use></svg></span>
          <span class="weekly-record-item-copy">
            <strong>${taskPriorityBadge(task)}${escapeHTML(task.title)}</strong>
            <small>${escapeHTML(task.trackLabel)} · ${Number(task.duration) || 30} 分钟${task.retrospective ? " · 计划外" : ""}${task.note ? ` · ${escapeHTML(task.note)}` : ""}</small>
          </span>
          <span class="weekly-record-item-state">${task.done ? "已完成" : "未完成"}</span>
        </button>
      `).join("");
      const eventMarkup = day.events.map((event) => {
        const eventTime = event.start ? `${event.start}${event.end ? `–${event.end}` : ""}` : "全天";
        const happened = event.date <= dateToISO(new Date());
        return `
          <button class="weekly-record-item is-event" data-open-edit="event" data-edit-id="${escapeHTML(event.id)}">
            <span class="weekly-record-item-icon"><svg><use href="#i-calendar"></use></svg></span>
            <span class="weekly-record-item-copy">
              <strong>${escapeHTML(event.title)}</strong>
              <small>${escapeHTML(eventTime)} · ${escapeHTML(event.location || EVENT_TYPES[event.type] || "日程")}</small>
            </span>
            <span class="weekly-record-item-state">${happened ? "已发生" : "已安排"}</span>
          </button>
        `;
      }).join("");
      const review = day.review;
      const reviewNote = review ? (review.note || review.wins || review.friction || review.next || "") : "";
      const reviewExtras = review ? [
        review.wins && review.wins !== reviewNote ? ["做对", review.wins] : null,
        review.friction && review.friction !== reviewNote ? ["修复", review.friction] : null,
        review.next && review.next !== reviewNote ? ["下一步", review.next] : null
      ].filter(Boolean) : [];
      const dayScoreMeta = review ? reviewScoreMeta(review.score) : null;
      const daySummary = day.tasks.length
        ? `${dayDone} / ${day.tasks.length} 项完成`
        : day.events.length
          ? `${day.events.length} 个日程`
          : "仅日复盘";
      return `
        <article class="weekly-record-day ${day.isToday ? "is-today" : ""}" id="weekly-record-day-${day.iso}">
          <header class="weekly-record-day-head">
            <div>
              <span>${day.weekday}</span>
              <strong>${day.date.getMonth() + 1}.${String(day.date.getDate()).padStart(2, "0")}</strong>
            </div>
            <small>${daySummary}</small>
            ${review ? `<span class="weekly-record-day-score" style="--score-color:${dayScoreMeta.color};--score-bg:${dayScoreMeta.bg}">${Number(review.score)} 分</span>` : ""}
          </header>
          <div class="weekly-record-day-items">
            ${taskMarkup}${eventMarkup}
            ${review ? `
              <div class="weekly-record-day-review">
                <span>日复盘</span>
                ${reviewNote ? `<p>${escapeHTML(reviewNote)}</p>` : ""}
                ${reviewExtras.length ? `<div>${reviewExtras.map(([label, value]) => `<small><b>${label}</b>${escapeHTML(value)}</small>`).join("")}</div>` : ""}
              </div>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");
    const weeklyReviewMarkup = record.weeklyReview ? `
      <section class="weekly-record-reflection">
        <header>
          <span>每周复盘</span>
          <strong style="color:${scoreColor}">${Number(record.weeklyReview.score)} 分</strong>
        </header>
        ${record.weeklyReview.summary ? `<p>${escapeHTML(record.weeklyReview.summary)}</p>` : ""}
        <div class="weekly-record-reflection-grid">
          ${record.weeklyReview.wins ? `<div><span>最有效的动作</span><strong>${escapeHTML(record.weeklyReview.wins)}</strong></div>` : ""}
          ${record.weeklyReview.friction ? `<div><span>需要修复的失衡</span><strong>${escapeHTML(record.weeklyReview.friction)}</strong></div>` : ""}
          ${record.weeklyReview.focusNext ? `<div><span>下周主线</span><strong>${escapeHTML(record.weeklyReview.focusNext)}</strong></div>` : ""}
        </div>
      </section>
    ` : "";
    const reward = weeklyRewardStatus(record);
    const rewardCondition = `${reward.p0Total ? `P0 ${reward.p0Done} / ${reward.p0Total}` : "无 P0 · 不设强约束"} · 整体 ${record.completionRate}% / ${reward.threshold}%`;
    const rewardProgress = clamp(Math.round(
      (reward.p0Total ? (reward.p0Done / reward.p0Total) * 60 : 0)
      + (reward.p0Complete ? 20 : 0)
      + clamp((record.completionRate / Math.max(1, reward.threshold)) * 20, 0, 20)
    ), 0, 100);
    const rewardMarkup = `
      <section class="weekly-record-reward ${reward.claimed ? "is-claimed" : ""} ${reward.unlocked && !reward.claimed ? "is-unlocked" : ""}" aria-label="本周奖励">
        <header>
          <div>
            <span>WEEKLY REWARD</span>
            <strong>本周奖励</strong>
          </div>
          <em>${escapeHTML(reward.statusLabel)}</em>
        </header>
        ${reward.text ? `<p>${escapeHTML(reward.text)}</p>` : `<p class="is-empty">还没设置这一周的奖励。</p>`}
        <div class="weekly-record-reward-rule">
          <span>解锁条件</span>
          <strong>${escapeHTML(rewardCondition)}</strong>
        </div>
        <div class="weekly-record-reward-progress"><i style="--reward-progress:${rewardProgress}%"></i></div>
        <div class="weekly-record-reward-actions">
          <button class="weekly-record-reward-edit" data-week-reward-edit="${record.startISO}">设置奖励</button>
          <button class="weekly-record-reward-claim" data-claim-week-reward="${record.startISO}" ${reward.unlocked ? "" : "disabled"}>
            ${reward.claimed ? "取消兑现" : "已做到，兑现"}
          </button>
        </div>
      </section>
    `;
    return `
      <section class="weekly-record-hero">
        <div class="weekly-record-hero-copy">
          <span class="section-kicker">${year} · ${isCurrent ? "本周" : "历史周"}</span>
          <h3>${range}</h3>
          <p>${record.tasks.length ? `${record.doneTasks.length} / ${record.tasks.length} 项完成 · 完成率 ${record.completionRate}%` : `${record.events.length} 个日程 · ${record.dayReviews.length} 天已评分`}</p>
          <div class="weekly-record-progress"><i style="--record-progress:${record.completionRate}%"></i></div>
        </div>
        <div class="weekly-record-hero-side">
          <div class="weekly-record-hero-score">
            <strong style="color:${scoreColor}">${displayScore !== null && displayScore !== undefined ? displayScore : "--"}</strong>
            <span>${scoreLabel}</span>
          </div>
          <button class="weekly-record-edit" data-week-record-edit="${record.startISO}">
            ${editLabel} <svg><use href="#i-arrow-right"></use></svg>
          </button>
        </div>
      </section>
      <div class="weekly-record-metrics">
        <div><span>完成率</span><strong>${record.tasks.length ? `${record.completionRate}%` : "--"}</strong></div>
        <div><span>已完成</span><strong>${record.doneTasks.length}<small> / ${record.tasks.length}</small></strong></div>
        <div><span>P0</span><strong>${record.p0DoneTasks.length}<small> / ${record.p0Tasks.length}</small></strong></div>
        <div><span>未完成</span><strong>${record.openTasks.length}</strong></div>
        <div><span>已评分</span><strong>${record.dayReviews.length}<small> / 7 天</small></strong></div>
        <div><span>日均</span><strong>${record.average !== null ? record.average : "--"}</strong></div>
        <div><span>行动时长</span><strong>${(record.minutes / 60).toFixed(1)}<small> h</small></strong></div>
      </div>
      ${rewardMarkup}
      ${weeklyReviewMarkup}
      <section class="weekly-record-week-strip" aria-label="这一周的七天">
        ${dayPills}
      </section>
      ${activeDays.length ? `
        <section class="weekly-record-timeline">
          <div class="weekly-record-timeline-head">
            <h4>每日事项</h4>
            <span>${activeDays.length} 天有记录</span>
          </div>
          ${dayMarkup}
        </section>
      ` : `
        <div class="weekly-record-empty">
          <svg><use href="#i-calendar"></use></svg>
          <strong>这一周暂无记录</strong>
        </div>
      `}
    `;
  }

  function renderWeeklyRecords() {
    const overlay = document.getElementById("weekly-records-overlay");
    if (!overlay?.classList.contains("is-open")) return;
    const summaries = allWeekRecordSummaries();
    const currentStart = weekRecordStart(new Date());
    if (!weeklyRecordSelected || !summaries.some((record) => record.startISO === weeklyRecordSelected)) {
      weeklyRecordSelected = defaultWeeklyRecordStart(summaries);
    }
    const selected = summaries.find((record) => record.startISO === weeklyRecordSelected) || summaries[0];
    if (!selected) return;
    weeklyRecordSelected = selected.startISO;
    const totalDone = summaries.reduce((sum, record) => sum + record.doneTasks.length, 0);
    document.getElementById("weekly-records-total").textContent = `${summaries.length} 周 · ${totalDone} 项完成`;
    document.getElementById("weekly-records-list").innerHTML = summaries.map((record) => {
      const isCurrent = record.startISO === currentStart;
      const isActive = record.startISO === weeklyRecordSelected;
      const status = isCurrent ? "<em>本周</em>" : record.weeklyReview ? "<em>已复盘</em>" : "";
      return `
        <button class="weekly-record-week-item ${isActive ? "is-active" : ""} ${record.hasData ? "" : "is-empty"}"
          data-week-record-select="${record.startISO}" aria-pressed="${isActive}">
          <span class="weekly-record-week-top">
            <strong>${formatRange(record.start, record.end)}</strong>
            ${status}
          </span>
          <span class="weekly-record-week-main">
            <b>${record.tasks.length ? `${record.completionRate}%` : "--"}</b>
            <small>${record.doneTasks.length} / ${record.tasks.length} 完成</small>
          </span>
          <span class="weekly-record-week-priority">
            <b>P0 ${record.p0DoneTasks.length}/${record.p0Tasks.length}</b>
            ${(state.rewards || {})[record.startISO]?.text ? "<em>有奖励</em>" : ""}
          </span>
          <span class="weekly-record-week-bar"><i style="--week-rate:${record.completionRate}%"></i></span>
          <span class="weekly-record-week-foot">
            <small>${record.dayReviews.length ? `${record.dayReviews.length} 天评分${record.average !== null ? ` · 日均 ${record.average}` : ""}` : "暂无日评分"}</small>
            <small>${record.events.length} 个日程</small>
          </span>
        </button>
      `;
    }).join("");
    const detailRoot = document.getElementById("weekly-records-detail");
    detailRoot.innerHTML = renderWeeklyRecordDetail(selected, currentStart);
    detailRoot.scrollTop = 0;
  }

  function openWeeklyRecords(initialStart = "") {
    const overlay = document.getElementById("weekly-records-overlay");
    weeklyRecordsTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    weeklyRecordSelected = initialStart ? weekRecordStart(initialStart) : "";
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-week-records-open");
    renderWeeklyRecords();
    window.requestAnimationFrame(() => overlay.querySelector("[data-close-weekly-records]")?.focus());
  }

  function closeWeeklyRecords(restoreFocus = true) {
    const overlay = document.getElementById("weekly-records-overlay");
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-week-records-open");
    if (restoreFocus && weeklyRecordsTrigger?.focus) weeklyRecordsTrigger.focus();
    weeklyRecordsTrigger = null;
  }

  function parseWeekQuickInput(value) {
    const original = String(value || "").trim();
    if (!original) return null;
    let text = original;
    const today = startOfDay(new Date());
    let due = dateToISO(today);
    let time = "";
    let duration = 45;
    let priority = "p1";
    let project = "growth";
    let topic = "reflection";
    let questionId = "";

    const dayMap = { 一: 0, 二: 1, 三: 2, 四: 3, 五: 4, 六: 5, 日: 6, 天: 6 };
    const datePatterns = [
      { regex: /大后天/, offset: 3 },
      { regex: /后天/, offset: 2 },
      { regex: /明天/, offset: 1 },
      { regex: /今天/, offset: 0 }
    ];
    let dateMatched = false;
    datePatterns.forEach((item) => {
      if (!dateMatched && item.regex.test(text)) {
        due = dateToISO(addDays(today, item.offset));
        text = text.replace(item.regex, " ");
        dateMatched = true;
      }
    });
    const nextWeekMatch = text.match(/下周([一二三四五六日天])/);
    if (nextWeekMatch) {
      const nextMonday = addDays(mondayOfWeek(today), 7);
      due = dateToISO(addDays(nextMonday, dayMap[nextWeekMatch[1]]));
      text = text.replace(nextWeekMatch[0], " ");
      dateMatched = true;
    }
    if (!dateMatched) {
      const weekdayMatch = text.match(/(?:周|星期|礼拜)([一二三四五六日天])/);
      if (weekdayMatch) {
        const todayIndex = (today.getDay() + 6) % 7;
        let offset = dayMap[weekdayMatch[1]] - todayIndex;
        if (offset < 0) offset += 7;
        due = dateToISO(addDays(today, offset));
        text = text.replace(weekdayMatch[0], " ");
      }
    }

    const colonTime = text.match(/(凌晨|早上|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2})[:：](\d{2})/);
    const chineseTime = text.match(/(凌晨|早上|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2})\s*点\s*(半|\d{1,2})?\s*分?/);
    const timeMatch = colonTime || chineseTime;
    if (timeMatch) {
      let hour = Number(timeMatch[2]);
      const minute = timeMatch[3] === "半" ? 30 : Number(timeMatch[3] || 0);
      const period = timeMatch[1] || "";
      if (/下午|傍晚|晚上/.test(period) && hour < 12) hour += 12;
      if (period === "中午" && hour < 11) hour += 12;
      time = `${String(clamp(hour, 0, 23)).padStart(2, "0")}:${String(clamp(minute, 0, 59)).padStart(2, "0")}`;
      text = text.replace(timeMatch[0], " ");
    }

    const hourDuration = text.match(/(\d+(?:\.\d+)?)\s*(?:小时|个小时|h|hour)/i);
    if (hourDuration) {
      duration = Math.max(5, Math.round(Number(hourDuration[1]) * 60));
      text = text.replace(hourDuration[0], " ");
    } else {
      const minuteDuration = text.match(/(\d{1,3})\s*(?:分钟|min)/i);
      if (minuteDuration) {
        duration = clamp(Number(minuteDuration[1]), 5, 480);
        text = text.replace(minuteDuration[0], " ");
      }
    }
    const priorityMatch = text.match(/(?:优先级\s*)?(P0|P1|P2|p0|p1|p2)/);
    if (priorityMatch) priority = priorityMatch[1].toLowerCase();

    if (/重要|紧急|必须|高优|优先/.test(text)) priority = "p0";
    text = text.replace(/优先级\s*P[012]|P[012]|优先级高?|高优先级|重要|紧急|必须|高优|优先/gi, " ");

    if (/简历|面试|投递|岗位|求职|offer|招聘|作品集/i.test(text)) {
      project = "work";
      topic = "job";
      questionId = "question-job-ready";
    } else if (/书|读|章节|笔记|论文|资料/i.test(text)) {
      project = "growth";
      topic = "reading";
      questionId = "question-industry-research";
    } else if (/老师|朋友|联系人|见面|聊天|请教|约/i.test(text)) {
      project = "life";
      topic = "social";
    }
    if (/产业研究|产业分析/i.test(text)) {
      project = "work";
      topic = "industry_research";
      questionId = "question-industry-research";
    }
    if (/产品经理|产品体验|需求分析/i.test(text)) {
      project = "work";
      topic = "product";
      questionId = "question-product-manager";
    }
    if (/技术.*生活|历史实践|技术史/i.test(text)) {
      project = "growth";
      topic = "research";
      questionId = "question-tech-life";
    }

    const title = text
      .replace(/[，,。；;：:]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const growthTrack = inferGrowthTrack({
      title,
      project,
      topic,
      questionId,
      linkedType: "self",
      linkedId: ""
    });
    return {
      title,
      due,
      time,
      duration,
      priority,
      project,
      topic,
      growthTrack,
      questionId,
      linkType: "self",
      linkedId: ""
    };
  }

  function renderWeekPlanner() {
    const weekStart = startOfDay(weekCursor);
    const weekEnd = addDays(weekStart, 6);
    const weekStartISO = dateToISO(weekStart);
    const weekEndISO = dateToISO(weekEnd);
    const todayISO = dateToISO(new Date());
    const weekTasks = state.tasks.filter((task) => task.due && task.due >= weekStartISO && task.due <= weekEndISO);
    const doneTasks = weekTasks.filter((task) => task.done);
    const openTasks = weekTasks.filter((task) => !task.done);
    const weekEvents = state.events.filter((event) => event.date >= weekStartISO && event.date <= weekEndISO);
    const dayReviews = (state.reviews || []).filter((review) =>
      review.type === "day" && review.date >= weekStartISO && review.date <= weekEndISO
    );
    const ratedScores = dayReviews.map((review) => Number(review.score)).filter((score) => Number.isFinite(score));
    const weeklyReview = reviewFor("week", weekStartISO);
    const plannedMinutes = weekTasks.reduce((total, task) => total + (Number(task.duration) || 0), 0)
      + weekEvents.reduce((total, event) => {
        if (!event.start || !event.end) return total;
        const [startHour, startMinute] = event.start.split(":").map(Number);
        const [endHour, endMinute] = event.end.split(":").map(Number);
        return total + Math.max(0, (endHour * 60 + endMinute) - (startHour * 60 + startMinute));
      }, 0);
    const range = formatRange(weekStart, weekEnd);
    document.getElementById("week-range-title").textContent = `${weekStart.getFullYear()} · ${range}`;
    document.getElementById("week-metrics").innerHTML = [
      { label: "计划事项", value: weekTasks.length, suffix: "项" },
      { label: "已完成", value: doneTasks.length, suffix: "项" },
      { label: "日程", value: weekEvents.length, suffix: "个" },
      { label: "计划投入", value: (plannedMinutes / 60).toFixed(1), suffix: "小时" }
    ].map((metric) => `
      <div class="week-metric">
        <span>${metric.label}</span>
        <strong>${metric.value}<small>${metric.suffix}</small></strong>
      </div>
    `).join("");

    const todayDate = parseISO(todayISO) || new Date();
    const todayItems = weekItemsForDate(todayISO);
    const todayEventItems = todayItems.filter((item) => item.editType === "event");
    const todayTaskItems = todayItems.filter((item) => item.editType === "task");
    const todayDoneCount = todayTaskItems.filter((item) => item.done).length;
    const todaySummaryParts = [];
    if (todayEventItems.length) todaySummaryParts.push(`${todayEventItems.length} 个日程`);
    if (todayTaskItems.length) todaySummaryParts.push(`${todayTaskItems.length} 项计划`);
    if (todayDoneCount) todaySummaryParts.push(`${todayDoneCount} 项已完成`);
    const todayDateLabel = `${todayDate.getMonth() + 1}月${todayDate.getDate()}日`;
    document.getElementById("today-agenda-day").textContent = String(todayDate.getDate()).padStart(2, "0");
    document.getElementById("today-agenda-weekday").textContent = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][todayDate.getDay()];
    document.getElementById("today-agenda-summary").textContent = todaySummaryParts.length
      ? `${todayDateLabel} · ${todaySummaryParts.join(" · ")}`
      : `${todayDateLabel} · 暂无安排`;
    const todayTaskAddButton = document.querySelector("[data-today-add-task]");
    const todayEventAddButton = document.querySelector("[data-today-add-event]");
    if (todayTaskAddButton) todayTaskAddButton.dataset.weekAddTask = todayISO;
    if (todayEventAddButton) todayEventAddButton.dataset.weekAddEvent = todayISO;
    document.getElementById("today-agenda-list").innerHTML = todayItems.length
      ? todayItems.map((item) => {
          const itemId = escapeHTML(item.id);
          const editAttributes = item.editType === "task"
            ? `data-task-edit="${itemId}"`
            : `data-open-edit="${escapeHTML(item.editType)}" data-edit-id="${itemId}"`;
          const timeLabel = item.time || "全天";
          let timeDetail = "";
          if (item.editType === "event" && item.end) {
            timeDetail = `至 ${item.end}`;
          } else if (item.editType === "task" && item.duration) {
            timeDetail = `${item.duration} 分钟`;
          }
          const itemKind = item.editType === "task"
            ? `计划${item.done ? " · 已完成" : ""}`
            : "日程";
          const itemDetail = item.editType === "task"
            ? (String(item.subtitle || "").split(" · ").slice(1).join(" · ") || "计划事项")
            : item.subtitle;
          return `
            <button class="today-agenda-item type-${escapeHTML(item.type)} ${item.done ? "is-done" : ""}" ${editAttributes}>
              <span class="today-agenda-time">
                <strong>${escapeHTML(timeLabel)}</strong>
                ${timeDetail ? `<small>${escapeHTML(timeDetail)}</small>` : ""}
              </span>
              <span class="today-agenda-copy">
                <span class="today-agenda-kind">${escapeHTML(itemKind)}</span>
                <strong>${escapeHTML(item.title)}</strong>
                ${itemDetail ? `<small>${escapeHTML(itemDetail)}</small>` : ""}
              </span>
              <svg><use href="#i-arrow-right"></use></svg>
            </button>
          `;
        }).join("")
      : `<div class="today-agenda-empty"><svg><use href="#i-calendar"></use></svg><span>今天暂无安排</span></div>`;

    const days = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      const iso = dateToISO(date);
      const items = weekItemsForDate(iso);
      const isToday = iso === todayISO;
      const doneCount = items.filter((item) => item.done).length;
      const dayReview = reviewFor("day", iso);
      const dayScoreMeta = reviewScoreMeta(dayReview?.score);
      const dayMinutes = items.reduce((total, item) => {
        if (item.type === "task") {
          const task = state.tasks.find((candidate) => candidate.id === item.id);
          return total + (Number(task?.duration) || 0);
        }
        if (item.type === "event" && item.time) {
          const event = state.events.find((candidate) => candidate.id === item.id);
          if (!event?.end) return total;
          const [sh, sm] = event.start.split(":").map(Number);
          const [eh, em] = event.end.split(":").map(Number);
          return total + Math.max(0, eh * 60 + em - sh * 60 - sm);
        }
        return total;
      }, 0);
      const loadPercent = clamp(Math.round((dayMinutes / 480) * 100), 0, 100);
      return `
        <article class="week-day-column ${isToday ? "is-today" : ""} ${index > 4 ? "is-weekend" : ""} ${dayMinutes > 420 ? "is-overloaded" : ""}" data-week-drop="${iso}">
          <header class="week-day-head">
            <div>
              <span>${["周一", "周二", "周三", "周四", "周五", "周六", "周日"][index]}</span>
              <strong>${String(date.getDate()).padStart(2, "0")}</strong>
              <span class="week-day-load" title="${Math.round(dayMinutes / 60 * 10) / 10} 小时安排"><i style="--load:${loadPercent}%"></i></span>
            </div>
            <div class="week-day-state">
              ${isToday ? "<em>TODAY</em>" : ""}
              <small>${doneCount} / ${items.length}</small>
              <button class="week-day-score ${dayReview ? "has-score" : ""}" data-review-date="${iso}"
                style="--score-color:${dayScoreMeta.color};--score-bg:${dayScoreMeta.bg}"
                ${iso > todayISO ? "disabled" : ""}
                aria-label="${dayReview ? `编辑${formatFullDate(date)}的${dayReview.score}分复盘` : `记录${formatFullDate(date)}的复盘`}">
                <strong>${dayReview ? Number(dayReview.score) : "+"}</strong>
                <span>${dayReview ? "分" : "复盘"}</span>
              </button>
            </div>
          </header>
          <div class="week-day-items">
            ${items.length ? items.map((item) => {
              if (item.type === "task") {
                return `
                  <article class="week-task-item ${item.done ? "is-done" : ""}" draggable="true" data-week-task-id="${escapeHTML(item.id)}">
                    <button class="task-check ${item.done ? "is-done" : ""}" data-task-toggle="${escapeHTML(item.id)}" aria-label="${item.done ? "恢复" : "完成"}${escapeHTML(item.title)}">
                      <svg><use href="#i-check"></use></svg>
                    </button>
                    <button class="week-task-copy" data-task-edit="${escapeHTML(item.id)}">
                      <strong>${taskPriorityBadge(item)}${escapeHTML(item.title)}</strong>
                      <span>${escapeHTML(item.time || "全天")} · ${escapeHTML(item.subtitle)}</span>
                    </button>
                  </article>
                `;
              }
              return `
                <button class="week-event-item ${escapeHTML(item.type)}" draggable="true" data-week-event-id="${escapeHTML(item.id)}" data-open-edit="${escapeHTML(item.editType)}" data-edit-id="${escapeHTML(item.id)}">
                  <span>${escapeHTML(item.time || "全天")}</span>
                  <strong>${escapeHTML(item.title)}</strong>
                  <small>${escapeHTML(item.subtitle)}</small>
                </button>
              `;
            }).join("") : `<div class="week-day-empty">暂无安排</div>`}
          </div>
          <footer class="week-day-actions">
            <button data-week-add-task="${iso}" aria-label="为${formatFullDate(date)}添加计划事项"><svg><use href="#i-plus"></use></svg>计划</button>
            <button data-week-add-event="${iso}" aria-label="为${formatFullDate(date)}添加日程"><svg><use href="#i-calendar"></use></svg>日程</button>
          </footer>
        </article>
      `;
    });
    document.getElementById("week-grid").innerHTML = days.join("");

    const recordedTasks = [...doneTasks].sort((a, b) => {
      const aStamp = a.completedAt || `${a.due || ""}T${a.time || "00:00"}`;
      const bStamp = b.completedAt || `${b.due || ""}T${b.time || "00:00"}`;
      return String(bStamp).localeCompare(String(aStamp));
    });
    const recordDateLabel = (iso) => {
      const date = parseISO(iso);
      return date ? `${date.getMonth() + 1}.${String(date.getDate()).padStart(2, "0")}` : "--";
    };
    document.getElementById("week-log-count").textContent = recordedTasks.length;
    document.getElementById("week-log-list").innerHTML = recordedTasks.length
      ? recordedTasks.slice(0, 5).map((task) => `
          <button class="week-log-item" data-task-edit="${escapeHTML(task.id)}">
            <span>${escapeHTML(recordDateLabel(task.due))}</span>
            <strong>${taskPriorityBadge(task)}${escapeHTML(task.title)}</strong>
            <small>${task.retrospective ? "计划外" : "已完成"} · ${Number(task.duration) || 0} 分钟</small>
          </button>
        `).join("") + (recordedTasks.length > 5
          ? `<small class="week-log-more">另有 ${recordedTasks.length - 5} 条记录</small>`
          : "")
      : `<div class="week-side-empty">本周还没有记录</div>`;

    const archiveSummaries = allWeekRecordSummaries();
    const currentRecord = archiveSummaries.find((record) => record.startISO === weekStartISO) || weekRecordFor(weekStartISO);
    document.getElementById("week-record-weeks").textContent = `近 ${archiveSummaries.length} 周`;
    document.getElementById("week-record-rate").textContent = currentRecord.tasks.length ? currentRecord.completionRate : "--";
    document.getElementById("week-record-done").textContent = `${currentRecord.doneTasks.length} / ${currentRecord.tasks.length}`;
    document.getElementById("week-record-p0").textContent = `${currentRecord.p0DoneTasks.length} / ${currentRecord.p0Tasks.length}`;
    const currentReward = weeklyRewardStatus(currentRecord);
    const rewardNode = document.getElementById("week-record-reward");
    rewardNode.innerHTML = `
      <div>
        <span>奖励</span>
        <strong>${currentReward.text ? escapeHTML(currentReward.text) : "设置每周奖励"}</strong>
      </div>
      <small>${escapeHTML(currentReward.statusLabel)} · ${escapeHTML(`P0 ${currentReward.p0Done}/${currentReward.p0Total} · 整体 ${currentReward.completionRate}%`)}</small>
    `;
    rewardNode.classList.toggle("is-unlocked", Boolean(currentReward.unlocked && !currentReward.claimed));
    rewardNode.classList.toggle("is-claimed", Boolean(currentReward.claimed));
    document.getElementById("week-record-rated").textContent = `${currentRecord.dayReviews.length} / 7`;
    document.getElementById("week-record-average").textContent = currentRecord.average !== null ? currentRecord.average : "--";
    const sparkRecords = archiveSummaries.slice(0, 6).reverse();
    document.getElementById("week-record-spark").innerHTML = sparkRecords.map((record) => {
      const isActive = record.startISO === weekStartISO;
      const label = `${formatRange(record.start, record.end)} · ${record.tasks.length ? `${record.completionRate}% 完成` : "暂无行动"}`;
      return `
        <button class="week-record-spark-item ${isActive ? "is-active" : ""}" data-open-week-records data-week-start="${record.startISO}"
          title="${escapeHTML(label)}" aria-label="${escapeHTML(label)}，打开这一周的记录">
          <i style="--spark-height:${record.tasks.length ? Math.round(8 + record.completionRate * 0.24) : 3}px"></i>
          <span>${record.start.getMonth() + 1}.${String(record.start.getDate()).padStart(2, "0")}</span>
        </button>
      `;
    }).join("");
  }

  function contactIsDue(contact) {
    return contact.nextFollowUp && dayDiff(new Date(), parseISO(contact.nextFollowUp)) <= 1;
  }

  function renderConnectionNetwork(contacts) {
    const limits = { family: 8, keyPartner: 9, friends: 10, acquaintances: 8 };
    const radii = { family: 105, keyPartner: 170, friends: 235, acquaintances: 292 };
    const offsets = { family: -Math.PI / 2, keyPartner: -Math.PI / 2 + 0.34, friends: -Math.PI / 2 + 0.68, acquaintances: -Math.PI / 2 + 1.02 };
    const centerX = 450;
    const centerY = 292;
    const nodes = [];
    const layerCounts = {};

    Object.keys(CONNECTION_LAYER_META).forEach((layer) => {
      const layerContacts = contacts
        .filter((contact) => inferConnectionLayer(contact) === layer)
        .sort(compareConnections);
      layerCounts[layer] = layerContacts.length;
      const selected = layerContacts.slice(0, limits[layer]);
      selected.forEach((contact, index) => {
        const angle = offsets[layer] + (Math.PI * 2 * index) / Math.max(1, selected.length);
        nodes.push({
          contact,
          layer,
          x: centerX + Math.cos(angle) * radii[layer],
          y: centerY + Math.sin(angle) * radii[layer] * 0.68
        });
      });
    });

    const ringMarkup = Object.entries(radii).map(([layer, radius]) => `
      <ellipse cx="${centerX}" cy="${centerY}" rx="${radius}" ry="${radius * 0.68}"
        fill="none" stroke="${CONNECTION_LAYER_META[layer].color}" stroke-opacity=".22" stroke-dasharray="3 7" />
    `).join("");
    const lineMarkup = nodes.map((node) => `
      <line x1="${centerX}" y1="${centerY}" x2="${node.x}" y2="${node.y}"
        stroke="${CONNECTION_LAYER_META[node.layer].color}" stroke-opacity=".16" />
    `).join("");

    document.getElementById("connection-layer-legend").innerHTML = Object.entries(CONNECTION_LAYER_META).map(([layer, meta]) => `
      <span style="--layer-color:${meta.color};--layer-bg:${meta.bg}">
        <i></i>${meta.label}<strong>${layerCounts[layer] || 0}</strong>
      </span>
    `).join("") + `<small>网络中优先呈现 ${nodes.length} 位关键 Connection，完整档案见下方</small>`;

    document.getElementById("connection-network").innerHTML = `
      <svg class="connection-network-lines" viewBox="0 0 900 584" preserveAspectRatio="none" aria-hidden="true">
        ${ringMarkup}${lineMarkup}
      </svg>
      <div class="connection-self">
        <span>${escapeHTML(firstCharacter(state.profile.name))}</span>
        <strong>${escapeHTML(state.profile.name)}</strong>
        <small>需求 ↔ 价值</small>
      </div>
      ${nodes.map(({ contact, layer, x, y }, index) => {
        const meta = CONNECTION_LAYER_META[layer];
        return `
          <button class="connection-node layer-${layer} ${contact.focusFive ? "is-focus-five" : ""}" data-contact-edit="${escapeHTML(contact.id)}"
            style="--node-x:${(x / 900) * 100}%;--node-y:${(y / 584) * 100}%;--node-color:${meta.color};--node-bg:${meta.bg};--node-delay:${index * 28}ms"
            title="${escapeHTML(contact.name)} · ${escapeHTML(meta.label)} · ${escapeHTML(contact.mbti || "MBTI 未知")}"
            aria-label="${escapeHTML(contact.name)} · ${escapeHTML(meta.label)} · ${escapeHTML(contact.mbti || "MBTI 未知")}">
            <span class="connection-node-avatar">${escapeHTML(firstCharacter(contact.name))}</span>
          </button>
        `;
      }).join("")}
    `;
  }

  function renderPeople() {
    applyExternalLinks();
    const due = state.contacts.filter(contactIsDue);
    const focusFive = state.contacts
      .filter((contact) => contact.focusFive)
      .sort(compareConnections)
      .slice(0, 5);
    const layers = Object.fromEntries(
      Object.keys(CONNECTION_LAYER_META).map((layer) => [
        layer,
        state.contacts.filter((contact) => inferConnectionLayer(contact) === layer)
      ])
    );
    document.getElementById("influence-five").innerHTML = Array.from({ length: 5 }, (_, index) => {
      const contact = focusFive[index];
      if (!contact) {
        return `
          <div class="influence-five-slot is-empty">
            <span>${String(index + 1).padStart(2, "0")}</span>
            <div><strong>待选择</strong><small>从 Connection 档案中纳入</small></div>
          </div>
        `;
      }
      return `
        <button class="influence-five-slot" data-contact-edit="${escapeHTML(contact.id)}">
          <span>${String(index + 1).padStart(2, "0")}</span>
          <div><strong>${escapeHTML(contact.name)}</strong><small>${escapeHTML(contact.mbti && contact.mbti !== "未知" ? contact.mbti : contact.relationship || "Connection")}</small></div>
        </button>
      `;
    }).join("");
    document.getElementById("people-summary").innerHTML = `
      <div class="people-summary-main">
        <span>CONNECTION VALUE / 同理与互补</span>
        <p>先理解彼此，再看能长期共同创造什么。</p>
      </div>
      ${Object.entries(CONNECTION_LAYER_META).map(([layer, meta]) => `
        <div class="people-summary-block" style="--layer-color:${meta.color}">
          <span>${meta.label.toUpperCase()} / ${layer.toUpperCase()}</span>
          <strong>${layers[layer].length}<small> 人</small></strong>
        </div>
      `).join("")}
    `;

    renderConnectionNetwork(state.contacts);

    document.querySelectorAll("#contact-filters button").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.contactFilter === contactFilter);
    });

    let contacts = [...state.contacts];
    if (contactFilter === "due") contacts = due;
    if (contactFilter === "focus") contacts = focusFive;
    if (CONNECTION_LAYER_META[contactFilter]) {
      contacts = contacts.filter((contact) => inferConnectionLayer(contact) === contactFilter);
    }
    if (contactQuery) {
      const query = contactQuery.toLocaleLowerCase("zh-CN");
      contacts = contacts.filter((contact) => `${contact.name} ${contact.company} ${contact.role} ${contact.relationship} ${contact.mbti} ${contact.empathyNote} ${contact.needs} ${contact.iCanOffer} ${contact.theyCanOffer} ${(contact.tags || []).join(" ")}`.toLocaleLowerCase("zh-CN").includes(query));
    }
    contacts.sort(compareConnections);

    const grid = document.getElementById("contact-grid");
    grid.innerHTML = contacts.length ? contacts.map((contact) => {
      const palette = contactPalette(contact);
      const dueNow = contactIsDue(contact);
      const layer = inferConnectionLayer(contact);
      const layerMeta = CONNECTION_LAYER_META[layer];
      const organization = [contact.company, contact.role].filter(Boolean).join(" · ");
      const categoryLabel = {
        family: "家人",
        partner: "发展对象",
        mentor: "师长",
        classmate: "同学",
        friend: "朋友",
        business: "商业",
        career: "职业",
        community: "组织"
      }[contact.category] || "关系";
      const relationshipNote = contact.note || "";
      return `
        <article class="contact-card" style="--contact-color:${palette.color};--contact-text:${palette.text}">
          <div class="contact-card-top">
            <span class="avatar contact-avatar">${escapeHTML(firstCharacter(contact.name))}</span>
            <div class="contact-card-actions">
              ${contact.email ? `<button data-contact-mail="${escapeHTML(contact.id)}" aria-label="发送邮件"><svg><use href="#i-mail"></use></svg></button>` : ""}
              <button data-contact-edit="${escapeHTML(contact.id)}" aria-label="编辑 Connection"><svg><use href="#i-more"></use></svg></button>
            </div>
          </div>
          <div class="contact-identity">
            <h3>${escapeHTML(contact.name)}</h3>
            <p>${escapeHTML(organization || "身份与团队待补充")}</p>
          </div>
          <div class="contact-tags">
            <span style="--ring:${layerMeta.color};--ring-bg:${layerMeta.bg}">${escapeHTML(layerMeta.label)}</span>
            <span>${escapeHTML(contact.relationship || categoryLabel)}</span>
            ${contact.mbti && contact.mbti !== "未知" ? `<span>MBTI · ${escapeHTML(contact.mbti)}</span>` : ""}
            ${contact.focusFive ? `<span class="focus-five-tag">高频 Top5</span>` : ""}
            ${contact.city ? `<span>${escapeHTML(contact.city)}</span>` : ""}
          </div>
          <div class="connection-value-map">
            <div class="is-empathy"><span>EMPATHY / 理解 TA</span><p>${escapeHTML(contact.empathyNote || "练习倾听，先理解再回应")}</p></div>
            <div><span>TA NEEDS / 对方需要</span><p>${escapeHTML(contact.needs || "待了解")}</p></div>
            <div><span>I CAN OFFER / 我能提供</span><p>${escapeHTML(contact.iCanOffer || "待明确")}</p></div>
            <div><span>THEY CAN OFFER / 对方能提供</span><p>${escapeHTML(contact.theyCanOffer || "待发现")}</p></div>
          </div>
          <div class="contact-due">
            <div class="contact-due-copy">
              <span>NEXT TOUCHPOINT / 下次联系</span>
              <strong class="${dueNow ? "is-due" : ""}">${contact.nextFollowUp ? escapeHTML(relativeDateLabel(contact.nextFollowUp, false)) : "未设置"}</strong>
            </div>
            <button class="contact-connect-button" data-contact-connect="${escapeHTML(contact.id)}">
              <svg><use href="#i-arrow-right"></use></svg>已联系
            </button>
          </div>
          ${relationshipNote ? `<p class="contact-card-note">${escapeHTML(relationshipNote)}</p>` : ""}
        </article>
      `;
    }).join("") : `<div class="empty-state" style="grid-column:1/-1"><svg><use href="#i-people"></use></svg><p>没有符合条件的关系</p><button data-open-form="contact">添加 Connection</button></div>`;
  }

  function isWithinMonth(iso) {
    const date = parseISO(iso);
    const now = new Date();
    return Boolean(date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth());
  }

  function daysSinceStart() {
    const start = parseISO(state.profile.startDate) || startOfDay(new Date());
    return Math.max(1, dayDiff(start, new Date()) + 1);
  }

  function renderProfile() {
    applyExternalLinks();
    const profile = state.profile;
    const avatar = firstCharacter(state.profile.name);
    const setText = (id, value) => {
      const node = document.getElementById(id);
      if (node) node.textContent = value || "";
    };
    setText("profile-english", profile.englishName || "TRACE");
    setText("profile-name-large", profile.name);
    setText("profile-role-large", profile.role);
    setText("profile-location-large", profile.location);
    setText("profile-stage-large", profile.stage);
    setText("profile-becoming-large", profile.becoming);
    setText("profile-motto-large", `“${profile.motto}”`);
    setText("growth-philosophy-title", profile.growthPhilosophy?.title);
    setText("growth-philosophy-statement", profile.growthPhilosophy?.statement);
    setText("growth-equation", profile.growthPhilosophy?.equation);
    document.getElementById("profile-avatar-large").textContent = avatar;
    const signalItems = [
      { icon: "#i-profile", label: "身份", value: profile.role || "待补充" },
      { icon: "#i-target", label: "阶段", value: profile.stage || "进行中" },
      { icon: "#i-map-pin", label: "坐标", value: profile.location || "不限" },
      { icon: "#i-bookmark", label: "正在成为", value: profile.becoming || "持续推进" },
      { icon: "#i-book", label: "教育 / 训练", value: profile.educationDetail ? `${profile.education} · ${profile.educationDetail}` : profile.education || "待补充" },
      { icon: "#i-spark", label: "关注", value: profile.researchFocus || "待补充" },
      { icon: "#i-people", label: "关系网络", value: `${state.contacts.length} 人` },
      { icon: "#i-flame", label: "完成行动", value: `${state.tasks.filter((task) => task.done).length} 项` }
    ];
    document.getElementById("profile-signal-grid").innerHTML = signalItems.map((item) => `
      <div class="profile-signal-card" tabindex="0" title="${escapeHTML(item.value)}">
        <span class="profile-signal-icon"><svg><use href="${item.icon}"></use></svg></span>
        <span>${escapeHTML(item.label)}</span>
        <strong>${escapeHTML(item.value)}</strong>
      </div>
    `).join("") + `
      <div class="profile-signal-card profile-signal-tags" tabindex="0">
        <span class="profile-signal-icon"><svg><use href="#i-trend"></use></svg></span>
        <span>能力与兴趣</span>
        <div>
          ${(profile.skills || []).slice(0, 4).map((skill) => `<b>${escapeHTML(skill)}</b>`).join("")}
          ${(profile.interests || []).slice(0, 3).map((interest) => `<b>${escapeHTML(interest)}</b>`).join("")}
        </div>
      </div>
      <div class="profile-signal-card profile-signal-note" tabindex="0" title="${escapeHTML(profile.narrative || "")}">
        <span class="profile-signal-icon"><svg><use href="#i-link"></use></svg></span>
        <span>一句话背景</span>
        <strong>${escapeHTML(profile.narrative || "待补充")}</strong>
      </div>
    `;
    const lifePortfolio = normalizeLifePortfolio(profile.lifePortfolio);
    setText("life-north-star-horizon", lifePortfolio.horizon);
    setText("life-north-star", lifePortfolio.northStar);
    const currentWeekTasks = state.tasks.filter((task) => task.due && isWithinWeek(task.due));
    document.getElementById("life-account-grid").innerHTML = lifePortfolio.accounts.map((account, index) => {
      const track = GROWTH_TRACK_META[account.growthTrack] || GROWTH_TRACK_META.growth;
      const openCount = currentWeekTasks.filter((task) => !task.done && growthTrackIdOf(task) === account.growthTrack).length;
      const doneCount = currentWeekTasks.filter((task) => task.done && growthTrackIdOf(task) === account.growthTrack).length;
      return `
        <article class="life-account-card" style="--account-color:${track.color}">
          <div class="life-account-top">
            <span>${String(index + 1).padStart(2, "0")}</span>
            <small>${escapeHTML(track.label)}</small>
          </div>
          <h3>${escapeHTML(account.title)}</h3>
          <p>${escapeHTML(account.statement)}</p>
          <div class="life-account-metric">
            <span>衡量方式</span>
            <strong>${escapeHTML(account.metric)}</strong>
          </div>
          <div class="life-account-foot">
            <span>本周 ${openCount} 项推进 · ${doneCount} 项完成</span>
            <button data-track-add="${escapeHTML(account.growthTrack)}">安排行动 <svg><use href="#i-arrow-right"></use></svg></button>
          </div>
        </article>
      `;
    }).join("");
    document.getElementById("life-principles").innerHTML = lifePortfolio.principles.map((principle, index) => `
      <div class="life-principle">
        <span>${String(index + 1).padStart(2, "0")}</span>
        <p>${escapeHTML(principle)}</p>
      </div>
    `).join("");
    document.getElementById("evidence-grid").innerHTML = (profile.evidence || []).map((item, index) => `
      <article class="evidence-card">
        <div class="evidence-card-top">
          <span class="evidence-index">证据 0${index + 1}</span>
          <span class="evidence-type">${escapeHTML(item.type)}</span>
        </div>
        <h3>${escapeHTML(item.title)}</h3>
        <p class="evidence-role">${escapeHTML(item.role)}</p>
        <p>${escapeHTML(item.summary)}</p>
        <div class="evidence-metrics">
          ${(item.metrics || []).map((metric) => `<div><strong>${escapeHTML(metric.value)}</strong><span>${escapeHTML(metric.label)}</span></div>`).join("")}
        </div>
      </article>
    `).join("");
    document.getElementById("profile-days").textContent = daysSinceStart();
    document.getElementById("profile-completed").textContent = state.tasks.filter((task) => task.done).length;
    document.getElementById("profile-contacts").textContent = state.contacts.length;
    document.getElementById("profile-experiments").textContent = state.tasks.filter((task) => task.done && task.due && isWithinWeek(task.due)).length;
    document.getElementById("map-avatar").textContent = avatar;
    document.getElementById("map-name").textContent = state.profile.name;
    document.getElementById("map-overview-count").textContent = `${tasksForDate(dateToISO(new Date())).length} 项今日`;
    document.getElementById("map-week-count").textContent = `${state.tasks.filter((task) => task.due && isWithinWeek(task.due)).length} 项本周`;
    document.getElementById("map-people-count").textContent = `${state.contacts.length} 人`;
    document.getElementById("map-task-count").textContent = `${state.tasks.filter((task) => !task.done).length} 项`;
  }

  function navigate(view) {
    if (!VIEW_META[view]) return;
    activeView = view;
    if (window.location.hash !== `#/${view}`) {
      history.pushState(null, "", `#/${view}`);
    }
    renderChrome();
    closeMobileMenu();
    closeOverlays(false);
    if (view === "week") renderWeekPlanner();
    document.getElementById("main-content").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openSearch() {
    lastFocusedElement = document.activeElement;
    const overlay = document.getElementById("search-overlay");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    const input = document.getElementById("global-search-input");
    input.value = "";
    renderSearchResults("");
    window.setTimeout(() => input.focus(), 80);
  }

  function closeSearch() {
    const overlay = document.getElementById("search-overlay");
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    if (lastFocusedElement?.focus) lastFocusedElement.focus();
  }

  function searchData(query) {
    const clean = query.trim().toLocaleLowerCase("zh-CN");
    const matches = (value) => !clean || String(value || "").toLocaleLowerCase("zh-CN").includes(clean);
    const results = [];
    state.tasks.forEach((task) => {
      if (matches(`${task.title} ${projectOf(task).label} ${topicOf(task)} ${taskTrackLabel(task)}`)) {
        results.push({
          group: "行动",
          type: "task",
          icon: "#i-task",
          title: task.title,
          subtitle: `${projectOf(task).label} / ${topicOf(task)} · ${task.done ? "已完成" : relativeDateLabel(task.due, true)}`,
          view: "week",
          entityType: "task",
          id: task.id
        });
      }
    });
    state.contacts.forEach((contact) => {
      if (matches(`${contact.name} ${contact.company} ${contact.role} ${contact.relationship} ${contact.mbti} ${contact.empathyNote} ${contact.needs} ${contact.iCanOffer} ${contact.theyCanOffer} ${(contact.tags || []).join(" ")}`)) {
        results.push({ group: "关系", type: "people", icon: "#i-people", title: contact.name, subtitle: `${contact.company} · ${contact.role}`, view: "people", entityType: "contact", id: contact.id });
      }
    });
    state.events.forEach((event) => {
      if (matches(`${event.title} ${event.location} ${EVENT_TYPES[event.type]}`)) {
        results.push({ group: "日程", type: "event", icon: "#i-calendar", title: event.title, subtitle: `${relativeDateLabel(event.date, false)} · ${event.start || "全天"}`, view: "week", entityType: "event", id: event.id });
      }
    });
    return results.slice(0, 28);
  }

  function renderSearchResults(query) {
    searchItems = searchData(query);
    searchActiveIndex = searchItems.length ? 0 : -1;
    const root = document.getElementById("search-results");
    if (!query.trim()) {
      root.innerHTML = `
        <div class="search-empty">
          <span>TRY SOMETHING</span>
          <p>输入关键词，或直接选择一个快捷入口。</p>
          <div class="search-suggestions">
            <button data-search-suggestion="简历">简历</button>
            <button data-search-suggestion="系统">系统</button>
            <button data-search-suggestion="产品">产品</button>
            <button data-search-suggestion="导师">导师</button>
          </div>
        </div>
      `;
      return;
    }
    if (!searchItems.length) {
      root.innerHTML = `<div class="search-no-result">没有找到与「${escapeHTML(query)}」有关的 Trace 记录。</div>`;
      return;
    }
    let currentGroup = "";
    root.innerHTML = searchItems.map((item, index) => {
      const groupHeading = item.group !== currentGroup ? `<div class="search-group-label">${escapeHTML(item.group)}</div>` : "";
      currentGroup = item.group;
      return `
        ${groupHeading}
        <button class="search-result ${index === 0 ? "is-active" : ""}" data-search-index="${index}">
          <span class="search-result-icon ${escapeHTML(item.type)}"><svg><use href="${item.icon}"></use></svg></span>
          <span class="search-result-copy"><strong>${escapeHTML(item.title)}</strong><span>${escapeHTML(item.subtitle)}</span></span>
          <small>${escapeHTML(item.group)}</small>
        </button>
      `;
    }).join("");
  }

  function moveSearchSelection(direction) {
    if (!searchItems.length) return;
    searchActiveIndex = (searchActiveIndex + direction + searchItems.length) % searchItems.length;
    document.querySelectorAll(".search-result").forEach((result, index) => {
      result.classList.toggle("is-active", index === searchActiveIndex);
      if (index === searchActiveIndex) result.scrollIntoView({ block: "nearest" });
    });
  }

  function openSearchItem(index) {
    const item = searchItems[index];
    if (!item) return;
    closeSearch();
    navigate(item.view);
    window.setTimeout(() => openEntityForm(item.entityType, item.id), 180);
  }

  function openQuickAdd() {
    const overlay = document.getElementById("quick-add-overlay");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
  }

  function closeOverlays(restoreFocus = true) {
    ["modal-overlay", "quick-add-overlay", "search-overlay"].forEach((id) => {
      const element = document.getElementById(id);
      element.classList.remove("is-open");
      element.setAttribute("aria-hidden", "true");
    });
    if (restoreFocus && lastFocusedElement?.focus) lastFocusedElement.focus();
  }

  function formField(label, name, type = "text", value = "", options = {}) {
    const full = options.full ? " is-full" : "";
    const placeholder = options.placeholder ? ` placeholder="${escapeHTML(options.placeholder)}"` : "";
    const required = options.required ? " required" : "";
    const min = options.min !== undefined ? ` min="${options.min}"` : "";
    const max = options.max !== undefined ? ` max="${options.max}"` : "";
    const step = options.step !== undefined ? ` step="${options.step}"` : "";
    if (type === "textarea") {
      return `
        <div class="form-field${full}">
          <label for="field-${name}">${escapeHTML(label)}</label>
          <textarea id="field-${name}" name="${name}"${placeholder}${required}>${escapeHTML(value)}</textarea>
          ${options.hint ? `<span class="form-hint">${escapeHTML(options.hint)}</span>` : ""}
        </div>
      `;
    }
    if (type === "select") {
      return `
        <div class="form-field${full}">
          <label for="field-${name}">${escapeHTML(label)}</label>
          <select id="field-${name}" name="${name}"${required}>
            ${(options.items || []).map((item) => `<option value="${escapeHTML(item.value)}" ${String(item.value) === String(value) ? "selected" : ""}>${escapeHTML(item.label)}</option>`).join("")}
          </select>
          ${options.hint ? `<span class="form-hint">${escapeHTML(options.hint)}</span>` : ""}
        </div>
      `;
    }
    return `
      <div class="form-field${full}">
        <label for="field-${name}">${escapeHTML(label)}</label>
        <input id="field-${name}" name="${name}" type="${escapeHTML(type)}" value="${escapeHTML(value)}"${placeholder}${required}${min}${max}${step}>
        ${options.hint ? `<span class="form-hint">${escapeHTML(options.hint)}</span>` : ""}
      </div>
    `;
  }

  function openEntityForm(type, id = null, preset = {}) {
    const form = document.getElementById("entity-form");
    const modal = document.getElementById("modal-overlay");
    form.dataset.type = type;
    form.dataset.id = id || "";
    const titles = {
      task: id ? "编辑计划事项" : "计划事项",
      completion: "记录事项",
      event: id ? "编辑日程" : "安排日程",
      book: id ? "编辑书籍" : "添加书籍",
      question: id ? "编辑知识问题" : "新建知识问题",
      experiment: id ? "编辑作品实验" : "新建作品实验",
      dayReview: id ? "编辑今日复盘" : "记录今日复盘",
      weekReview: id ? "编辑每周复盘" : "记录每周复盘",
      weeklyReward: id ? "编辑每周奖励" : "设置每周奖励",
      application: id ? "编辑机会" : "记录机会",
      contact: id ? "编辑 Connection" : "添加 Connection",
      lifePlan: "编辑长期主账本",
      profile: "编辑个人档案"
    };
    const kickers = {
      task: "PLAN / 计划事项",
      completion: "RECORD / 记录事项",
      event: "SCHEDULE / 日程",
      dayReview: "DAILY REVIEW / 今日评分",
      weekReview: "WEEKLY RECORD / 每周复盘",
      weeklyReward: "WEEKLY REWARD / 本周奖励",
      contact: "CONNECTION / 价值网络",
      lifePlan: "LIFE PORTFOLIO / 主账本",
      profile: "IDENTITY / 档案"
    };
    document.getElementById("modal-title").textContent = titles[type] || "新建";
    document.getElementById("modal-kicker").textContent = kickers[type] || "NEW ENTRY";
    const entity = type === "lifePlan"
      ? normalizeLifePortfolio(state.profile.lifePortfolio)
      : type === "profile"
      ? {
          ...state.profile,
          portfolioLink: state.links?.portfolio || "",
          notionLink: state.links?.notion || ""
        }
      : (getEntity(type, id) || {});
    form.innerHTML = buildForm(type, { ...preset, ...entity });
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    window.setTimeout(() => {
      const firstInput = form.querySelector("input:not([type=hidden]), textarea, select");
      if (firstInput) firstInput.focus();
    }, 90);
  }

  function getEntity(type, id) {
    if (!id) return null;
    if (type === "task") return state.tasks.find((item) => item.id === id);
    if (type === "event") return state.events.find((item) => item.id === id);
    if (type === "contact") return state.contacts.find((item) => item.id === id);
    if (type === "dayReview" || type === "weekReview") return (state.reviews || []).find((item) => item.id === id);
    if (type === "profile") return state.profile;
    return null;
  }

  function linkOptions(selected = "") {
    const options = [{ value: "self:", label: "不关联具体条目" }];
    state.contacts.forEach((contact) => options.push({ value: `people:${contact.id}`, label: `关系 · ${contact.name}` }));
    if (selected && options.some((option) => option.value === selected)) {
      options.find((option) => option.value === selected).selected = true;
    }
    return options;
  }

  function buildForm(type, data) {
    const today = dateToISO(new Date());
    const editing = Boolean(document.getElementById("entity-form").dataset.id);
    const deleteAction = editing && type !== "profile"
      ? `<button type="button" class="danger-text-button form-delete-button" data-delete-entity="${escapeHTML(type)}">删除记录</button>`
      : "";
    const submitLabel = ["dayReview", "weekReview"].includes(type)
      ? "保存复盘"
      : type === "completion"
      ? "保存记录"
      : type === "task"
      ? editing ? "保存修改" : "加入计划"
      : editing ? "保存修改" : "确认记录";
    const actions = `
      <div class="form-actions">
        ${deleteAction}
        <button type="button" class="secondary-button" data-close-overlays>取消</button>
        <button type="submit" class="primary-button">${submitLabel}</button>
      </div>
    `;

    if (type === "completion") {
      const selectedDomain = PROJECT_META[data.project] ? data.project : "life";
      const topicItems = TOPIC_META[selectedDomain] || TOPIC_META.life;
      const selectedTrack = inferGrowthTrack({
        ...data,
        project: selectedDomain,
        topic: data.topic || "health"
      });
      return `
        <div class="form-grid">
          ${formField("记录了什么", "title", "text", data.title || "", {
            full: true,
            required: true,
            placeholder: "例如：锻炼 20 分钟"
          })}
          ${formField("行动领域", "project", "select", selectedDomain, {
            items: Object.entries(PROJECT_META).map(([value, meta]) => ({ value, label: meta.label }))
          })}
          ${formField("具体主题", "topic", "select", data.topic || topicItems[0].value, {
            items: topicItems
          })}
          ${formField("成长主线", "growthTrack", "select", data.growthTrack || selectedTrack, {
            items: Object.entries(GROWTH_TRACK_META).map(([value, meta]) => ({ value, label: meta.label }))
          })}
          ${formField("实际用时（分钟）", "duration", "number", data.duration || 20, {
            min: 1,
            max: 1440,
            step: 1,
            required: true
          })}
          ${formField("完成日期", "due", "date", data.due || today, {
            required: true,
            max: today
          })}
          ${formField("完成时间（可留空）", "time", "time", data.time || "")}
          ${formField("留下了什么（可留空）", "note", "textarea", data.note || "", {
            full: true,
            placeholder: "一句感受、结果或身体状态都可以。"
          })}
        </div>
        ${actions}
      `;
    }

    if (type === "dayReview") {
      const score = Number.isFinite(Number(data.score)) && data.score !== "" ? Number(data.score) : 70;
      const selectedFactors = Array.isArray(data.factors) ? data.factors : [];
      const deepOpen = ["body", "progress", "connection", "clarity", "wins", "friction", "next"].some((key) => data[key]);
      return `
        <div class="form-grid review-form">
          <input type="hidden" name="date" value="${escapeHTML(data.date || dateToISO(new Date()))}">
          <input type="hidden" name="reviewType" value="day">
          <div class="review-score-field is-full">
            <label for="field-score">今天整体几十分？</label>
            <div class="review-score-control">
              <input id="field-score-range" type="range" min="0" max="100" step="1" value="${score}">
              <input id="field-score" name="score" type="number" min="0" max="100" step="1" value="${score}" required>
            </div>
            <div class="review-score-scale">
              <span>0 修复</span><span>40</span><span>60</span><span>80</span><span>100 丰盛</span>
            </div>
            <p class="review-score-rubric">90+ 身心稳定且关键推进良好；80–89 有真实推进；60–79 有拖累；40–59 需要收缩；40 以下优先修复。</p>
          </div>
          <div class="form-field is-full">
            <label>什么影响了今天？</label>
            <div class="review-factor-grid">
              ${REVIEW_FACTORS.map((factor) => `
                <label class="review-factor-option">
                  <input type="checkbox" name="factors" value="${factor.value}" ${selectedFactors.includes(factor.value) ? "checked" : ""}>
                  <span>${factor.label}</span>
                </label>
              `).join("")}
            </div>
          </div>
          ${formField("一句话复盘（可留空）", "note", "textarea", data.note || "", {
            full: true,
            placeholder: "今天发生了什么，让这个分数成立？"
          })}
          <details class="review-details is-full" ${deepOpen ? "open" : ""}>
            <summary>展开完整复盘</summary>
            <div class="form-grid review-detail-grid">
              ${formField("身体状态", "body", "select", String(data.body || 3), {
                items: [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} / 5` }))
              })}
              ${formField("推进感", "progress", "select", String(data.progress || 3), {
                items: [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} / 5` }))
              })}
              ${formField("关系感", "connection", "select", String(data.connection || 3), {
                items: [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} / 5` }))
              })}
              ${formField("清晰度", "clarity", "select", String(data.clarity || 3), {
                items: [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} / 5` }))
              })}
              ${formField("今天做对了什么", "wins", "textarea", data.wins || "", { full: true })}
              ${formField("哪里需要修复", "friction", "textarea", data.friction || "", { full: true })}
              ${formField("明天最重要的一步", "next", "textarea", data.next || "", { full: true })}
            </div>
          </details>
        </div>
        ${actions}
      `;
    }

    if (type === "weekReview") {
      const weekStart = data.date || dateToISO(mondayOfWeek(new Date()));
      const weekEnd = dateToISO(addDays(parseISO(weekStart), 6));
      const dayScores = (state.reviews || [])
        .filter((review) => review.type === "day" && review.date >= weekStart && review.date <= weekEnd)
        .map((review) => Number(review.score))
        .filter((score) => Number.isFinite(score));
      const average = dayScores.length ? Math.round(dayScores.reduce((sum, score) => sum + score, 0) / dayScores.length) : null;
      const score = Number.isFinite(Number(data.score)) && data.score !== "" ? Number(data.score) : (average || 70);
      return `
        <div class="form-grid review-form">
          <input type="hidden" name="date" value="${escapeHTML(weekStart)}">
          <input type="hidden" name="reviewType" value="week">
          <div class="review-week-context is-full">
            <span>WEEKLY CONTEXT / 本周评分</span>
            <strong>${dayScores.length ? `${dayScores.length} 天已评分 · 日均 ${average}` : "本周还没有每日评分"}</strong>
          </div>
          <div class="review-score-field is-full">
            <label for="field-score">这一周整体几十分？</label>
            <div class="review-score-control">
              <input id="field-score-range" type="range" min="0" max="100" step="1" value="${score}">
              <input id="field-score" name="score" type="number" min="0" max="100" step="1" value="${score}" required>
            </div>
            <div class="review-score-scale">
              <span>0 修复</span><span>40</span><span>60</span><span>80</span><span>100 丰盛</span>
            </div>
          </div>
          ${formField("这周是什么样的一周", "summary", "textarea", data.summary || "", { full: true })}
          ${formField("最有效的动作", "wins", "textarea", data.wins || "", { full: true })}
          ${formField("最需要修复的失衡", "friction", "textarea", data.friction || "", { full: true })}
          ${formField("下周只保留哪三条主线", "focusNext", "textarea", data.focusNext || "", { full: true })}
        </div>
        ${actions}
      `;
    }

    if (type === "weeklyReward") {
      const weekStart = data.date || dateToISO(mondayOfWeek(new Date()));
      const saved = (state.rewards || {})[weekStart] || {};
      const threshold = clamp(Math.round(Number(saved.threshold) || 80), 0, 100);
      return `
        <div class="form-grid">
          <input type="hidden" name="date" value="${escapeHTML(weekStart)}">
          <div class="review-week-context is-full">
            <span>WEEK / 解锁条件</span>
            <strong>P0 全部完成，且整体完成率不低于所选比例</strong>
          </div>
          ${formField("这一周完成后，我要给自己什么", "text", "textarea", saved.text || "", {
            full: true,
            required: true,
            placeholder: "例如：完整的休息半天、看一部喜欢的电影、一次不受打扰的阅读时间。"
          })}
          ${formField("整体完成率门槛", "threshold", "number", threshold, {
            min: 0,
            max: 100,
            step: 5,
            required: true,
            hint: "建议保持 80%。P0 必须全部完成，才能解锁奖励。"
          })}
        </div>
        ${actions}
      `;
    }

    if (type === "task") {
      const selectedDomain = PROJECT_META[data.project]
        ? data.project
        : (LEGACY_DOMAIN_MAP[data.project] || "growth");
      const selectedTrack = inferGrowthTrack(data);
      const trackDefaults = TRACK_TASK_DEFAULTS[selectedTrack] || TRACK_TASK_DEFAULTS.growth;
      const selectedTopic = data.topic || trackDefaults.topic || TOPIC_META[selectedDomain]?.[0]?.value || "";
      const scheduleValue = `${data.due || today}T${data.time || "00:00"}`;
      return `
        <div class="form-grid">
          ${formField("要完成什么", "title", "text", data.title || "", { full: true, required: true, placeholder: "写得足够具体，例如：完成产品体验报告初稿" })}
          ${formField("行动领域", "project", "select", selectedDomain, {
            items: Object.entries(PROJECT_META).map(([value, meta]) => ({ value, label: meta.label }))
          })}
          ${formField("成长主线", "growthTrack", "select", selectedTrack, {
            items: Object.entries(GROWTH_TRACK_META).map(([value, meta]) => ({ value, label: meta.label }))
          })}
          <input id="field-topic" name="topic" type="hidden" value="${escapeHTML(selectedTopic)}">
          ${formField("日期与时间", "schedule", "datetime-local", scheduleValue, { required: true, hint: "00:00 表示全天" })}
          ${formField("预计分钟", "duration", "number", data.duration || 30, { min: 5, max: 480, step: 5, required: true })}
          ${formField("优先级", "priority", "select", normalizeTaskPriority(data.priority), {
            items: Object.values(TASK_PRIORITIES).map((item) => ({
              value: item.key,
              label: `${item.label} · ${item.title}`
            }))
          })}
        </div>
        ${actions}
      `;
    }

    if (type === "lifePlan") {
      const portfolio = normalizeLifePortfolio(data);
      return `
        <div class="form-grid">
          ${formField("时间范围", "horizon", "text", portfolio.horizon, {
            placeholder: "例如：2026.11 — 2028.11"
          })}
          ${formField("北极星", "northStar", "text", portfolio.northStar, {
            full: true,
            required: true,
            hint: "写最终要创造的价值，而不是某一个岗位或收入数字。"
          })}
          ${formField("系统判断", "thesis", "textarea", portfolio.thesis, {
            full: true,
            hint: "说明各个长期账户之间如何互相支撑。"
          })}
          ${formField("主账本原则（每行一条）", "principles", "textarea", portfolio.principles.join("\n"), {
            full: true
          })}
          ${portfolio.accounts.map((account, index) => `
            <div class="form-section-label">
              <span>ACCOUNT / ${String(index + 1).padStart(2, "0")}</span>
              <strong>${escapeHTML(account.title)}</strong>
            </div>
            ${formField("账户名称", `account_${account.id}_title`, "text", account.title)}
            ${formField("衡量方式", `account_${account.id}_metric`, "text", account.metric)}
            ${formField("长期承诺", `account_${account.id}_statement`, "textarea", account.statement, { full: true })}
          `).join("")}
        </div>
        ${actions}
      `;
    }

    if (type === "event") {
      const selectedLink = data.linkType && data.linkId ? `${data.linkType}:${data.linkId}` : "self:";
      return `
        <div class="form-grid">
          ${formField("日程名称", "title", "text", data.title || "", { full: true, required: true, placeholder: "例如：和周宁进行产品交流" })}
          ${formField("日期", "date", "date", data.date || selectedDate || today, { required: true })}
          ${formField("类型", "type", "select", data.type || "event", {
            items: Object.entries(EVENT_TYPES).map(([value, label]) => ({ value, label }))
          })}
          ${formField("开始时间", "start", "time", data.start || "10:00", { required: true })}
          ${formField("结束时间", "end", "time", data.end || "11:00", { required: true })}
          ${formField("地点 / 链接", "location", "text", data.location || "", { full: true, placeholder: "例如：线上会议、线下咖啡店" })}
          ${formField("关联到", "link", "select", selectedLink, { items: linkOptions(selectedLink), full: true })}
        </div>
        ${actions}
      `;
    }

    if (type === "contact") {
      return `
        <div class="form-grid">
          ${formField("姓名", "name", "text", data.name || "", { required: true, placeholder: "怎么称呼对方" })}
          ${formField("公司 / 组织", "company", "text", data.company || "", { placeholder: "例如：星河科技" })}
          ${formField("职位 / 身份", "role", "text", data.role || "", { placeholder: "例如：产品负责人" })}
          ${formField("关系名称", "relationship", "text", data.relationship || "", { placeholder: "例如：前同事、导师、合作伙伴" })}
          ${formField("关系类型", "category", "select", data.category || "friend", {
            items: [
              { value: "family", label: "家人 / 亲友" },
              { value: "partner", label: "伴侣 / 发展对象" },
              { value: "friend", label: "朋友 / 同好" },
              { value: "classmate", label: "同学 / 校友" },
              { value: "business", label: "商业 / 合作" },
              { value: "mentor", label: "师长 / 导师" },
              { value: "career", label: "职业 / 招聘" },
              { value: "community", label: "组织 / 社群" }
            ]
          })}
          ${formField("网络层级", "connectionLayer", "select", inferConnectionLayer(data), {
            items: Object.entries(CONNECTION_LAYER_META).map(([value, meta]) => ({ value, label: meta.label }))
          })}
          ${formField("MBTI", "mbti", "select", data.mbti || "未知", {
            items: MBTI_TYPES.map((type) => ({ value: type, label: type }))
          })}
          ${formField("高频影响圈 Top5", "focusFive", "select", data.focusFive ? "yes" : "no", {
            items: [
              { value: "no", label: "暂不纳入" },
              { value: "yes", label: "纳入高频影响圈" }
            ],
            hint: "最多选择 5 人；他们应是你愿意长期共处、相互塑造的人。"
          })}
          ${formField("城市 / 地域", "city", "text", data.city || "", { placeholder: "例如：上海、杭州、远程" })}
          ${formField("邮箱", "email", "email", data.email || "", { placeholder: "name@example.com" })}
          ${formField("电话", "phone", "tel", data.phone || "", { placeholder: "联系方式" })}
          ${formField("上次联系", "lastContact", "date", data.lastContact || today)}
          ${formField("下次联系", "nextFollowUp", "date", data.nextFollowUp || dateToISO(addDays(new Date(), 14)))}
          ${formField("如何更好地理解 TA", "empathyNote", "textarea", data.empathyNote || "", {
            full: true,
            placeholder: "例如：先听完再判断、ta 压力大时需要空间、不要在公开场合直接否定"
          })}
          ${formField("对方需要什么", "needs", "textarea", data.needs || "", {
            full: true,
            placeholder: "例如：行业机会、用户洞察、渠道资源、情绪支持"
          })}
          ${formField("我能提供什么", "iCanOffer", "textarea", data.iCanOffer || "", {
            full: true,
            placeholder: "例如：研究分析、产品判断、内容表达、连接介绍"
          })}
          ${formField("对方能提供什么", "theyCanOffer", "textarea", data.theyCanOffer || "", {
            full: true,
            placeholder: "例如：行业经验、商业资源、专业判断、合作机会"
          })}
          ${formField("标签", "tags", "text", (data.tags || []).join("、"), { full: true, placeholder: "用顿号分隔，例如：同事、客户、家长" })}
          ${formField("Connection 备注", "note", "textarea", data.note || "", { full: true, placeholder: "记录信任基础、相处方式、边界和其他重要信息" })}
        </div>
        ${actions}
      `;
    }

    return `
      <div class="form-grid">
        ${formField("姓名", "name", "text", data.name || "", { required: true })}
        ${formField("英文名", "englishName", "text", data.englishName || "")}
        ${formField("身份 / 角色", "role", "text", data.role || "", { required: true })}
        ${formField("所在地", "location", "text", data.location || "")}
        ${formField("当前阶段", "stage", "text", data.stage || "")}
        ${formField("长期时间尺度", "cityHorizon", "text", data.cityPlan?.horizon || "")}
        ${formField("生活城市", "lifeBase", "text", data.cityPlan?.lifeBase || "")}
        ${formField("工作城市", "workCities", "text", data.cityPlan?.workCities || "")}
        ${formField("长期城市说明", "cityStatement", "textarea", data.cityPlan?.statement || "", { full: true })}
        ${formField("系统起始日", "startDate", "date", data.startDate || today)}
        ${formField("正在成为", "becoming", "text", data.becoming || "", { full: true })}
        ${formField("我的主线", "focus", "textarea", data.focus || "", { full: true, hint: "这段文字会出现在首页与个人档案顶部。" })}
        ${formField("教育背景", "education", "text", data.education || "")}
        ${formField("专业与学历", "educationDetail", "text", data.educationDetail || "")}
        ${formField("研究方向", "researchFocus", "text", data.researchFocus || "", { full: true })}
        ${formField("个人来处", "narrative", "textarea", data.narrative || "", { full: true, hint: "保留真正塑造你观察方式的生活经验。" })}
        ${formField("职业起点", "careerEntry", "text", data.career?.entry || "")}
        ${formField("职业终点", "careerDestination", "text", data.career?.destination || "")}
        ${formField("个人主页链接", "portfolioLink", "text", data.portfolioLink || "", { full: true, placeholder: "可选，粘贴自己的主页链接" })}
        ${formField("外部关系资料链接", "notionLink", "text", data.notionLink || "", { full: true, placeholder: "可选，粘贴自己的资料链接" })}
        ${formField("本周主航道", "weeklyFocus", "textarea", data.weeklyFocus || "", { full: true, hint: "可以用换行控制首页大字排版。" })}
        ${formField("个人原则", "motto", "text", data.motto || "", { full: true })}
        ${formField("今日注脚", "quote", "text", data.quote || "", { full: true })}
        ${formField("成长理念", "growthStatement", "textarea", data.growthPhilosophy?.statement || "", { full: true })}
        ${formField("成长公式", "growthEquation", "text", data.growthPhilosophy?.equation || "", { full: true })}
        ${formField("能力标签", "tags", "text", (data.tags || []).join("、"), { full: true, placeholder: "用顿号分隔" })}
        ${formField("研究工具", "skills", "text", (data.skills || []).join("、"), { full: true, placeholder: "用顿号分隔，例如：Python、SPSS、ArcGIS" })}
        ${formField("个人兴趣", "interests", "text", (data.interests || []).join("、"), { full: true })}
        ${formField("本周目标行动数", "weeklyTarget", "number", data.weeklyTarget || 12, { min: 1, max: 100 })}
      </div>
      ${actions}
    `;
  }

  function tagList(value) {
    return String(value || "")
      .split(/[、,，]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const type = form.dataset.type;
    const id = form.dataset.id;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());

    if (type === "task") {
      const task = getEntity("task", id);
      const preservedLink = task?.linkedType && task.linkedType !== "self" && task.linkedId
        ? `${task.linkedType}:${task.linkedId}`
        : "self:";
      const [linkedType, linkedId = ""] = String(values.link || preservedLink).split(":");
      const [scheduleDate = "", scheduleTime = ""] = String(values.schedule || "").split("T");
      const trackDefaults = TRACK_TASK_DEFAULTS[values.growthTrack] || {};
      const project = values.project || trackDefaults.project || "growth";
      const topic = values.topic || trackDefaults.topic || inferTaskTopic({
        ...(task || {}),
        title: values.title.trim(),
        project
      });
      const nextTask = normalizeTaskClassification({
        ...(task || {}),
        id: task?.id || uniqueId("task"),
        title: values.title.trim(),
        project,
        topic,
        growthTrack: values.growthTrack || "",
        questionId: values.questionId || "",
        linkedType,
        linkedId,
        due: scheduleDate || dateToISO(new Date()),
        time: scheduleTime && scheduleTime !== "00:00" ? scheduleTime.slice(0, 5) : "",
        duration: Number(values.duration) || 30,
        priority: normalizeTaskPriority(values.priority),
        done: task?.done || false
      });
      if (task) Object.assign(task, nextTask);
      else state.tasks.push(nextTask);
      saveState(task ? "行动已更新" : "新的行动已加入清单");
    }

    if (type === "completion") {
      const nextTask = normalizeTaskClassification({
        id: uniqueId("task"),
        title: values.title.trim(),
        project: values.project,
        topic: values.topic,
        growthTrack: values.growthTrack,
        questionId: "",
        linkedType: "self",
        linkedId: "",
        due: values.due,
        time: values.time || "",
        duration: Math.max(1, Number(values.duration) || 20),
        priority: "p1",
        done: true,
        retrospective: true,
        completedAt: new Date().toISOString(),
        note: values.note.trim()
      });
      state.tasks.push(nextTask);
      adjustMomentumForDate(values.due, 1);
      saveState("已记下这次完成");
    }

    if (type === "weeklyReward") {
      const date = values.date;
      const text = String(values.text || "").trim();
      if (!text) {
        showToast("请先写下奖励内容");
        return;
      }
      state.rewards = normalizeWeeklyRewards(state.rewards || {});
      const existing = state.rewards[date] || {};
      state.rewards[date] = {
        text,
        threshold: clamp(Math.round(Number(values.threshold) || 80), 0, 100),
        claimed: Boolean(existing.claimed),
        updatedAt: new Date().toISOString()
      };
      saveState("本周奖励已更新");
    }

    if (type === "lifePlan") {
      const portfolio = normalizeLifePortfolio(state.profile.lifePortfolio);
      portfolio.horizon = values.horizon.trim();
      portfolio.northStar = values.northStar.trim();
      portfolio.thesis = values.thesis.trim();
      portfolio.principles = String(values.principles || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      portfolio.accounts = portfolio.accounts.map((account) => ({
        ...account,
        title: String(values[`account_${account.id}_title`] || account.title).trim(),
        metric: String(values[`account_${account.id}_metric`] || account.metric).trim(),
        statement: String(values[`account_${account.id}_statement`] || account.statement).trim()
      }));
      state.profile.lifePortfolio = portfolio;
      saveState("长期主账本已更新");
    }

    if (type === "dayReview") {
      const item = getEntity("dayReview", id);
      const date = values.date;
      const nextReview = {
        ...(item || {}),
        id: item?.id || `review-day-${date}`,
        type: "day",
        date,
        score: clamp(Number(values.score) || 0, 0, 100),
        factors: formData.getAll("factors").map(String),
        note: values.note.trim(),
        body: Number(values.body) || 3,
        progress: Number(values.progress) || 3,
        connection: Number(values.connection) || 3,
        clarity: Number(values.clarity) || 3,
        wins: values.wins.trim(),
        friction: values.friction.trim(),
        next: values.next.trim(),
        updatedAt: new Date().toISOString()
      };
      state.reviews = Array.isArray(state.reviews) ? state.reviews : [];
      const existingIndex = state.reviews.findIndex((review) => review.id === nextReview.id);
      if (existingIndex >= 0) state.reviews[existingIndex] = nextReview;
      else state.reviews.push(nextReview);
      saveState(item ? "今日复盘已更新" : "今日评分已记录");
    }

    if (type === "weekReview") {
      const item = getEntity("weekReview", id);
      const date = values.date;
      const nextReview = {
        ...(item || {}),
        id: item?.id || `review-week-${date}`,
        type: "week",
        date,
        score: clamp(Number(values.score) || 0, 0, 100),
        summary: values.summary.trim(),
        wins: values.wins.trim(),
        friction: values.friction.trim(),
        focusNext: values.focusNext.trim(),
        updatedAt: new Date().toISOString()
      };
      state.reviews = Array.isArray(state.reviews) ? state.reviews : [];
      const existingIndex = state.reviews.findIndex((review) => review.id === nextReview.id);
      if (existingIndex >= 0) state.reviews[existingIndex] = nextReview;
      else state.reviews.push(nextReview);
      saveState(item ? "每周复盘已更新" : "每周整体分已记录");
    }

    if (type === "event") {
      const [linkType, linkId = ""] = String(values.link || "self:").split(":");
      if (values.end && values.start && values.end <= values.start) {
        showToast("结束时间需要晚于开始时间");
        return;
      }
      const item = getEntity("event", id);
      const nextEvent = {
        ...(item || {}),
        id: item?.id || uniqueId("event"),
        title: values.title.trim(),
        date: values.date,
        start: values.start,
        end: values.end,
        type: values.type,
        location: values.location.trim(),
        linkType,
        linkId
      };
      if (item) Object.assign(item, nextEvent);
      else state.events.push(nextEvent);
      selectedDate = values.date;
      saveState(item ? "日程已更新" : "日程已安排");
    }

    if (type === "contact") {
      const focusFive = values.focusFive === "yes";
      const selectedFocusCount = state.contacts.filter((contact) => contact.id !== id && contact.focusFive).length;
      if (focusFive && selectedFocusCount >= 5) {
        showToast("高频影响圈最多 5 人，请先移除一位");
        return;
      }
      const item = getEntity("contact", id);
      const nextContact = {
        ...(item || {}),
        id: item?.id || uniqueId("contact"),
        name: values.name.trim(),
        company: values.company.trim(),
        role: values.role.trim(),
        relationship: values.relationship.trim() || "Connection",
        category: values.category,
        connectionLayer: values.connectionLayer,
        mbti: values.mbti || "未知",
        needs: values.needs.trim(),
        iCanOffer: values.iCanOffer.trim(),
        theyCanOffer: values.theyCanOffer.trim(),
        empathyNote: values.empathyNote.trim(),
        focusFive,
        city: values.city.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        tags: tagList(values.tags),
        lastContact: values.lastContact,
        nextFollowUp: values.nextFollowUp,
        core: values.connectionLayer === "keyPartner",
        note: values.note.trim(),
        color: item?.color ?? state.contacts.length % CONTACT_COLORS.length
      };
      const normalizedContact = normalizeConnectionContact(nextContact);
      if (item) Object.assign(item, normalizedContact);
      else state.contacts.push(normalizedContact);
      saveState(item ? "Connection 已更新" : "新的 Connection 已建立");
    }

    if (type === "profile") {
      state.links = {
        ...state.links,
        portfolio: values.portfolioLink.trim(),
        notion: values.notionLink.trim()
      };
      state.profile = {
        ...state.profile,
        name: values.name.trim(),
        englishName: values.englishName.trim(),
        role: values.role.trim(),
        location: values.location.trim(),
        stage: values.stage.trim(),
        startDate: values.startDate,
        becoming: values.becoming.trim(),
        focus: values.focus.trim(),
        education: values.education.trim(),
        educationDetail: values.educationDetail.trim(),
        researchFocus: values.researchFocus.trim(),
        narrative: values.narrative.trim(),
        weeklyFocus: values.weeklyFocus.trim(),
        motto: values.motto.trim(),
        quote: values.quote.trim(),
        weeklyTarget: Math.max(1, Number(values.weeklyTarget) || 12),
        tags: tagList(values.tags),
        skills: tagList(values.skills),
        interests: tagList(values.interests),
        career: {
          ...state.profile.career,
          entry: values.careerEntry.trim(),
          destination: values.careerDestination.trim()
        },
        growthPhilosophy: {
          ...state.profile.growthPhilosophy,
          statement: values.growthStatement.trim(),
          equation: values.growthEquation.trim()
        },
        cityPlan: {
          horizon: values.cityHorizon.trim(),
          lifeBase: values.lifeBase.trim(),
          workCities: values.workCities.trim(),
          statement: values.cityStatement.trim()
        }
      };
      saveState("个人档案已更新");
    }

    closeOverlays(false);
    renderAll();
  }

  function adjustMomentumForDate(date, amount = 1) {
    let momentum = state.momentum.find((item) => item.date === date);
    if (!momentum && amount > 0) {
      momentum = { date, value: 0 };
      state.momentum.push(momentum);
    }
    if (!momentum) return;
    momentum.value = Math.max(0, Number(momentum.value || 0) + amount);
    state.momentum.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    state.momentum = state.momentum.slice(-7);
  }

  function toggleTask(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    task.done = !task.done;
    adjustMomentumForDate(dateToISO(new Date()), task.done ? 1 : -1);
    saveState(task.done ? "完成一件，向前一步" : "已将行动恢复为进行中");
    renderAll();
  }

  function quickAddTask(value) {
    const parsed = parseWeekQuickInput(value);
    if (!parsed || !parsed.title) {
      showToast("请先输入要完成的事项");
      return;
    }
    state.tasks.push(normalizeTaskClassification({ id: uniqueId("task"), ...parsed }));
    saveState("快速计划已加入");
    renderAll();
  }

  function deleteTask(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task || !window.confirm(`删除行动「${task.title}」？`)) return;
    state.tasks = state.tasks.filter((item) => item.id !== id);
    saveState("行动已删除");
    closeOverlays(false);
    renderAll();
  }

  function deleteContact(id) {
    const contact = state.contacts.find((item) => item.id === id);
    if (!contact || !window.confirm(`删除 Connection「${contact.name}」？`)) return;
    state.contacts = state.contacts.filter((item) => item.id !== id);
    saveState("Connection 已删除");
    closeOverlays(false);
    renderAll();
  }

  function deleteEvent(id) {
    const event = state.events.find((item) => item.id === id);
    if (!event || !window.confirm(`删除日程「${event.title}」？`)) return;
    state.events = state.events.filter((item) => item.id !== id);
    saveState("日程已删除");
    closeOverlays(false);
    renderAll();
  }

  function deleteReview(id) {
    const review = (state.reviews || []).find((item) => item.id === id);
    if (!review || !window.confirm(`删除${review.type === "day" ? "这一天的" : "这一周的"}复盘？`)) return;
    state.reviews = state.reviews.filter((item) => item.id !== id);
    saveState("复盘已删除");
    closeOverlays(false);
    renderAll();
  }

  function deleteEntity(type, id) {
    if (type === "task") deleteTask(id);
    if (type === "event") deleteEvent(id);
    if (type === "dayReview" || type === "weekReview") deleteReview(id);
    if (type === "contact") deleteContact(id);
  }

  function markContacted(id) {
    const contact = state.contacts.find((item) => item.id === id);
    if (!contact) return;
    contact.lastContact = dateToISO(new Date());
    contact.nextFollowUp = dateToISO(addDays(new Date(), 30));
    saveState(`已记录与 ${contact.name} 的联系`);
    renderAll();
  }

  function mailContact(id) {
    const contact = state.contacts.find((item) => item.id === id);
    if (!contact?.email) return;
    window.location.href = `mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent("最近怎么样？")}`;
  }

  function handleClick(event) {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      event.preventDefault();
      navigate(viewButton.dataset.view);
      return;
    }

    const openWeeklyRecordsButton = event.target.closest("[data-open-week-records]");
    if (openWeeklyRecordsButton) {
      event.preventDefault();
      openWeeklyRecords(openWeeklyRecordsButton.dataset.weekStart || "");
      return;
    }

    if (event.target.closest("[data-close-weekly-records]") || event.target.matches("#weekly-records-overlay")) {
      event.preventDefault();
      closeWeeklyRecords();
      return;
    }

    const weeklyRecordWeek = event.target.closest("[data-week-record-select]");
    if (weeklyRecordWeek) {
      weeklyRecordSelected = weeklyRecordWeek.dataset.weekRecordSelect;
      renderWeeklyRecords();
      return;
    }

    const weeklyRecordDay = event.target.closest("[data-week-record-day]");
    if (weeklyRecordDay) {
      const dayTarget = document.getElementById(`weekly-record-day-${weeklyRecordDay.dataset.weekRecordDay}`);
      dayTarget?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const weeklyRecordEdit = event.target.closest("[data-week-record-edit]");
    if (weeklyRecordEdit) {
      event.preventDefault();
      const date = weeklyRecordEdit.dataset.weekRecordEdit;
      const review = reviewFor("week", date);
      openEntityForm("weekReview", review?.id || null, { ...(review || {}), type: "week", date });
      return;
    }

    const weeklyRewardEdit = event.target.closest("[data-week-reward-edit]");
    if (weeklyRewardEdit) {
      event.preventDefault();
      openEntityForm("weeklyReward", null, { date: weeklyRewardEdit.dataset.weekRewardEdit });
      return;
    }

    const weeklyRewardClaim = event.target.closest("[data-claim-week-reward]");
    if (weeklyRewardClaim) {
      event.preventDefault();
      const date = weeklyRewardClaim.dataset.claimWeekReward;
      const record = weekRecordFor(date);
      const status = weeklyRewardStatus(record);
      if (!status.unlocked) {
        showToast("奖励还没有解锁");
        return;
      }
      state.rewards = normalizeWeeklyRewards(state.rewards || {});
      const current = state.rewards[date] || {};
      state.rewards[date] = {
        ...current,
        text: status.text,
        threshold: status.threshold,
        claimed: !status.claimed,
        updatedAt: new Date().toISOString()
      };
      saveState(status.claimed ? "已恢复为未兑现" : "奖励已兑现");
      renderAll();
      return;
    }

    const closeButton = event.target.closest("[data-close-overlays]");
    if (closeButton) {
      closeOverlays();
      return;
    }

    if (event.target.closest("[data-open-quick-add]")) {
      openQuickAdd();
      return;
    }

    const openFormButton = event.target.closest("[data-open-form]");
    if (openFormButton) {
      event.preventDefault();
      event.stopPropagation();
      const type = openFormButton.dataset.openForm;
      const preset = {};
      closeOverlays(false);
      window.setTimeout(() => openEntityForm(type, null, preset), 30);
      return;
    }

    const weekTaskAdd = event.target.closest("[data-week-add-task]");
    if (weekTaskAdd) {
      event.preventDefault();
      openEntityForm("task", null, { due: weekTaskAdd.dataset.weekAddTask });
      return;
    }

    const trackTaskAdd = event.target.closest("[data-track-add]");
    if (trackTaskAdd) {
      event.preventDefault();
      const track = trackTaskAdd.dataset.trackAdd;
      const defaults = TRACK_TASK_DEFAULTS[track] || TRACK_TASK_DEFAULTS.growth;
      openEntityForm("task", null, {
        growthTrack: track,
        project: defaults.project,
        topic: defaults.topic
      });
      return;
    }

    const weekEventAdd = event.target.closest("[data-week-add-event]");
    if (weekEventAdd) {
      event.preventDefault();
      openEntityForm("event", null, { date: weekEventAdd.dataset.weekAddEvent });
      return;
    }

    const profileEdit = event.target.closest("[data-open-profile-edit]");
    if (profileEdit) {
      event.preventDefault();
      closeOverlays(false);
      openEntityForm("profile");
      return;
    }

    const dayReviewButton = event.target.closest("[data-review-date]");
    if (dayReviewButton) {
      event.preventDefault();
      const date = dayReviewButton.dataset.reviewDate;
      const review = reviewFor("day", date);
      openEntityForm("dayReview", review?.id || null, { ...(review || {}), type: "day", date });
      return;
    }

    const weekReviewButton = event.target.closest("[data-week-review]");
    if (weekReviewButton) {
      event.preventDefault();
      const date = dateToISO(weekCursor);
      const review = reviewFor("week", date);
      openEntityForm("weekReview", review?.id || null, { ...(review || {}), type: "week", date });
      return;
    }

    const taskToggle = event.target.closest("[data-task-toggle]");
    if (taskToggle) {
      event.preventDefault();
      event.stopPropagation();
      toggleTask(taskToggle.dataset.taskToggle);
      return;
    }

    const taskEdit = event.target.closest("[data-task-edit]");
    if (taskEdit) {
      event.preventDefault();
      event.stopPropagation();
      openEntityForm("task", taskEdit.dataset.taskEdit);
      return;
    }

    const taskDelete = event.target.closest("[data-task-delete]");
    if (taskDelete) {
      event.preventDefault();
      event.stopPropagation();
      deleteTask(taskDelete.dataset.taskDelete);
      return;
    }

    const deleteEntityButton = event.target.closest("[data-delete-entity]");
    if (deleteEntityButton) {
      event.preventDefault();
      const type = deleteEntityButton.dataset.deleteEntity;
      const id = document.getElementById("entity-form").dataset.id;
      deleteEntity(type, id);
      return;
    }

    const contactEdit = event.target.closest("[data-contact-edit]");
    if (contactEdit) {
      event.preventDefault();
      event.stopPropagation();
      openEntityForm("contact", contactEdit.dataset.contactEdit);
      return;
    }

    const contactConnect = event.target.closest("[data-contact-connect]");
    if (contactConnect) {
      event.preventDefault();
      event.stopPropagation();
      markContacted(contactConnect.dataset.contactConnect);
      return;
    }

    const contactMail = event.target.closest("[data-contact-mail]");
    if (contactMail) {
      event.preventDefault();
      event.stopPropagation();
      mailContact(contactMail.dataset.contactMail);
      return;
    }

    const openEdit = event.target.closest("[data-open-edit]");
    if (openEdit) {
      event.preventDefault();
      openEntityForm(openEdit.dataset.openEdit, openEdit.dataset.editId);
      return;
    }

    const searchIndex = event.target.closest("[data-search-index]");
    if (searchIndex) {
      openSearchItem(Number(searchIndex.dataset.searchIndex));
      return;
    }

    const suggestion = event.target.closest("[data-search-suggestion]");
    if (suggestion) {
      const input = document.getElementById("global-search-input");
      input.value = suggestion.dataset.searchSuggestion;
      renderSearchResults(input.value);
      input.focus();
      return;
    }

    if (event.target.closest("#search-trigger")) {
      openSearch();
      return;
    }

    if (event.target.matches("#search-overlay")) closeSearch();
    if (event.target.matches("#quick-add-overlay")) closeOverlays();
    if (event.target.matches("#modal-overlay")) closeOverlays();
    if (event.target.closest("#mobile-menu")) openMobileMenu();
    if (event.target.closest("#mobile-close") || event.target.matches("#mobile-scrim")) closeMobileMenu();
  }

  function openMobileMenu() {
    document.body.classList.add("is-menu-open");
  }

  function closeMobileMenu() {
    document.body.classList.remove("is-menu-open");
  }

  function attachEvents() {
    document.addEventListener("click", handleClick);
    document.getElementById("entity-form").addEventListener("submit", handleFormSubmit);
    document.getElementById("entity-form").addEventListener("input", (event) => {
      if (event.target.id === "field-score-range") {
        const numberInput = document.getElementById("field-score");
        if (numberInput) numberInput.value = event.target.value;
      }
      if (event.target.id === "field-score") {
        const rangeInput = document.getElementById("field-score-range");
        if (rangeInput) rangeInput.value = clamp(Number(event.target.value) || 0, 0, 100);
      }
    });
    document.getElementById("entity-form").addEventListener("change", (event) => {
      const formType = event.currentTarget.dataset.type;
      if (event.target.id === "field-project") {
        const topicField = document.getElementById("field-topic");
        if (!topicField) return;
        const topics = TOPIC_META[event.target.value] || [];
        if (formType === "completion" && topicField.tagName === "SELECT") {
          topicField.innerHTML = topics
            .map((topic) => `<option value="${escapeHTML(topic.value)}">${escapeHTML(topic.label)}</option>`)
            .join("");
        } else if (formType === "task") {
          const trackSelect = document.getElementById("field-growthTrack");
          const defaults = TRACK_TASK_DEFAULTS[trackSelect?.value] || {};
          const nextTopic = defaults.project === event.target.value
            ? defaults.topic
            : (topics[0]?.value || "");
          topicField.value = nextTopic;
          topicField.setAttribute("value", nextTopic);
        }
      }
      if (formType === "completion" && ["field-project", "field-topic"].includes(event.target.id)) {
        const trackSelect = document.getElementById("field-growthTrack");
        const projectSelect = document.getElementById("field-project");
        const topicField = document.getElementById("field-topic");
        if (trackSelect && projectSelect && topicField) {
          trackSelect.value = inferGrowthTrack({
            project: projectSelect.value,
            topic: topicField.value
          });
        }
      }
      if (event.target.id === "field-growthTrack") {
        const defaults = TRACK_TASK_DEFAULTS[event.target.value] || {};
        if (formType === "task") {
          const projectSelect = document.getElementById("field-project");
          const topicField = document.getElementById("field-topic");
          if (projectSelect && defaults.project) projectSelect.value = defaults.project;
          if (topicField && defaults.topic) {
            topicField.value = defaults.topic;
            topicField.setAttribute("value", defaults.topic);
          }
        }
      }
    });

    document.getElementById("contact-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-contact-filter]");
      if (!button) return;
      contactFilter = button.dataset.contactFilter;
      renderPeople();
    });

    document.getElementById("contact-search").addEventListener("input", (event) => {
      contactQuery = event.target.value;
      renderPeople();
    });

    document.getElementById("week-prev").addEventListener("click", () => {
      weekCursor = addDays(weekCursor, -7);
      renderWeekPlanner();
    });
    document.getElementById("week-next").addEventListener("click", () => {
      weekCursor = addDays(weekCursor, 7);
      renderWeekPlanner();
    });
    document.getElementById("week-today").addEventListener("click", () => {
      weekCursor = mondayOfWeek(new Date());
      renderWeekPlanner();
    });

    const weekGrid = document.getElementById("week-grid");
    weekGrid.addEventListener("dragstart", (event) => {
      const taskItem = event.target.closest("[data-week-task-id]");
      const eventItem = event.target.closest("[data-week-event-id]");
      const item = taskItem || eventItem;
      if (!item) return;
      const payload = taskItem
        ? { type: "task", id: taskItem.dataset.weekTaskId }
        : { type: "event", id: eventItem.dataset.weekEventId };
      event.dataTransfer.setData("text/plain", JSON.stringify(payload));
      event.dataTransfer.effectAllowed = "move";
      item.classList.add("is-dragging");
    });
    weekGrid.addEventListener("dragend", (event) => {
      event.target.closest("[data-week-task-id], [data-week-event-id]")?.classList.remove("is-dragging");
      weekGrid.querySelectorAll(".is-drop-target").forEach((column) => column.classList.remove("is-drop-target"));
    });
    weekGrid.addEventListener("dragover", (event) => {
      const column = event.target.closest("[data-week-drop]");
      if (!column) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      weekGrid.querySelectorAll("[data-week-drop]").forEach((candidate) => candidate.classList.toggle("is-drop-target", candidate === column));
    });
    weekGrid.addEventListener("dragleave", (event) => {
      const column = event.target.closest("[data-week-drop]");
      if (!column || column.contains(event.relatedTarget)) return;
      column.classList.remove("is-drop-target");
    });
    weekGrid.addEventListener("drop", (event) => {
      const column = event.target.closest("[data-week-drop]");
      if (!column) return;
      event.preventDefault();
      let payload;
      try {
        payload = JSON.parse(event.dataTransfer.getData("text/plain"));
      } catch (error) {
        return;
      }
      if (payload.type === "task") {
        const task = state.tasks.find((item) => item.id === payload.id);
        if (task) task.due = column.dataset.weekDrop;
      }
      if (payload.type === "event") {
        const item = state.events.find((candidate) => candidate.id === payload.id);
        if (item) item.date = column.dataset.weekDrop;
      }
      saveState("已重新安排到本周新日期");
      renderAll();
    });

    document.getElementById("week-quick-add-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.getElementById("week-quick-add-input");
      quickAddTask(input.value);
      input.value = "";
    });

    document.getElementById("search-trigger").addEventListener("click", openSearch);
    document.getElementById("global-search-input").addEventListener("input", (event) => renderSearchResults(event.target.value));

    document.getElementById("export-data").addEventListener("click", exportData);
    document.getElementById("import-data").addEventListener("click", () => document.getElementById("import-file").click());
    document.getElementById("import-file").addEventListener("change", importData);
    document.getElementById("reset-data").addEventListener("click", resetData);

    document.addEventListener("keydown", (event) => {
      const isTyping = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === "Escape") {
        const weeklyRecordsOpen = document.getElementById("weekly-records-overlay").classList.contains("is-open");
        const entityModalOpen = document.getElementById("modal-overlay").classList.contains("is-open");
        if (weeklyRecordsOpen && !entityModalOpen) {
          closeWeeklyRecords();
          return;
        }
        if (!document.getElementById("search-overlay").classList.contains("is-open")) closeMobileMenu();
        closeOverlays();
        return;
      }
      if (document.getElementById("search-overlay").classList.contains("is-open")) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          moveSearchSelection(1);
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          moveSearchSelection(-1);
        }
        if (event.key === "Enter" && searchActiveIndex >= 0) {
          event.preventDefault();
          openSearchItem(searchActiveIndex);
        }
        return;
      }
      if (!isTyping && event.key.toLowerCase() === "n") {
        event.preventDefault();
        openQuickAdd();
      }
    });

    window.addEventListener("hashchange", () => {
      const nextView = getViewFromHash();
      if (nextView !== activeView) {
        activeView = nextView;
        renderChrome();
      }
    });

    window.addEventListener("focus", () => {
      window.setTimeout(refreshStateFromServer, 250);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshStateFromServer();
    });
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `trace-backup-${dateToISO(new Date())}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    showToast("备份已导出");
  }

  function importData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = normalizeState(JSON.parse(String(reader.result)));
        state = imported;
        saveState("备份已导入");
        renderAll();
      } catch (error) {
        showToast("导入失败：文件格式不正确");
      }
      event.target.value = "";
    };
    reader.readAsText(file);
  }

  function resetData() {
    if (!window.confirm("重置后，当前浏览器里的所有记录会被演示数据替换。建议先导出备份。确定继续吗？")) return;
    state = buildDefaultState();
    saveState("已恢复演示数据");
    selectedDate = dateToISO(new Date());
    renderAll();
  }

  async function init() {
    state = loadState();
    attachEvents();
    renderAll();
    const remote = await fetchServerState();
    if (remote.state) {
      state = remote.state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      queueServerSave(0);
    } else if (remote.reachable) {
      queueServerSave(0);
    }
    renderAll();
    if (window.location.hash !== `#/${activeView}`) {
      history.replaceState(null, "", `#/${activeView}`);
    }
  }

  init();
})();
