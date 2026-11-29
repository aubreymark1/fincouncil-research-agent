import { useEffect, useRef, useState } from "react";
import "../landing.css";
import type { CaseInfo, HealthResponse } from "../types";

interface LandingPageProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onEnterWorkbench: (caseId?: string) => void;
  health: HealthResponse | null;
  cases: CaseInfo[];
}

interface PipelineStage {
  step: string;
  title: string;
  badge: string;
  badgeTone: "teal" | "amber" | "green";
  summary: string;
  evidenceRef: string;
  evidenceQuote: string;
}

const DEMO_CASES: Record<
  "food_main" | "bank_main",
  {
    label: string;
    company: string;
    cutoff: string;
    stages: PipelineStage[];
  }
> = {
  food_main: {
    label: "food_main · 食品饮料样本",
    company: "食品饮料行业演示样本",
    cutoff: "T+0 截止日 · 2025-04-30",
    stages: [
      {
        step: "01",
        title: "资料读取与文本切分",
        badge: "已切分 42 块",
        badgeTone: "green",
        summary: "解析演示资料包中的年报、季报与行业研报，建立可索引文本块与页码映射。",
        evidenceRef: "doc://food_annual_2024.pdf · Page 14 · Chunk #09",
        evidenceQuote: "渠道库存周转天数较上年同期下降 6.4 天，核心大单品动销保持稳健。",
      },
      {
        step: "02",
        title: "T+0 时间锁防未来函数",
        badge: "拦截 3 份超期资料",
        badgeTone: "teal",
        summary: "严格按设定截止日期过滤研究池，自动排除截止日之后发布的公告与点评，保证回测与研究时点干净。",
        evidenceRef: "rule://date_validator · cutoff=2025-04-30",
        evidenceQuote: "已排除 2025-05-12 发布的后续业绩点评，确保所有结论仅基于截止日前可见信息。",
      },
      {
        step: "03",
        title: "行业配置与指标规则加载",
        badge: "食品饮料模板",
        badgeTone: "green",
        summary: "自动加载食品饮料必查指标清单（毛利率、费用率、渠道库存、现金流匹配度）与行业特有风险规则。",
        evidenceRef: "config://configs/food_beverage.yaml",
        evidenceQuote: "必查项：营业收入同比、合同负债变动、销售费用率与经销商净增数。",
      },
      {
        step: "04",
        title: "证据定位与来源校验",
        badge: "100% 来源绑定",
        badgeTone: "teal",
        summary: "将每一项财务与经营指标绑定到原始文档、页码和精确文本块，拒绝无出处的孤立数字。",
        evidenceRef: "doc://food_q1_2025.pdf · Page 5 · Chunk #03",
        evidenceQuote: "2025 年一季度合同负债环比改善，经营活动现金流净额覆盖净利润 1.12 倍。",
      },
      {
        step: "05",
        title: "LLM 组织投研正文",
        badge: "结构化简报",
        badgeTone: "green",
        summary: "在结构化证据约束下由 LLM 生成可读性强的投研简报；若模型不可用则无缝回退至确定性规则引擎。",
        evidenceRef: "output://report_sections · 6 sections",
        evidenceQuote: "核心判断：主业现金流扎实，但次高端价位带竞争加剧，需持续跟踪二季度动销节奏。",
      },
      {
        step: "06",
        title: "Critic 冲突核验与复核提示",
        badge: "标出 2 项待确认",
        badgeTone: "amber",
        summary: "独立 Critic 节点核查跨文档口径冲突、无依据推断与风险遗漏，生成人工复核清单与 JSON/Markdown 导出。",
        evidenceRef: "critic://conflict_check · severity=medium",
        evidenceQuote: "提示：两份渠道调研对华东库存口径存在差异，已列入待确认事项供研究员重点核对。",
      },
    ],
  },
  bank_main: {
    label: "bank_main · 银行业迁移样本",
    company: "银行业跨行业迁移样本",
    cutoff: "T+0 截止日 · 2025-04-30",
    stages: [
      {
        step: "01",
        title: "资料读取与文本切分",
        badge: "已切分 38 块",
        badgeTone: "green",
        summary: "复用同一套解析引擎切分银行年报、资本充足率报告与资产质量附注，保留表格上下文。",
        evidenceRef: "doc://bank_annual_2024.pdf · Page 22 · Chunk #14",
        evidenceQuote: "期末不良贷款率 1.18%，拨备覆盖率维持在 312.4% 较高安全垫区间。",
      },
      {
        step: "02",
        title: "T+0 时间锁防未来函数",
        badge: "零未来信息泄漏",
        badgeTone: "teal",
        summary: "统一执行时间锁过滤，剔除截止日期之后的 LPR 调整评论及超期研报，确保跨行业迁移口径一致。",
        evidenceRef: "rule://date_validator · cutoff=2025-04-30",
        evidenceQuote: "时间锁校验通过：有效资料 11 份，超期拦截 2 份。",
      },
      {
        step: "03",
        title: "行业配置一键切换",
        badge: "银行业模板",
        badgeTone: "green",
        summary: "无需改动编排主代码，仅通过行业配置切换净息差 NIM、不良率、拨备覆盖率与核心一级资本充足率规则。",
        evidenceRef: "config://configs/banking.yaml",
        evidenceQuote: "必查项：净息差变动、关注类贷款迁徙率、零售信贷不良生成率与分红率。",
      },
      {
        step: "04",
        title: "证据定位与来源校验",
        badge: "页码级回溯",
        badgeTone: "teal",
        summary: "把净息差收窄幅度与存款成本改善数据精准定位至财报原文，支持在工作台右侧抽屉一键核查。",
        evidenceRef: "doc://bank_q1_2025.pdf · Page 9 · Chunk #06",
        evidenceQuote: "受重定价节奏影响，一季度净息差环比收窄 6bps，负债端定期化趋势略有缓和。",
      },
      {
        step: "05",
        title: "LLM 组织投研正文",
        badge: "可导出 Markdown",
        badgeTone: "green",
        summary: "按银行业研究框架输出资产质量、息差趋势与资本约束分析，并支持 JSON 与 Markdown 一键导出。",
        evidenceRef: "output://report_sections · banking",
        evidenceQuote: "核心判断：拨备安全垫充足提供业绩韧性，息差见底节奏取决于下半年负债成本下行斜率。",
      },
      {
        step: "06",
        title: "Critic 冲突核验与复核提示",
        badge: "标出 1 项风险提示",
        badgeTone: "amber",
        summary: "Critic 自动核对口径并提示重点跟踪消费贷及小微资产质量边际变化，防止忽略隐性信用风险。",
        evidenceRef: "critic://risk_check · retail_credit",
        evidenceQuote: "提示：零售不良率较年初小幅抬升，建议结合后续中报核查核销节奏与逾期 90 天以上剪刀差。",
      },
    ],
  },
};

const FAQ_ITEMS = [
  {
    q: "FinCouncil 和通用大模型直接写研报有什么本质区别？",
    a: "通用大模型容易混入截止日期后的未来信息并编造数字。FinCouncil 先由确定性规则引擎执行 T+0 时间锁、行业必查指标校验与页码级证据定位，再由 LLM 在证据约束下撰写正文，最后由独立 Critic 节点复核冲突与无依据数字。",
  },
  {
    q: "如果我没有配置模型 API Key，能体验工作台吗？",
    a: "可以。前端完全不接触任何 API Key；当后端未启用 LLM 或模型服务不可用时，系统会自动回退到确定性的 rule-engine 路径，依然能够完整跑通时间锁、证据回溯和结构化简报生成。",
  },
  {
    q: "目前支持哪些行业样本？如何迁移到新行业？",
    a: "当前 MVP 内置食品饮料（food_main）与银行业（bank_main）两个完整演示案例。系统采用行业配置驱动架构，新增行业只需扩展 configs/ 下的指标清单、风险规则和章节模板，无需重写核心编排代码。",
  },
  {
    q: "报告里的每一条数据都能核对出处吗？",
    a: "是的。工作台报告正文中所有关键结论都保留来源标记，点击即可在右侧 Evidence Drawer 中查看原始文档名、页码与切分文本块，并支持导出完整 JSON 和 Markdown 产物。",
  },
  {
    q: "系统会连接真实交易账户或预测目标价吗？",
    a: "不会。FinCouncil 严格聚焦行业研究辅助与证据核验，不实现自动交易、真实账户连接、目标价预测或大规模实时爬虫，所有输出内容均不构成投资建议。",
  },
  {
    q: "演示环境有哪些数据安全注意事项？",
    a: "匿名演示环境仅用于功能展示与评委体验，请勿提交任何个人信息、未公开资料或敏感商业文件。运行产物与密钥均被严格隔离在版本库之外。",
  },
];

export function LandingPage({
  theme,
  onToggleTheme,
  onEnterWorkbench,
  health,
  cases,
}: LandingPageProps) {
  const [demoCase, setDemoCase] = useState<"food_main" | "bank_main">("food_main");
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);

  const currentDemo = DEMO_CASES[demoCase];
  const currentStage = currentDemo.stages[activeStageIdx];

  // Auto-advance interactive pipeline simulator
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % 6);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [autoPlay, demoCase]);

  // 60fps Interactive Canvas (Evidence Node Graph + Quant Ribbon)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frameId = 0;
    let cw = 0;
    let ch = 0;
    let phase = 0;
    const mouse = { x: -9999, y: -9999 };

    interface NodePt {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    }
    let nodes: NodePt[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = canvas.offsetWidth || window.innerWidth;
      ch = canvas.offsetHeight || 640;
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(54, Math.max(24, Math.floor((cw * ch) / 22000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * cw,
        y: Math.random() * ch,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.4 + 0.9,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, cw, ch);
      phase += 0.01;
      const isDark = theme === "dark";
      const lineRgb = isDark ? "148, 184, 232" : "29, 78, 216";
      const dotRgb = isDark ? "215, 228, 245" : "30, 58, 138";

      // Subtle quant signal wave
      ctx.beginPath();
      for (let x = 0; x <= cw; x += 14) {
        const y =
          ch * 0.36 +
          Math.sin(x * 0.005 + phase) * 22 +
          Math.cos(x * 0.011 - phase * 0.6) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${lineRgb}, ${isDark ? 0.14 : 0.09})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > cw) p.vx *= -1;
        if (p.y < 0 || p.y > ch) p.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const q = nodes[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 135) {
            const a = (1 - d / 135) * (isDark ? 0.2 : 0.12);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(${lineRgb}, ${a.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        const md = Math.hypot(mouse.x - p.x, mouse.y - p.y);
        if (md < 160) {
          const a = (1 - md / 160) * (isDark ? 0.36 : 0.22);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(${lineRgb}, ${a.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotRgb}, ${isDark ? 0.55 : 0.35})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [theme]);

  // Scroll reveals (IntersectionObserver) & Tagline word-by-word reveal (B11)
  useEffect(() => {
    const reveals = document.querySelectorAll(".lp-reveal");
    const obs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => obs.observe(el));

    const taglineEl = taglineRef.current;
    const words = taglineEl
      ? Array.from(taglineEl.querySelectorAll(".lp-tagline-word"))
      : [];
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ticking = false;
    const updateTagline = () => {
      if (!taglineEl) return;
      if (prefersReduced) {
        words.forEach((w) => w.classList.add("revealed"));
        return;
      }
      const rect = taglineEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / (vh * 0.45)));
      const activeCount = Math.ceil(progress * words.length);
      words.forEach((w, idx) => w.classList.toggle("revealed", idx < activeCount));
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateTagline);
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateTagline();

    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="lp-root">
      {/* Floating Navigation Bar */}
      <header className="lp-nav-shell">
        <nav className="lp-nav-bar" aria-label="主导航">
          <a href="#top" className="lp-brand lp-t3">
            <span className="lp-brand-mark" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <rect x="4" y="13" width="3.5" height="7" rx="1" fill="currentColor" opacity="0.65" />
                <rect x="10.25" y="9" width="3.5" height="11" rx="1" fill="currentColor" opacity="0.85" />
                <rect x="16.5" y="4" width="3.5" height="16" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span>FinCouncil · 智研</span>
          </a>

          <ul className="lp-nav-links">
            <li><a href="#pipeline" className="lp-nav-link lp-t4">交互流程</a></li>
            <li><a href="#capabilities" className="lp-nav-link lp-t4">核心能力</a></li>
            <li><a href="#cases" className="lp-nav-link lp-t4">演示案例</a></li>
            <li><a href="#faq" className="lp-nav-link lp-t4">常见问题</a></li>
          </ul>

          <div className="lp-nav-actions">
            <button
              type="button"
              className="lp-btn lp-btn-secondary"
              onClick={onToggleTheme}
              aria-label="切换深浅主题"
            >
              {theme === "light" ? "深色" : "浅色"}
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-primary"
              onClick={() => onEnterWorkbench()}
            >
              进入工作台
            </button>
          </div>
        </nav>
      </header>

      <main id="top">
        {/* 1. HERO + INTERACTIVE PIPELINE SIMULATOR */}
        <section className="lp-hero">
          <canvas ref={canvasRef} className="lp-hero-canvas" aria-hidden="true" />
          <div className="lp-container lp-hero-inner">
            <div className="lp-hero-copy">
              <h1 className="lp-h1 lp-hero-title">
                每一条投研结论
                <br />
                都锁定时间与证据链
              </h1>
              <p className="lp-b3 lp-hero-sub">
                FinCouncil 面向 A 股行业研究构建：先通过 T+0 时间锁与行业规则引擎完成资料筛选和页码级证据定位，再由 LLM 组织投研简报，并经独立 Critic 复核冲突与待确认事项。
              </p>
              <div className="lp-hero-cta">
                <button
                  type="button"
                  className="lp-btn lp-btn-primary lp-btn-lg"
                  onClick={() => onEnterWorkbench()}
                >
                  <span>进入匿名投研工作台</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    <path d="M13 6L19 12L13 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <span className="lp-c4 lp-hero-meta">
                  {health
                    ? health.llm_available
                      ? `后端已连接 · v${health.version} · LLM 增强在线`
                      : `后端已连接 · v${health.version} · 确定性规则引擎就绪`
                    : "匿名体验 · 无需 API Key · 支持规则引擎确定性回退"}
                </span>
              </div>
            </div>

            {/* Interactive Pipeline Simulator */}
            <div id="pipeline" className="lp-sim-outer lp-reveal">
              <div className="lp-sim-inner">
                <div className="lp-sim-header">
                  <div className="lp-sim-tabs" role="tablist" aria-label="选择演示行业样本">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={demoCase === "food_main"}
                      className={`lp-sim-tab lp-c3 ${demoCase === "food_main" ? "active" : ""}`}
                      onClick={() => {
                        setDemoCase("food_main");
                        setActiveStageIdx(0);
                      }}
                    >
                      food_main · 食品饮料
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={demoCase === "bank_main"}
                      className={`lp-sim-tab lp-c3 ${demoCase === "bank_main" ? "active" : ""}`}
                      onClick={() => {
                        setDemoCase("bank_main");
                        setActiveStageIdx(0);
                      }}
                    >
                      bank_main · 银行业迁移
                    </button>
                  </div>

                  <div className="lp-sim-controls">
                    <span className="lp-badge lp-badge-teal lp-c3 mono">{currentDemo.cutoff}</span>
                    <button
                      type="button"
                      className="lp-btn lp-btn-secondary"
                      onClick={() => setAutoPlay((p) => !p)}
                    >
                      {autoPlay ? "暂停轮播" : "自动推演"}
                    </button>
                  </div>
                </div>

                <div className="lp-sim-grid">
                  {/* 6 Pipeline Steps */}
                  <div className="lp-stage-list">
                    {currentDemo.stages.map((st, idx) => (
                      <button
                        key={st.step}
                        type="button"
                        className={`lp-stage-btn ${idx === activeStageIdx ? "active" : ""}`}
                        onClick={() => {
                          setAutoPlay(false);
                          setActiveStageIdx(idx);
                        }}
                      >
                        <span className="lp-stage-left">
                          <span className="lp-stage-num lp-c3 mono">{st.step}</span>
                          <span className="lp-b4">{st.title}</span>
                        </span>
                        <span className="lp-c4 mono" style={{ color: "var(--text-muted)" }}>
                          {st.badge}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Active Stage Live Inspection Panel */}
                  <div className="lp-sim-detail">
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      <div className="lp-card-top">
                        <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>
                          STAGE {currentStage.step} / 06 · {currentDemo.company}
                        </span>
                        <span
                          className={`lp-badge lp-c3 ${
                            currentStage.badgeTone === "teal"
                              ? "lp-badge-teal"
                              : currentStage.badgeTone === "amber"
                              ? "lp-badge-amber"
                              : "lp-badge-green"
                          }`}
                        >
                          {currentStage.badge}
                        </span>
                      </div>

                      <h2 className="lp-t1">{currentStage.title}</h2>
                      <p className="lp-b3" style={{ color: "var(--text-secondary)" }}>
                        {currentStage.summary}
                      </p>

                      <div className="lp-evidence-box">
                        <span className="lp-c3 mono" style={{ color: "var(--text-muted)" }}>
                          EVIDENCE TRACE · {currentStage.evidenceRef}
                        </span>
                        <p className="lp-b6" style={{ color: "var(--text)" }}>
                          “{currentStage.evidenceQuote}”
                        </p>
                      </div>
                    </div>

                    <div className="lp-card-top">
                      <span className="lp-c5" style={{ color: "var(--text-muted)" }}>
                        点击左侧任意阶段查看对应证据链与校验机制
                      </span>
                      <button
                        type="button"
                        className="lp-btn lp-btn-primary"
                        onClick={() => onEnterWorkbench(demoCase)}
                      >
                        用此案例运行工作台
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="lp-divider" />

        {/* 2. MANDATORY TAGLINE REVEAL SECTION (B11) */}
        <section className="lp-tagline-section" aria-label="核心设计原则">
          <div className="lp-container">
            <div className="lp-tagline-wrap">
              <p ref={taglineRef} className="lp-h2">
                <span className="lp-tagline-word">先由规则引擎</span>
                <span className="lp-tagline-word">锁定截止日期与原始证据，</span>
                <span className="lp-tagline-word">再由 LLM 撰写研报，</span>
                <span className="lp-tagline-word">让每一项数字都经得起核查。</span>
              </p>
            </div>
          </div>
        </section>

        <hr className="lp-divider" />

        {/* 3. ASYMMETRIC BENTO CAPABILITIES */}
        <section id="capabilities" className="lp-section">
          <div className="lp-container">
            <div className="lp-sec-head lp-reveal">
              <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>
                01 · ARCHITECTURE
              </span>
              <h2 className="lp-h3">为严肃投研而非闲聊而建</h2>
              <p className="lp-b3" style={{ color: "var(--text-secondary)" }}>
                把生成能力与确定性校验解耦，既保留自然语言可读性，又守住数据时点与来源可信度底线。
              </p>
            </div>

            <div className="lp-bento">
              <article className="lp-card lp-span-7 lp-reveal">
                <div className="lp-card-top">
                  <span className="lp-icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                      <path d="M12 7V12L15 15" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="lp-badge lp-badge-teal lp-c3 mono">T+0 DATE VALIDATOR</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <h3 className="lp-t1">严格时间锁，杜绝未来信息污染</h3>
                  <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                    在资料入池阶段自动校验发布日期，直接排除截止日期之后发布的财报、纪要与券商点评，保证历史复盘与阶段性研究完全忠于当时的信息边界。
                  </p>
                </div>
              </article>

              <article className="lp-card lp-span-5 lp-reveal">
                <div className="lp-card-top">
                  <span className="lp-icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M12 3L4 7V12C4 16.97 7.41 21.52 12 22.5C16.59 21.52 20 16.97 20 12V7L12 3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                      <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="lp-badge lp-badge-amber lp-c3 mono">CRITIC CHECK</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <h3 className="lp-t1">独立 Critic 核验冲突与无依据数字</h3>
                  <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                    自动识别跨文档数据矛盾、缺失来源的数值与被忽略的风险信号，生成结构化待确认事项清单。
                  </p>
                </div>
              </article>

              <article className="lp-card lp-span-5 lp-reveal">
                <div className="lp-card-top">
                  <span className="lp-icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M4 7H20M4 12H14M4 17H10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="lp-badge lp-c3 mono">CONFIG DRIVEN</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <h3 className="lp-t1">行业配置驱动，跨板块低成本迁移</h3>
                  <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                    通过 YAML 配置灵活切换必查指标、风险规则与报告章节，已验证从食品饮料平滑迁移至银行业。
                  </p>
                </div>
              </article>

              <article className="lp-card lp-span-7 lp-reveal">
                <div className="lp-card-top">
                  <span className="lp-icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="lp-badge lp-badge-green lp-c3 mono">DETERMINISTIC FALLBACK</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <h3 className="lp-t1">LLM 与确定性规则双引擎，永不黑箱崩溃</h3>
                  <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                    适配 OpenAI-compatible 模型接口且密钥仅留在后端；当模型不可用时自动切换至确定性 rule-engine，确保评委体验与工程评测稳定可复现。
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <hr className="lp-divider" />

        {/* 4. HOW IT WORKS + SAMPLE CASES */}
        <section id="cases" className="lp-section">
          <div className="lp-container">
            <div className="lp-sec-head lp-reveal">
              <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>
                02 · WORKFLOW &amp; SAMPLES
              </span>
              <h2 className="lp-h3">三步完成一份可回溯投研简报</h2>
            </div>

            <div className="lp-steps lp-reveal" style={{ marginBottom: "48px" }}>
              <article className="lp-card">
                <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>01</span>
                <h3 className="lp-t2">选择研究样本与截止日期</h3>
                <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                  在工作台选定行业资料包与 T+0 截止日期，自由切换 LLM 增强或确定性规则模式。
                </p>
              </article>
              <article className="lp-card">
                <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>02</span>
                <h3 className="lp-t2">实时追踪流水线与 Critic 复核</h3>
                <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                  系统自动完成切分、时间锁过滤、行业规则匹配、简报撰写与冲突审查，每步状态透明可见。
                </p>
              </article>
              <article className="lp-card">
                <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>03</span>
                <h3 className="lp-t2">点击证据溯源并一键导出</h3>
                <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                  在右侧证据抽屉直接核对文档页码与原文片段，支持导出标准 JSON 与 Markdown 报告。
                </p>
              </article>
            </div>

            <div className="lp-cases lp-reveal">
              {(cases.length > 0
                ? cases
                : [
                    {
                      case_id: "food_main",
                      display_name: "食品饮料行业演示样本",
                      description: "已配置完整食品饮料行业指标清单、风险校验规则与本地演示资料包。",
                      default_cutoff: "2025-04-30",
                      supports_llm: true,
                    },
                    {
                      case_id: "bank_main",
                      display_name: "银行业迁移演示样本",
                      description: "验证跨行业配置迁移能力，涵盖净息差、资产质量与拨备安全垫核查。",
                      default_cutoff: "2025-04-30",
                      supports_llm: true,
                    },
                  ]
              ).map((c) => (
                <article key={c.case_id} className="lp-card">
                  <div className="lp-card-top">
                    <span className="lp-badge lp-c3 mono">{c.case_id}</span>
                    <span className="lp-c4 mono" style={{ color: "var(--text-muted)" }}>
                      默认截止日 {c.default_cutoff}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <h3 className="lp-t1">{c.display_name}</h3>
                    <p className="lp-b6" style={{ color: "var(--text-secondary)" }}>
                      {c.description}
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="lp-btn lp-btn-secondary"
                      onClick={() => onEnterWorkbench(c.case_id)}
                    >
                      以此样本启动工作台 →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <hr className="lp-divider" />

        {/* 5. FAQ */}
        <section id="faq" className="lp-section">
          <div className="lp-container">
            <div className="lp-sec-head lp-reveal">
              <span className="lp-c3 mono" style={{ color: "var(--primary)" }}>
                03 · FAQ
              </span>
              <h2 className="lp-h3">常见问题与边界说明</h2>
            </div>

            <div className="lp-faq-list lp-reveal">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <div className="lp-faq-item">
                      <button
                        type="button"
                        className="lp-faq-trigger lp-t2"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <span className="mono" style={{ color: "var(--text-muted)" }}>
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>
                      {isOpen && <p className="lp-faq-answer lp-b6">{item.a}</p>}
                    </div>
                    {idx < FAQ_ITEMS.length - 1 && <hr className="lp-divider" />}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. FINAL CTA */}
        <section className="lp-section" style={{ paddingTop: "32px" }}>
          <div className="lp-container">
            <div className="lp-cta-card lp-reveal">
              <h2 className="lp-h2" style={{ maxWidth: "640px" }}>
                直接进入工作台，亲自验证证据链回溯
              </h2>
              <p className="lp-b3" style={{ color: "var(--text-secondary)", maxWidth: "560px" }}>
                内置食品饮料与银行业双案例，无需登录或填写 API Key，数秒内生成可追溯投研简报。
              </p>
              <button
                type="button"
                className="lp-btn lp-btn-primary lp-btn-lg"
                onClick={() => onEnterWorkbench()}
              >
                进入匿名投研工作台 →
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-row lp-c4">
            <span>FinCouncil · 智研 · 证据链驱动的行业研究 AI Agent</span>
            <span>演示环境仅供体验，请勿提交敏感文件 · 输出内容不构成投资建议</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
