"use client";

import LogoLoop from "./reactbits/LogoLoop";

// The kind of thing a visitor asks an agent to do. Examples, not data about anyone.
const TASKS = [
  "“Book a refundable room under $180 a night.”",
  "“Ask for a refund on my last order.”",
  "“Start the monthly plan for 5 seats.”",
  "“Open a support ticket about my invoice.”",
  "“Change the email on my account.”",
  "“Find the cheapest flexible rate.”",
];

export default function TaskTicker() {
  return (
    <section aria-labelledby="tasks-heading" className="relative border-t border-line py-10">
      <h2 id="tasks-heading" className="px-6 text-center text-[15px] font-medium text-muted">
        What your visitors may soon ask their agents to do on your site
      </h2>
      <LogoLoop
        className="mt-6"
        ariaLabel="Example tasks"
        logos={TASKS.map((task) => ({
          node: (
            <span className="block whitespace-nowrap rounded-full border border-line-2 bg-panel px-5 py-3 text-[15px] font-medium text-ink-2">
              {task}
            </span>
          ),
          ariaLabel: task,
        }))}
        speed={45}
        gap={14}
        logoHeight={48}
        hoverSpeed={0}
        fadeOut
        fadeOutColor="var(--bg)"
      />
    </section>
  );
}
