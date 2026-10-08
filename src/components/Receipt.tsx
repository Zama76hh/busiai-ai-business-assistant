import { formatRand } from "@/lib/plans";

export type ReceiptData = {
  receiptNo: number;
  createdAt: string;
  shopName: string;
  location: string | null;
  payTo: string | null;
  paymentMethod: "cash" | "payshap";
  lines: { name: string; qty: number; price: number }[];
  total: number;
  paid?: boolean;
};

export function Receipt({ r }: { r: ReceiptData }) {
  return (
    <div className="rounded-2xl border-2 border-dashed bg-card p-4 font-mono text-sm">
      <p className="text-center font-display text-lg font-extrabold">{r.shopName}</p>
      {r.location && <p className="text-center text-xs text-muted-foreground">{r.location}</p>}
      <p className="mt-2 text-center text-xs">Receipt #{r.receiptNo} · {new Date(r.createdAt).toLocaleString()}</p>
      <div className="my-3 border-t border-dashed" />
      {r.lines.map((l, i) => (
        <div key={i} className="flex justify-between gap-2">
          <span>{l.qty}× {l.name}</span>
          <span>{formatRand(l.qty * l.price)}</span>
        </div>
      ))}
      <div className="my-3 border-t border-dashed" />
      <div className="flex justify-between font-bold"><span>TOTAL</span><span>{formatRand(r.total)}</span></div>
      <p className="mt-2 text-xs">
        Payment: {r.paymentMethod === "payshap" ? "PayShap" : "Cash"}
        {r.paid !== undefined && (r.paid ? " · PAID ✓" : " · not paid yet")}
      </p>
      {r.paymentMethod === "payshap" && r.payTo && (
        <p className="mt-1 text-xs">Send {formatRand(r.total)} by PayShap to <b>{r.payTo}</b>, reference #{r.receiptNo}</p>
      )}
      {r.paymentMethod === "cash" && <p className="mt-1 text-xs">Pay cash when you collect.</p>}
      <p className="mt-3 text-center text-[10px] text-muted-foreground">Digital receipt · busiAI</p>
    </div>
  );
}
