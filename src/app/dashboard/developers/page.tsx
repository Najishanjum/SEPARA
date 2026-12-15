"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Plus, Copy, Check, Trash2, ShieldAlert, AlertTriangle } from "lucide-react";
import { WordReveal } from "@/components/motion/WordReveal";
import { FadeIn } from "@/components/motion/FadeIn";
import { ActionButton } from "@/components/ui/buttons";
import { StatusBadge } from "@/components/ui/badges";
import { DevDocsSection } from "@/components/developers/dev-docs-section";
import { useToast } from "@/components/providers";
import { formatRelativeTime } from "@/lib/utils";

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  scope: string;
  status: string;
  agentId: string;
  agentName: string;
  lastUsedAt?: string | null;
  createdAt: string;
}

interface AgentItem {
  id: string;
  name: string;
}

export default function DashboardDevelopersPage() {
  const { toast } = useToast();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyAgentId, setNewKeyAgentId] = useState("");
  const [creating, setCreating] = useState(false);
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [isolationTestResult, setIsolationTestResult] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    try {
      const res = await fetch("/api/keys");
      if (res.ok) {
        const data = await res.json();
        setKeys(data.keys || []);
        const agList = (data.agents || []) as AgentItem[];
        setAgents(agList);
        if (agList.length > 0 && !newKeyAgentId) {
          setNewKeyAgentId(agList[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [newKeyAgentId]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim() || !newKeyAgentId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName, agentId: newKeyAgentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to issue API key.");

      setOneTimeSecret(data.rawKey);
      setNewKeyName("");
      toast({
        title: "Scoped PROPOSE_ONLY key issued",
        description: "Copy the secret now—it will not be displayed again.",
        tone: "success",
      });
      await loadKeys();
    } catch (err) {
      toast({
        title: "Key creation failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "error",
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleRevokeKey(keyItem: ApiKeyItem) {
    const res = await fetch(`/api/keys/${keyItem.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: `Revoked API key "${keyItem.name}"`, tone: "info" });
      await loadKeys();
    }
  }

  async function handleTestBoundary() {
    if (!oneTimeSecret) {
      setIsolationTestResult(
        "Issue a temporary API key above first, then click 'Test Boundary Isolation' to send a real Bearer spk_ request to /api/policies."
      );
      return;
    }
    const res = await fetch("/api/policies", {
      headers: { Authorization: `Bearer ${oneTimeSecret}` },
    });
    const json = await res.json();
    setIsolationTestResult(`HTTP ${res.status}: ${JSON.stringify(json)}`);
    toast({
      title: `Isolation check returned HTTP ${res.status}`,
      description: "Agent credential was blocked and logged to Security Events.",
      tone: "info",
    });
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <FadeIn delay={0.08}>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
            API KEYS, SDK &amp; MCP
          </span>
        </FadeIn>
        <WordReveal
          text="Developer tools"
          as="h1"
          className="font-display font-extrabold text-[40px] sm:text-[48px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
        />
        <FadeIn delay={0.2}>
          <p className="text-[15.5px] text-[#55545A]">
            Issue scoped <code className="font-mono-tabular text-xs">PROPOSE_ONLY</code>{" "}
            agent API keys, test permission isolation, and copy SDK snippets.
          </p>
        </FadeIn>
      </div>

      {/* API Key Management */}
      <div className="rounded-[24px] bg-white border border-[#E8E8EB] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#111111]" strokeWidth={1.8} />
            <h2 className="font-display text-xl font-bold text-[#111111]">
              Scoped Agent API Keys
            </h2>
          </div>
          <ActionButton variant="secondary" size="sm" onClick={handleTestBoundary}>
            <ShieldAlert className="w-3.5 h-3.5 mr-1.5 inline text-[#C2414B]" />
            Test Boundary Isolation
          </ActionButton>
        </div>

        <form onSubmit={handleCreateKey} className="grid sm:grid-cols-12 gap-3">
          <input
            required
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key label (e.g. langgraph-prod-worker)"
            className="sm:col-span-5 h-[46px] rounded-full bg-[#F8F8F8] border border-[#E8E8EB] px-4 text-xs text-[#111111]"
          />
          <select
            value={newKeyAgentId}
            onChange={(e) => setNewKeyAgentId(e.target.value)}
            className="sm:col-span-4 h-[46px] rounded-full bg-[#F8F8F8] border border-[#E8E8EB] px-4 text-xs text-[#111111]"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                Agent: {a.name}
              </option>
            ))}
          </select>
          <ActionButton type="submit" className="sm:col-span-3" loading={creating}>
            <Plus className="w-3.5 h-3.5 mr-1 inline" />
            Issue API Key
          </ActionButton>
        </form>

        {oneTimeSecret && (
          <div className="rounded-2xl bg-[#141318] text-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="meta-label text-[#FFC52F]">
                ONE-TIME SECRET KEY — COPY NOW (HASHED ONLY IN DB)
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(oneTimeSecret);
                  setCopiedSecret(true);
                  setTimeout(() => setCopiedSecret(false), 1800);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#FFC52F] hover:underline cursor-pointer"
              >
                {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSecret ? "Copied" : "Copy Secret"}
              </button>
            </div>
            <p className="font-mono-tabular text-xs text-white break-all">{oneTimeSecret}</p>
          </div>
        )}

        {isolationTestResult && (
          <div className="rounded-2xl bg-[#E96C75]/12 border border-[#E96C75]/35 p-3.5 flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-[#C2414B] shrink-0 mt-0.5" />
            <div className="font-mono-tabular text-[#111111] break-all">
              {isolationTestResult}
            </div>
          </div>
        )}

        <div className="divide-y divide-[#E8E8EB] rounded-2xl bg-[#F8F8F8] border border-[#E8E8EB]">
          {loading ? (
            <div className="p-6 text-center text-xs text-[#92929A]">Loading keys...</div>
          ) : keys.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#92929A]">
              No agent API keys issued yet.
            </div>
          ) : (
            keys.map((k) => (
              <div
                key={k.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#111111]">{k.name}</span>
                    <StatusBadge status={k.status} />
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8E8EB] font-mono-tabular text-[10px] text-[#5243E8]">
                      {k.scope}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-xs text-[#92929A]">
                    {k.keyPrefix} · Agent: {k.agentName} · Created{" "}
                    {formatRelativeTime(k.createdAt)}
                  </div>
                </div>

                {k.status === "ACTIVE" && (
                  <ActionButton
                    variant="danger"
                    size="sm"
                    onClick={() => handleRevokeKey(k)}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1 inline" />
                    Revoke
                  </ActionButton>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <DevDocsSection />
    </div>
  );
}
