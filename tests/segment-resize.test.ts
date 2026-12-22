import { expect, it, vi } from 'vitest';
import { courseFor } from '../src/app/segments';
import { CATALOG } from '../src/data/toybox/catalog';
import { GEOMETRY_LOADERS } from '../src/data/toybox/geometry-loaders';
import { Camera } from '../src/render/camera';
import { SegmentScreen } from '../src/screens/segments';
import { buildTrack } from '../src/sim/track';

vi.mock('../src/app/wake', () => ({ setKeepAwake: vi.fn() }));

async function reviewMap() {
  const slug = 'harbour-loop';
  const track = buildTrack(CATALOG.find((c) => c.slug === slug)!, (await GEOMETRY_LOADERS[slug]()).default);
  const course = courseFor(track);
  const app = { w: 820, h: 1180, canvas: { getBoundingClientRect: () => ({ left: 0, top: 0 }) } };
  const openSegment = vi.fn();
  // Isolate the map's actual camera and pointer handlers from canvas painting and the HUD.
  const screen = Object.assign(Object.create(SegmentScreen.prototype), {
    app, track, course, cam: new Camera(), review: true, openSegment,
    reviewBar: { getBoundingClientRect: () => ({ height: 57, top: app.h - 69 }) },
    picks: course.segments.map(() => ({ lane: 0, pedal: 'gas' })), gainLabels: [],
  });
  screen.resize();
  const rotate = () => {
    [app.w, app.h] = [app.h, app.w];
    screen.resize();
  };
  return { screen, rotate, openSegment };
}

// Same glass coordinates, Harbour Loop segment 12 in portrait and segment 56 in landscape.
const tap = { pointerId: 1, clientX: 253, clientY: 208 };

it('discards the old press on a map resize and accepts a fresh tap', async () => {
  const { screen, rotate, openSegment } = await reviewMap();
  screen.onDown(tap);
  screen.onUp(tap);
  expect(openSegment).toHaveBeenCalledWith(11);
  openSegment.mockClear();

  screen.onDown(tap);
  rotate();
  screen.onUp(tap);
  expect(openSegment).not.toHaveBeenCalled();

  screen.onDown(tap);
  screen.onUp(tap);
  expect(openSegment).toHaveBeenCalledExactlyOnceWith(55);
});

it('discards old tip hit boxes until the next paint after resize', async () => {
  const { screen, rotate, openSegment } = await reviewMap();
  screen.gainLabels = [{ x: 240, y: 200, w: 40, h: 25, segment: 11 }];
  rotate();
  screen.onDown(tap);
  screen.onUp(tap);
  expect(openSegment).toHaveBeenCalledExactlyOnceWith(55);
});
