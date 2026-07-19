import React from "react";
import { ROAD_PATH, ROAD_SETTINGS } from "./roadPath";

export default function RoadSvg() {
    const {
        width,
        height,
        strokeWidth,
        laneWidth,
        borderWidth
    } = ROAD_SETTINGS;

    return (
        <svg
            className="road-svg"
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
        >
            <defs>
                {/* Asphalt */}
                <linearGradient id="roadGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#4b5563" />
                    <stop offset="45%" stopColor="#374151" />
                    <stop offset="100%" stopColor="#1f2937" />
                </linearGradient>

                {/* Soft shadow */}
                <filter id="roadShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow
                        dx="0"
                        dy="10"
                        stdDeviation="12"
                        floodOpacity="0.45"
                    />
                </filter>

                {/* Glow */}
                <filter id="roadGlow">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>

            {/* Road shadow */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#000"
                strokeWidth={strokeWidth + 10}
                opacity="0.25"
                filter="url(#roadShadow)"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Main asphalt */}
            <path
                id="road-path"
                d={ROAD_PATH}
                fill="none"
                stroke="url(#roadGradient)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Outer white border */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#ffffff"
                strokeWidth={borderWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Inner dark border */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#111827"
                strokeWidth={strokeWidth - 6}
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Left road edge */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#d1d5db"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.65"
                transform={`translate(0,-${strokeWidth / 2.8})`}
            />

            {/* Right road edge */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#d1d5db"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.65"
                transform={`translate(0,${strokeWidth / 2.8})`}
            />

            {/* Center dashed lane */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#ffffff"
                strokeWidth={laneWidth}
                strokeDasharray="28 22"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#roadGlow)"
            />

            {/* Subtle highlight */}
            <path
                d={ROAD_PATH}
                fill="none"
                stroke="#9ca3af"
                strokeWidth="1.5"
                opacity="0.25"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}