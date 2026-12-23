import type {Placement, Platform} from '../../src';
import {arrow, computePosition, offset, size} from '../../src';

const VIEWPORT = 300;
const ARROW_SIZE = 10;
const GAP = 8;

// The reference is too small for the padded arrow to point at its center, so
// `arrow()` nudges the floating element along the alignment axis and resets.
// The nudge changes the available size, so `size()` resets once more.
async function position(placement: Placement, rtl = false) {
  const floating = {width: 400, height: 400};
  const arrowElement = {};
  const platform = {
    isRTL: () => rtl,
    getElementRects: () => ({
      reference: {x: 140, y: 140, width: 20, height: 20},
      floating: {x: 0, y: 0, ...floating},
    }),
    getDimensions: (element: unknown) =>
      element === arrowElement
        ? {width: ARROW_SIZE, height: ARROW_SIZE}
        : {...floating},
    getClippingRect: () => ({x: 0, y: 0, width: VIEWPORT, height: VIEWPORT}),
  } as unknown as Platform;

  const result = await computePosition(
    {},
    {},
    {
      placement,
      platform,
      middleware: [
        offset(GAP),
        size({
          apply({availableWidth, availableHeight}) {
            floating.width = Math.min(400, availableWidth);
            floating.height = Math.min(400, availableHeight);
          },
        }),
        arrow({element: arrowElement, padding: 10}),
      ],
    },
  );

  return {...result, floating};
}

test.each([
  ['bottom-start', false, {x: 135, y: 168}, {width: 165, height: 132}],
  ['bottom-end', false, {x: 0, y: 168}, {width: 165, height: 132}],
  ['bottom-start', true, {x: 0, y: 168}, {width: 165, height: 132}],
  ['top-start', false, {x: 135, y: 0}, {width: 165, height: 132}],
  ['right-start', false, {x: 168, y: 135}, {width: 132, height: 165}],
  ['left-end', false, {x: 0, y: 0}, {width: 132, height: 165}],
] as const)(
  'keeps the offsets when size() resets after arrow() (%s, rtl: %s)',
  async (placement, rtl, coords, dimensions) => {
    const {x, y, middlewareData, floating} = await position(placement, rtl);

    expect({x, y}).toEqual(coords);
    expect(floating).toEqual(dimensions);
    expect(middlewareData.arrow?.centerOffset).toBe(0);
  },
);
