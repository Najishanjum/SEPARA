"use client";

import React, { useState } from "react";
import { Copy, Check, Terminal, BookOpen, Cpu, ShieldCheck, KeyRound } from "lucide-react";
import { useToast } from "@/components/providers";

interface CodeBlockProps {
  title: string;
  language: string;
  code: string;
}

function CodeBlock({ title, language, code }: CodeBlockProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  function copyCode() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast({ title: `Copied ${title}`, tone: "info" });
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="rounded-[20px] bg-[#141318] text-white border border-white/[0.08] overflow-hidden">
      <div className="px-5 py-3 bg-[#1C1B23] border-b border-white/[0.07] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="meta-label text-[#FFC52F]">{language}</span>
          <span className="text-xs text-[#A6A4AE]">{title}</span>
        </div>
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1.5 text-xs text-[#A6A4AE] hover:text-white cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#36B88A]" />
              <span className="text-[#36B88A]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-5 text-xs font-mono-tabular text-white overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const TABS = [
  { id: "quickstart", label: "Quickstart", icon: BookOpen },
  { id: "sdk", label: "SDK & Integration", icon: Terminal },
  { id: "api", label: "API Reference", icon: KeyRound },
  { id: "mcp", label: "MCP Schema", icon: Cpu },
  { id: "security", label: "Security Model", icon: ShieldCheck },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function DevDocsSection() {
  const [activeTab, setActiveTab] = useState<TabId>("quickstart");

  return (
    <div id="quickstart" className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`h-9 px-4 rounded-full text-xs font-medium border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? "bg-[#080808] border-[#080808] text-white"
                  : "bg-white border-[#E8E8EB] text-[#111111] hover:bg-[#F8F8F8]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.8} />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "quickstart" && (
        <div className="space-y-5">
          <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-2.5">
            <h3 className="font-display text-xl font-bold text-[#111111]">
              1. Scoped PROPOSE_ONLY Authentication
            </h3>
            <p className="text-sm text-[#55545A] leading-relaxed">
              Every SEPARA agent key is locked to{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#F8F8F8] border border-[#E8E8EB] font-mono-tabular text-xs text-[#111111]">
                PROPOSE_ONLY
              </code>
              . Your agent can propose payments and check status, but can never read keys,
              modify spending rules, or approve its own requests.
            </p>
          </div>
          <CodeBlock
            title="Submit a proposal via cURL"
            language="bash"
            code={`curl -X POST http://localhost:3005/api/agent/proposals \\
  -H "Authorization: Bearer spk_live_YOUR_AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": "25.00",
    "token": "USDC",
    "recipient": "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
    "purpose": "API service payment",
    "nonce": 12345
  }'`}
          />
        </div>
      )}

      {activeTab === "sdk" && (
        <CodeBlock
          title="TypeScript Agent SDK Helper"
          language="typescript"
          code={`const res = await fetch("/api/agent/proposals", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.SEPARA_AGENT_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    amount: "25.00",
    token: "USDC",
    recipient: "0x71c9b2e831a5f4c92d8a4b7e201f33c44b8910a2",
    purpose: "Service payment",
    nonce: 12345,
  }),
});

// Agent receives ONLY sanitized status:
// { requestId, status: "Pending" | "Approved" | "Rejected", reason, transactionReference }`}
        />
      )}

      {activeTab === "api" && (
        <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-4">
          <h3 className="font-display text-xl font-bold text-[#111111]">
            Agent API Endpoints
          </h3>
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4">
              <span className="font-mono-tabular text-[#111111] font-semibold">
                POST /api/agent/proposals
              </span>
              <p className="text-[#55545A] mt-1">
                Validates schema, enforces unique `(walletId, nonce)`, runs fail-closed
                policy checks, and returns sanitized status.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB] p-4">
              <span className="font-mono-tabular text-[#111111] font-semibold">
                GET /api/agent/proposals/:requestId
              </span>
              <p className="text-[#55545A] mt-1">
                Polls current proposal status and transaction reference once executed.
              </p>
            </div>
            <div className="rounded-2xl bg-[#E96C75]/10 border border-[#E96C75]/30 p-4">
              <span className="font-mono-tabular text-[#C2414B] font-semibold">
                403 AGENT_CHANNEL_ISOLATED — /api/policies, /api/approvals, /api/security
              </span>
              <p className="text-[#55545A] mt-1">
                Calling any human governance endpoint with an agent Bearer token is rejected
                with HTTP 403 and logged to Security Events.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "mcp" && (
        <CodeBlock
          title="Model Context Protocol (MCP) Tool Schema"
          language="json"
          code={`{
  "name": "propose_payment",
  "description": "Propose a bounded USDC or ETH payment through SEPARA policy & human approval boundaries.",
  "inputSchema": {
    "type": "object",
    "required": ["amount", "token", "recipient", "purpose", "nonce"],
    "properties": {
      "amount": { "type": "string", "example": "25.00" },
      "token": { "type": "string", "enum": ["USDC", "ETH"] },
      "recipient": { "type": "string", "pattern": "^0x[a-fA-F0-9]{40}$" },
      "purpose": { "type": "string" },
      "nonce": { "type": "integer", "minimum": 0 }
    }
  }
}`}
        />
      )}

      {activeTab === "security" && (
        <div className="rounded-[20px] bg-white border border-[#E8E8EB] p-6 space-y-3">
          <h3 className="font-display text-xl font-bold text-[#111111]">
            Cryptographic Binding &amp; Fail-Closed Invariants
          </h3>
          <ul className="space-y-2 text-sm text-[#55545A] list-disc pl-5">
            <li>
              Every proposal computes a canonical SHA-256 hash over{" "}
              <code className="font-mono-tabular text-xs text-[#111111]">
                requestId, amount, token, recipient, chainId, calldataHash, nonce,
                policyVersion, expiresAt
              </code>
              .
            </li>
            <li>
              Human approvals sign an HMAC-SHA256 digest bound to that exact payload hash on
              an owner-authenticated channel.
            </li>
            <li>
              The isolated Secure Signer re-evaluates policy rules, policy version, expiration,
              emergency lock, and approval binding right before signing.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
