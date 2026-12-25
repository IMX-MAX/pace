import type { SceneName } from "@/components/art/scenes";
import type { Block } from "./resources";

export type PostKind = "announcement" | "tutorial";

export type Post = {
  slug: string;
  kind: PostKind;
  title: string;
  summary: string;
  /** ISO day. */
  date: string;
  scene: SceneName;
  body: Block[];
};

export const postLabel: Record<PostKind, string> = { announcement: "Announcement", tutorial: "Tutorial" };

/** Newest first. The first one is pinned. */
export const posts: Post[] = [
  {
    slug: "a-new-look-for-pace",
    kind: "announcement",
    title: "A new look for Pace",
    summary: "The site, the app and the client link now share one design, and it starts from the job record.",
    date: "2026-12-25",
    scene: "street",
    body: [
      { p: "Pace looks different today. The site, the contractor app and the link your clients open have all been redrawn around one idea: a renovation is a record that two people read, so the record should be the clearest thing on the screen." },
      { h: "What changed" },
      { list: ["Prices, dates and decisions sit on plain white sheets, with thin rules in place of shadows", "One bright color marks the next step, so there is never a question about what to press", "Green, amber and red only describe status, and always come with a word", "The job you have open now lists its quote, schedule, photos, changes and messages in the side rail"] },
      { h: "What stayed the same" },
      { p: "Your jobs, quotes, links and logins are where you left them. Client links keep your logo and your color. Nothing about how approvals or totals are recorded has changed." },
      { h: "The little streets" },
      { p: "You'll find small drawings of houses, cranes and hillsides around the app. They're made of dots, they move slowly, and they stay still if your device asks for less motion." },
    ],
  },
  {
    slug: "send-your-first-quote",
    kind: "tutorial",
    title: "Send your first quote",
    summary: "From a blank dashboard to a link your client can approve on their phone.",
    date: "2026-12-25",
    scene: "site",
    body: [
      { p: "You need a client's name, an address and a rough scope. You can fill in exact prices once the job exists." },
      { h: "Create the job" },
      { p: "Press New job. There are three short steps: who it's for, what and where the job is, and which sections of work it includes. The panel beside the form shows what your client will see as you type." },
      { h: "Price the lines" },
      { p: "Each section holds its own lines with a quantity, a unit and a price. Section totals and tax add up as you go, and the quote saves as a draft until you send it." },
      { h: "Send the link" },
      { p: "Your client gets one private link. They don't make an account. When they open the quote and approve it, the approval is stamped with the date and becomes the agreed total for the job." },
      { h: "Before you press send" },
      { list: ["Every room and surface is named", "Demolition and disposal have their own lines", "What isn't included is written down"] },
    ],
  },
  {
    slug: "send-a-change-before-you-build-it",
    kind: "tutorial",
    title: "Send a change before you build it",
    summary: "What to put in a change so the answer comes back quickly, and where it goes once it's approved.",
    date: "2026-12-25",
    scene: "valley",
    body: [
      { p: "A change is ready to send as soon as you know three things: what's different, what it costs and what it does to the schedule. Open the job and press Send a change." },
      { h: "Say it in one line" },
      { p: "\u201cTwo extra outlets on the island\u201d is enough for the title. Materials and anything they should know go in the details." },
      { h: "Put the price and the days together" },
      { p: "Enter the difference, not the new total. Pace works out the total. For a credit, start the amount with a minus. If the change doesn't move the finish date, leave the days at zero so your client can see that too." },
      { h: "What happens next" },
      { list: ["The change shows up on your client's link with approve and decline buttons", "Until they answer, it sits under Waiting on clients on your dashboard", "Once approved, it joins the agreed total and gets its own line on the final bill"] },
    ],
  },
  {
    slug: "keep-receipts-with-the-job",
    kind: "tutorial",
    title: "Keep receipts with the job",
    summary: "Photograph a receipt, check what was read, and see what the job has really cost so far.",
    date: "2026-12-25",
    scene: "rooftops",
    body: [
      { p: "Job costs live beside the quote, in a panel marked Only you. Your client never sees it on their link." },
      { h: "Add one" },
      { p: "On the job, choose Add cost and pick a photo or a PDF. Pace reads the vendor, date, items and tax from it and fills in the form." },
      { h: "Check it" },
      { p: "Reading a crumpled receipt isn't exact. Look over the items and the total before you save, and correct anything that's off." },
      { h: "Read the margin" },
      { p: "The panel adds up what you've spent by type and compares it with the agreed total, including approved changes. That's your projected margin for the job as it stands." },
    ],
  },
  {
    slug: "why-clients-dont-need-an-account",
    kind: "announcement",
    title: "Why your client doesn't need an account",
    summary: "One private link per job, and nothing to sign up for. Here is the thinking, and the one thing to be careful about.",
    date: "2026-12-25",
    scene: "street",
    body: [
      { p: "Most homeowners will only do one renovation with you. Asking them to pick a password before they can read a quote puts a chore between you and an approval." },
      { h: "So the link is the key" },
      { p: "Every job has its own private address. Your client opens it from an email or a text and finds the quote, the schedule, the photos and anything that needs their answer. It's the same link for the whole job." },
      { h: "Treat it like a key" },
      { p: "Anyone who has the link can open that job, so send it only to the people who should be making decisions. The link shows one job. It never shows your costs, your notes or your other clients." },
    ],
  },
];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);

export const postDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
