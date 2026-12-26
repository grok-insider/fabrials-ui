"use client";

import { Fragment, memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, useAnnounce, useMediaQuery } from "@fabrials/ui";
import {
  AgentThinking,
  ChatComposer,
  ChatMessage,
  ContextMeter,
  Conversation,
  ConversationContent,
  ConversationFooter,
  ConversationScrollButton,
  CopyMessageAction,
  GenerationFrame,
  MessageActions,
  SuggestionChips,
  TaskList,
  ToolCall,
} from "@fabrials/ai-ui";
import { SENDING, WORDS_PER_FRAME, allowedRun, plan, question, refusedRun, reply, type Step } from "./agent-story";

/** What the page of a run can do with it. `rests`: it waits for the visitor, or it is over. */
export type RunKeys = { paused: boolean; rests: boolean; toggle: () => void; step: () => void };

type Run = {
  /** The step under way in the last answer, or the next one while the run is held. */
  at: number;
  frame: number;
  held: boolean;
  /** It holds after this step. */
  once: boolean;
  /** The visitor's word about the command, once given. */
  allowed?: boolean;
  /** What the visitor wrote after the first answer. */
  asked: string[];
};

const start: Run = { at: 0, frame: 0, held: false, once: false, asked: [] };
const next = (run: Run): Run => ({ ...run, at: run.at + 1, frame: 0, held: run.once, once: false });
const asks = (run: Run, step?: Step) => step?.kind === "calls" && step.asks === true && run.allowed === undefined;
const textOf = (step: Step) => (step.kind === "says" ? step.text.replaceAll("`", "") : "");

/** An agent at work as a product shows it. The run is recorded: it stops once for the visitor's word, and it ends. */
export function AgentAtWork({ onRun }: { onRun?: (keys: RunKeys) => void }) {
  const [run, setRun] = useState(start);
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const announce = useAnnounce();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  const first = run.allowed === false ? refusedRun : allowedRun;
  const steps = run.asked.length ? reply : first;
  const step = steps[run.at];
  const waits = !run.held && asks(run, step);
  const moves = step !== undefined && !waits && !run.held;
  const rests = !step || waits;
  const paused = run.held || run.once;

  // The next change of what is seen, and nothing in between. With reduced motion, all of them at once.
  useEffect(() => {
    if (!moves) return;
    if (reduced) {
      const stop = steps.findIndex((item, index) => index >= run.at && asks(run, item));
      setRun({ ...run, at: stop < 0 ? steps.length : stop, frame: 0 });
      return;
    }
    const ends = run.frame + 1 >= step.frames;
    const timer = window.setTimeout(() => setRun(ends ? next(run) : { ...run, frame: run.frame + 1 }), step.ms + (ends ? 300 : 0));
    return () => window.clearTimeout(timer);
  }, [moves, reduced, run, step, steps]);

  const toggle = useCallback(
    () => setRun((run) => (run.held || run.once ? { ...run, held: false, once: false } : { ...next(run), held: true })),
    [],
  );
  const one = useCallback(() => setRun((run) => ({ ...(run.held ? run : next(run)), held: false, once: true })), []);
  useEffect(() => onRun?.({ paused, rests, toggle, step: one }), [onRun, paused, rests, toggle, one]);

  // The words of an answer are not read out while they arrive: its end is, once.
  const said = step ? "" : textOf(steps.at(-1)!);
  useEffect(() => {
    if (said) announce(said);
  }, [announce, said, run.asked.length]);

  const decide = useCallback((allowed: boolean) => setRun((run) => (allowed ? { ...run, allowed } : next({ ...run, allowed }))), []);
  const send = (text: string) => {
    setDraft("");
    setRun({ ...start, allowed: run.allowed, asked: [...run.asked, text] });
  };

  const over = run.asked.length ? first : first.slice(0, run.at);
  return (
    <div className="@container -mt-5">
      <div className="grid gap-x-6 border-t border-separator @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        {/* The gutter of the log is outside, so its words start under the title. It is never wider than the page's own. */}
        <div className="-mx-(--gutter) h-[clamp(28rem,100svh-20rem,56rem)] [--gutter:1.25rem] @4xl:h-[clamp(28rem,100svh-14rem,56rem)] @4xl:[--gutter:1.5rem]">
          <Conversation
            className="[--fui-conversation-gutter:var(--gutter)] [--fui-page-padding:var(--gutter)]"
            stickKey={run.asked.length}
          >
            <ConversationContent ref={log} align="center" measure>
              {[question, ...run.asked].map((words, turn) => {
                const latest = turn === run.asked.length;
                const all = turn ? reply : first;
                return (
                  <Fragment key={turn}>
                    <ChatMessage from="user">{words}</ChatMessage>
                    <ChatMessage
                      from="assistant"
                      streaming={latest && moves}
                      caret={false}
                      pinActions={latest}
                      actions={
                        (!latest || !step) && (
                          <MessageActions>
                            <CopyMessageAction text={textOf(all.at(-1)!)} />
                          </MessageActions>
                        )
                      }
                    >
                      {all.slice(0, latest ? run.at + (run.held ? 0 : 1) : undefined).map((item, index) => (
                        <Shown
                          key={index}
                          step={item}
                          frame={latest && index === run.at ? run.frame : undefined}
                          waits={latest && index === run.at && waits}
                          refused={run.allowed === false}
                          onAnswer={decide}
                        />
                      ))}
                    </ChatMessage>
                  </Fragment>
                );
              })}
              {!step && !run.asked.length && (
                <SuggestionChips
                  items={[{ id: "model", label: "Is there a model behind this?" }]}
                  onSelect={({ label }) => {
                    send(label);
                    // The key goes away, and the focus would go with it.
                    log.current?.focus({ preventScroll: true });
                  }}
                />
              )}
            </ConversationContent>
            <ConversationScrollButton />
            <ConversationFooter>
              <ChatComposer
                value={draft}
                onValueChange={setDraft}
                onSubmit={send}
                submitDisabled={step !== undefined}
                placeholder="Ask for something else"
                footer="This run is recorded: no model takes part and nothing is sent."
              />
            </ConversationFooter>
          </Conversation>
        </div>
        <Beside
          task={step?.task ?? plan.length}
          still={waits ? "Waits for you" : run.held ? "Paused" : ""}
          skips={run.allowed === false}
          files={over.reduce((sum, { reads = 0 }) => sum + reads, 0)}
          talk={600 + over.length * 390 + run.asked.length * 280}
        />
      </div>
    </div>
  );
}

/** What stands beside a conversation in a product: how far the plan is, and how full the context window. */
const Beside = memo(function Beside({
  task,
  still,
  skips,
  files,
  talk,
}: {
  /** The part of the plan it is at. */
  task: number;
  /** Why nothing moves, when nothing does. */
  still: string;
  /** Tonight's hours are not sent. */
  skips: boolean;
  files: number;
  talk: number;
}) {
  return (
    <div className="grid content-start gap-8 border-t border-separator py-5 @4xl:border-s @4xl:border-t-0 @4xl:ps-6">
      <TaskList
        title="Plan"
        tasks={plan.map((title, index) => ({
          id: title,
          title,
          status: index > task || (index === task && still) ? "pending" : index === task ? "running" : skips && index === SENDING ? "skipped" : "done",
          meta: index === task ? still : undefined,
        }))}
      />
      <ContextMeter
        limit={64_000}
        parts={[
          { label: "Instructions", value: 3_400 },
          { label: "Tools", value: 5_200 },
          { label: "Files", value: files },
          { label: "Conversation", value: talk },
        ]}
      />
    </div>
  );
});

/** A step in the answer: as far as it has got, or whole once it is over. */
const Shown = memo(function Shown({
  step,
  frame,
  waits,
  refused,
  onAnswer,
}: {
  step: Step;
  frame?: number;
  waits: boolean;
  refused: boolean;
  onAnswer: (allowed: boolean) => void;
}) {
  const now = frame !== undefined;
  if (step.kind === "thinks") return now && <AgentThinking timer={false} />;
  if (step.kind === "says") return <Words text={step.text} count={now ? (frame + 1) * WORDS_PER_FRAME : undefined} more={step.more} />;
  if (step.kind === "draws")
    return (
      <GenerationFrame
        className="max-w-md"
        status={now ? "generating" : "done"}
        progress={now ? frame / (step.frames - 1) : undefined}
        aspectRatio="8 / 5"
        src="/media/quay.svg"
        alt="A small red boat tied to a stone quay at night. The scale on the wall shows that the water is low."
        prompt="The north quay at low water, at night, with the scale on its wall"
        showPrompt
        actions={["download"]}
        downloadName="north-quay.svg"
      />
    );
  const { output, error, ...call } = step.call;
  const state = step.asks && refused ? "denied" : waits ? "approval" : now ? "running" : error ? "error" : "done";
  return (
    <ToolCall
      {...call}
      state={state}
      error={error}
      output={state === "done" ? output : undefined}
      duration={step.ms}
      actions={
        waits && (
          <>
            <Button size="sm" onClick={() => onAnswer(true)}>
              Allow
            </Button>
            <Button size="sm" variant="outline" onClick={() => onAnswer(false)}>
              Don&apos;t allow
            </Button>
          </>
        )
      }
    />
  );
});

/** Words that arrive: each new one fades in, and those that are there never move. Without a `count`, all of them at once. */
function Words({ text, count, more }: { text: string; count?: number; more?: ReactNode }) {
  const latest = useRef(0);
  const arrive = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const now = performance.now();
    latest.current = Math.min(Math.max(now, latest.current + 24), now + 220);
    element.animate?.([{ opacity: 0 }, { opacity: 1 }], {
      delay: latest.current - now,
      duration: 130,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      fill: "backwards",
    });
  }, []);
  const ref = count === undefined ? undefined : arrive;
  const words = text.split(/(?<= )/);
  return (
    <div className="fui-markdown">
      <p>
        {words.slice(0, count).map((word, index) => {
          const [, before, code, after] = /^(.*)`(.+)`(.*)$/.exec(word) ?? [];
          return (
            <span key={index} ref={ref}>
              {before ?? word}
              {code && <code>{code}</code>}
              {after}
            </span>
          );
        })}
      </p>
      {more && (count ?? words.length) >= words.length && <div ref={ref}>{more}</div>}
    </div>
  );
}
