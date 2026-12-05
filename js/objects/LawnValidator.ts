import * as El from './Elements';
import Lawn from './Lawn';

const MAX_DETOUR = 4;
const RUN_UP = 3;

function isOpen(el: El.Elements) {
  return el === El.Not || el === El.Gra || el === El.Mow;
}

function distancesFrom(lawn: Lawn, start: number): Int16Array {
  const width = lawn.getWidthWithOOB();
  const size = width * lawn.getHeightWithOOB();
  const dist = new Int16Array(size).fill(-1);
  const queue = new Int16Array(size);
  let head = 0;
  let tail = 0;
  dist[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const neighbours = [
      x > 0 ? index - 1 : -1,
      x < width - 1 ? index + 1 : -1,
      index - width,
      index + width,
    ];
    for (let n = 0; n < neighbours.length; n++) {
      const next = neighbours[n];
      if (next >= 0 && next < size && dist[next] < 0 && isOpen(lawn.elements[next])) {
        dist[next] = dist[index] + 1;
        queue[tail++] = next;
      }
    }
  }
  return dist;
}

function openCells(lawn: Lawn) {
  const cells: number[] = [];
  lawn.elements.forEach((el, index) => {
    if (isOpen(el)) cells.push(index);
  });
  return cells;
}

export function runUpCells(lawn: Lawn, mowIndex: number) {
  const cells: number[] = [];
  const width = lawn.getWidthWithOOB();
  for (let i = 1; i <= RUN_UP; i++) {
    const index = mowIndex + i;
    if (Math.trunc(index / width) !== Math.trunc(mowIndex / width)) break;
    if (lawn.elements[index] === El.Oob) break;
    cells.push(index);
  }
  return cells;
}

export function worstDetour(lawn: Lawn) {
  const width = lawn.getWidthWithOOB();
  const open = openCells(lawn);
  let worst = 0;
  open.forEach((from) => {
    const dist = distancesFrom(lawn, from);
    open.forEach((to) => {
      const straight = Math.abs((to % width) - (from % width))
        + Math.abs(Math.trunc(to / width) - Math.trunc(from / width));
      worst = Math.max(worst, dist[to] - straight);
    });
  });
  return worst;
}

export function isConnected(lawn: Lawn) {
  const dist = distancesFrom(lawn, lawn.elements.indexOf(El.Mow));
  return openCells(lawn).every((index) => dist[index] >= 0);
}

export function isCompletable(lawn: Lawn) {
  const mowIndex = lawn.elements.indexOf(El.Mow);
  if (mowIndex < 0 || !lawn.elements.includes(El.Gra)) return false;
  if (runUpCells(lawn, mowIndex).some((index) => !isOpen(lawn.elements[index]))) return false;
  if (!isConnected(lawn)) return false;
  const [minX, maxX] = lawn.getInBoundCoordinateX();
  const limit = (maxX - minX) + (lawn.getHeightWithOOB() - 1) + MAX_DETOUR;
  return openCells(lawn).every((index) => Math.max(...distancesFrom(lawn, index)) <= limit);
}
