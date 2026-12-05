import seedrandom from 'seedrandom';
import { seedRandomUInt31 } from '../helpers/seedrandom';
import Lawn from './Lawn';
import * as El from './Elements';
import RandomizerOption from './RandomizerOptions';
import lawnsAddress from './LawnsAddress';
import {
  isCompletable, isConnected, runUpCells, worstDetour,
} from './LawnValidator';

const MAX_ATTEMPTS = 100;
const LAWN_1_MOWED_TILES = 10;

class Game {
  lawns: Lawn[]

  constructor() {
    this.lawns = [];
  }

  static getLawnFromJSon(jsonObject: any) {
    const game = new Game();
    for (let i = 1; i < 11; i++) {
      const lawnElements = jsonObject[i];
      const els = lawnElements.map((jsonElId) => El.elements.find((x) => x.id === jsonElId));
      const newLawn = new Lawn(els, lawnsAddress[i]);
      game.lawns.push(newLawn);
    }
    // jsonObject.forEach((lawnElements, lawnNumber) => {
    //   const els = lawnElements.map((jsonElId) => El.elements.find((x) => x.id === jsonElId));
    //   const newLawn = new Lawn(els, lawnsAddress[lawnNumber]);
    //   game.lawns.push(newLawn);
    // });
    return game;
  }

  randomize(seed: string, options: RandomizerOption[]) {
    const randomizedGame = new Game();
    const rngSeed = seedrandom(seed);
    this.lawns.forEach((lawn, lawnIndex) => {
      const flowerCount = lawn.elementsMap.get(El.Flo).length;
      const rockCount = lawn.elementsMap.get(El.Roc).length;
      const mowIndex = lawn.elements.indexOf(El.Mow);
      const emptyCells = [...lawn.elementsMap.get(El.Not)];
      const detourLimit = worstDetour(lawn);
      let attempts = 0;
      let placedAll = false;
      do {
        if (attempts++ >= MAX_ATTEMPTS) {
          throw new Error(`Could not build a completable layout for lawn ${lawnIndex + 1}`);
        }
        lawn.cleanButKeepOob();

        // Set Mow position
        lawn.setElementAtIndex(mowIndex, El.Mow);
        const reserved = [...emptyCells, ...runUpCells(lawn, mowIndex)];

        // Set everything else position
        placedAll = this.fillObstacle(lawn, El.Roc, rockCount, reserved, detourLimit, rngSeed)
          && this.fillObstacle(lawn, El.Flo, flowerCount, reserved, detourLimit, rngSeed);
        lawn.elementsMap.get(El.Not)
          .filter((index) => !emptyCells.includes(index))
          .forEach((index) => lawn.setElementAtIndex(index, El.Gra));
      } while (!placedAll || !isCompletable(lawn));

      if (lawnIndex === 0) {
        for (let i = 0; i < LAWN_1_MOWED_TILES; i++) {
          const grassCells = lawn.elementsMap.get(El.Gra);
          lawn.setElementAtIndex(grassCells[seedRandomUInt31(rngSeed) % grassCells.length], El.Not);
        }
      }

      randomizedGame.lawns.push(lawn);
    });
    return randomizedGame;
  }

  private fillObstacle(lawn: Lawn, element: El.Elements, count: number,
    reserved: number[], detourLimit: number, rngSeed: seedrandom.prng) {
    const candidates = lawn.elementsMap.get(El.Not).filter((index) => !reserved.includes(index));
    let placed = 0;
    while (placed < count && candidates.length > 0) {
      const [chosenCaseIndex] = candidates.splice(seedRandomUInt31(rngSeed) % candidates.length, 1);
      lawn.setElementAtIndex(chosenCaseIndex, element);
      if (isConnected(lawn) && worstDetour(lawn) <= detourLimit) {
        placed++;
      } else {
        lawn.setElementAtIndex(chosenCaseIndex, El.Not);
      }
    }
    return placed === count;
  }

  private fill(lawn: Lawn, element : El.Elements, rngSeed: seedrandom.prng) {
    const emptyLawnCases = lawn.elementsMap.get(El.Not);
    const chosenCaseIndex = emptyLawnCases[seedRandomUInt31(rngSeed) % emptyLawnCases.length];
    lawn.setElementAtIndex(chosenCaseIndex, element);
  }
}
export default Game;
