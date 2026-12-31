export type HuntRoomId =
  | 'meeting'
  | 'sky_lounge'
  | 'helipad'
  | 'server'
  | 'generator'
  | 'security'
  | 'ceo'
  | 'archive'
  | 'workspace'
  | 'pantry'
  | 'storage';

export interface HuntVent {
  id: string;
  label: string;
  x: number;
  z: number;
  targetVentId: string;
}

export interface HuntRoomDef {
  id: HuntRoomId;
  name: string;
  shortName: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  accentColor: string;
  floorColor: string;
}

export interface HuntWallAabb {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
  isGlass?: boolean;
  /** Visual-only low obstacle (e.g. table/console) rendered differently from full walls */
  isProp?: boolean;
}

export type HuntTaskType =
  | 'wires'
  | 'keypad'
  | 'calibrate'
  | 'keycard'
  | 'download';

export interface HuntTaskStation {
  id: string;
  roomId: HuntRoomId;
  title: string;
  type: HuntTaskType;
  x: number;
  z: number;
  rotY: number;
}

export interface HuntSabotageStation {
  id: string;
  type: 'lights' | 'reactor';
  roomId: HuntRoomId;
  label: string;
  x: number;
  z: number;
}
