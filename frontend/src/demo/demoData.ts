import type { PipelineResult } from "../types";

/** Pre-built library for interview demos — no API key required. */
export const DEMO_COMPANY_NAME = "Acme Corp";
export const DEMO_POLICY_FILE = "Information_Security_Policy_v2.1.pdf";

export const DEMO_COMPANY_ID = "demo-company";
export const DEMO_POLICY_ID = "demo-policy";

export const demoPipelineResult: PipelineResult = {
  behaviors: [
    {
      id: "B-013",
      behavior: "Lock workstations when unattended",
      source_quote: "Employees must lock workstations when unattended.",
      source_section: "§2.2 Workstation Security",
      impact: 4,
      frequency: 5,
      ambiguity: 2,
      priority_score: 11,
    },
    {
      id: "B-002",
      behavior: "Use only the corporate VPN when accessing internal systems from outside the office",
      source_quote:
        "Use only the corporate VPN when accessing internal systems from outside the office.",
      source_section: "§3.2 Remote Access",
      impact: 5,
      frequency: 4,
      ambiguity: 3,
      priority_score: 12,
    },
    {
      id: "B-004",
      behavior: "Encrypt PII before emailing externally",
      source_quote: "Encrypt PII before emailing externally.",
      source_section: "§3.1 Data Handling",
      impact: 5,
      frequency: 4,
      ambiguity: 2,
      priority_score: 11,
    },
    {
      id: "B-008",
      behavior: "Wear visible badge in all office areas at all times",
      source_quote: "Wear visible badge in all office areas at all times.",
      source_section: "§4.1 Physical Security",
      impact: 3,
      frequency: 5,
      ambiguity: 1,
      priority_score: 9,
    },
  ],
  modules: [
    {
      id: "M-013",
      behavior_id: "B-013",
      title: "Lock Before You Leave",
      hook:
        "In 2024, 34% of desk-side data breaches started with an unlocked screen someone walked past in under 90 seconds. Could that happen at your desk today?",
      key_points: [
        "Lock workstations when unattended — even for a quick coffee run.",
        "Use Windows+L or your system lock menu every time you step away.",
        "Confirm auto-lock is set to five minutes or less on company devices.",
      ],
      scenario:
        "You head to a team stand-up and leave your email open on a project folder with customer names visible. A visitor on a office tour passes your desk while your team is in the conference room. The right move: lock your screen before you leave. The wrong move: trusting the hallway is empty.",
      duration_sec: 75,
      citation: "§2.2 Workstation Security",
    },
    {
      id: "M-002",
      behavior_id: "B-002",
      title: "VPN First, Always",
      hook:
        "Working from a café feels harmless until someone on the same Wi‑Fi captures traffic you thought was private. Your VPN is the front door lock for internal systems.",
      key_points: [
        "Use only the corporate VPN when accessing internal systems from outside the office.",
        "Connect VPN before opening internal apps, repos, or admin consoles.",
        "Do not disable endpoint protection to “fix” VPN slowness — contact IT instead.",
      ],
      scenario:
        "You are at home and need to check an internal dashboard before a customer call. You open the URL directly because the VPN client is updating. That bypasses the tunnel and can expose credentials on your local network. Connect VPN first, then load internal tools.",
      duration_sec: 70,
      citation: "§3.2 Remote Access",
    },
    {
      id: "M-004",
      behavior_id: "B-004",
      title: "Encrypt Before You Send",
      hook:
        "One unencrypted spreadsheet attachment caused a regulatory notification for a peer company last quarter. The fix is simple: encrypt PII before it leaves your outbox.",
      key_points: [
        "Encrypt PII before emailing externally — every time, no exceptions.",
        "Use approved encryption tools; do not invent password schemes over chat.",
        "When in doubt, use the secure file-sharing workflow instead of raw attachments.",
      ],
      scenario:
        "A partner asks for a CSV of contact records to fix a billing issue. You attach the file to a reply because the thread is urgent. The policy requires encryption or an approved sharing link. Pause, encrypt the file or upload via the collaboration tool, then send.",
      duration_sec: 80,
      citation: "§3.1 Data Handling",
    },
    {
      id: "M-008",
      behavior_id: "B-008",
      title: "Badge Visible, Always",
      hook:
        "Tailgating incidents often start with someone blending in because a badge was flipped or missing. You are part of the human access control system.",
      key_points: [
        "Wear visible badge in all office areas at all times.",
        "Do not tailgate through secured doors — each person badges individually.",
        "Escort visitors and ensure visitor badges are visible.",
      ],
      scenario:
        "A colleague holds the door for you while juggling packages and you enter without badging. Later, an unknown person does the same behind you. The habit you model matters: badge yourself, even when it feels awkward, and never wedge doors open for strangers.",
      duration_sec: 65,
      citation: "§4.1 Physical Security",
    },
  ],
  quizzes: [
    {
      id: "Q-013-1",
      module_id: "M-013",
      question:
        "You are walking to a 10-minute coffee break at the office. Your inbox is open with sensitive threads visible. What should you do?",
      options: [
        "Lock your workstation before leaving",
        "Minimize the window but leave the session active",
        "Ask a nearby teammate to watch your desk",
        "Close the laptop lid without locking",
      ],
      correct_index: 0,
      explanation:
        "Lock your workstation before you leave so nobody can access your session. Minimizing windows still leaves you logged in; a quick screen lock is the policy requirement.",
      tests_behavior_id: "B-013",
    },
    {
      id: "Q-013-2",
      module_id: "M-013",
      question:
        "A vendor is touring the floor and your team is in a meeting. Your computer is at your desk. Which approach matches our workstation standard?",
      options: [
        "Lock the screen because the workstation is unattended",
        "Leave it unlocked since you are still in the building",
        "Log out of email only",
        "Turn off the monitor",
      ],
      correct_index: 0,
      explanation:
        "Unattended means you are not at the device — lock the screen. Being in the building does not count as attending your workstation.",
      tests_behavior_id: "B-013",
    },
    {
      id: "Q-002-1",
      module_id: "M-002",
      question:
        "You are on home Wi‑Fi and need to open an internal admin tool urgently. The corporate VPN shows “connected.” What is the correct order of actions?",
      options: [
        "Confirm VPN is connected, then open the internal tool",
        "Open the tool first, then connect VPN if it fails",
        "Use a personal VPN instead for speed",
        "Disable endpoint protection to improve VPN performance",
      ],
      correct_index: 0,
      explanation:
        "Use only the corporate VPN before accessing internal systems. Opening the tool first bypasses the required tunnel; disabling endpoint protection violates policy.",
      tests_behavior_id: "B-002",
    },
    {
      id: "Q-002-2",
      module_id: "M-002",
      question:
        "At a hotel, VPN will not connect and you consider using the internal wiki without it to finish a ticket. What is the best choice?",
      options: [
        "Stop and contact IT — do not access internal systems without VPN",
        "Use the wiki briefly without VPN since the ticket is critical",
        "Switch to mobile hotspot and skip VPN",
        "Share your screen with a colleague who is on VPN",
      ],
      correct_index: 0,
      explanation:
        "Internal systems from outside the office require the corporate VPN. A critical ticket does not justify bypassing the tunnel; IT can help restore VPN or offer an approved alternative.",
      tests_behavior_id: "B-002",
    },
    {
      id: "Q-004-1",
      module_id: "M-004",
      question:
        "You need to email a spreadsheet with customer phone numbers to an external auditor. What meets data-handling policy?",
      options: [
        "Encrypt the file or use approved secure sharing before sending",
        "Send the CSV directly if the email is marked confidential",
        "Zip the file without encryption to reduce size",
        "Paste the data into the email body for convenience",
      ],
      correct_index: 0,
      explanation:
        "Encrypt PII before emailing externally. Confidential headers and zip files without encryption do not replace encryption or approved sharing tools.",
      tests_behavior_id: "B-004",
    },
    {
      id: "Q-008-1",
      module_id: "M-008",
      question:
        "You enter a secured office area behind a coworker who badged in but did not notice you. What should you do next time?",
      options: [
        "Badge in yourself and avoid tailgating others",
        "Follow them since they already unlocked the door",
        "Hold the door open for the next person without checking",
        "Remove your badge to avoid snagging on the reader",
      ],
      correct_index: 0,
      explanation:
        "Each person must badge in individually — do not tailgate. Following someone without badging defeats physical access controls; keep your badge visible at all times.",
      tests_behavior_id: "B-008",
    },
  ],
  validation: {
    findings: [
      {
        severity: "info",
        stage: "citation",
        item_id: "B-013",
        message: "Quote verified in source policy",
        details: null,
      },
      {
        severity: "info",
        stage: "citation",
        item_id: "B-002",
        message: "Quote verified in source policy",
        details: null,
      },
      {
        severity: "info",
        stage: "citation",
        item_id: "B-004",
        message: "Quote verified in source policy",
        details: null,
      },
      {
        severity: "info",
        stage: "citation",
        item_id: "B-008",
        message: "Quote verified in source policy",
        details: null,
      },
    ],
    summary: {
      errors: 0,
      warnings: 0,
      info: 4,
      items_checked: 4,
    },
  },
};
