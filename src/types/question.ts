export interface RawPart {
  id: string;
  name: string;
  relativeX: number;
  relativeY: number;
}

export interface PartData {
  id: string;
  name: string;
  relativeX: number;
  relativeY: number;
  side: 'left' | 'right';
  orderIndex: number;
}

export interface ArrowPath {
  partId: string;
  path: string;
  dotX: number;
  dotY: number;
  startX: number;
  startY: number;
}

export interface LayoutData {
  workspaceWidth: number;
  workspaceHeight: number;
  imageLeft: number;
  imageTop: number;
  imgW: number;
  imgH: number;
  inputColWidth: number;
  gap: number;
  inputHeight: number;
  inputGap: number;
  leftStartY: number;
  rightStartY: number;
  leftInputX: number;
  rightInputX: number;
}

export interface QuestionData {
  id: string;
  image: string;
  imageNaturalWidth: number;
  imageNaturalHeight: number;
  parts: PartData[];
}
