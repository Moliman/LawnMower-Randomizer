import randomize, { buildGame } from './commands/randomize';
import { downloadFile } from './helpers/downloadFile';
import { htmlTableElementFill1d } from './helpers/HTMLTableElement';
import Lawn from './objects/Lawn';

const txtSeed = document.getElementById('txt-seed') as HTMLInputElement;
const lmBoard = document.getElementById('file-lm-lawns') as HTMLInputElement;
const labelLmRom = document.getElementById('file-lm-rom-label') as HTMLLabelElement;
const lmRom = document.getElementById('file-lm-rom') as HTMLInputElement;
const labelLmBoard = document.getElementById('file-lm-lawns-label') as HTMLLabelElement;
const btnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;
const btnPreview = document.getElementById('btn-preview') as HTMLButtonElement;
const btnNewSeed = document.getElementById('btn-new-seed') as HTMLButtonElement;
const notification = document.getElementById('notification') as HTMLDivElement;
const previewSection = document.getElementById('lawn-preview-section') as HTMLDivElement;
const previewTable = document.getElementById('lawn-preview') as HTMLTableElement;
const lawnButtons = Array.from(document.querySelectorAll('#lawn-buttons button')) as HTMLButtonElement[];
let previewLawns: Lawn[] = [];

function showLawn(index: number) {
  const lawn = previewLawns[index];
  const [minX, maxX] = lawn.getInBoundCoordinateX();
  const names: string[] = [];
  for (let y = 0; y < lawn.getHeightWithOOB(); y++) {
    for (let x = minX; x <= maxX; x++) {
      names.push(lawn.elements[lawn.getIndexFromCoordinates(x, y)].nameShort);
    }
  }
  htmlTableElementFill1d(previewTable, names, maxX - minX + 1, (cell, name) => {
    cell.className = `tile-${name}`;
  });
  lawnButtons.forEach((button, i) => button.classList.toggle('active', i === index));
}


async function onLoad() {
  if (!localStorage.getItem('seed')) {
    localStorage.setItem('seed', '0000000000');
  }
  txtSeed.value = localStorage.getItem('seed');
  refresh();
}

function refresh() {
  if (lmRom.files.length === 0) {
    labelLmRom.innerHTML = 'Drop Lawn Mower rom here';
  } else {
    labelLmRom.innerHTML = lmRom.files[0].name;
  }
  if (lmBoard.files.length === 0) {
    labelLmBoard.innerHTML = 'Custom game board';
  } else {
    labelLmBoard.innerHTML = lmBoard.files[0].name;
  }
  btnSubmit.disabled = lmRom.files.length === 0;
  localStorage.setItem('seed', txtSeed.value);
}

function setAlert(type: string, innerHtml, alertElement: HTMLDivElement) {
  alertElement.classList.remove('alert-primary', 'alert-secondary', 'alert-success', 'alert-danger', 'alert-warning', 'alert-info', 'alert-light', 'alert-dark');
  if (type) {
    alertElement.classList.remove('invisible');
    alertElement.classList.add(`alert-${type}`);
  } else {
    alertElement.classList.add('invisible');
  }
  alertElement.innerHTML = innerHtml;
}

async function getVanillaBoard() {
  const response = await fetch('./static/LawnsVanilla.json_');
  return response.blob();
}

// document.getElementById('get-vanilla-board').addEventListener('click', async (ev) => {
//   downloadFile(await getVanillaBoard(), 'LawnsVanilla.json');
// });

btnSubmit.addEventListener('click', async (ev) => {
  setAlert('primary', 'Generating... please wait!', notification);
  try {
    const boards = lmBoard.files?.length ? lmBoard.files[0] : await getVanillaBoard();
    const lmRomRando = await randomize(txtSeed.value, { boards: boards }, lmRom.files[0]);
    downloadFile(lmRomRando.rom, `Lawn Mower ${txtSeed.value || 'Original'}.nes`);
    if (lmRomRando.warnings.length) {
      setAlert('warning', `Rom ready, but these lawns may be impossible to finish: ${lmRomRando.warnings.join(', ')}`, notification);
    } else {
      setAlert('success', 'Rom ready! All 10 lawns checked: each one can be completed.', notification);
    }
    previewLawns = lmRomRando.lawns;
    previewSection.classList.remove('d-none');
    showLawn(0);
  } catch (err) {
    setAlert('danger', err, notification);
  }
  refresh();
});

function newSeed() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const values = new Uint32Array(10);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

btnNewSeed.addEventListener('click', () => {
  txtSeed.value = newSeed();
  refresh();
});
btnPreview.addEventListener('click', async () => {
  try {
    const boards = lmBoard.files?.length ? lmBoard.files[0] : await getVanillaBoard();
    const built = await buildGame(txtSeed.value, { boards });
    if (built.warnings.length) {
      setAlert('warning', `These lawns may be impossible to finish: ${built.warnings.join(', ')}`, notification);
    } else {
      setAlert('', '', notification);
    }
    previewLawns = built.game.lawns;
    previewSection.classList.remove('d-none');
    showLawn(0);
  } catch (err) {
    setAlert('danger', err, notification);
  }
});

lawnButtons.forEach((button, i) => button.addEventListener('click', () => showLawn(i)));
txtSeed.addEventListener('change', refresh);
lmRom.addEventListener('change', refresh);
lmBoard.addEventListener('change', refresh);
document.addEventListener('DOMContentLoaded', onLoad);
