// A crate with its ticket's identifier, and what marks it.
import * as T from 'three';
import type { Run } from '../feed/format';
import { add, box, cylinder, glow, M } from './kit';
import { AMBER, RED, type CrateLook } from './look';

const SHAPE = box(1.12, 1.12, 1.12, 0.1);
const BAND = new T.BoxGeometry(1.16, 0.13, 1.16);
const FONT = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';
const INK = '#0a3237';

function drawn(size: number, draw: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
/** The identifier in one or two lines, as large as fits. */
function label(ticket: string, color: string): T.CanvasTexture {
  const lines = /^(.+)-(\d+)$/.exec(ticket)?.slice(1) ?? [ticket];
  return drawn(256, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = INK;
    c.textAlign = 'center';
    lines.forEach((line, i) => {
      const wanted = lines.length === 2 && i === 0 ? 66 : 108;
      c.font = `700 ${wanted}px ${FONT}`;
      c.font = `700 ${Math.min(wanted, (wanted * 232) / c.measureText(line).width)}px ${FONT}`;
      c.fillText(line, 128, lines.length === 1 ? 160 : [104, 206][i]!);
    });
  });
}

export class CrateModel {
  readonly group = new T.Group();
  /** What is written on it. */
  readonly texts: string[] = [];
  private readonly body: T.MeshStandardMaterial;
  private readonly bands = new T.Group();
  private readonly question: T.Sprite;
  private readonly map: T.Texture;

  // @spec SCENE-010, SCENE-015, SCENE-017
  constructor(readonly run: Run, private readonly color: string) {
    this.body = new T.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.08 });
    add(this.group, SHAPE, this.body);
    this.map = label(run.ticket, color);
    const face = new T.MeshStandardMaterial({ map: this.map, roughness: 0.5, emissive: '#ffffff', emissiveMap: this.map, emissiveIntensity: 0.06 });
    const front = add(this.group, new T.PlaneGeometry(0.92, 0.92), face, 0, 0, 0.566);
    const top = add(this.group, front.geometry, face, 0, 0.566, 0);
    top.rotation.x = -Math.PI / 2;
    front.castShadow = top.castShadow = false;
    this.texts.push(run.ticket, run.ticket);

    const red = glow('#ff3a20', 1.6);
    for (const y of [-0.5, 0.5]) add(this.bands, BAND, red, 0, y, 0).castShadow = false;
    add(this.bands, cylinder(0.03, 0.03, 1.1, 8), M.steel, 0.45, 1.05, -0.45);
    add(this.bands, box(0.6, 0.36, 0.04, 0.01), red, 0.75, 1.4, -0.45);
    this.group.add(this.bands);

    this.question = new T.Sprite(new T.SpriteMaterial({ map: drawn(128, (c) => {
      c.fillStyle = AMBER;
      c.beginPath();
      c.arc(64, 64, 60, 0, 7);
      c.fill();
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.font = `700 104px ${FONT}`;
      c.fillText('?', 64, 100);
    }) }));
    this.question.position.y = 1.35;
    this.question.scale.setScalar(1.1);
    this.group.add(this.question);
    this.group.traverse((o) => (o.userData['run'] = run.id));
  }

  show(look: CrateLook, pulse: number, time: number): void {
    this.group.visible = look.visible;
    this.bands.visible = look.bands;
    this.question.visible = look.asks;
    this.body.emissive.set(look.glow === 'red' ? RED : look.glow === 'amber' ? AMBER : this.color);
    this.body.emissiveIntensity = look.glow === 'red' ? 0.4 + 0.9 * pulse : look.glow === 'amber' ? 0.2 + 0.35 * pulse : 0.08;
    this.group.rotation.z = look.shakes ? Math.sin(time * 22) * 0.03 : 0;
  }
  drop(): void {
    this.group.removeFromParent();
    this.map.dispose();
    this.body.dispose();
    this.question.material.map?.dispose();
    this.question.material.dispose();
  }
}
