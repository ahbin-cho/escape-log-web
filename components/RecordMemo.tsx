import type { EscapeRecord } from "@/lib/store";

// 기록의 "나만 보는 메모"(비공개·스포 OK). 내 기록 화면(목록·달력·다이어리·책장)에서만 쓴다.
// 모두의 후기·테마 후기에는 메모가 빠진 공개 뷰만 읽으므로 여기 말고는 나가지 않는다.
export default function RecordMemo({ record, className = "" }: { record: EscapeRecord; className?: string }) {
  if (!record.memo?.trim()) return null;
  return (
    <p className={`whitespace-pre-line rounded-lg border border-line bg-panel p-3 text-sm text-cream/85 [word-break:keep-all] ${className}`}>
      <span className="mb-1 block text-[11px] font-extrabold text-cream/70">나만 보는 메모</span>
      {record.memo}
    </p>
  );
}
