import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, type ListingType } from "@/lib/constants";

export function RequestDialog({ itemId, type, trigger }: { itemId: string; type: ListingType; trigger: ReactNode }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [offer, setOffer] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_request", { _item: itemId, _message: message, _offer: offer });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Request sent. The owner has been notified.");
      setOpen(false);
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request this item</DialogTitle>
          <DialogDescription>The owner reviews your request and can accept or decline it.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
          {type === "exchange" && (
            <div className="space-y-1.5">
              <Label htmlFor="req-offer">What can you offer in exchange?</Label>
              <Input id="req-offer" required maxLength={300} value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="e.g. A set of story books in good condition" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="req-message">Message to the owner (optional)</Label>
            <Textarea id="req-message" maxLength={500} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Say why you'd like it and when you could collect it." />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send request"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const REASONS = ["Misleading or fake listing", "Prohibited or unsafe item", "Spam or scam", "Abusive behaviour", "Something else"];

export function ReportDialog({ itemId, userId, reporterId, trigger }: { itemId?: string; userId?: string; reporterId: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0] ?? "");
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("reports").insert({ reporter_id: reporterId, item_id: itemId ?? null, reported_user_id: userId ?? null, reason, details: details.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Report sent to the administrators."); setOpen(false); setDetails(""); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report {itemId ? "this listing" : "this member"}</DialogTitle>
          <DialogDescription>Reports are reviewed by administrators and are not shown to the other member.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-details">Details (optional)</Label>
            <Textarea id="report-details" maxLength={1000} rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" variant="destructive" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send report"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
