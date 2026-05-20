import type { PipelineResult } from "../types";
import { demoPipelineResult } from "./demoData";
import { assertAllSamplesValid } from "./validateSamples";

export type SampleId = "breeze" | "apex" | "northfield";

export interface SamplePolicy {
  id: SampleId;
  industry: string;
  title: string;
  description: string;
  meta: string;
  icon: "fintech" | "industrial" | "healthcare";
  companyId: string;
  policyId: string;
  companyName: string;
  fileName: string;
  result: PipelineResult;
}

const apexResult: PipelineResult = {
  ...demoPipelineResult,
  behaviors: [
    {
      id: "B-101",
      behavior: "Wear visible badge in all production areas",
      source_quote: "All personnel must wear a visible photo badge in production areas.",
      source_section: "A.1 Site Access",
      impact: 4,
      frequency: 5,
      ambiguity: 1,
      priority_score: 10,
    },
    {
      id: "B-102",
      behavior: "Do not use unauthorized USB storage on plant floor systems",
      source_quote: "Unauthorized removable media is prohibited on OT workstations.",
      source_section: "B.3 Removable Media",
      impact: 5,
      frequency: 3,
      ambiguity: 2,
      priority_score: 10,
    },
    {
      id: "B-103",
      behavior: "Report suspected phishing within one hour",
      source_quote: "Suspected phishing must be reported to Security within one hour.",
      source_section: "C.2 Email Security",
      impact: 4,
      frequency: 4,
      ambiguity: 2,
      priority_score: 10,
    },
  ],
  modules: [
    {
      id: "M-101",
      behavior_id: "B-101",
      title: "Badge Visible on the Floor",
      hook: "Most tailgating incidents start with a badge that was flipped, borrowed, or left in a locker.",
      key_points: [
        "Wear visible badge in all production areas.",
        "Do not lend badges or hold doors for unknown personnel.",
      ],
      scenario:
        "You rush to a line stoppage and enter through a side door behind maintenance without badging. The correct habit is badge every time, even when the team is waiting.",
      duration_sec: 60,
      citation: "A.1 Site Access",
    },
    {
      id: "M-102",
      behavior_id: "B-102",
      title: "No Personal USBs on OT",
      hook: "A single unauthorized USB has taken down assembly lines at peer plants.",
      key_points: [
        "Unauthorized removable media is prohibited on OT workstations.",
        "Use IT-approved transfer methods for vendor patches.",
      ],
      scenario:
        "A contractor offers a USB with a driver update. You plug it in to save time. Stop — use the approved software portal instead.",
      duration_sec: 55,
      citation: "B.3 Removable Media",
    },
    {
      id: "M-103",
      behavior_id: "B-103",
      title: "Phish Fast, Report Faster",
      hook: "The average phishing email is clicked in under four minutes at industrial firms.",
      key_points: [
        "Report suspected phishing within one hour.",
        "Use the report-phish button; do not forward threads externally.",
      ],
      scenario:
        "You receive a payroll update link that looks like HR but the sender domain is slightly off. Report it immediately instead of clicking to verify.",
      duration_sec: 50,
      citation: "C.2 Email Security",
    },
  ],
  quizzes: [
    {
      id: "Q-101-1",
      module_id: "M-101",
      question: "You enter production behind a coworker without badging. What should you do next time?",
      options: [
        "Badge in yourself every time",
        "Follow them since the door is already open",
        "Ask them to hold the door for your team",
        "Remove your badge to move faster",
      ],
      correct_index: 0,
      explanation: "Each person must badge in individually — do not tailgate.",
      tests_behavior_id: "B-101",
    },
    {
      id: "Q-102-1",
      module_id: "M-102",
      question: "A contractor offers a USB with a driver for an OT workstation. What is correct?",
      options: [
        "Refuse and use IT-approved transfer methods",
        "Scan it with personal antivirus then plug in",
        "Use it if the vendor is on the approved list",
        "Copy files to a shared folder instead",
      ],
      correct_index: 0,
      explanation: "Unauthorized removable media is prohibited on OT workstations.",
      tests_behavior_id: "B-102",
    },
    {
      id: "Q-103-1",
      module_id: "M-103",
      question: "You receive a suspicious payroll email. What is the best first action?",
      options: [
        "Report it using the phishing button within one hour",
        "Click the link to verify if it is real",
        "Forward it to colleagues as a warning",
        "Reply asking the sender to confirm",
      ],
      correct_index: 0,
      explanation: "Suspected phishing must be reported to Security within one hour.",
      tests_behavior_id: "B-103",
    },
    {
      id: "Q-101-2",
      module_id: "M-101",
      question: "A visitor asks you to hold a secured door open. What do you do?",
      options: [
        "Badge in yourself and do not hold the door for unknown people",
        "Hold the door since they look like staff",
        "Let them follow you if they say they forgot their badge",
        "Prop the door open with a box while unloading",
      ],
      correct_index: 0,
      explanation: "Do not lend badges or hold doors for unknown personnel.",
      tests_behavior_id: "B-101",
    },
    {
      id: "Q-102-2",
      module_id: "M-102",
      question: "You need to move a vendor patch to an OT machine. What is the approved path?",
      options: [
        "Use the IT software portal or approved transfer workflow",
        "Email the patch to yourself and copy via USB",
        "Use a personal USB if you scan it first",
        "Disable media controls temporarily",
      ],
      correct_index: 0,
      explanation: "Use IT-approved transfer methods for vendor patches.",
      tests_behavior_id: "B-102",
    },
  ],
  validation: demoPipelineResult.validation,
};

const northfieldResult: PipelineResult = {
  ...demoPipelineResult,
  behaviors: [
    {
      id: "B-201",
      behavior: "Verify patient identity with two identifiers before accessing records",
      source_quote: "Staff must use two patient identifiers before opening any clinical record.",
      source_section: "4.2.1 Patient Identification",
      impact: 5,
      frequency: 5,
      ambiguity: 1,
      priority_score: 11,
    },
    {
      id: "B-202",
      behavior: "Encrypt PHI on all portable devices",
      source_quote: "All portable devices storing PHI must use full-disk encryption.",
      source_section: "164.312(a)(2)(iv)",
      impact: 5,
      frequency: 4,
      ambiguity: 2,
      priority_score: 11,
    },
  ],
  modules: [
    {
      id: "M-201",
      behavior_id: "B-201",
      title: "Two IDs, Every Time",
      hook: "Wrong-patient errors remain a top Joint Commission sentinel event category.",
      key_points: [
        "Use two patient identifiers before opening any clinical record.",
        "Never rely on room number alone.",
      ],
      scenario:
        "A nurse asks you to pull up a chart while they are in another room. You must verify two identifiers with the patient or authorized workflow — not the name shouted from the hallway.",
      duration_sec: 70,
      citation: "4.2.1 Patient Identification",
    },
    {
      id: "M-202",
      behavior_id: "B-202",
      title: "Encrypted Devices Only",
      hook: "Unencrypted laptops are the most common HIPAA breach vector in healthcare.",
      key_points: [
        "Full-disk encryption is required on portable devices with PHI.",
        "Report lost devices within 30 minutes.",
      ],
      scenario:
        "You copy a discharge summary to a personal tablet to review on the train. That violates policy — use only managed, encrypted hospital devices.",
      duration_sec: 65,
      citation: "164.312(a)(2)(iv)",
    },
  ],
  quizzes: [
    {
      id: "Q-201-1",
      module_id: "M-201",
      question: "Before opening a clinical record, what must you verify?",
      options: [
        "Two patient identifiers",
        "Room number only",
        "Patient's first name only",
        "The nurse's verbal request",
      ],
      correct_index: 0,
      explanation: "Staff must use two patient identifiers before opening any clinical record.",
      tests_behavior_id: "B-201",
    },
    {
      id: "Q-202-1",
      module_id: "M-202",
      question: "You need to review PHI on your commute. Which device is acceptable?",
      options: [
        "A hospital-managed device with full-disk encryption",
        "Your personal phone if the screen is locked",
        "An unencrypted laptop if you use a VPN",
        "A shared family tablet in airplane mode",
      ],
      correct_index: 0,
      explanation: "Portable devices storing PHI must use full-disk encryption.",
      tests_behavior_id: "B-202",
    },
    {
      id: "Q-201-2",
      module_id: "M-201",
      question: "A clinician calls out a patient name in the hallway. You need a chart. What is correct?",
      options: [
        "Verify two identifiers with the patient or approved workflow",
        "Open the chart using the name you heard",
        "Use room number from the whiteboard",
        "Ask another nurse which room to use",
      ],
      correct_index: 0,
      explanation: "Never rely on room number or verbal name alone.",
      tests_behavior_id: "B-201",
    },
    {
      id: "Q-202-2",
      module_id: "M-202",
      question: "Your hospital laptop is lost on a trip. What should you do first?",
      options: [
        "Report it within 30 minutes per policy",
        "Wait until you are back in the office",
        "Remote-wipe only if you remember the serial number",
        "Buy a replacement and restore from backup yourself",
      ],
      correct_index: 0,
      explanation: "Report lost devices with PHI within 30 minutes.",
      tests_behavior_id: "B-202",
    },
  ],
  validation: {
    ...demoPipelineResult.validation,
    summary: { errors: 0, warnings: 0, info: 2, items_checked: 2 },
  },
};

export const SAMPLE_POLICIES: SamplePolicy[] = [
  {
    id: "breeze",
    industry: "FINTECH",
    title: "Breeze Pay",
    description: "Short, casual, modern policy. Good first run.",
    meta: "2 pages · ~30s",
    icon: "fintech",
    companyId: "sample-breeze",
    policyId: "sample-breeze-policy",
    companyName: "Breeze Pay",
    fileName: "Breeze_Pay_Security_Policy.pdf",
    result: demoPipelineResult,
  },
  {
    id: "apex",
    industry: "INDUSTRIAL",
    title: "Apex Manufacturing",
    description: "Cross-domain — badges, USB drives, phishing.",
    meta: "4 pages · ~45s",
    icon: "industrial",
    companyId: "sample-apex",
    policyId: "sample-apex-policy",
    companyName: "Apex Manufacturing",
    fileName: "Apex_Manufacturing_Security_Policy.pdf",
    result: apexResult,
  },
  {
    id: "northfield",
    industry: "HEALTHCARE",
    title: "Northfield Health",
    description: "Long, formal, HIPAA-heavy. Hardest input.",
    meta: "5 pages · ~60s",
    icon: "healthcare",
    companyId: "sample-northfield",
    policyId: "sample-northfield-policy",
    companyName: "Northfield Health",
    fileName: "Northfield_HIPAA_Security_Policy.pdf",
    result: northfieldResult,
  },
];

export function getSampleById(id: SampleId): SamplePolicy | undefined {
  return SAMPLE_POLICIES.find((s) => s.id === id);
}

assertAllSamplesValid();
