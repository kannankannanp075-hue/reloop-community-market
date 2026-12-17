import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { USER_TYPES, type UserType } from "@/lib/constants";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Register | ReUse Connect" }, { name: "description", content: "Create your free ReUse Connect account." }] }),
  component: Register,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().regex(/^[0-9+ -]{7,15}$/, "Enter a valid mobile number"),
  city: z.string().trim().min(2, "Enter your city").max(80),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

const FIELDS = [
  { key: "full_name", label: "Full Name", type: "text", auto: "name" },
  { key: "email", label: "Email Address", type: "email", auto: "email" },
  { key: "phone", label: "Mobile Number", type: "tel", auto: "tel" },
  { key: "city", label: "Location (city)", type: "text", auto: "address-level2" },
  { key: "password", label: "Password", type: "password", auto: "new-password" },
  { key: "confirm", label: "Confirm Password", type: "password", auto: "new-password" },
] as const;

function Register() {
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", city: "", password: "", confirm: "" });
  const [userType, setUserType] = useState<UserType>("individual");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    const v = parsed.data;
    const { data, error } = await supabase.auth.signUp({
      email: v.email, password: v.password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: v.full_name, phone: v.phone, city: v.city, user_type: userType } },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data.user && data.user.identities?.length === 0) { toast.error("An account with this email already exists. Please log in."); return; }
    setSentTo(v.email);
  };

  if (sentTo) {
    return (
      <div className="container-page flex justify-center py-14">
        <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-soft">
          <MailCheck className="mx-auto size-12 text-emerald" />
          <h1 className="mt-4 text-2xl font-bold">Check your email</h1>
          <p className="mt-2 text-muted-foreground">We sent a confirmation link to {sentTo}. Open it to verify your account, then log in.</p>
          <Button asChild className="mt-6"><Link to="/login">Go to login</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page flex justify-center py-14">
      <form noValidate className="w-full max-w-lg space-y-4 rounded-3xl border bg-card p-7 shadow-soft" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div>
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="text-sm text-muted-foreground">Free for individuals, students and NGOs.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={f.key}>{f.label}</Label>
              <Input id={f.key} type={f.type} autoComplete={f.auto} value={form[f.key]} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} />
              {errors[f.key] && <p className="text-sm text-destructive">{errors[f.key]}</p>}
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label>User Type</Label>
          <Select value={userType} onValueChange={(v) => setUserType(v as UserType)}>
            <SelectTrigger aria-label="User Type"><SelectValue /></SelectTrigger>
            <SelectContent>{(Object.keys(USER_TYPES) as UserType[]).map((k) => <SelectItem key={k} value={k}>{USER_TYPES[k]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Creating account…" : "Register"}</Button>
        <p className="text-center text-sm text-muted-foreground">Already registered? <Link to="/login" className="font-semibold text-primary hover:underline">Login</Link></p>
      </form>
    </div>
  );
}
