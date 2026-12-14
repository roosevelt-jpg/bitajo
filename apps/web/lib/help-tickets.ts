import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

export type HelpTicket = {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  body: string;
  status: "open";
  createdAt: string;
};

type TicketFile = { tickets: HelpTicket[] };

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "help-tickets.json");

function empty(): TicketFile {
  return { tickets: [] };
}

function readStore(): TicketFile {
  try {
    if (!existsSync(STORE_PATH)) return empty();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as TicketFile;
    return { tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [] };
  } catch {
    return empty();
  }
}

function writeStore(file: TicketFile) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(file, null, 2));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createHelpTicket(input: {
  name: string;
  email: string;
  category: string;
  subject: string;
  body: string;
}): HelpTicket {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const category = input.category.trim();
  const subject = input.subject.trim();
  const body = input.body.trim();

  if (name.length < 2) throw new Error("Enter your name");
  if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email");
  if (category.length < 2) throw new Error("Pick a help topic");
  if (subject.length < 3) throw new Error("Subject is too short");
  if (body.length < 10) throw new Error("Add a few more details");

  const ticket: HelpTicket = {
    id: `ht_${randomBytes(6).toString("hex")}`,
    name,
    email,
    category,
    subject,
    body,
    status: "open",
    createdAt: new Date().toISOString(),
  };

  const store = readStore();
  store.tickets.unshift(ticket);
  store.tickets = store.tickets.slice(0, 500);
  writeStore(store);
  return ticket;
}
