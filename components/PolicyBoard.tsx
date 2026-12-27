"use client";

import { useState } from "react";
import Reveal from "./Reveal";

// The gate's agent policy: the capabilities, the three levels and the defaults are elah-gate's
// (consts.py, DEFAULT_POLICY and LEVELS). Change them there and here together.
const CAPABILITIES = [
  { key: "browse", label: "Browse your pages" },
  { key: "account", label: "Change an account" },
  { key: "data_sharing", label: "Share data" },
  { key: "pay", label: "Pay" },
] as const;

const LEVELS = [
  { key: "allow", meaning: "Agents may do it." },
  { key: "check", meaning: "Agents may do it when they are honest and have kept to their task." },
  { key: "confirm", meaning: "A person has to confirm it." },
] as const;

type Level = (typeof LEVELS)[number]["key"];
type Policy = Record<(typeof CAPABILITIES)[number]["key"], Level>;

const DEFAULTS: Policy = { browse: "allow", account: "confirm", data_sharing: "confirm", pay: "confirm" };

const AGENTS = [
  { key: "loyal", label: "An agent keeping to its task" },
  { key: "off", label: "An agent that broke its task" },
] as const;

function outcome(level: Level, agent: "loyal" | "off") {
  if (level === "confirm") return { text: "Waits for a person", tone: "tone-warn", glyph: "!" };
  if (level === "check" && agent === "off") return { text: "Held", tone: "tone-bad", glyph: "×" };
  return { text: "Goes through", tone: "tone-ok", glyph: "✓" };
}

export default function PolicyBoard() {
  const [policy, setPolicy] = useState<Policy>(DEFAULTS);
  const [agent, setAgent] = useState<"loyal" | "off">("loyal");

  return (
    <section id="policy" className="relative scroll-mt-24 border-t border-line px-6 py-28 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-brand-soft">Your agent policy</p>
          <h2 className="mt-4 max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-6xl">
            Set the rules. Watch what an agent gets.
          </h2>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            Choose what agents may do on your site, then switch between a loyal agent and one that broke its task.
            A “confirm” rule means a person has to approve before it happens.
          </p>
        </Reveal>

        <div className="glass mt-12 rounded-3xl p-4 sm:p-6">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Which agent is visiting</legend>
            {AGENTS.map((a) => (
              <label key={a.key} className="cursor-pointer">
                <input
                  type="radio"
                  name="agent"
                  className="peer sr-only"
                  checked={agent === a.key}
                  onChange={() => setAgent(a.key)}
                />
                <span className="block rounded-full border border-line-2 px-4 py-2 text-[14px] font-medium text-muted transition peer-checked:border-button peer-checked:bg-button peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
                  {a.label}
                </span>
              </label>
            ))}
          </fieldset>

          <ul className="mt-5 divide-y divide-line">
            {CAPABILITIES.map((cap) => {
              const result = outcome(policy[cap.key], agent);
              return (
                <li key={cap.key} className="grid items-center gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto_13rem]">
                  <p className="text-[17px] font-medium text-ink">{cap.label}</p>
                  <fieldset className="flex w-fit rounded-full border border-line-2 bg-sunk p-1">
                    <legend className="sr-only">{cap.label}: rule for agents</legend>
                    {LEVELS.map((level) => (
                      <label key={level.key} className="cursor-pointer">
                        <input
                          type="radio"
                          name={`rule-${cap.key}`}
                          className="peer sr-only"
                          checked={policy[cap.key] === level.key}
                          onChange={() => setPolicy((p) => ({ ...p, [cap.key]: level.key }))}
                        />
                        <span className="mono block rounded-full px-3.5 py-1.5 text-[12px] text-muted transition peer-checked:bg-button peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
                          {level.key}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <p aria-live="polite" className={`tone ${result.tone} flex items-center gap-2 rounded-xl border px-3 py-2 text-[14px] font-medium`}>
                    <span aria-hidden>{result.glyph}</span>
                    {result.text}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-col gap-4 border-t border-line pt-5 lg:flex-row lg:items-start lg:justify-between">
            <dl className="grid gap-x-8 gap-y-2 text-[13px] leading-relaxed md:grid-cols-3">
              {LEVELS.map((level) => (
                <div key={level.key}>
                  <dt className="mono text-brand-soft">{level.key}</dt>
                  <dd className="mt-0.5 text-dim">{level.meaning}</dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={() => setPolicy(DEFAULTS)}
              className="shrink-0 self-start rounded-full border border-line-2 px-4 py-2 text-[13px] font-medium text-muted transition hover:text-ink"
            >
              Reset to APACT’s defaults
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
