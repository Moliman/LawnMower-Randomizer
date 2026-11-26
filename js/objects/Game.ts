import seedrandom from 'seedrandom';
import { seedRandomUInt31 } from '../helpers/seedrandom';
import Lawn from './Lawn';
import * as El from './Elements';
import RandomizerOption from './RandomizerOptions';
import lawnsAddress from './LawnsAddress';
import { isCompletable, isConnected, runUpCells } from './LawnValidator';

const MAX_ATTEMPTS = 100;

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
      const grassCount = lawn.elementsMap.get(El.Gra).length;
      const flowerCount = lawn.elementsMap.get(El.Flo).length;
      const rockCount = lawn.elementsMap.get(El.Roc).length;
      let attempts = 0;
      do {
        if (attempts++ >= MAX_ATTEMPTS) {
          throw new Error(`Could not build a completable layout for lawn ${lawnIndex + 1}`);
        }
        lawn.cleanButKeepOob();

        // Set Mow position

        const mowPosX = lawn.getInBoundCoordinateX()[0]
        + (seedRandomUInt31(rngSeed)
        % (lawn.getInBoundCoordinateX()[1] - lawn.getInBoundCoordinateX()[0] + 1));

        const mowPosY = lawn.getWidthWithOOB() * (seedRandomUInt31(rngSeed)
        % lawn.getHeightWithOOB());

        lawn.setElementAtIndex(mowPosX + mowPosY, El.Mow);
        const reserved = runUpCells(lawn, mowPosX + mowPosY);

        // Set everything else position
        this.fillObstacle(lawn, El.Roc, rockCount, reserved, rngSeed);
        this.fillObstacle(lawn, El.Flo, flowerCount, reserved, rngSeed);
        while (grassCount > lawn.elementsMap.get(El.Gra).length) {
          this.fill(lawn, El.Gra, rngSeed);
        }
      } while (!isCompletable(lawn));

      randomizedGame.lawns.push(lawn);
    });
    return randomizedGame;
  }

  private fillObstacle(lawn: Lawn, element: El.Elements, count: number,
    reserved: number[], rngSeed: seedrandom.prng) {
    const candidates = lawn.elementsMap.get(El.Not).filter((index) => !reserved.includes(index));
    let placed = 0;
    while (placed < count && candidates.length > 0) {
      const [chosenCaseIndex] = candidates.splice(seedRandomUInt31(rngSeed) % candidates.length, 1);
      lawn.setElementAtIndex(chosenCaseIndex, element);
      if (isConnected(lawn)) {
        placed++;
      } else {
        lawn.setElementAtIndex(chosenCaseIndex, El.Not);
      }
    }
  }

  private fill(lawn: Lawn, element : El.Elements, rngSeed: seedrandom.prng) {
    const emptyLawnCases = lawn.elementsMap.get(El.Not);
    const chosenCaseIndex = emptyLawnCases[seedRandomUInt31(rngSeed) % emptyLawnCases.length];
    lawn.setElementAtIndex(chosenCaseIndex, element);
  }
}
export default Game;
