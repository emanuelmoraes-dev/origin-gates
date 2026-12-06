import type { CharacterView, NarrativeWorld, Position } from '@echoweave/engine';
import { riftSpace } from './geography';
import { strike } from './rules';
import { pact } from './sites';

type Posture =
  | { readonly phase: 'ready' | 'recovering' }
  | { readonly phase: 'aiming'; readonly targetId: string; readonly at: Readonly<Position> };
const sameTile = (a: Readonly<Position>, b: Readonly<Position>) => a.space === b.space && a.x === b.x && a.y === b.y;
export const reach = (fighter: CharacterView) => Number(fighter.state?.reach ?? 0);

/** One player action, then Sena, then the sentry. The world owns every enduring effect. */
export class ExpeditionTurns {
  readonly playerId: string;
  readonly companionId: string;
  readonly guardianId: string;
  #posture: Posture = { phase: 'ready' };
  #report: string[] = [];

  constructor(readonly world: NarrativeWorld, private readonly random = Math.random) {
    this.playerId = world.player.id;
    this.companionId = world.resolveReference('rift#sena', { kind: 'character' }).id;
    this.guardianId = world.resolveReference('root#sentinel', { kind: 'character' }).id;
  }

  get posture(): Posture { return this.#posture; }
  get message(): string { return this.#report.join(' '); }
  get companion() { return this.character(this.companionId); }
  get guardian() { return this.character(this.guardianId); }
  get companionJoined(): boolean {
    return (this.world.query.relations({ definitionId: pact.id, sourceId: this.companionId, targetId: this.playerId })[0]?.intensity ?? 0) > 0;
  }

  move(dx: number, dy: number): boolean {
    const moved = this.world.move(this.playerId, dx, dy);
    if (moved) this.advance();
    return moved;
  }

  interact(targetId: string) {
    const result = this.world.interact({ actorId: this.playerId, targetId, random: this.random });
    if (result.executed) this.advance();
    return result;
  }

  wait(): void {
    this.advance();
    if (!this.message) this.#report.push('Você aguardou.');
  }

  recall(): void {
    const player = this.character(this.playerId);
    if (player.position.space !== riftSpace || !this.companionJoined || !this.companion.alive) {
      this.#report = ['Sena só pode atender se estiver com você na Fenda.'];
      return;
    }
    if (!this.guardian.alive) {
      this.#report = ['Sena vigia a margem liberada.'];
      return;
    }
    this.advance(true);
  }

  private character(id: string) { return this.world.query.character(id)!; }

  private within(from: CharacterView, to: CharacterView): boolean {
    const distance = this.world.query.distance(from.id, to.id);
    return distance !== undefined && distance > 0 && distance <= reach(from);
  }

  private attack(actor: CharacterView, target: CharacterView) {
    const result = this.world.command({ actorId: actor.id, targetId: target.id, eventId: strike.id, random: this.random });
    if (!result.executed) return;
    const victim = target.id === this.playerId ? 'você' : target.name;
    this.#report.push(`${actor.name} atingiu ${victim} (−${result.damage} HP).`);
    if (result.killed) this.#report.push(target.id === this.playerId ? 'Você caiu. R reinicia.' : `${target.name} caiu.`);
  }

  private follow(companion: CharacterView, player: CharacterView): boolean {
    const distance = this.world.query.distance(companion.id, player.id);
    if (distance === undefined || distance <= 1) return false;
    const dx = Math.sign(player.position.x - companion.position.x);
    const dy = Math.sign(player.position.y - companion.position.y);
    return (dx !== 0 && this.world.move(companion.id, dx, 0)) || (dy !== 0 && this.world.move(companion.id, 0, dy));
  }

  private advance(recall = false): void {
    this.#report = [];
    const player = this.character(this.playerId);
    if (!player.alive) {
      this.#report.push('Você caiu. R reinicia.');
      return;
    }
    if (player.position.space !== riftSpace) {
      this.#posture = { phase: 'ready' };
      return;
    }
    const before = this.guardian;
    if (!before.alive) {
      this.#posture = { phase: 'ready' };
      return;
    }
    const companionFights = this.companionJoined && this.companion.alive;
    if (companionFights) {
      const companion = this.companion;
      if (!recall && this.within(companion, before)) this.attack(companion, before);
      else if (recall || (this.world.query.distance(this.playerId, before.id) ?? Infinity) <= reach(before) + 1) {
        const moved = this.follow(companion, player);
        if (recall) this.#report.push(moved ? 'Sena recuou para perto de você.' : 'Sena manteve a posição.');
      }
    }
    const guardian = this.guardian;
    if (!guardian.alive) {
      this.#posture = { phase: 'ready' };
      return;
    }
    if (this.#posture.phase === 'aiming') {
      const target = this.character(this.#posture.targetId);
      if (target.alive && sameTile(this.#posture.at, target.position)) this.attack(guardian, target);
      else this.#report.push('O pulso atingiu o tile marcado.');
      this.#posture = { phase: 'recovering' };
      return;
    }
    if (this.#posture.phase === 'recovering') {
      this.#posture = { phase: 'ready' };
      return;
    }

    // Prefer the nearest participant within reach. Sena breaks ties.
    const candidates = companionFights ? [this.companion, player] : [player];
    const target = candidates.filter(candidate => this.within(guardian, candidate)).sort((a, b) =>
      this.world.query.distance(guardian.id, a.id)! - this.world.query.distance(guardian.id, b.id)!,
    )[0];
    if (target) this.#posture = Object.freeze({ phase: 'aiming', targetId: target.id, at: target.position });
  }
}
