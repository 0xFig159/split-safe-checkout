import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
  ConnectButton,
} from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import { useDemo } from "../DemoMode.tsx";

// Default Package ID — replace after deploy
const DEFAULT_PKG = "0x0";

type CheckoutData = {
  id: string;
  merchant: string;
  totalAmount: string;
  shareAmount: string;
  numParticipants: number;
  paidBitmap: number[];
  participants: string[];
  deadline: string;
  status: number;
  created_at: string;
};

const DEMO_MERCHANT = "0x1234567890abcdef1234567890abcdef12345678";
const DEMO_PARTICIPANTS = [
  "0xabcdabcdabcdabcdabcdabcdabcdabcdabcdabcd",
  "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
  "0xcafebabecafebabecafebabecafebabecafebabe",
];

function Console() {
  const { t } = useTranslation();
  const { isDemo } = useDemo();
  const account = useCurrentAccount();
  const client = useSuiClient();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  const [demoDeadline, setDemoDeadline] = useState(Date.now() + 10 * 60 * 1000);
  useEffect(() => {
    if (!isDemo) return;
    const id = setInterval(() => setDemoDeadline(Date.now() + 10 * 60 * 1000), 30_000);
    return () => clearInterval(id);
  }, [isDemo]);

  const demoCheckout: CheckoutData = {
    id: "0x9876543210fedcba9876543210fedcba98765432",
    merchant: DEMO_MERCHANT,
    totalAmount: "300000000000",
    shareAmount: "100000000000",
    numParticipants: 3,
    paidBitmap: [1, 1, 0],
    participants: DEMO_PARTICIPANTS,
    deadline: String(demoDeadline),
    status: 0,
    created_at: String(Date.now() - 2 * 60 * 1000),
  };

  // Create form state
  const [pkgId, setPkgId] = useState(DEFAULT_PKG);
  const [participantsStr, setParticipantsStr] = useState("");
  const [totalSui, setTotalSui] = useState("");
  const [deadlineMin, setDeadlineMin] = useState("30");
  const [creating, setCreating] = useState(false);

  // Lookup state
  const [lookupId, setLookupId] = useState("");
  const [checkout, setCheckout] = useState<CheckoutData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [txStatus, setTxStatus] = useState("");

  const parseCheckoutObject = (obj: unknown): CheckoutData | null => {
    try {
      const o = obj as Record<string, unknown>;
      const content = o.content as Record<string, unknown> | undefined;
      const fields = content?.fields as Record<string, unknown> | undefined;
      if (!fields) return null;
      const paidBitmap = (fields.paid_bitmap as number[]) ?? [];
      return {
        id: ((fields.id as Record<string, unknown>)?.id as string) ?? "",
        merchant: fields.merchant as string,
        totalAmount: String(fields.total_amount ?? "0"),
        shareAmount: String(fields.share_amount ?? "0"),
        numParticipants: Number(fields.num_participants ?? 0),
        paidBitmap,
        participants: (fields.participants as string[]) ?? [],
        deadline: String(fields.deadline ?? "0"),
        status: Number(fields.status ?? 0),
        created_at: String(fields.created_at ?? "0"),
      };
    } catch {
      return null;
    }
  };

  const handleLookup = async () => {
    if (!lookupId) return;
    setLoading(true);
    setError("");
    setCheckout(null);
    try {
      const res = await client.getObject({
        id: lookupId,
        options: { showContent: true },
      });
      const data = res.data ? parseCheckoutObject(res.data) : null;
      if (data) {
        setCheckout(data);
      } else {
        setError(t("console.error_not_found"));
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    if (!account) return;
    const parts = participantsStr
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 1) {
      setError(t("console.error_no_participants"));
      return;
    }
    const totalMist = BigInt(Math.round(Number(totalSui) * 1_000_000_000));
    if (totalMist <= 0) {
      setError(t("console.error_no_amount"));
      return;
    }
    if (totalMist % BigInt(parts.length) !== 0n) {
      setError(t("console.error_not_divisible"));
      return;
    }
    const deadlineMs = Date.now() + Number(deadlineMin) * 60 * 1000;

    setCreating(true);
    setError("");
    setTxStatus("");

    const tx = new Transaction();
    tx.moveCall({
      target: `${pkgId}::checkout::create_checkout`,
      arguments: [
        tx.pure.vector(`address`, parts),
        tx.pure.u64(totalMist.toString()),
        tx.pure.u64(deadlineMs.toString()),
        tx.object.clock(),
      ],
    });

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (result) => {
          setTxStatus(t("console.success_created", { digest: result.digest }));
          setCreating(false);
        },
        onError: (err) => {
          setError(String(err));
          setCreating(false);
        },
      },
    );
  };

  const handlePay = (index: number) => {
    if (!account || !checkout) return;
    const shareMist = BigInt(checkout.shareAmount);
    setError("");
    setTxStatus("");

    const tx = new Transaction();
    const coin = tx.splitCoins(tx.gas, [tx.pure.u64(shareMist.toString())]);
    tx.moveCall({
      target: `${pkgId}::checkout::pay_share`,
      arguments: [
        tx.object(checkout.id),
        tx.pure.u8(index),
        coin,
        tx.object.clock(),
      ],
    });

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (result) => {
          setTxStatus(t("console.success_paid", { digest: result.digest }));
          handleLookup();
        },
        onError: (err) => {
          setError(String(err));
        },
      },
    );
  };

  const handleClaim = () => {
    if (!account || !checkout) return;
    setError("");
    setTxStatus("");

    const tx = new Transaction();
    tx.moveCall({
      target: `${pkgId}::checkout::claim`,
      arguments: [tx.object(checkout.id)],
    });

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (result) => {
          setTxStatus(t("console.success_claimed", { digest: result.digest }));
          handleLookup();
        },
        onError: (err) => setError(String(err)),
      },
    );
  };

  const handleRefund = () => {
    if (!account || !checkout) return;
    setError("");
    setTxStatus("");

    const tx = new Transaction();
    tx.moveCall({
      target: `${pkgId}::checkout::timeout_refund`,
      arguments: [tx.object(checkout.id), tx.object("0x6")],
    });

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (result) => {
          setTxStatus(t("console.success_refunded", { digest: result.digest }));
          handleLookup();
        },
        onError: (err) => setError(String(err)),
      },
    );
  };

  const statusLabel = (s: number) => {
    switch (s) {
      case 0: return t("console.status_open");
      case 1: return t("console.status_complete");
      case 2: return t("console.status_refunded");
      default: return t("console.status_unknown", { code: s });
    }
  };

  if (!account && !isDemo) {
    return (
      <div className="page console">
        <h1>{t("console.title")}</h1>
        <p className="page-desc">{t("console.connect_prompt")}</p>
        <div className="connect-prompt">
          <ConnectButton />
        </div>
      </div>
    );
  }

  if (isDemo && !account) {
    const countdown = Math.max(0, Math.round((Number(demoCheckout.deadline) - Date.now()) / 1000));
    const countdownMin = Math.floor(countdown / 60);
    const countdownSec = countdown % 60;
    return (
      <div className="page console">
        <h1>{t("console.title")}</h1>
        <p className="page-desc">
          🧪 <strong>Demo Mode</strong> — {t("console.connected_as")} <code>{DEMO_MERCHANT.slice(0, 10)}...</code>
        </p>
        <div className="console-row">
          <div className="panel">
            <h2>{t("console.detail_title")}</h2>
            <table className="detail-table">
              <tbody>
                <tr><td>{t("console.detail_status")}</td><td><span className="status-badge status-0">{t("console.status_open")}</span></td></tr>
                <tr><td>{t("console.detail_merchant")}</td><td className="mono">{DEMO_MERCHANT.slice(0, 10)}...</td></tr>
                <tr><td>{t("console.detail_total")}</td><td>300 SUI</td></tr>
                <tr><td>{t("console.detail_share")}</td><td>100 SUI</td></tr>
                <tr><td>{t("console.detail_paid")}</td><td>2/3</td></tr>
                <tr><td>{t("console.detail_deadline")}</td><td>≈ {countdownMin}:{String(countdownSec).padStart(2, "0")} remaining</td></tr>
              </tbody>
            </table>
            <h4>{t("console.participants_title")}</h4>
            <div className="participant-list">
              {DEMO_PARTICIPANTS.map((addr, i) => {
                const paid = demoCheckout.paidBitmap[i] === 1;
                return (
                  <div key={i} className={`participant-row${paid ? " paid" : ""}`}>
                    <span className="participant-idx">#{i}</span>
                    <span className="mono">{addr.slice(0, 8)}...</span>
                    <span className="participant-status">{paid ? `✅ ${t("console.status_paid")}` : `⏳ ${t("console.status_pending")}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page console">
      <h1>{t("console.title")}</h1>
      <p className="page-desc">
        {t("console.connected_as")} <code>{account!.address.slice(0, 10)}...</code>
      </p>

      <div className="console-row">
        {/* Create Checkout */}
        <div className="panel">
          <h2>{t("console.create_title")}</h2>
          <label className="field">
            <span>{t("console.pkg_id")}</span>
            <input value={pkgId} onChange={(e) => setPkgId(e.target.value)} />
          </label>
          <label className="field">
            <span>{t("console.total_sui")}</span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              placeholder="3"
              value={totalSui}
              onChange={(e) => setTotalSui(e.target.value)}
            />
          </label>
          <label className="field">
            <span>{t("console.deadline_label")}</span>
            <input
              type="number"
              min="1"
              value={deadlineMin}
              onChange={(e) => setDeadlineMin(e.target.value)}
            />
          </label>
          <label className="field">
            <span>{t("console.participants_label")}</span>
            <textarea
              rows={3}
              placeholder={`0x...`}
              value={participantsStr}
              onChange={(e) => setParticipantsStr(e.target.value)}
            />
          </label>
          <button className="btn btn-accent" onClick={handleCreate} disabled={creating}>
            {creating ? t("console.creating") : t("console.create_btn")}
          </button>
        </div>

        {/* Lookup Checkout */}
        <div className="panel">
          <h2>{t("console.lookup_title")}</h2>
          <label className="field">
            <span>{t("console.checkout_obj_id")}</span>
            <input
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="0x..."
            />
          </label>
          <button className="btn" onClick={handleLookup} disabled={loading || !lookupId}>
            {loading ? t("console.loading") : t("console.lookup_btn")}
          </button>

          {error && <div className="error-banner">{error}</div>}
          {txStatus && <div className="success-banner">{txStatus}</div>}

          {/* Checkout Detail */}
          {checkout && (
            <div className="checkout-detail">
              <h3>{t("console.detail_title")}</h3>
              <table className="detail-table">
                <tbody>
                  <tr><td>{t("console.detail_status")}</td><td><span className={`status-badge status-${checkout.status}`}>{statusLabel(checkout.status)}</span></td></tr>
                  <tr><td>{t("console.detail_merchant")}</td><td className="mono">{checkout.merchant.slice(0, 10)}...</td></tr>
                  <tr><td>{t("console.detail_total")}</td><td>{Number(checkout.totalAmount) / 1_000_000_000} SUI</td></tr>
                  <tr><td>{t("console.detail_share")}</td><td>{Number(checkout.shareAmount) / 1_000_000_000} SUI</td></tr>
                  <tr><td>{t("console.detail_paid")}</td><td>{checkout.paidBitmap.filter(Boolean).length}/{checkout.numParticipants}</td></tr>
                  <tr><td>{t("console.detail_deadline")}</td><td>{new Date(Number(checkout.deadline)).toLocaleString()}</td></tr>
                </tbody>
              </table>

              {/* Participants list */}
              <h4>{t("console.participants_title")}</h4>
              <div className="participant-list">
                {checkout.participants.map((addr, i) => {
                  const paid = checkout.paidBitmap[i] === 1;
                  return (
                    <div key={i} className={`participant-row${paid ? " paid" : ""}`}>
                      <span className="participant-idx">#{i}</span>
                      <span className="mono">{addr.slice(0, 8)}...</span>
                      <span className="participant-status">{paid ? `✅ ${t("console.status_paid")}` : `⏳ ${t("console.status_pending")}`}</span>
                      {!paid && checkout.status === 0 && (
                        <button className="btn btn-sm" onClick={() => handlePay(i)}>
                          {t("console.pay_btn")}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Actions */}
              {checkout.status === 0 && (
                <div className="checkout-actions">
                  {account!.address === checkout.merchant && (
                    <button className="btn btn-accent" onClick={handleClaim}>
                      {t("console.claim_btn")}
                    </button>
                  )}
                  <button className="btn btn-outline" onClick={handleRefund}>
                    {t("console.refund_btn")}
                  </button>
                </div>
              )}
            </div>
          )}

          {!checkout && !loading && !error && (
            <p className="empty-state">{t("console.empty_lookup")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Console;
