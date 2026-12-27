"use client";

import { useState } from "react";
import type { KnowledgeAnswerEvidence } from "@/types/knowledge";

interface Props {
  evidence: KnowledgeAnswerEvidence;
  busy: boolean;
  onConfirm: (facts: string) => void;
}

export function KnowledgeEvidenceReview({
  evidence,
  busy,
  onConfirm,
}: Props) {
  const candidates = evidence.candidates ?? [];

  const [selected, setSelected] = useState<number[]>([]);
  const [channel, setChannel] = useState("");
  const [fees, setFees] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const conflict =
    evidence.status === "conflicting_information";

  function toggle(index: number) {
    setConfirmed(false);

    setSelected(previous =>
      previous.includes(index)
        ? previous.filter(value => value !== index)
        : [...previous, index]
    );
  }

  const facts = [
    ...candidates
      .filter((_, index) => selected.includes(index))
      .map(item =>
        `${item.item}: ${item.amount} ${item.currency}. Sales channel: ${channel}.`
      ),
    fees.trim() ? `Additional fees: ${fees.trim()}` : "",
  ].filter(Boolean).join("\n");

  return (
    <section className="my-3 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
      <div>
        <h4 className="font-semibold text-indigo-800">
          Review external business information
        </h4>
        <p className="mt-1 text-slate-600">
          These results come from public websites.
          Verify them before using them in your answer.
        </p>
      </div>

      {conflict && (
        <p role="alert" className="rounded-lg bg-amber-50 p-2 text-amber-800">
          Conflicting information was found.
          Enter the correct information manually below.
        </p>
      )}

      {candidates.map((item, index) => (
        <div
          key={index}
          className="rounded-lg border border-slate-200 bg-white p-3"
        >
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-1 accent-indigo-600"
              checked={selected.includes(index)}
              disabled={busy || conflict}
              onChange={() => toggle(index)}
            />
            <span className="min-w-0 flex-1 break-words">
              <span className="font-medium text-slate-800">
                {item.item}
              </span>
              <span className="mt-1 block font-semibold text-indigo-700">
                {item.amount.toLocaleString()} {item.currency}
              </span>
              <span className="mt-1 block text-slate-500">
                External price — not yet confirmed
              </span>
            </span>
          </label>

          {item.source_url.startsWith("https://") && (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block break-all text-indigo-600 underline"
            >
              View original source
            </a>
          )}
        </div>
      ))}

      {!candidates.length && (
        <p className="text-slate-600">
          Review the research sources and enter the
          relevant confirmed business facts below.
        </p>
      )}

      {candidates.length > 0 && !conflict && (
        <>
          <label className="block font-medium text-slate-700">
            Confirm sales channel
            <select
              value={channel}
              disabled={busy}
              onChange={event => {
                setChannel(event.target.value);
                setConfirmed(false);
              }}
              className="mt-1 block w-full rounded-lg border border-slate-200 bg-white p-2"
            >
              <option value="">Select sales channel</option>
              <option value="in-store">In-store prices</option>
              <option value="delivery">Delivery prices</option>
              <option value="official website">
                Official website prices
              </option>
            </select>
          </label>

          <label className="block font-medium text-slate-700">
            Confirm additional fees, or enter none
            <input
              value={fees}
              maxLength={200}
              disabled={busy}
              onChange={event => {
                setFees(event.target.value);
                setConfirmed(false);
              }}
              placeholder="Delivery fees, service fees, or none"
              className="mt-1 block w-full rounded-lg border border-slate-200 bg-white p-2"
            />
          </label>

          <label className="flex items-start gap-2 text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy}
              className="mt-1 accent-indigo-600"
              onChange={event =>
                setConfirmed(event.target.checked)
              }
            />
            I confirm that the selected prices, sales
            channel and additional fees are accurate.
          </label>

          <button
            type="button"
            disabled={
              busy ||
              !confirmed ||
              !selected.length ||
              !channel ||
              !fees.trim() ||
              facts.length > 2000
            }
            onClick={() => onConfirm(facts)}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white disabled:opacity-50"
          >
            Confirm and generate answer
          </button>

          {facts.length > 2000 && (
            <p className="text-red-600">
              Select fewer items. The confirmed information
              must not exceed 2,000 characters.
            </p>
          )}
        </>
      )}
    </section>
  );
}
