import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { continueRender, delayRender, Img, staticFile } from 'remotion';
import { ease, mix, pop, WA } from '../anim';
import * as C from '../copy';
import { T } from '../timeline';
import {
  Camera,
  ChevronBack,
  DoubleTick,
  ListIcon,
  Mic,
  PhoneIcon,
  Plus,
  ReplyArrow,
  SendArrow,
  VideoIcon,
} from './Icons';
import { InvitationArt } from './InvitationArt';
import { HomeIndicator, SCREEN, STATUS_BAR, StatusBar } from './Phone';
import { isPressed, TouchDot, type Tap } from './TouchDot';

const HEADER = 56;
const INPUT_BAR = 52;
const BOTTOM = INPUT_BAR + 30;
const VIEW_TOP = STATUS_BAR + HEADER;
const VIEW_HEIGHT = SCREEN.height - VIEW_TOP - BOTTOM;
const BUBBLE = 292;

type Button = { label: string; tapAt?: number; fast?: boolean };

type Message =
  | { id: string; dir: 'in'; at: number; body: string; image?: boolean; buttons?: Button[]; list?: Button }
  | { id: string; dir: 'out'; at: number; body: string; quote?: string };

const MESSAGES: Message[] = [
  {
    id: 'invitation',
    dir: 'in',
    at: T.invitation,
    image: true,
    body: C.INVITATION_BODY,
    buttons: [{ label: C.COMING, tapAt: T.tapComing }, { label: C.NOT_COMING }],
  },
  { id: 'coming', dir: 'out', at: T.tapComing + 6, body: C.COMING, quote: C.INVITATION_BODY.split('\n')[0] },
  { id: 'askCount', dir: 'in', at: T.askCount, body: C.ASK_COUNT },
  { id: 'count', dir: 'out', at: T.tapSend + 3, body: C.GUEST_COUNT },
  {
    id: 'askMeal',
    dir: 'in',
    at: T.askMeal,
    body: C.ASK_MEAL,
    buttons: [{ label: C.MEAL_YES, tapAt: T.tapMealYes }, { label: C.MEAL_NO }],
  },
  { id: 'mealYes', dir: 'out', at: T.tapMealYes + 6, body: C.MEAL_YES, quote: C.ASK_MEAL },
  {
    id: 'askMealType',
    dir: 'in',
    at: T.askMealType,
    body: C.ASK_MEAL_TYPE,
    list: { label: C.MEAL_TYPE_BUTTON, tapAt: T.tapListButton },
  },
  { id: 'mealType', dir: 'out', at: T.sheetClose + 2, body: C.CHOSEN_MEAL, quote: C.ASK_MEAL_TYPE },
  {
    id: 'askMealCount',
    dir: 'in',
    at: T.askMealCount,
    body: C.ASK_MEAL_COUNT,
    list: { label: C.MEAL_COUNT_BUTTON, tapAt: T.tapCountButton, fast: true },
  },
  { id: 'mealCount', dir: 'out', at: T.sheetClose2 + 2, body: '1', quote: C.ASK_MEAL_COUNT },
  {
    id: 'askMore',
    dir: 'in',
    at: T.askMore,
    body: C.ASK_MORE,
    buttons: [{ label: C.MORE_MEALS }, { label: C.DONE, tapAt: T.tapDone, fast: true }],
  },
  { id: 'done', dir: 'out', at: T.tapDone + 4, body: C.DONE, quote: C.ASK_MORE.split('\n')[1] },
  {
    id: 'summary',
    dir: 'in',
    at: T.summary,
    body: C.SUMMARY,
    buttons: [{ label: C.CHANGE_ANSWER }],
  },
];

type Sheet = {
  title: string;
  rows: string[];
  chosen: number;
  open: number;
  tapRow: number;
  tapSend: number;
  close: number;
  fast?: boolean;
};

const SHEETS: Sheet[] = [
  {
    title: C.MEAL_TYPE_BUTTON,
    rows: C.MEAL_OPTIONS,
    chosen: 1,
    open: T.sheetOpen,
    tapRow: T.tapVegan,
    tapSend: T.tapSheetSend,
    close: T.sheetClose,
  },
  {
    title: C.MEAL_COUNT_BUTTON,
    rows: C.MEAL_COUNT_OPTIONS,
    chosen: 0,
    open: T.sheetOpen2,
    tapRow: T.tapOne,
    tapSend: T.tapSheetSend2,
    close: T.sheetClose2,
    fast: true,
  },
];

const SHEET_HEADER = 56;
const SHEET_ROW = 54;
const SHEET_FOOTER = 76;

function sheetTop(sheet: Sheet): number {
  return SCREEN.height - (SHEET_HEADER + sheet.rows.length * SHEET_ROW + SHEET_FOOTER + 30);
}

const INPUT_Y = SCREEN.height - 30 - INPUT_BAR / 2;
const FIELD_X = (92 + (SCREEN.width - 46)) / 2;
const SEND_X = 30;

type Layout = { bottoms: Record<string, number>; targets: Record<string, { x: number; y: number }> };

/** Offset of `el` inside `root`, unaffected by the scene's transforms. */
function offsetIn(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

export const Chat = ({ frame }: { frame: number }) => {
  const columnRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [handle] = useState(() => delayRender('Measuring the chat'));

  useLayoutEffect(() => {
    const root = columnRef.current;
    if (!root) return;
    const bottoms: Layout['bottoms'] = {};
    const targets: Layout['targets'] = {};
    root.querySelectorAll<HTMLElement>('[data-msg]').forEach((el) => {
      bottoms[el.dataset.msg!] = offsetIn(el, root).y + el.offsetHeight;
    });
    root.querySelectorAll<HTMLElement>('[data-target]').forEach((el) => {
      const { x, y } = offsetIn(el, root);
      targets[el.dataset.target!] = { x: x + el.offsetWidth * 0.6, y: y + el.offsetHeight / 2 };
    });
    setLayout({ bottoms, targets });
    continueRender(handle);
  }, [handle]);

  // Scroll so the newest message sits just above the input bar.
  let scroll = 0;
  if (layout) {
    for (const m of MESSAGES) {
      if (frame < m.at) break;
      const target = Math.max(0, layout.bottoms[m.id] + 10 - VIEW_HEIGHT);
      scroll = mix(scroll, target, ease(frame, m.at, 9));
    }
  }

  const toScreen = (id: string) => {
    const p = layout?.targets[id] ?? { x: 0, y: 0 };
    return { x: p.x, y: VIEW_TOP + p.y - scroll };
  };

  const taps: Tap[] = [];
  for (const m of MESSAGES) {
    if (m.dir !== 'in') continue;
    m.buttons?.forEach((b, i) => {
      if (b.tapAt !== undefined) taps.push({ at: b.tapAt, fast: b.fast, ...toScreen(`${m.id}:${i}`) });
    });
    if (m.list?.tapAt !== undefined) taps.push({ at: m.list.tapAt, fast: m.list.fast, ...toScreen(`${m.id}:list`) });
  }
  taps.push({ at: T.tapInput, x: FIELD_X, y: INPUT_Y });
  taps.push({ at: T.tapSend, x: SEND_X, y: INPUT_Y });
  for (const s of SHEETS) {
    const top = sheetTop(s);
    taps.push({ at: s.tapRow, fast: s.fast, x: 250, y: top + SHEET_HEADER + s.chosen * SHEET_ROW + SHEET_ROW / 2 });
    taps.push({ at: s.tapSend, fast: s.fast, x: 46, y: top + SHEET_HEADER + s.rows.length * SHEET_ROW + 38 });
  }

  const typed = frame >= T.typed && frame < T.tapSend + 2;
  const fieldFocused = frame >= T.tapInput && frame < T.tapSend + 2;

  return (
    <div style={{ position: 'absolute', inset: 0, background: WA.wallpaper, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${staticFile('whatsapp-background.png')})`,
          backgroundSize: '360px auto',
          opacity: 0.06,
        }}
      />

      <div style={{ position: 'absolute', top: VIEW_TOP, left: 0, right: 0, height: VIEW_HEIGHT, overflow: 'hidden' }}>
        <div
          ref={columnRef}
          style={{
            position: 'relative',
            padding: '10px 10px 0',
            transform: `translateY(${-scroll}px)`,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ alignSelf: 'center', marginBottom: 4 }}>
            <span
              style={{
                background: '#fff',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: 12.5,
                fontWeight: 500,
                color: WA.meta,
                boxShadow: '0 1px 0.5px rgba(11,20,26,0.13)',
              }}
            >
              היום
            </span>
          </div>
          {MESSAGES.map((m) => (
            <MessageView key={m.id} m={m} frame={frame} />
          ))}
        </div>
      </div>

      <Header />
      <InputBar typed={typed} focused={fieldFocused} frame={frame} />
      {SHEETS.map((s, i) => (
        <SheetView key={i} sheet={s} frame={frame} />
      ))}
      <StatusBar />
      <HomeIndicator />
      {taps.map((t, i) => (
        <TouchDot key={i} frame={frame} tap={t} />
      ))}
    </div>
  );
};

const Header = () => (
  <div
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: VIEW_TOP,
      paddingTop: STATUS_BAR,
      background: WA.bar,
      borderBottom: `0.5px solid ${WA.divider}`,
      zIndex: 10,
    }}
  >
    <div style={{ height: HEADER, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 10 }}>
      <ChevronBack />
      <span style={{ color: '#027eb5', fontSize: 16, marginInlineStart: -6 }}>12</span>
      <Img
        src={staticFile('kululu-logo-mark.svg')}
        style={{ width: 38, height: 38, borderRadius: '50%', marginInlineStart: 2 }}
      />
      <div style={{ flex: 1, lineHeight: 1.2 }}>
        <div style={{ fontWeight: 600, fontSize: 16.5, color: WA.text }}>Kululu</div>
        <div style={{ fontSize: 12.5, color: WA.meta }}>חשבון עסקי</div>
      </div>
      <div style={{ display: 'flex', gap: 22, alignItems: 'center', direction: 'ltr' }}>
        <VideoIcon />
        <PhoneIcon />
      </div>
    </div>
  </div>
);

const Meta = ({ out }: { out?: boolean }) => (
  <span
    style={{
      float: 'left',
      fontSize: 11,
      color: WA.meta,
      margin: '8px 10px -4px 0',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 3,
      direction: 'ltr',
    }}
  >
    20:15
    {out && <DoubleTick />}
  </span>
);

const MessageView = ({ m, frame }: { m: Message; frame: number }) => {
  const p = pop(frame, m.at, 18);
  const shown = frame >= m.at;
  const isIn = m.dir === 'in';
  const fixedWidth = isIn && (m.image || m.buttons || m.list);

  const bubble: ReactNode = (
    <div
      style={{
        background: isIn ? WA.incoming : WA.outgoing,
        borderRadius: 10,
        borderStartStartRadius: isIn ? 3 : 10,
        borderStartEndRadius: isIn ? 10 : 3,
        boxShadow: '0 1px 0.5px rgba(11,20,26,0.13)',
        padding: m.dir === 'in' && m.image ? 4 : '6px 9px 7px',
        width: fixedWidth ? BUBBLE : undefined,
        maxWidth: BUBBLE,
        fontSize: 15.5,
        lineHeight: 1.38,
        color: WA.text,
      }}
    >
      {m.dir === 'in' && m.image && (
        <div style={{ borderRadius: 7, overflow: 'hidden' }}>
          <InvitationArt width={BUBBLE - 8} />
        </div>
      )}
      {m.dir === 'out' && m.quote && (
        <div
          style={{
            background: 'rgba(11, 20, 26, 0.05)',
            borderRadius: 6,
            borderInlineStart: `4px solid ${WA.green}`,
            padding: '4px 8px',
            marginBottom: 4,
            fontSize: 13,
            lineHeight: 1.3,
            minWidth: 150,
          }}
        >
          <div style={{ color: WA.green, fontWeight: 600 }}>Kululu</div>
          <div style={{ color: WA.meta, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220 }}>
            {m.quote}
          </div>
        </div>
      )}
      <div style={{ padding: m.dir === 'in' && m.image ? '6px 6px 3px' : 0, whiteSpace: 'pre-wrap' }}>
        {m.body}
        <Meta out={!isIn} />
        <div style={{ clear: 'both' }} />
      </div>
      {m.dir === 'in' && m.list && (
        <div
          data-target={`${m.id}:list`}
          style={{
            borderTop: `1px solid ${WA.divider}`,
            margin: '6px -9px -7px',
            height: 42,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: WA.link,
            fontWeight: 500,
            borderRadius: '0 0 10px 10px',
            background: isPressed(frame, m.list.tapAt) ? '#eef1f3' : 'transparent',
          }}
        >
          <ListIcon />
          {m.list.label}
        </div>
      )}
    </div>
  );

  return (
    <div
      data-msg={m.id}
      style={{
        alignSelf: isIn ? 'flex-start' : 'flex-end',
        visibility: shown ? 'visible' : 'hidden',
        opacity: p,
        transform: `translateY(${mix(14, 0, p)}px) scale(${mix(0.94, 1, p)})`,
        transformOrigin: isIn ? 'top right' : 'bottom left',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      {bubble}
      {m.dir === 'in' &&
        m.buttons?.map((b, i) => (
          <div
            key={b.label}
            data-target={`${m.id}:${i}`}
            style={{
              width: BUBBLE,
              height: 42,
              borderRadius: 9,
              background: isPressed(frame, b.tapAt) ? '#eef1f3' : WA.incoming,
              boxShadow: '0 1px 0.5px rgba(11,20,26,0.13)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: WA.link,
              fontSize: 15.5,
              fontWeight: 500,
            }}
          >
            <ReplyArrow />
            {b.label}
          </div>
        ))}
    </div>
  );
};

const InputBar = ({ typed, focused, frame }: { typed: boolean; focused: boolean; frame: number }) => {
  const caretOn = focused && !typed && Math.floor(frame / 8) % 2 === 0;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: BOTTOM,
        background: WA.bar,
        borderTop: `0.5px solid ${WA.divider}`,
        zIndex: 10,
      }}
    >
      <div style={{ height: INPUT_BAR, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 12 }}>
        <Plus />
        <div
          style={{
            flex: 1,
            height: 34,
            borderRadius: 18,
            background: '#fff',
            border: `1px solid ${focused ? '#cfd6da' : WA.divider}`,
            display: 'flex',
            alignItems: 'center',
            padding: '0 14px',
            fontSize: 17,
            color: WA.text,
          }}
        >
          {typed ? C.GUEST_COUNT : ''}
          {(caretOn || (typed && Math.floor(frame / 8) % 2 === 0)) && (
            <span style={{ width: 2, height: 20, background: WA.green, marginInlineStart: 1 }} />
          )}
        </div>
        {typed ? (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: WA.green,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${isPressed(frame, T.tapSend) ? 0.9 : 1})`,
            }}
          >
            <SendArrow />
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <Camera />
            <Mic />
          </div>
        )}
      </div>
    </div>
  );
};

const SheetView = ({ sheet, frame }: { sheet: Sheet; frame: number }) => {
  if (frame < sheet.open || frame > sheet.close + 10) return null;
  const opening = pop(frame, sheet.open, 20);
  const closing = ease(frame, sheet.close, 7);
  const shown = opening * (1 - closing);
  const top = sheetTop(sheet);
  const selected = frame >= sheet.tapRow;

  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.32)', opacity: shown, zIndex: 25 }} />
      <div
        style={{
          position: 'absolute',
          top,
          left: 0,
          right: 0,
          bottom: 0,
          background: '#fff',
          borderRadius: '14px 14px 0 0',
          transform: `translateY(${(1 - shown) * (SCREEN.height - top)}px)`,
          zIndex: 26,
        }}
      >
        <div
          style={{
            height: SHEET_HEADER,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600,
            fontSize: 16.5,
            borderBottom: `0.5px solid ${WA.divider}`,
            position: 'relative',
          }}
        >
          {sheet.title}
          <span style={{ position: 'absolute', insetInlineStart: 18, fontSize: 22, color: WA.meta, fontWeight: 300 }}>✕</span>
        </div>
        {sheet.rows.map((row, i) => {
          const chosen = selected && i === sheet.chosen;
          return (
            <div
              key={row}
              style={{
                height: SHEET_ROW,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 22px',
                fontSize: 16.5,
                color: WA.text,
                borderBottom: `0.5px solid ${WA.divider}`,
                background: isPressed(frame, i === sheet.chosen ? sheet.tapRow : undefined) ? '#f2f4f5' : '#fff',
              }}
            >
              {row}
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  border: `2px solid ${chosen ? WA.green : '#b8c2c8'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {chosen && <span style={{ width: 12, height: 12, borderRadius: '50%', background: WA.green }} />}
              </span>
            </div>
          );
        })}
        <div style={{ height: SHEET_FOOTER, display: 'flex', alignItems: 'center', padding: '0 24px' }}>
          <div
            style={{
              width: 44,
              height: 44,
              marginInlineStart: 'auto',
              borderRadius: '50%',
              background: selected ? WA.green : '#c9d1d5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${isPressed(frame, sheet.tapSend) ? 0.9 : 1})`,
            }}
          >
            <SendArrow size={20} />
          </div>
        </div>
      </div>
    </>
  );
};
