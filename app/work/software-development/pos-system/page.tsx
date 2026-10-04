/* eslint-disable @next/next/no-img-element -- Keep the original POS system screenshots unchanged. */
import type { Metadata } from "next";
import PortfolioShell from "../../../components/PortfolioShell";
import Link from "../../../components/SiteLink";
import StructuredData from "../../../components/StructuredData";
import POSExperience from "../../../components/pos/POSExperience";
import ScreenFigure from "../../../components/pos/ScreenFigure";
import content from "../../../lib/pos-content.json";
import { screens } from "../../../lib/pos-screens.json";
import { projects } from "../../../lib/portfolio";
import { posSystemPath } from "../../../lib/project-routes";
import { absoluteUrl, pageMetadata, personId, websiteId } from "../../../lib/seo";
import "./pos-system.css";

const project = projects.find((item) => item.id === "project-09")!;
const [context, roles, technology, interfaceDesign, engineering, quality] = content.sections;
const title = "POS System Software Engineering Case Study | Rakindu Fernando";
const description = "Explore Rakindu Fernando’s retail POS system, built with Java 17, Swing and MySQL. Discover its cashier and admin workflows, nine original screens, architecture, testing and demonstration.";
const pageMeta = pageMetadata(title, description, posSystemPath);
export const metadata: Metadata = {
  ...pageMeta,
  openGraph: { ...pageMeta.openGraph, images: [{ url: absoluteUrl(project.images[0]), alt: "POS System cashier transaction interface by Rakindu Fernando" }] },
  twitter: { ...pageMeta.twitter, images: [{ url: absoluteUrl(project.images[0]), alt: "Retail POS System cashier interface" }] },
};
const videoUrl = `https://www.youtube.com/watch?v=${new URL(content.videoEmbed).pathname.split("/").pop()}`;

function Heading({ number, label, title, id }: { number: string; label: string; title: string; id: string }) {
  return <header className="pos-section-heading"><p className="pos-kicker"><span>{number}</span>{label}</p><h2 id={id} className="pos-section-title">{title}</h2></header>;
}
function Copy({ paragraphs }: { paragraphs: string[] }) {
  return <div className="pos-prose">{paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>;
}

export default function POSSystemPage() {
  const graph = [
    { "@type": "WebPage", "@id": absoluteUrl(`${posSystemPath}#webpage`), url: absoluteUrl(posSystemPath), name: title, description, isPartOf: { "@id": websiteId }, breadcrumb: { "@id": absoluteUrl(`${posSystemPath}#breadcrumbs`) }, mainEntity: { "@id": absoluteUrl(`${posSystemPath}#case-study`) }, inLanguage: "en" },
    { "@type": "SoftwareSourceCode", "@id": absoluteUrl(`${posSystemPath}#case-study`), name: project.title, identifier: project.id, description: project.description, dateCreated: project.date, genre: project.category, programmingLanguage: "Java", runtimePlatform: "Java 17", creator: { "@id": personId }, url: absoluteUrl(posSystemPath), image: screens.map((screen) => absoluteUrl(screen.src)), subjectOf: { "@type": "WebPage", url: videoUrl } },
    { "@type": "BreadcrumbList", "@id": absoluteUrl(`${posSystemPath}#breadcrumbs`), itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl() },
      { "@type": "ListItem", position: 2, name: "Software Development", item: absoluteUrl("/work/software-development") },
      { "@type": "ListItem", position: 3, name: "POS System", item: absoluteUrl(posSystemPath) },
    ] },
  ];
  return <><StructuredData data={graph} /><PortfolioShell categoryPage personality="technical pos-page"><POSExperience>
    <section id="category-top" className="pos-hero section-pad" aria-labelledby="pos-title">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/work/software-development">Software Development</Link><span aria-hidden="true">/</span><span aria-current="page">POS System</span></nav>
      <div className="pos-hero-layout">
        <div className="pos-hero-copy"><p className="pos-kicker">Software engineering <span>/ {project.year}</span></p><h1 id="pos-title" className="pos-hero-title" aria-label="POS System for Retail Business"><span>POS</span><span>System</span><small>for Retail Business</small></h1><p className="pos-hero-subtitle">{content.subtitle}</p><div className="pos-actions"><a className="button button-primary" href="#screenshots">Explore {screens.length} screens</a><a className="text-link" href="#prototype-video">Watch the system</a></div></div>
        <div className="pos-hero-art"><div className="pos-hero-grid" aria-hidden="true" /><div className="pos-hero-depth"><div className="pos-window-label"><span>Cashier workspace</span><span>Java 17 / Swing</span></div><a className="pos-hero-window" href={screens[3].src} data-case-open={screens[3].id} target="_blank" rel="noopener noreferrer" aria-label="Inspect the original POS cashier transaction screen"><img src={screens[3].src} alt="POS System cashier transaction screen with customer details, products and sales totals" width={screens[3].width} height={screens[3].height} fetchPriority="high" decoding="async" /></a><div className="pos-window-footer"><span>Inventory · Sales · Reporting</span><span>04 / 09</span></div></div><p className="pos-hero-orbit" aria-hidden="true"><span>Cashier</span><i /><span>Admin</span></p></div>
      </div>
      <dl className="pos-facts"><div><dt>Project</dt><dd>Retail desktop application</dd></div><div><dt>Language</dt><dd>Java 17</dd></div><div><dt>User roles</dt><dd>Cashier + Admin</dd></div><div><dt>Original screens</dt><dd>{String(screens.length).padStart(2, "0")}</dd></div></dl>
      <nav className="pos-chapter-nav" aria-label="POS case study sections">{[["introduction", "Overview"], ["screenshots", "Screens"], ["architecture", "Architecture"], ["features", "Features"], ["quality", "Quality assurance"], ["prototype-video", "Demonstration"]].map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}</nav>
    </section>

    <section id="introduction" className="pos-section section-pad" aria-labelledby="pos-context-heading">
      <Heading number="01" label="Project context & goals" title="From the register to a connected retail system." id="pos-context-heading" />
      <div className="pos-overview"><div className="pos-overview-summary pos-reveal"><p className="pos-lead">{project.description}</p><div className="pos-context-note"><span>Academic context</span><p>Unit 20<br />Applied Programming &amp; Design Principles</p></div></div><div className="pos-reveal"><h3 className="pos-copy-heading">{context.title}</h3><Copy paragraphs={context.paragraphs} /></div></div>
      <div className="pos-goals pos-stagger">{[{ number: "01", title: "Simplify checkout", text: "Bring sales, dynamic totals and receipts into one cashier workflow." }, { number: "02", title: "Keep stock in sync", text: "Connect each sale to inventory updates and low-stock alerts." }, { number: "03", title: "Give admins control", text: "Bring users, products and sales reporting into a dedicated workspace." }].map((goal) => <article key={goal.number}><span>{goal.number}</span><h3>{goal.title}</h3><p>{goal.text}</p></article>)}</div>
    </section>

    <section id="screenshots" className="pos-section pos-bordered section-pad" aria-labelledby="pos-screens-heading">
      <Heading number="02" label="The application experience" title="Two roles. One connected workflow." id="pos-screens-heading" />
      <div className="pos-roles-intro"><div className="pos-reveal"><h3 className="pos-copy-heading">{roles.title}</h3><Copy paragraphs={roles.paragraphs} /></div><details className="pos-screen-index"><summary>Browse all {screens.length} original screens <span aria-hidden="true">+</span></summary><ol>{screens.map((screen) => <li key={screen.id}><a href={screen.src} data-case-open={screen.id} target="_blank" rel="noopener noreferrer"><span>{screen.id.slice(-2)}</span>{screen.label}</a></li>)}</ol></details></div>
      <div className="pos-role-pair pos-stagger"><article><p className="pos-kicker">Role 01</p><h3>Cashier</h3><p>Fast transactions, barcode search, dynamic totals and receipt generation.</p></article><article><p className="pos-kicker">Role 02</p><h3>Admin</h3><p>Inventory, users and analytics, with sensitive operations protected by admin credentials.</p></article></div>
      <header className="pos-chapter-heading pos-reveal"><div><p className="pos-kicker">Access / 01–02</p><h2 id="pos-access-heading">A clear way in.</h2></div><p>Welcome and secure authentication establish the starting point for each role.</p></header>
      <div className="pos-access-screens pos-stagger">{screens.slice(0, 2).map((screen) => <ScreenFigure key={screen.id} screen={screen} className="pos-mask" />)}</div>
    </section>

    <section id="cashier" className="pos-section section-pad pos-cashier" aria-labelledby="pos-cashier-heading">
      <div className="pos-cashier-stage"><div className="pos-cashier-copy"><p className="pos-kicker">Cashier / 03–04</p><h2 id="pos-cashier-heading">Built around<br /><span>the next sale.</span></h2><p className="pos-body">The cashier workspace brings customer details, product selection and transaction totals into a single flow.</p><ol className="pos-workflow"><li><span>01</span><div><h3>Enter the workspace</h3><p>A dedicated welcome for the cashier.</p></div></li><li><span>02</span><div><h3>Build the transaction</h3><p>Search products, manage quantities and apply discounts.</p></div></li><li><span>03</span><div><h3>Complete the sale</h3><p>Generate receipts and update stock automatically.</p></div></li></ol><a className="text-link" href="#admin">Continue to admin workspace</a></div><div className="pos-cashier-visual"><div className="pos-cashier-control"><label htmlFor="pos-cashier-view">Cashier screen</label><select id="pos-cashier-view" className="pos-cashier-select" defaultValue="0"><option value="0">03 / Cashier Welcome</option><option value="1">04 / Cashier Transaction</option></select></div><div className="pos-cashier-stack">{screens.slice(2, 4).map((screen) => <ScreenFigure key={screen.id} screen={screen} />)}</div></div></div>
    </section>

    <section id="admin" className="pos-section pos-bordered section-pad pos-admin" aria-labelledby="pos-admin-heading">
      <div className="pos-admin-stage"><header className="pos-chapter-heading"><div><p className="pos-kicker">Admin / 05–09</p><h2 id="pos-admin-heading">The business, in view.</h2></div><p>Products, stock, sales and users come together in a dedicated admin workspace.</p></header><div className="pos-gallery-note"><span className="pos-scroll-note">Scroll to move through the workspace</span><span className="pos-static-note">Open any screenshot to inspect it</span><a href="#architecture">Continue to architecture</a></div><div className="pos-admin-viewport"><div className="pos-admin-track">{screens.slice(4).map((screen) => <ScreenFigure key={screen.id} screen={screen} />)}</div></div><div className="pos-track-progress" aria-hidden="true"><span /></div></div>
    </section>

    <section className="pos-section section-pad pos-interface" aria-labelledby="pos-interface-heading"><div className="pos-interface-layout"><header className="pos-reveal"><p className="pos-kicker">Interface decisions</p><h2 id="pos-interface-heading">{interfaceDesign.title}</h2></header><div className="pos-reveal"><Copy paragraphs={interfaceDesign.paragraphs} /></div></div></section>

    <section id="architecture" className="pos-section pos-bordered section-pad" aria-labelledby="pos-architecture-heading">
      <Heading number="03" label="Technology & database architecture" title="From interface to data." id="pos-architecture-heading" />
      <div className="pos-architecture-layout"><div className="pos-architecture-copy pos-reveal"><h3 className="pos-copy-heading">{technology.title}</h3><Copy paragraphs={technology.paragraphs} /><dl className="pos-technology-list"><div><dt>Application</dt><dd>Java 17 · Java Swing</dd></div><div><dt>Database</dt><dd>MySQL · JDBC · XAMPP</dd></div><div><dt>Development</dt><dd>NetBeans IDE</dd></div><div><dt>Verification</dt><dd>Testmo · JMeter · OWASP ZAP</dd></div></dl></div><div className="pos-architecture" aria-label="Application and database layers"><div className="pos-architecture-flow" aria-hidden="true" />{[{number:"01",label:"Presentation",title:"Java Swing",detail:"Cashier workspace / Admin dashboard"},{number:"02",label:"Application logic",title:"Java 17",detail:"Products / Transactions / UI logic"},{number:"03",label:"Data access",title:"JDBC",detail:"Prepared statements / Database helpers"},{number:"04",label:"Database",title:"MySQL on XAMPP",detail:"Products / Transactions / Customers"}].map(layer => <article className="pos-architecture-layer" key={layer.number}><span>{layer.number}</span><div><p>{layer.label}</p><h3>{layer.title}</h3><small>{layer.detail}</small></div></article>)}</div></div>
      <div className="pos-engineering"><div className="pos-engineering-heading pos-reveal"><p className="pos-kicker">Designed to evolve</p><h3>{engineering.title}</h3><p className="pos-solid-label">SOLID<span>Five principles.<br />One maintainable codebase.</span></p></div><div><div className="pos-reveal"><Copy paragraphs={engineering.paragraphs} /></div><dl className="pos-patterns pos-stagger"><div><dt>Factory</dt><dd>Object creation</dd></div><div><dt>Facade</dt><dd>Database helpers</dd></div><div><dt>Observer</dt><dd>UI refresh</dd></div></dl></div></div>
    </section>

    <section id="features" className="pos-section section-pad pos-bordered" aria-labelledby="pos-features-heading"><Heading number="04" label="Key features" title="A complete retail toolkit." id="pos-features-heading" /><div className="pos-feature-groups">{content.featureGroups.map((group, groupIndex) => <section className="pos-feature-group" key={group.title} aria-labelledby={`pos-feature-group-${groupIndex}`}><h3 id={`pos-feature-group-${groupIndex}`} className="pos-reveal"><span>0{groupIndex + 1}</span>{group.title}</h3><ul className="pos-stagger">{group.items.map((item, index) => <li key={item.title}><span>{String(groupIndex * 4 + index + 1).padStart(2, "0")}</span><h4>{item.title}</h4><p>{item.description}</p></li>)}</ul></section>)}</div></section>

    <section id="quality" className="pos-section section-pad pos-quality" aria-labelledby="pos-quality-heading"><Heading number="05" label="Verification & reliability" title="Tested beyond the happy path." id="pos-quality-heading" /><div className="pos-quality-intro pos-reveal"><h3 className="pos-copy-heading">{quality.title}</h3><Copy paragraphs={quality.paragraphs.slice(0, 1)} /></div><ol className="pos-quality-pipeline pos-stagger">{[{name:"Testmo",label:"Functional verification",text:"Unit, integration and full system scenarios. Stock updates, negative-price rejection and sales summaries."},{name:"JMeter",label:"Performance testing",text:"Performance scripts stress the system under peak loads."},{name:"OWASP ZAP",label:"Security testing",text:"Security sweeps complement validation against hostile input."}].map((tool,index)=><li key={tool.name}><span>0{index+1}</span><p>{tool.label}</p><h3>{tool.name}</h3><div>{tool.text}</div></li>)}</ol><div className="pos-quality-reflection pos-reveal"><Copy paragraphs={quality.paragraphs.slice(1)} /></div></section>

    <section id="prototype-video" className="pos-section pos-bordered section-pad pos-demo" aria-labelledby="pos-video-heading"><Heading number="06" label="System demonstration" title="See the system at work." id="pos-video-heading" /><div className="pos-demo-intro pos-reveal"><p className="pos-body">Watch the original POS System demonstration.</p><a className="button pos-outline-button" href={videoUrl} target="_blank" rel="noopener noreferrer">Watch on YouTube<span className="sr-only"> in a new tab</span></a></div><div className="pos-video-frame pos-mask"><div className="pos-video-label"><span>POS System / Retail business</span><span>Demonstration</span></div><div className="pos-video-ratio"><iframe src={content.videoEmbed} title="POS System original retail application demonstration" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div></div><div className="pos-closing-links"><Link className="button pos-outline-button" href="/work/software-development">Back to Software Development</Link><Link className="text-link" href="/#work">Explore all work</Link></div></section>
  </POSExperience></PortfolioShell></>;
}
