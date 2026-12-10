"use client";
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/crm/modal";
import { safeFetch } from "@/lib/api-response";

type Review = {
  firstScheduledAt: string | null;
  durationDays: number;
  token: string;
  ready: boolean;
  issues: string[];
  channels: string[];
  audienceCount: number;
  eligibleCount: number;
  attentionCount: number;
  stepCount: number;
  timezone: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt: string;
};
type SequenceItem = {
  id: string;
  timing: string;
  title: string;
  channel: string;
};

export function GuidedLaunch({
  open,
  onClose,
  onAddContacts,
  onLaunched,
  campaignId,
  name,
  count,
  sequence,
  reviewOnly,
}: {
  open: boolean;
  onClose: () => void;
  onAddContacts: () => void;
  onLaunched: () => void;
  campaignId: string;
  name: string;
  count: number;
  sequence: SequenceItem[];
  reviewOnly: boolean;
}) {
  const [step, setStep] = useState(0),
    [review, setReview] = useState<Review | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    if (open) {
      setStep(0);
      setReview(null);
      setError("");
      setConfirmed(false);
      setUncertain(false);
    }
  }, [open]);
  const inspect = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await safeFetch<Review>(
        `/api/campaigns/${campaignId}/launch-review`,
      );
      if (!r.success)
        throw Error(
          "Campaign setup could not be reviewed. Please retry or contact MyARI support.",
        );
      setReview(r.data);
      setStep(1);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Review unavailable. Your campaign is unchanged.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const launch = async () => {
    if (lock.current || !review?.ready || !confirmed || uncertain) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await safeFetch(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          liveLaunched: true,
          launchReviewToken: review.token,
        }),
      });
      if (!r.success)
        throw Error(
          "Launch was not confirmed. Close this review and check the campaign’s current status before trying again.",
        );
      onLaunched();
    } catch (e) {
      setUncertain(true);
      setError(
        e instanceof Error
          ? e.message
          : "Launch could not be confirmed. Review status before retrying.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={reviewOnly ? "Review campaign setup" : "Launch your campaign"}
      description={name}
      size="lg"
      className="campaign-launch-modal"
      useSelectedBrandKit
      footer={
        <div className="campaign-studio-actions">
          <button disabled={busy} onClick={onClose}>
            {reviewOnly ? "Close" : "Cancel"}
          </button>
          {step > 0 && (
            <button
              disabled={busy}
              onClick={() => {
                setStep(step - 1);
                setConfirmed(false);
              }}
            >
              Back
            </button>
          )}
          {step === 0 ? (
            <button
              className="campaign-studio-primary"
              disabled={busy}
              onClick={() => void inspect()}
            >
              {busy ? "Reviewing…" : "Review campaign"}
            </button>
          ) : reviewOnly ? null : step === 1 ? (
            <button
              className="campaign-studio-primary"
              disabled={busy || !review}
              onClick={() => setStep(2)}
            >
              Continue to confirmation
            </button>
          ) : (
            <button
              className="campaign-studio-primary"
              disabled={busy || !confirmed || !review?.ready || uncertain}
              onClick={() => void launch()}
            >
              {busy ? "Confirming launch…" : "Launch Campaign"}
            </button>
          )}
        </div>
      }
    >
      <ol className="campaign-launch-progress" aria-label="Launch steps">
        {(reviewOnly
          ? ["Audience", "Review"]
          : ["Audience", "Review", "Confirm & launch"]
        ).map((label, i) => (
          <li key={label} aria-current={step === i ? "step" : undefined}>
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      {error && <p role="alert">{error}</p>}
      {step === 0 ? (
        <section>
          <h3>Your campaign audience</h3>
          <p>
            {count} enrolled {count === 1 ? "contact" : "contacts"}. Adding
            contacts does not launch this campaign.
          </p>
          <button onClick={onAddContacts}>
            Select contacts or contact groups
          </button>
          <p>
            Review permissions and contacts needing attention in the Audience
            tab. No one is selected automatically.
          </p>
        </section>
      ) : (
        review && (
          <section>
            <h3>{step === 1 ? "Review your setup" : "Your final summary"}</h3>
            <dl className="campaign-launch-facts">
              <div>
                <dt>Duration</dt>
                <dd>{review.durationDays} days</dd>
              </div>
              <div>
                <dt>Start</dt>
                <dd>
                  {review.firstScheduledAt
                    ? new Date(review.firstScheduledAt).toLocaleString()
                    : "After launch, using the saved schedule"}
                </dd>
              </div>
              <div>
                <dt>Steps</dt>
                <dd>{review.stepCount}</dd>
              </div>
              <div>
                <dt>Channels</dt>
                <dd>{review.channels.join(", ") || "None"}</dd>
              </div>
              <div>
                <dt>Contacts ready</dt>
                <dd>{review.eligibleCount}</dd>
              </div>
              <div>
                <dt>Need attention</dt>
                <dd>{review.attentionCount}</dd>
              </div>
              <div>
                <dt>Time zone</dt>
                <dd>{review.timezone}</dd>
              </div>
              <div>
                <dt>Quiet hours</dt>
                <dd>
                  {review.quietHoursStart}–{review.quietHoursEnd}
                </dd>
              </div>
            </dl>
            {step === 1 && (
              <details className="campaign-launch-sequence">
                <summary>Review the saved sequence</summary>
                <ol>
                  {sequence.map((item) => (
                    <li key={item.id}>
                      <strong>{item.timing}</strong> · {item.title}{" "}
                      <span>({item.channel})</span>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <p>
              Uses the saved sequence and existing enrollment schedule. Due
              steps may begin after confirmation; future steps retain their
              saved timing. No steps are excluded or substituted.
            </p>
            <p>
              Existing plan allowances and provider usage charges apply. No new
              registration, number or subscription is purchased here. Usage and
              consent are checked again before each delivery.
            </p>
            {review.issues.length ? (
              <div role="status">
                <h4>
                  {reviewOnly
                    ? "Setup details to review"
                    : "Complete setup before launch"}
                </h4>
                <ul>
                  {review.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
                {!reviewOnly && (
                  <p>
                    This campaign stays unlaunched. You can edit and explicitly
                    approve a different sequence; MyARI will not silently remove
                    unavailable channels.
                  </p>
                )}
              </div>
            ) : (
              <p role="status">
                {reviewOnly
                  ? "Setup review complete."
                  : "Ready for your confirmation."}
              </p>
            )}
            {step === 2 && (
              <label className="campaign-launch-consent">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={!review.ready || busy}
                />
                I approve this audience, saved sequence, schedule and applicable
                usage charges, and authorize launch.
              </label>
            )}
          </section>
        )
      )}
    </Modal>
  );
}
