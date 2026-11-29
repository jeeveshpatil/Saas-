import type { Analysis } from "@/lib/database.types";
import type { AnalysisResult } from "@/lib/ai/schema";
import { SAMPLE_FEEDBACK } from "@/lib/sample-feedback";

// Static sample data for the public /demo dashboard. Not produced by a live model call.

type Seed = {
  id: string;
  date: string;
  items: number;
  result: AnalysisResult;
};

const seeds: Seed[] = [
  {
    id: "demo-6",
    date: "2026-11-24T15:20:00Z",
    items: 16,
    result: {
      title: "November product feedback",
      summary:
        "Customers are enthusiastic about the new editor, CSV export and support responsiveness. The biggest sources of frustration are a confusing onboarding flow, unclear plan differences (especially SSO being Enterprise-only) and reliability issues with PDF export and billing.",
      sentiment_score: 0.06,
      sentiment_breakdown: { positive: 6, neutral: 1, negative: 9 },
      themes: [
        { name: "Onboarding friction", description: "New users struggle to invite teammates and find skipped setup steps.", mentions: 3, sentiment: "negative", quotes: ["Took me almost an hour to figure out how to invite my team.", "The tutorial videos are outdated and show a UI that no longer exists."] },
        { name: "Pricing & plan clarity", description: "Plan tiers are hard to compare and SSO gating blocks adoption.", mentions: 2, sentiment: "negative", quotes: ["I can't tell the difference between the Team and Business plans.", "Why is SSO only on the Enterprise plan? That's a dealbreaker for us."] },
        { name: "Editor & productivity", description: "The new editor, shortcuts and dark mode are well loved.", mentions: 3, sentiment: "positive", quotes: ["The new editor is fantastic — so much faster than before.", "Love the dark mode and keyboard shortcuts."] },
        { name: "Reliability bugs", description: "PDF export crashes and a double billing charge eroded trust.", mentions: 2, sentiment: "negative", quotes: ["App crashes every time I export a large report to PDF.", "Billing charged me twice this month."] },
        { name: "Performance", description: "Dashboards with many widgets load slowly.", mentions: 1, sentiment: "negative", quotes: ["Dashboards load slowly when I have more than 20 widgets."] },
        { name: "Responsive support", description: "Fast, effective help from the support team.", mentions: 1, sentiment: "positive", quotes: ["Support replied in 10 minutes and fixed my issue."] },
      ],
      action_items: [
        { title: "Redesign the team-invite step in onboarding", rationale: "The most-mentioned negative theme; slow invites delay team adoption and expansion revenue.", priority: "high" },
        { title: "Fix PDF export crashes for large reports", rationale: "A hard failure on a core workflow; also drives support volume.", priority: "high" },
        { title: "Add a plan comparison table and revisit SSO packaging", rationale: "Pricing confusion and SSO gating are cited as purchase blockers.", priority: "medium" },
        { title: "Refresh tutorial videos to match the current UI", rationale: "Outdated content compounds onboarding friction at low cost to fix.", priority: "low" },
      ],
    },
  },
  {
    id: "demo-5",
    date: "2026-11-10T10:05:00Z",
    items: 42,
    result: {
      title: "App Store reviews — v4.2",
      summary: "The 4.2 release is landing well: offline mode and faster sync are praised. A minority report login loops on older Android devices.",
      sentiment_score: 0.41,
      sentiment_breakdown: { positive: 27, neutral: 6, negative: 9 },
      themes: [
        { name: "Editor & productivity", description: "Offline editing and faster sync save time.", mentions: 19, sentiment: "positive", quotes: ["Offline mode is a game changer on flights."] },
        { name: "Login issues", description: "Login loops on some Android versions.", mentions: 7, sentiment: "negative", quotes: ["Stuck in a login loop on my Pixel 4."] },
        { name: "Responsive support", description: "Quick help in-app.", mentions: 5, sentiment: "positive", quotes: ["Chat support sorted it in minutes."] },
      ],
      action_items: [
        { title: "Patch Android login loop", rationale: "Blocks access entirely for affected users.", priority: "high" },
        { title: "Promote offline mode in release notes", rationale: "Most-praised feature; drives ratings.", priority: "low" },
      ],
    },
  },
  {
    id: "demo-4",
    date: "2026-10-27T09:40:00Z",
    items: 35,
    result: {
      title: "Q3 NPS detractor comments",
      summary: "Detractors focus on price increases and onboarding time; several mention competitors' simpler setup.",
      sentiment_score: -0.38,
      sentiment_breakdown: { positive: 5, neutral: 7, negative: 23 },
      themes: [
        { name: "Pricing & plan clarity", description: "Price increase felt unannounced.", mentions: 14, sentiment: "negative", quotes: ["The price jumped 30% with no warning."] },
        { name: "Onboarding friction", description: "Setup takes too long for small teams.", mentions: 11, sentiment: "negative", quotes: ["Took two weeks to get everyone set up."] },
        { name: "Performance", description: "Large workspaces feel sluggish.", mentions: 6, sentiment: "negative", quotes: ["Search takes forever in big projects."] },
      ],
      action_items: [
        { title: "Grandfather existing customers for one renewal cycle", rationale: "Price shock is the top detractor driver.", priority: "high" },
        { title: "Ship a guided setup checklist", rationale: "Shortens time-to-value for small teams.", priority: "medium" },
      ],
    },
  },
  {
    id: "demo-3",
    date: "2026-10-08T14:00:00Z",
    items: 58,
    result: {
      title: "Support tickets — September",
      summary: "Ticket volume is driven by billing questions and export bugs; satisfaction with resolutions is high.",
      sentiment_score: -0.12,
      sentiment_breakdown: { positive: 17, neutral: 15, negative: 26 },
      themes: [
        { name: "Reliability bugs", description: "Export and sync failures.", mentions: 21, sentiment: "negative", quotes: ["CSV export times out on large sheets."] },
        { name: "Billing questions", description: "Invoices and seat counts unclear.", mentions: 16, sentiment: "mixed", quotes: ["Why was I billed for 12 seats?"] },
        { name: "Responsive support", description: "Agents resolve issues quickly.", mentions: 13, sentiment: "positive", quotes: ["Thanks, that fixed it immediately!"] },
      ],
      action_items: [
        { title: "Add seat breakdown to invoices", rationale: "Removes a top ticket driver.", priority: "medium" },
        { title: "Fix export timeouts", rationale: "Most frequent bug report.", priority: "high" },
      ],
    },
  },
  {
    id: "demo-2",
    date: "2026-09-19T11:30:00Z",
    items: 24,
    result: {
      title: "Beta tester interviews",
      summary: "Beta users love the editor concept but want better collaboration features before rollout.",
      sentiment_score: 0.22,
      sentiment_breakdown: { positive: 12, neutral: 7, negative: 5 },
      themes: [
        { name: "Editor & productivity", description: "Faster editing workflow.", mentions: 13, sentiment: "positive", quotes: ["Feels twice as fast as the old editor."] },
        { name: "Collaboration gaps", description: "Missing comments and presence.", mentions: 8, sentiment: "negative", quotes: ["I need to see who else is editing."] },
      ],
      action_items: [{ title: "Add live presence indicators", rationale: "Most-requested collaboration feature.", priority: "medium" }],
    },
  },
  {
    id: "demo-1",
    date: "2026-09-02T16:45:00Z",
    items: 31,
    result: {
      title: "G2 reviews — summer",
      summary: "Reviews are mixed: core features are valued but onboarding and performance draw criticism.",
      sentiment_score: -0.05,
      sentiment_breakdown: { positive: 12, neutral: 5, negative: 14 },
      themes: [
        { name: "Onboarding friction", description: "Steep learning curve.", mentions: 12, sentiment: "negative", quotes: ["Powerful but hard to learn."] },
        { name: "Performance", description: "Slow dashboards.", mentions: 8, sentiment: "negative", quotes: ["Dashboards crawl with lots of data."] },
        { name: "Responsive support", description: "Helpful support team.", mentions: 7, sentiment: "positive", quotes: ["Support team is top notch."] },
      ],
      action_items: [{ title: "Invest in performance for large dashboards", rationale: "Recurring complaint across sources.", priority: "medium" }],
    },
  },
];

export const DEMO_ANALYSES: Analysis[] = seeds.map((s, i) => ({
  id: s.id,
  user_id: "demo",
  title: s.result.title,
  input_text: i === 0 ? SAMPLE_FEEDBACK : "(Sample data — original feedback not included in the demo.)",
  item_count: s.items,
  sentiment_score: s.result.sentiment_score,
  result: s.result,
  model: "claude-haiku-5-5",
  input_tokens: 0,
  output_tokens: 0,
  created_at: s.date,
}));
