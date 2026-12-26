"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type FocusEvent, type ReactNode } from "react";
import {
  Button,
  CopyButton,
  Field,
  InlineConfirm,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLink,
  ItemTitle,
  Loading,
  NativeCheckbox,
  NativeSelect,
  PasswordInput,
  SectionHeader,
  Spinner,
  placeholderList,
  useInlineConfirm,
  useLocale,
  type CopyButtonProps,
} from "@fabrials/ui";
import { classes, subscribeTick } from "@fabrials/ui/internal";
import type { MigrationDirection, MigrationInvitation, MigrationSessionView } from "./contracts";
import { accountsReason, hostedMigrationLabels, type AccountsHeadingLevel, type HostedMigrationLabels, type SomeOf } from "./accounts-labels";
import { Fact, Moment, Notice, PieceHeader, levelUnder, sentence, takeFocus, useWords } from "./accounts-parts";
import { MigrationReviewDetails } from "./migration-review";

export interface HostedMigrationApi {
  sessions(): Promise<{ sessions: MigrationSessionView[] }>;
  create(request: { direction: MigrationDirection }): Promise<MigrationInvitation>;
  status(request: { id: string }): Promise<MigrationSessionView>;
  approve(request: { id: string; revision: string }): Promise<unknown>;
  authorizations(request: { id: string }): Promise<string[]>;
  forget(request: { id: string }): Promise<unknown>;
  cancel(request: { id: string }): Promise<unknown>;
}

export type MigrationAuthorization = {
  provider: "grok" | "nous" | "codex";
  alias: string;
  migrationId: string;
  sourceId: string;
  onConnected: () => Promise<void>;
};

const canAuthorize = (provider: string): provider is MigrationAuthorization["provider"] => ["grok", "nous", "codex"].includes(provider);

/** What stands in the place of the sessions, under the skeleton. */
const STAND_IN: MigrationSessionView[] = placeholderList(2, (index) => ({
  id: `00000000-0000-0000-0000-00000000000${index}`,
  ownerId: "",
  direction: "hostedToLocal",
  hostedEnvironment: "",
  localEnvironment: null,
  phase: "reviewing",
  review: null,
  revision: null,
  expiresAtMs: 0,
}));

/** Whether a moment has passed. The page's clock is asked every second while it is to come, and never when there is a `now`. */
function usePassed(at: number | undefined, now: number | undefined): boolean {
  const ahead = now === undefined && at !== undefined && Date.now() < at;
  const subscribe = useCallback((check: () => void) => (ahead ? subscribeTick(1000, check) : () => {}), [ahead]);
  return useSyncExternalStore(
    subscribe,
    () => at !== undefined && (now ?? Date.now()) >= at,
    () => false,
  );
}

/** Moves accounts between this relay and a Spanreed installation: an invitation, the sessions there are, and the review of one of them. */
export function HostedMigration({
  api,
  origin,
  authorize,
  heading = true,
  labels,
  locale: ownLocale,
  timeZone,
  headingLevel = 1,
  now,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  /** What the relay can be asked. A new object is asked for its sessions again. */
  api: HostedMigrationApi;
  /** The address of the relay, for a person to take to Spanreed. */
  origin: string;
  /** What connects an account whose authorization is not copied, for the host to draw. */
  authorize: (request: MigrationAuthorization) => ReactNode;
  /** Without it the piece has no title, for a page that shows one already. */
  heading?: boolean;
  labels?: SomeOf<HostedMigrationLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone an invitation's expiry is written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** At 1 it is the title of a page, and from 2 down the title of a section in one. What is under it follows. */
  headingLevel?: AccountsHeadingLevel;
  /** The moment the deadlines are compared to. By default the clock, which is read while one of them is on screen. */
  now?: number;
}) {
  const locale = useLocale(ownLocale);
  const text = useWords("hostedMigration", hostedMigrationLabels, labels);
  const [direction, setDirection] = useState<MigrationDirection>("hostedToLocal");
  const [invitation, setInvitation] = useState<MigrationInvitation | null>(null);
  const [sessions, setSessions] = useState<MigrationSessionView[] | null>(null);
  const [waiting, setWaiting] = useState(true);
  // The session under the list. A new one, or one in a new phase, is another turn: it is drawn again and its title takes the focus.
  const [opened, setOpened] = useState<{ id: string; turn: number } | null>(null);
  // The review a person says they have read. A new revision is another one.
  const [agreed, setAgreed] = useState<string | null>(null);
  const [connected, setConnected] = useState<Record<string, string[]>>({});
  // The key that was pressed, or the session that was. One thing is done at a time.
  const [task, setTask] = useState<string | null>(null);
  // Said beside what was asked for: its place is a section, or the session whose row was pressed.
  const [failure, setFailure] = useState<{ place: string; reason: string; turn: number } | null>(null);
  const forget = useInlineConfirm();
  const createKey = useRef<HTMLButtonElement>(null);
  const sessionsTitle = useRef<HTMLHeadingElement>(null);
  const read = useRef<() => Promise<void>>(null);

  const fail = useCallback((place: string, error: unknown) => {
    setFailure((last) => ({ place, reason: accountsReason(error), turn: (last?.turn ?? 0) + 1 }));
  }, []);

  useEffect(() => {
    let turn = 0;
    read.current = async () => {
      const mine = ++turn;
      try {
        const answer = await api.sessions();
        if (mine === turn) setSessions(answer.sessions);
      } catch (error) {
        if (mine === turn) throw error;
      }
    };
    read
      .current()
      .catch((error) => fail("sessions", error))
      .finally(() => {
        if (turn > 0) setWaiting(false);
      });
    return () => {
      turn = -1;
    };
  }, [api, fail]);

  const selected = sessions?.find(({ id }) => id === opened?.id);
  const closed = selected?.phase === "completed" || selected?.phase === "cancelled";
  const receipt = selected?.phase === "completed" && selected.direction === "localToHosted" ? selected : undefined;

  const readConnected = useCallback(
    async (id: string) => {
      try {
        const accounts = await api.authorizations({ id });
        setConnected((known) => ({ ...known, [id]: accounts }));
      } catch (error) {
        fail("review", error);
      }
    },
    [api, fail],
  );
  useEffect(() => {
    if (receipt) void readConnected(receipt.id);
  }, [receipt, readConnected]);

  const invitationOver = usePassed(invitation?.expiresAtMs, now);
  const sessionOver = usePassed(closed ? undefined : selected?.expiresAtMs, now);

  async function run(place: string, name: string, action: () => Promise<void>) {
    if (task) return;
    setTask(name);
    try {
      await action();
      setFailure(null);
    } catch (error) {
      fail(place, error);
    }
    setTask(null);
  }

  async function create() {
    setInvitation(await api.create({ direction }));
    setOpened(null);
    await read.current?.();
  }

  async function open(id: string) {
    const view = await api.status({ id });
    const known = selected?.id === id && selected.phase === view.phase;
    setSessions((sessions) =>
      sessions?.some((session) => session.id === id) ? sessions.map((session) => (session.id === id ? view : session)) : [view, ...(sessions ?? [])],
    );
    if (view.phase !== "pairing") setInvitation((shown) => (shown?.id === id ? null : shown));
    if (known) return;
    setAgreed(null);
    forget.setOpen(false);
    setOpened((last) => ({ id, turn: (last?.turn ?? 0) + 1 }));
  }

  /** The opened session is gone from the relay, and from here. */
  function leave(id: string) {
    setSessions((sessions) => sessions && sessions.filter((session) => session.id !== id));
    setInvitation((shown) => (shown?.id === id ? null : shown));
    setOpened(null);
    sessionsTitle.current?.focus();
  }

  const phaseOf = (phase: string) => text.phases[phase] ?? phase;
  const notice = (place: string) =>
    failure?.place === place && (
      <Notice key={failure.turn} role="alert">
        {failure.reason}
      </Notice>
    );
  const asks = (place: string, name: string, action: () => Promise<void>) => ({ loading: task === name, onClick: () => void run(place, name, action) });
  const copying = { onCopy: () => setFailure(null), onCopyError: (error: unknown) => fail("invitation", error) };
  const shown = sessions ?? STAND_IN;
  return (
    <div {...props} className={classes("fb-form fb-stack", className)}>
      <span className="fui-sr-only" role="status">
        {task && text.updating}
      </span>
      {heading && <PieceHeader description={text.description} headingLevel={headingLevel} title={text.title} />}
      <section aria-label={text.createRegion} className="fb-form">
        <Field label={text.direction}>
          <NativeSelect onChange={(event) => setDirection(event.target.value as MigrationDirection)} value={direction}>
            <option value="hostedToLocal">{text.directions.hostedToLocal}</option>
            <option value="localToHosted">{text.directions.localToHosted}</option>
          </NativeSelect>
        </Field>
        <div className="fui-actions">
          <Button ref={createKey} {...asks("invitation", "create", create)}>
            {text.create}
          </Button>
        </div>
        {invitation && !invitationOver && (
          <>
            <p className="fb-note">
              {sentence(text.instructions, <Moment locale={locale} now={now ?? Date.now()} timeZone={timeZone} value={invitation.expiresAtMs} />)}
            </p>
            <Copied copyLabel={text.copyOrigin} label={text.hostedOrigin} value={origin} {...copying} />
            <Copied copyLabel={text.copySessionId} label={text.sessionId} value={invitation.id} {...copying} />
            <Copied
              copyLabel={text.copySecret}
              description={text.secretNote}
              label={text.invitationSecret}
              showLabel={text.showSecret}
              value={invitation.secret}
              {...copying}
            />
          </>
        )}
        {invitation && invitationOver && (
          <Notice role="alert" tone="warning">
            {text.invitationExpired}
          </Notice>
        )}
        {invitation && (
          <div className="fui-actions">
            <Button variant="outline" {...asks("invitation", "check", () => open(invitation.id))}>
              {text.checkPairing}
            </Button>
            <Button
              onClick={() => {
                setInvitation(null);
                createKey.current?.focus();
              }}
              variant="ghost"
            >
              {text.hideInvitation}
            </Button>
          </div>
        )}
        {notice("invitation")}
      </section>
      <section aria-label={text.sessionsRegion} className="fb-sessions">
        <SectionHeader
          actions={
            <Button size="sm" variant="outline" {...asks("sessions", "refresh", async () => read.current?.())}>
              {text.refresh}
            </Button>
          }
          description={text.receiptsNote}
          headingLevel={levelUnder(headingLevel)}
          headingProps={{ tabIndex: -1 }}
          headingRef={sessionsTitle}
          title={text.sessions}
        />
        {notice("sessions")}
        {(sessions || waiting) && (
          <Loading label={text.loading} when={!sessions}>
            {shown.length > 0 ? (
              <ItemGroup bordered>
                {shown.map(({ id, direction, phase }) => (
                  <Item current={id === opened?.id} key={id} stretch>
                    <ItemContent>
                      <ItemTitle>
                        <ItemLink
                          aria-busy={task === id || undefined}
                          aria-label={[text.sessionDirections[direction], phaseOf(phase), id].join(", ")}
                          current={id === opened?.id}
                          onClick={() => void run(id, id, () => open(id))}
                          render={<button type="button" />}
                        >
                          {text.sessionDirections[direction]}
                        </ItemLink>
                      </ItemTitle>
                      <ItemDescription>
                        <code className="fb-mono">{id}</code>
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>{task === id ? <Spinner aria-hidden /> : phaseOf(phase)}</ItemActions>
                    {notice(id)}
                  </Item>
                ))}
              </ItemGroup>
            ) : (
              <p className="fb-muted">{text.noSessions}</p>
            )}
          </Loading>
        )}
      </section>
      {selected && opened && (
        <section aria-label={text.selectedRegion} className="fb-form" key={opened.turn}>
          <SectionHeader headingLevel={levelUnder(headingLevel)} headingProps={{ tabIndex: -1 }} headingRef={takeFocus} title={text.review} />
          <dl className="fb-facts">
            <Fact term={text.sessionLabel}>
              <code className="fb-mono">{selected.id}</code>
            </Fact>
            <Fact term={text.localInstallation}>
              {selected.localEnvironment ? <code className="fb-mono">{selected.localEnvironment}</code> : text.waitingForPairing}
            </Fact>
            <Fact term={text.statusLabel}>{phaseOf(selected.phase)}</Fact>
          </dl>
          {selected.review && <MigrationReviewDetails labels={text.reviewLabels} review={selected.review} />}
          {selected.phase === "paired" && <p className="fb-note">{text.pairedNote}</p>}
          {selected.phase === "approved" && <p className="fb-note">{text.approvedNote}</p>}
          {selected.phase === "completed" && <p className="fb-note">{text.completedNote}</p>}
          {receipt &&
            connected[receipt.id] &&
            receipt.review?.items.map(({ action, provider, sourceId, targetAlias }) => {
              const account = `${provider}/${targetAlias}`;
              if (action !== "authorizeOAuth" || !canAuthorize(provider)) return null;
              return connected[receipt.id]?.includes(account) ? (
                <p className="fb-note" key={sourceId}>
                  {text.connected(account)}
                </p>
              ) : (
                <div key={sourceId}>
                  {authorize({ provider, alias: targetAlias, migrationId: receipt.id, sourceId, onConnected: () => readConnected(receipt.id) })}
                </div>
              );
            })}
          {sessionOver && (
            <Notice role="alert" tone="warning">
              {text.expiredSession}
            </Notice>
          )}
          {selected.phase === "reviewing" &&
            (selected.review && selected.revision ? (
              <NativeCheckbox
                checked={agreed === selected.revision}
                disabled={sessionOver}
                label={text.confirm}
                onChange={(event) => setAgreed(event.target.checked ? selected.revision : null)}
              />
            ) : (
              <Notice tone="warning">{text.reviewUnavailable}</Notice>
            ))}
          {notice("review")}
          <InlineConfirm
            {...forget.confirmProps}
            cancelLabel={text.forgetNo}
            confirmLabel={text.forgetYes}
            description={text.forgetNote}
            destructive
            onConfirm={async () => {
              await api.forget({ id: selected.id });
              leave(selected.id);
            }}
            title={text.forgetQuestion}
          />
          <div className="fui-actions">
            {selected.phase === "reviewing" && selected.review && selected.revision && (
              <Button
                disabled={sessionOver || agreed !== selected.revision}
                {...asks("review", "approve", async () => {
                  await api.approve({ id: selected.id, revision: selected.revision! });
                  await open(selected.id);
                })}
              >
                {text.approve}
              </Button>
            )}
            <Button variant="outline" {...asks("review", "reread", () => open(selected.id))}>
              {text.refreshSelected}
            </Button>
            {!closed && (
              <Button
                disabled={sessionOver}
                variant="outline"
                {...asks("review", "cancel", async () => {
                  await api.cancel({ id: selected.id });
                  leave(selected.id);
                })}
              >
                {text.cancel}
              </Button>
            )}
            {selected.phase === "completed" && (
              <Button variant="outline" {...forget.triggerProps}>
                {text.forget}
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** A value that a person takes to another machine: a field to read, and the key that copies it. With `showLabel` it is a secret. */
function Copied({
  label,
  copyLabel,
  showLabel,
  description,
  value,
  ...copying
}: { label: string; copyLabel: string; showLabel?: string; description?: string; value: string } & Pick<CopyButtonProps, "onCopy" | "onCopyError">) {
  const field = { readOnly: true, value, onFocus: (event: FocusEvent<HTMLInputElement>) => event.currentTarget.select() };
  return (
    <Field description={description} label={label}>
      <div className="fb-copied">
        {showLabel ? (
          <PasswordInput autoComplete="off" capsLockLabel={null} inputClassName="fb-mono" showLabel={showLabel} {...field} />
        ) : (
          <Input className="fb-mono" {...field} />
        )}
        <CopyButton label={copyLabel} size="icon" value={value} variant="outline" {...copying} />
      </div>
    </Field>
  );
}
