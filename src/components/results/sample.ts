import type { Plot } from '@/components/BangkokMap'

// About 48 × 42 m on the west side of Ratchadaphisek Rd between Sukhumvit Soi 14 and 16; edge 0 runs along the road.
// The 30 m right-of-way is an assumption for the demo, to verify by survey.
export const SAMPLE_PLOT: { plot: Plot; roadEdge: number; roadWidth: number } = {
  roadEdge: 0,
  roadWidth: 30,
  plot: {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [[[100.560512, 13.73449], [100.560736, 13.734864], [100.560401, 13.735056], [100.560177, 13.734682], [100.560512, 13.73449]]],
    },
  },
}
