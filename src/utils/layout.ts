import { ArrowPath, LayoutData, PartData, RawPart } from '../types/question';

let counter = 0;
export function generateId(): string {
  return `${Date.now()}-${++counter}-${Math.random().toString(36).slice(2, 8)}`;
}

export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function calculatePlacements(rawParts: RawPart[]): PartData[] {
  const leftParts = rawParts.filter((p) => p.relativeX <= 0.5);
  const rightParts = rawParts.filter((p) => p.relativeX > 0.5);

  leftParts.sort((a, b) => a.relativeY - b.relativeY);
  rightParts.sort((a, b) => a.relativeY - b.relativeY);

  // Rebalance: if one side has too many more than the other, move some
  while (leftParts.length - rightParts.length > 2) {
    const moved = leftParts.pop()!;
    rightParts.push(moved);
    rightParts.sort((a, b) => a.relativeY - b.relativeY);
  }
  while (rightParts.length - leftParts.length > 2) {
    const moved = rightParts.pop()!;
    leftParts.push(moved);
    leftParts.sort((a, b) => a.relativeY - b.relativeY);
  }

  const result: PartData[] = [];

  leftParts.forEach((part, index) => {
    result.push({ ...part, side: 'left', orderIndex: index });
  });

  rightParts.forEach((part, index) => {
    result.push({ ...part, side: 'right', orderIndex: index });
  });

  return result;
}

export function computeLayout(
  containerWidth: number,
  imageAspectRatio: number,
  leftCount: number,
  rightCount: number
): LayoutData {
  const INPUT_COL_WIDTH = Math.max(100, Math.min(170, containerWidth * 0.18));
  const GAP = Math.max(12, Math.min(28, containerWidth * 0.025));
  const INPUT_HEIGHT = 42;
  const INPUT_GAP = 14;

  const totalSideWidth = 2 * (INPUT_COL_WIDTH + GAP);
  const availableImageWidth = containerWidth - totalSideWidth;
  const maxImageHeight = Math.max(300, Math.min(600, containerWidth * 0.5));

  let imgW = Math.min(availableImageWidth, 700);
  let imgH = imgW / imageAspectRatio;

  if (imgH > maxImageHeight) {
    imgH = maxImageHeight;
    imgW = imgH * imageAspectRatio;
  }

  imgW = Math.max(imgW, 200);
  imgH = Math.max(imgH, 150);

  const leftInputsHeight = Math.max(
    0,
    leftCount * (INPUT_HEIGHT + INPUT_GAP) - INPUT_GAP
  );
  const rightInputsHeight = Math.max(
    0,
    rightCount * (INPUT_HEIGHT + INPUT_GAP) - INPUT_GAP
  );

  const contentHeight = Math.max(imgH, leftInputsHeight, rightInputsHeight);
  const workspaceHeight = contentHeight + 40;
  const workspaceWidth = containerWidth;

  const imageLeft =
    INPUT_COL_WIDTH + GAP + (availableImageWidth - imgW) / 2;
  const imageTop = (workspaceHeight - imgH) / 2;

  const leftStartY = Math.max(
    20,
    (workspaceHeight - leftInputsHeight) / 2
  );
  const rightStartY = Math.max(
    20,
    (workspaceHeight - rightInputsHeight) / 2
  );

  return {
    workspaceWidth,
    workspaceHeight,
    imageLeft,
    imageTop,
    imgW,
    imgH,
    inputColWidth: INPUT_COL_WIDTH,
    gap: GAP,
    inputHeight: INPUT_HEIGHT,
    inputGap: INPUT_GAP,
    leftStartY,
    rightStartY,
    leftInputX: 0,
    rightInputX: workspaceWidth - INPUT_COL_WIDTH,
  };
}

export function computeArrows(
  layout: LayoutData,
  parts: PartData[]
): ArrowPath[] {
  const leftParts = parts
    .filter((p) => p.side === 'left')
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const rightParts = parts
    .filter((p) => p.side === 'right')
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const arrows: ArrowPath[] = [];

  leftParts.forEach((part, i) => {
    const inputCenterY =
      layout.leftStartY +
      i * (layout.inputHeight + layout.inputGap) +
      layout.inputHeight / 2;
    const startX = layout.leftInputX + layout.inputColWidth + 4;
    const startY = inputCenterY;

    const endX = layout.imageLeft + part.relativeX * layout.imgW;
    const endY = layout.imageTop + part.relativeY * layout.imgH;

    const dx = endX - startX;
    const cpOffset = Math.max(dx * 0.35, 30);
    const path = `M ${startX} ${startY} C ${startX + cpOffset} ${startY}, ${endX - cpOffset} ${endY}, ${endX} ${endY}`;

    arrows.push({ partId: part.id, path, dotX: endX, dotY: endY, startX, startY });
  });

  rightParts.forEach((part, i) => {
    const inputCenterY =
      layout.rightStartY +
      i * (layout.inputHeight + layout.inputGap) +
      layout.inputHeight / 2;
    const startX = layout.rightInputX - 4;
    const startY = inputCenterY;

    const endX = layout.imageLeft + part.relativeX * layout.imgW;
    const endY = layout.imageTop + part.relativeY * layout.imgH;

    const dx = startX - endX;
    const cpOffset = Math.max(dx * 0.35, 30);
    const path = `M ${startX} ${startY} C ${startX - cpOffset} ${startY}, ${endX + cpOffset} ${endY}, ${endX} ${endY}`;

    arrows.push({ partId: part.id, path, dotX: endX, dotY: endY, startX, startY });
  });

  return arrows;
}
