import Phaser from 'phaser';
import { OriginScene } from './render/OriginScene';
import './style.css';
import { scenarios } from './content/originGates';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 528,
  height: 790,
  backgroundColor: '#182329',
  scene: OriginScene,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  render: { antialias: true },
});

const selector = document.querySelector<HTMLSelectElement>('#scenario')!;
const description = document.querySelector<HTMLParagraphElement>('#scenario-description')!;
const journalSummary = document.querySelector<HTMLElement>('#journey-journal summary');
for (const type of ['keydown', 'keyup'] as const) {
  journalSummary?.addEventListener(type, event => {
    if (event.code === 'Space') event.stopPropagation();
  });
}
const defaultDescription = description.textContent;
for (const scenario of scenarios) selector.add(new Option(scenario.name, scenario.id));
selector.addEventListener('change', () => {
  description.textContent = scenarios.find(scenario => scenario.id === selector.value)?.description ?? defaultDescription;
  game.scene.start('origin', { scenario: selector.value });
  selector.blur();
});
