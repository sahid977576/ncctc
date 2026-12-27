import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/ui";
import { PlanGrid } from "@/components/site/PlanGrid";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { subscriptionGrantsAccess, subscriptionRenews } from "@/lib/billing";
import { cancelMySubscription, confirmSubscription, refreshMyPlan, startSubscription } from "@/lib/billing.functions";
import { showDate } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

interface CheckoutOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  handler: () => void;
  modal: { ondismiss: () => void };
}
interface CheckoutInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (res: { error?: { description?: string } }) => void) => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => CheckoutInstance;
  }
}

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = CHECKOUT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("CHECKOUT_LOAD"));
    document.head.appendChild(s);
  });
}

export function BillingPanel({ contractor, isOwner }: { contractor: Tables<"contractors">; isOwner: boolean }) {
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const start = useServerFn(startSubscription);
  const confirm = useServerFn(confirmSubscription);
  const cancel = useServerFn(cancelMySubscription);
  const refresh = useServerFn(refreshMyPlan);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [askCancel, setAskCancel] = useState(false);

  const subs = useQuery({
    queryKey: ["subscriptions", contractor.id],
    queryFn: async () => {
      const r = await supabase
        .from("subscriptions")
        .select("id,plan_code,status,current_end,cancel_at_cycle_end,razorpay_subscription_id,created_at")
        .eq("contractor_id", contractor.id)
        .neq("status", "created")
        .order("created_at", { ascending: false })
        .limit(10);
      if (r.error) throw r.error;
      return r.data;
    },
    enabled: isOwner,
  });
  const current = (subs.data ?? []).find((s) => subscriptionGrantsAccess(s.status, s.current_end));

  function reload() {
    void qc.invalidateQueries({ queryKey: ["session"] });
    void qc.invalidateQueries({ queryKey: ["subscriptions", contractor.id] });
  }

  // An ended plan whose paid period has passed drops back to Free the next time the owner opens this page.
  const expired = contractor.plan_expires_at !== null && new Date(contractor.plan_expires_at).getTime() <= Date.now();
  const refreshPlan = useMutation({ mutationFn: () => refresh(), onSuccess: reload });
  const runRefresh = refreshPlan.mutate;
  useEffect(() => {
    if (isOwner && expired) runRefresh();
  }, [isOwner, expired, runRefresh]);

  const finish = useMutation({
    mutationFn: (subscriptionId: string) => confirm({ data: { subscriptionId } }),
    onSuccess: (r) => {
      setBusyPlan(null);
      reload();
      if (!r.ok) {
        toast.error(
          t(
            "We could not check the payment just now. Your plan will update by itself once Razorpay confirms it.",
            "এই মুহূর্তে পেমেন্ট যাচাই করা যায়নি। Razorpay নিশ্চিত করলে প্ল্যান নিজে থেকেই আপডেট হবে।",
          ),
        );
      } else if (subscriptionRenews(r.status)) {
        toast.success(t("Payment confirmed. Your plan is active.", "পেমেন্ট নিশ্চিত হয়েছে। আপনার প্ল্যান চালু।"));
      } else if (r.status === "authenticated") {
        toast.message(
          t(
            "Autopay approved. Your plan turns on as soon as the first charge goes through.",
            "অটোপে অনুমোদিত। প্রথম চার্জ সফল হলেই প্ল্যান চালু হবে।",
          ),
        );
      } else {
        toast.message(t("Payment was not completed. Your plan is unchanged.", "পেমেন্ট সম্পূর্ণ হয়নি। আপনার প্ল্যান অপরিবর্তিত।"));
      }
    },
    onError: () => setBusyPlan(null),
  });

  const choose = useMutation({
    mutationFn: async (plan: { code: string; name: string }) => {
      setBusyPlan(plan.code);
      const r = await start({ data: { planCode: plan.code } });
      if (!r.ok) throw new Error(r.error);
      await loadCheckout();
      if (!window.Razorpay) throw new Error("CHECKOUT_LOAD");
      const done = () => finish.mutate(r.subscriptionId);
      const rzp = new window.Razorpay({
        key: r.keyId,
        subscription_id: r.subscriptionId,
        name: "HisabBook",
        description: `${plan.name} · ${t("monthly autopay", "মাসিক অটোপে")}`,
        prefill: {
          name: contractor.owner_name,
          ...(contractor.email ? { email: contractor.email } : {}),
          ...(contractor.phone ? { contact: contractor.phone } : {}),
        },
        theme: { color: "#2563EB" },
        handler: done,
        modal: { ondismiss: done },
      });
      rzp.on("payment.failed", (res) => {
        toast.error(res.error?.description ?? t("The payment failed.", "পেমেন্ট ব্যর্থ হয়েছে।"));
      });
      rzp.open();
    },
    onError: (e) => {
      setBusyPlan(null);
      const code = e instanceof Error ? e.message : "";
      toast.error(
        code === "ALREADY_ON_PLAN"
          ? t("You are already on this plan.", "আপনি ইতিমধ্যে এই প্ল্যানে আছেন।")
          : code === "FORBIDDEN"
            ? t("Only the business owner can change the plan.", "শুধু ব্যবসার মালিক প্ল্যান বদলাতে পারেন।")
            : code === "CHECKOUT_LOAD"
              ? t("The payment window could not open. Check your internet and try again.", "পেমেন্ট উইন্ডো খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।")
              : t("The payment could not be started. Please try again.", "পেমেন্ট শুরু করা যায়নি। আবার চেষ্টা করুন।"),
      );
    },
  });

  const stop = useMutation({
    mutationFn: (subscriptionId: string) => cancel({ data: { subscriptionId } }),
    onSuccess: (r) => {
      reload();
      if (r.ok) toast.success(t("Autopay is cancelled. No further charges will be made.", "অটোপে বাতিল হয়েছে। আর কোনো চার্জ হবে না।"));
      else toast.error(t("Autopay could not be cancelled. Please try again.", "অটোপে বাতিল করা যায়নি। আবার চেষ্টা করুন।"));
    },
    onError: () => toast.error(t("Autopay could not be cancelled. Please try again.", "অটোপে বাতিল করা যায়নি। আবার চেষ্টা করুন।")),
  });

  const renewing = current ? subscriptionRenews(current.status) && !current.cancel_at_cycle_end : false;
  let note = "";
  if (current && renewing && current.current_end) {
    note = `${t("Autopay is on. Next charge on", "অটোপে চালু। পরবর্তী চার্জ")} ${showDate(current.current_end, lang)}.`;
    if (current.status === "pending")
      note += ` ${t("The last charge failed and Razorpay is retrying. Please check your payment method.", "শেষ চার্জ ব্যর্থ হয়েছে, Razorpay আবার চেষ্টা করছে। আপনার পেমেন্ট মাধ্যম দেখুন।")}`;
  } else if (current && current.current_end) {
    note = `${t("Autopay is cancelled. Your plan stays on until", "অটোপে বাতিল। প্ল্যান চালু থাকবে")} ${showDate(current.current_end, lang)}${lang === "bn" ? " পর্যন্ত" : ""}.`;
  } else if (contractor.plan_expires_at) {
    note = `${t("Valid until", "মেয়াদ")} ${showDate(contractor.plan_expires_at, lang)}.`;
  }

  return (
    <Panel title={t("Plan", "প্ল্যান")}>
      <div className="mb-4 grid gap-3 text-sm text-muted-foreground sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <p>
          {note}{" "}
          {isOwner
            ? t(
                "Paid plans renew every month by Razorpay autopay (UPI or card). You can cancel any time.",
                "পেইড প্ল্যান প্রতি মাসে Razorpay অটোপে (UPI বা কার্ড) দিয়ে নবায়ন হয়। যেকোনো সময় বাতিল করতে পারবেন।",
              )
            : t("Only the business owner can change the plan.", "শুধু ব্যবসার মালিক প্ল্যান বদলাতে পারেন।")}
        </p>
        {isOwner && current && renewing ? (
          <Button variant="outline" onClick={() => setAskCancel(true)} disabled={stop.isPending}>
            {stop.isPending ? t("Cancelling…", "বাতিল হচ্ছে…") : t("Cancel autopay", "অটোপে বাতিল করুন")}
          </Button>
        ) : null}
      </div>
      <PlanGrid
        currentPlan={contractor.plan_code}
        {...(isOwner
          ? {
              onChoose: (plan: { code: string; name: string }) => choose.mutate(plan),
              busyPlan,
            }
          : {})}
      />
      <AlertDialog open={askCancel} onOpenChange={setAskCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Cancel autopay?", "অটোপে বাতিল করবেন?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "No further charges will be made. Your plan stays on until the end of the period you already paid for, then moves to Free.",
                "আর কোনো চার্জ হবে না। যে সময়ের টাকা দেওয়া আছে তার শেষ পর্যন্ত প্ল্যান চালু থাকবে, তারপর ফ্রি প্ল্যানে যাবে।",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Keep autopay", "অটোপে রাখুন")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (current) stop.mutate(current.razorpay_subscription_id);
              }}
            >
              {t("Cancel autopay", "অটোপে বাতিল করুন")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}
