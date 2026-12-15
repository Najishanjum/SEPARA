import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#36B88A]/12 text-[#1D855F] border-[#36B88A]/30",
  EXECUTED: "bg-[#36B88A]/12 text-[#1D855F] border-[#36B88A]/30",
  APPROVED: "bg-[#6254F4]/12 text-[#5243E8] border-[#6254F4]/25",
  AUTO_APPROVED: "bg-[#36B88A]/12 text-[#1D855F] border-[#36B88A]/30",
  PENDING: "bg-[#F2B84B]/16 text-[#9B6A12] border-[#F2B84B]/35",
  PENDING_APPROVAL: "bg-[#F2B84B]/16 text-[#9B6A12] border-[#F2B84B]/35",
  HUMAN_APPROVAL_REQUIRED: "bg-[#F2B84B]/16 text-[#9B6A12] border-[#F2B84B]/35",
  PAUSED: "bg-[#F2B84B]/16 text-[#9B6A12] border-[#F2B84B]/35",
  REJECTED: "bg-[#E96C75]/12 text-[#C2414B] border-[#E96C75]/30",
  REVOKED: "bg-[#E96C75]/12 text-[#C2414B] border-[#E96C75]/30",
  FAILED: "bg-[#E96C75]/12 text-[#C2414B] border-[#E96C75]/30",
  EXPIRED: "bg-[#F8F8F8] text-[#55545A] border-[#E8E8EB]",
  INFO: "bg-[#6254F4]/10 text-[#5243E8] border-[#6254F4]/25",
  LOW: "bg-[#36B88A]/10 text-[#1D855F] border-[#36B88A]/25",
  MEDIUM: "bg-[#F2B84B]/16 text-[#9B6A12] border-[#F2B84B]/35",
  HIGH: "bg-[#E96C75]/12 text-[#C2414B] border-[#E96C75]/30",
  CRITICAL: "bg-[#E96C75]/18 text-[#B72C37] border-[#E96C75]/45",
};

const LABELS: Record<string, string> = {
  PENDING_APPROVAL: "Pending",
  HUMAN_APPROVAL_REQUIRED: "Human Approval",
  AUTO_APPROVED: "Auto-Approved",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const normalized = status.toUpperCase();
  const style = STATUS_STYLES[normalized] ?? "bg-[#F8F8F8] text-[#55545A] border-[#E8E8EB]";
  const label = LABELS[normalized] ?? status.replace(/_/g, " ");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10.5px] font-medium tracking-[0.06em] uppercase font-mono-tabular whitespace-nowrap",
        style,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      {label}
    </span>
  );
}

export function DemoBadge({
  label = "SIMULATION",
  dark = false,
}: {
  label?: string;
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono-tabular text-[10px] uppercase tracking-[0.1em]",
        dark
          ? "border-white/10 bg-[#25242D] text-[#A6A4AE]"
          : "border-[#E8E8EB] bg-white text-[#55545A]"
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#36B88A]" />
      {label}
    </span>
  );
}
