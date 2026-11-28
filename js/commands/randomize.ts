import * as El from '../objects/Elements';
import Game from '../objects/Game';
import Lawn from '../objects/Lawn';
import log1dArray from '../helpers/debug';
import { isCompletable } from '../objects/LawnValidator';
import writeRemixTitle from '../objects/RemixTitle';

function writeRom(fileData: ArrayBuffer, game: Game) {
  const lawnMowerRomData = new DataView(fileData);
  const offsetLevelData = 0x58;
  const grassCountOffset = 0x5B;
  const progressIncOffset = 0x5D;
  game.lawns.forEach((lawn, temp) => {
    log1dArray(lawn.elements.map((el) => el.nameShort), 32);
    const levelAddress = lawn.address;
    let byte = 0;
    for (let i = 0; i < lawn.getWidthWithOOB() * lawn.getHeightWithOOB(); i++) {
      const j = i + 1;
      byte = (byte << 2) | lawn.elements[i].romValue;
      if (j % 4 === 0 && j > 0) {
        lawnMowerRomData.setUint8(levelAddress - 1 + (j / 4), byte);
        byte = 0;
      }
    }
    const mowCoordinate = lawn.getCoordinateFromIndex(lawn.elements.findIndex((x) => x === El.Mow));
    const grass = Math.max(lawn.getTotalGrass(), 1);
    lawnMowerRomData.setUint8(levelAddress + offsetLevelData, lawn.getInBoundCoordinateX()[1]);
    lawnMowerRomData.setUint8(levelAddress + offsetLevelData + 1, mowCoordinate[0]);
    lawnMowerRomData.setUint8(levelAddress + offsetLevelData + 2, mowCoordinate[1] + 3);
    lawnMowerRomData.setUint16(levelAddress + grassCountOffset, grass, true);
    lawnMowerRomData.setUint16(levelAddress + progressIncOffset, Math.trunc(25600 / grass), true);
  });
  writeRemixTitle(lawnMowerRomData);
}

export async function buildGame(seed: string, options: any)
  : Promise<{ game: Game, warnings: string[] }> {
  if (seed !== '' && !seed.match(/^[a-zA-Z\d]{10}$/)) {
    throw new Error('The seed must have 10 char with only letters and digits');
  }
  const boardsStr = await options.boards.text();
  const boards = JSON.parse(boardsStr);

  // TODO: EVERYTHING, INCLUDING THE VANILLA BOARD MUST USE THE JSON CONVERSION!!!!
  const vanillaGame = Game.getLawnFromJSon(boards);
  const randomizedGame = seed === '' ? vanillaGame : vanillaGame.randomize(seed, null);
  // const randomizedGame = usedAlgorithm.randomize(seed, vanillaGame);
  const warnings = randomizedGame.lawns
    .map((lawn, index) => (isCompletable(lawn) ? '' : `Lawn ${index + 1}`))
    .filter((warning) => warning !== '');
  return { game: randomizedGame, warnings };
}

export default async function randomize(seed: string, options: any, file: Blob)
  : Promise<{ rom: ArrayBuffer, warnings: string[], lawns: Lawn[] }> {
  const { game, warnings } = await buildGame(seed, options);
  try {
    const importedGameArrayBuffer = file.arrayBuffer();
    writeRom(await importedGameArrayBuffer, game);
    return { rom: await importedGameArrayBuffer, warnings, lawns: game.lawns };
  } catch (e) {
    throw new Error(e);
  }
}
