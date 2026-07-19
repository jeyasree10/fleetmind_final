// Premium FleetMind AI Road Path

export const ROAD_PATH = `
M 120 650
C 220 650, 320 590, 420 520
S 610 360, 760 420
S 980 560, 1120 420
S 1300 220, 1480 300
S 1700 470, 1880 260
S 2100 40, 2360 140
`;

export const CHECKPOINTS = [
    {
        id: 0,
        progress: 0.02,
        label: "0m"
    },
    {
        id: 1,
        progress: 0.16,
        label: "15m"
    },
    {
        id: 2,
        progress: 0.31,
        label: "30m"
    },
    {
        id: 3,
        progress: 0.47,
        label: "1h"
    },
    {
        id: 4,
        progress: 0.63,
        label: "3h"
    },
    {
        id: 5,
        progress: 0.80,
        label: "5h"
    },
    {
        id: 6,
        progress: 0.97,
        label: "8h"
    }
];

export const ROAD_SETTINGS = {
    width: 2400,
    height: 720,
    strokeWidth: 82,
    laneWidth: 6,
    borderWidth: 4,
    poleSpacing: 95,
    checkpointRadius: 18
};