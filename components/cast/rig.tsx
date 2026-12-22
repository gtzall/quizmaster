import { useId, type CSSProperties, type ReactNode, type Ref } from 'react';
import { near, reach, round, unwrap } from './ik';
import type { CharacterState, ExtraFn, EyeSpec, Foot, Hand, HandShape, Mouth, PartFn, Pose, Spec } from './types';
import s from './cast.module.css';

export const INK = '#121211';
export const PAPER = '#fefefd';
const RED = '#c5141b';

/** The floor of the 200 by 200 stage. */
export const GROUND = { x: 100, y: 187 };

const move = (x: number, y: number) => `translate(${round(x)}px, ${round(y)}px)`;
const turn = (deg: number) => `rotate(${round(deg)}deg)`;
const css = (transform: string): CSSProperties => ({ transform });

/** A flat shape: fill, whatever is printed on it, then the ink line on top. */
export function Shape({ d, fill, children, line = 5 }: { d: string; fill: string; children?: ReactNode; line?: number }) {
  const id = useId();
  return (
    <>
      <path d={d} fill={fill} />
      {children && (
        <>
          <clipPath id={id}>
            <path d={d} />
          </clipPath>
          <g clipPath={`url(#${id})`}>{children}</g>
        </>
      )}
      <path d={d} className={s.line} strokeWidth={line} />
    </>
  );
}

/** A pen line. `fine` ones disappear in the small portrait. */
export function Line({ d, w = 4, c = INK, fine = false }: { d: string; w?: number; c?: string; fine?: boolean }) {
  return <path d={d} fill='none' stroke={c} strokeWidth={w} strokeLinecap='round' strokeLinejoin='round' className={fine ? s.fine : undefined} />;
}

const HANDS: Record<HandShape, string> = {
  fist: 'M-7 -3C-9 5-8 13 0 14 8 14 10 7 8 0 7-5-5-7-7-3Z',
  open: 'M-6-3C-8 2-13 4-14 8-14 11-10 12-7 9-8 14-8 19-5 20-2 20-2 15-1 13 0 16 2 21 5 20 8 19 6 14 6 11 8 13 12 15 13 12 14 8 9 4 7-2 4-6-4-6-6-3Z',
  thumb: 'M-7-2C-9 5-9 14 0 15 8 15 10 9 9 3L18 0C21-2 20-7 16-7L6-5C2-7-5-6-7-2Z',
  point: 'M-7-3C-9 4-8 11-3 13L-3 25C-3 30 4 30 4 25L5 12C10 9 10 3 8-1 5-6-5-7-7-3Z',
};

function Arm({ spec, hand, side }: { spec: Spec; hand: Hand; side: 1 | -1 }) {
  const { shoulder, arm, limb } = spec;
  const [up, fore] = reach(hand.x + side * shoulder.x, hand.y - shoulder.y, arm[0], arm[1], ((hand.bend ?? 1) * side) as 1 | -1);
  const first = unwrap(up, side);
  const draw = (keyline: boolean) => {
    const w = keyline ? limb + 6 : limb;
    const stroke = keyline ? PAPER : INK;
    return (
      <g transform={`translate(${-side * shoulder.x} ${shoulder.y})`}>
        <g className={s.arm} style={css(turn(first))}>
          <path d={`M0 0Q${side * 2.5} ${arm[0] / 2} 0 ${arm[0]}`} fill='none' stroke={stroke} strokeWidth={w} strokeLinecap='round' />
          <g transform={`translate(0 ${arm[0]})`}>
            <g className={s.fore} style={css(turn(fore))}>
              <path d={`M0 0Q${side * 2.5} ${arm[1] / 2} 0 ${arm[1]}`} fill='none' stroke={stroke} strokeWidth={w} strokeLinecap='round' />
              <g transform={`translate(0 ${arm[1] - 2})`}>
                <g className={s.fore} style={css(`${turn(hand.turn === undefined ? 0 : near(side * hand.turn - first - fore))} scale(${-side * spec.hand}, ${spec.hand})`)}>
                  {(Object.keys(HANDS) as HandShape[]).map(k => (
                    <path key={k} d={HANDS[k]} fill={keyline ? PAPER : INK} stroke={keyline ? PAPER : undefined} strokeWidth={keyline ? 6 : undefined} className={s.swap} style={{ opacity: k === (hand.shape ?? 'fist') ? 1 : 0 }} />
                  ))}
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    );
  };
  return (
    <g>
      {spec.keyline && draw(true)}
      {draw(false)}
    </g>
  );
}

function Leg({ spec, pose, foot, side }: { spec: Spec; pose: Pose; foot: Foot; side: 1 | -1 }) {
  const bone = spec.leg * 0.54;
  const hx = -side * (spec.hip + (pose.spread ?? 0)) + (pose.x ?? 0);
  const hy = -spec.leg + (pose.y ?? 0);
  // The ankle sits a little over the sole.
  const [up, shin] = reach(foot.x - hx, (foot.y ?? 0) - 4 - hy, bone, bone, side);
  const thigh = <path d={`M0 0V${bone}`} stroke={INK} strokeWidth={spec.limb + 0.5} strokeLinecap='round' />;
  return (
    <g>
      <g className={s.hips} style={css(move(hx, hy))}>
        <g className={s.leg} style={css(turn(up))}>
          {thigh}
          <g transform={`translate(0 ${bone})`}>
            <g className={s.leg} style={css(turn(shin))}>
              {thigh}
              <g transform={`translate(0 ${bone})`}>
                <g className={s.leg} style={css(turn(-up - shin + side * (foot.pitch ?? 0)))}>
                  <g className={side === -1 ? s.tap : undefined}>
                    <path transform={`scale(${-side * spec.foot} ${spec.foot})`} d='M-7 4C-8-3-7-8 0-8 5-8 7-5 12-4 18-3 20 0 19 4Z' fill={INK} />
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Eye({ eye, pose, look, colour, line, side }: { eye: EyeSpec; pose: Pose; look: [number, number]; colour: string; line: string; side: 1 | -1 }) {
  const id = useId();
  const { rx, ry } = eye;
  const box = { x: -rx, y: -ry, width: rx * 2, height: ry * 2, rx: eye.corner ?? rx, ry: eye.corner ?? ry };
  const lid = pose.lid ?? 0;
  const low = pose.low ?? 0;
  const w = rx * 1.7;
  return (
    <g transform={`translate(${eye.x} ${eye.y})`}>
      <g data-blink=''>
        <clipPath id={id}>
          <rect {...box} />
        </clipPath>
        <rect {...box} fill={PAPER} />
        <g clipPath={`url(#${id})`}>
          <g className={s.look} style={css(move(look[0] * rx * 0.44, look[1] * ry * 0.42))}>
            <ellipse rx={rx * (eye.pupil ?? 0.54)} ry={ry * (eye.pupil ?? 0.54) * 0.97} fill={INK} />
          </g>
          <g className={s.look} style={css(move(0, ry + 5 - low * ry * 1.35))}>
            <path d={`M${-w} 0Q0 ${-ry * 0.9} ${w} 0V${ry * 3}H${-w}Z`} fill={colour} stroke={line} strokeWidth='4' />
          </g>
          <g className={s.look} style={css(`${move(0, -ry - 5 + lid * (ry * 1.35 + 5))} ${turn(side * -(pose.tilt ?? 0))}`)}>
            <path d={`M${-w} 0Q0 ${ry * 0.3} ${w} 0V${-ry * 3}H${-w}Z`} fill={colour} stroke={line} strokeWidth='4' />
          </g>
        </g>
        <rect {...box} className={s.line} strokeWidth='4.5' />
      </g>
    </g>
  );
}

const MOUTHS: Record<Mouth, string> = {
  flat: 'M-1 0Q0 .1 1 0',
  smile: 'M-1-.15Q0 .75 1-.25',
  frown: 'M-1 .25Q0-.5 1 .25',
  side: 'M-.9 .1Q.2 .3 1-.35',
  open: '',
};

function Face({ spec, pose, look }: { spec: Spec; pose: Pose; look: [number, number] }) {
  const { mouth, brow } = spec;
  // Mouths are drawn on a unit of one and written out in real units, so the line keeps its weight.
  const draw = (d: string) => d.replace(/-?\d*\.?\d+/g, n => ` ${round(Number(n) * mouth.w)}`);
  return (
    <g>
      {spec.eyes.map((eye, i) => {
        const side = i === 0 ? 1 : -1;
        return (
          <g key={i}>
            <Eye eye={eye} pose={pose} look={look} colour={spec.lidColour} line={spec.faceLine ?? INK} side={side} />
            {brow && (
              <g transform={`translate(${eye.x} ${eye.y - eye.ry - brow.dy})`}>
                <g className={s.look} style={css(`${move(0, pose.brow?.[0] ?? 0)} ${turn(side * (pose.brow?.[1] ?? 0))}`)}>
                  <path d={`M${-brow.w} 1Q0 -4 ${brow.w} 1`} fill='none' stroke={INK} strokeWidth={brow.weight} strokeLinecap='round' />
                </g>
              </g>
            )}
          </g>
        );
      })}
      <g transform={`translate(${mouth.x} ${mouth.y})`}>
        {(Object.keys(MOUTHS) as Mouth[]).map(k => (
          <g key={k} className={s.swap} style={{ opacity: k === pose.mouth ? 1 : 0 }}>
            {k === 'open' ? <ellipse rx={mouth.w * 0.5} ry={mouth.w * 0.62} fill={INK} /> : <Line d={draw(MOUTHS[k])} w={4} c={spec.faceLine} />}
          </g>
        ))}
      </g>
    </g>
  );
}

/** The best thing you can carry in this school: the paper with a ten on it. */
function TopMark({ hand, on, weight }: { hand: Hand; on: boolean; weight: number }) {
  return (
    <g className={s.arm} style={css(`${move(hand.x, hand.y)} ${turn(on ? 7 : -30)} scale(${on ? weight : 0.1})`)}>
      <g className={s.swap} style={{ opacity: on ? 1 : 0 }}>
        <Shape d='M-23 6L-25-50 13-52 25-40 24 5Z' fill={PAPER} line={4.5}>
          <Line d='M-16-4H15M-16 3H8' w={2.5} c='#b9bdc0' fine />
        </Shape>
        <path d='M13-52L14-39 25-40Z' fill='#dcdcd6' stroke={INK} strokeWidth='3.5' strokeLinejoin='round' />
        <Line d='M-13-32L-7-37-7-14M7-37C-1-37-1-14 7-14 14-14 14-37 7-37Z' w={5} c={RED} />
      </g>
    </g>
  );
}

export interface FigureProps {
  spec: Spec;
  state: CharacterState;
  /** A pose of its own instead of the one from the state: badges use it. */
  pose?: Pose;
  look?: [number, number];
  /** Only the body and the face, for small sizes. */
  portrait?: boolean;
  worn?: ReactNode;
  shadow?: boolean;
  /** Held or placed objects, in torso space. */
  prop?: ReactNode;
  jolt?: Ref<SVGGElement>;
}

/** Every character on the same bones, standing on 0,0 with y going down. */
export function Figure({ spec, state, pose: full = spec.poses[state], look, portrait = false, worn, shadow = false, prop, jolt }: FigureProps) {
  // A portrait stays in its frame: no jumping, sitting down or lying flat.
  const pose = portrait ? { ...full, root: {}, x: 0, y: 0 } : full;
  const gaze = look ?? pose.look;
  const part: PartFn = (name, [x, y], children, key) => (
    <g key={key ?? name} transform={`translate(${x} ${y})`}>
      <g className={s.part} style={css(pose.parts?.[name] ?? 'none')}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  );
  const extra: ExtraFn = (name, children) => (
    <g key={name} className={s.swap} style={{ opacity: pose.show?.includes(name) ? 1 : 0 }}>
      {children}
    </g>
  );
  const root = pose.root ?? {};
  const lift = Math.min(0, (pose.feet[0].y ?? 0) + (pose.feet[1].y ?? 0)) / 2;
  return (
    <>
      {shadow && !portrait && (
        <g className={s.body} style={css(`${move((pose.x ?? 0) * 0.5, 4)} scale(${round((root.rot ? 1.8 : 1) * (1 + lift / 60))}, 1)`)}>
          <ellipse rx={spec.shoulder.x + 18} ry='5' fill={INK} opacity='.2' />
        </g>
      )}
      {!portrait && spec.ground?.(extra)}
      <g ref={jolt}>
        <g className={s.body} style={css(`${move(root.x ?? 0, root.y ?? 0)} ${turn(root.rot ?? 0)}`)}>
          {!portrait && (
            <>
              <Leg spec={spec} pose={pose} foot={pose.feet[0]} side={1} />
              <Leg spec={spec} pose={pose} foot={pose.feet[1]} side={-1} />
            </>
          )}
          <g className={s.body} style={css(move(pose.x ?? 0, -spec.leg + (pose.y ?? 0)))}>
            <g className={s.torso} style={css(`${turn((pose.lean ?? 0) + (look ? look[0] * 2 : 0))} skewX(${pose.skew ?? 0}deg) scale(${pose.sx ?? 1}, ${pose.sy ?? 1})`)}>
              <g className={s.breath}>
                {spec.back?.(part, extra)}
                {spec.body(part, extra)}
                <Face spec={spec} pose={pose} look={gaze} />
                {spec.front?.(part, extra)}
                {worn && <g transform={`translate(${spec.badge.x} ${spec.badge.y}) scale(${spec.badge.r / 50})`}>{worn}</g>}
                {!portrait && (
                  <>
                    <TopMark hand={pose.hands[1]} on={state === 'winner' && !prop} weight={spec.hand} />
                    {prop}
                    <Arm spec={spec} hand={pose.hands[0]} side={1} />
                    <Arm spec={spec} hand={pose.hands[1]} side={-1} />
                  </>
                )}
              </g>
            </g>
          </g>
        </g>
      </g>
    </>
  );
}
