export type EvKind = 'physical' | 'cctv' | 'statement' | 'document' | 'print' | 'note';

export interface EvDef {
  id: string;
  case: number;
  name: string;
  kind: EvKind;
  icon: string;
  desc: string;
  source: string;
  req?: boolean;
  /** 3D yerleşim: place + yerel koordinat (dükkanlarda z negatif = içeri) */
  place?: string;
  x?: number;
  z?: number;
  tool?: 'print';
  time?: string;
}

export interface Topic {
  id: string;
  label: string;
  reply: string;
  req?: boolean;
  ev?: string;
  needs?: string;
}

export interface Look {
  female?: boolean;
  hair?: string;
  hc?: number;
  skin?: number;
  top?: number;
  bot?: number;
  shoes?: number;
  glasses?: boolean;
  beard?: boolean;
  cap?: boolean;
  uniform?: boolean;
  bag?: boolean;
  strap?: boolean;
  vest?: boolean;
  old?: boolean;
  kid?: boolean;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  place: string;
  x: number;
  z: number;
  rot?: number;
  from: number;
  look: Look;
  greeting: string;
  topics: Topic[];
  present?: Record<string, string>;
}

export interface CamActor {
  l: string;
  c: string;
  hat?: boolean;
  bag?: boolean;
  strap?: boolean;
  s?: number;
  p: [number, number, number][];
  h?: [number, number, string][];
}
export interface CamEvent {
  t: number;
  text: string;
  key?: string;
  detail?: string;
  focus?: [number, number];
}
export interface CamDef {
  id: string;
  name: string;
  bg: 'room' | 'street' | 'park' | 'lot';
  start: string;
  dur: number;
  furn: [number, number, number, number, string, string?][];
  actors: CamActor[];
  events: CamEvent[];
  night?: boolean;
}

export type StepType = 'brief' | 'goto' | 'cctv' | 'interview' | 'collect' | 'board' | 'terminal' | 'report' | 'authorize' | 'arrest';
export interface Step {
  id: string;
  type: StepType;
  text: string;
  place?: string;
}

export interface LinkDef {
  id: string;
  a: string;
  b: string;
  text: string;
  req?: boolean;
  tag?: string;
}

export interface Conclusion {
  q: string;
  opts: { t: string; ok?: boolean; why: string }[];
}

export interface CaseDef {
  id: number;
  title: string;
  place: string;
  cctvPlace?: string;
  summary: string;
  briefing: string[];
  steps: Step[];
  ev: EvDef[];
  npcs: NpcDef[];
  cams: CamDef[];
  links: LinkDef[];
  conclusion: Conclusion;
  report: string;
  hints: string[];
  questions: [string, string][];
}

export type Action =
  | 'forward' | 'back' | 'left' | 'right' | 'run' | 'jump' | 'interact'
  | 'siren' | 'lights' | 'camera' | 'view' | 'map' | 'casefile' | 'hint';
